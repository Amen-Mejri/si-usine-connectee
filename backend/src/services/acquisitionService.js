
const pool = require("../config/database");

const {
    lireVariable,
    nettoyerConnexions
} = require("./modbusService");


// Liste des tâches d'acquisition actives

const taches = new Map();


// États de communication des variables

const etatsCommunication = new Map();


// Intervalle de synchronisation des configurations

const INTERVALLE_SYNCHRONISATION = 2000;


// Paramètres de suspension automatique

const SEUIL_ERREURS_CONSECUTIVES = 3;
const INTERVALLE_RECONNEXION = 30000;

let synchronisationEnCours = false;
let timerSynchronisation = null;


/* ==============================
   Initialisation de l'état
   de communication
   ============================== */

function initialiserEtatCommunication(variable) {

    const etat = {
        variable_id: variable.id,
        statut: "en_attente",
        derniere_tentative: null,
        derniere_reussite: null,
        derniere_erreur: null,
        erreurs_consecutives: 0,
        total_erreurs: 0,
        erreur_stockage: null,

        // Informations de suspension automatique

        acquisition_suspendue: false,
        prochaine_tentative: null
    };

    etatsCommunication.set(variable.id, etat);

    return etat;
}


/* ==============================
   Consultation des états
   de communication
   ============================== */

function obtenirEtatCommunication(id) {

    const etat = etatsCommunication.get(Number(id));

    return etat ? { ...etat } : null;
}


/* ==============================
   Acquisition d'une mesure
   ============================== */

async function enregistrerMesure(variable, tache) {

    const etat = tache.etat;

    let valeur;

    etat.derniere_tentative = new Date().toISOString();

    etat.prochaine_tentative = null;


    /* Lecture Modbus */

    try {

        // Lecture via une connexion TCP persistante
        // et conversion en valeur physique

        valeur = await lireVariable(variable);

        if (tache.arretee) {
            return;
        }

        if (!Number.isFinite(valeur)) {
            throw new Error("Valeur Modbus invalide.");
        }


        // Détection du rétablissement de la communication

        if (etat.acquisition_suspendue) {

            console.log(
                `[Acquisition] Communication rétablie : ` +
                `${variable.nom}. Reprise de l'acquisition normale.`
            );
        }


        // Communication réussie

        etat.statut = "connecte";

        etat.derniere_reussite =
            new Date().toISOString();

        etat.derniere_erreur = null;

        etat.erreurs_consecutives = 0;

        etat.acquisition_suspendue = false;

    } catch (error) {

        if (tache.arretee) {
            return;
        }


        // Erreur de communication Modbus

        etat.statut = "erreur";

        etat.derniere_erreur = error.message;

        etat.erreurs_consecutives++;

        etat.total_erreurs++;

        console.error(
            `[Modbus] ${variable.nom} :`,
            error.message
        );


        // Suspension automatique après plusieurs échecs

        if (
            etat.erreurs_consecutives >=
            SEUIL_ERREURS_CONSECUTIVES
        ) {

            if (!etat.acquisition_suspendue) {

                etat.acquisition_suspendue = true;

                console.warn(
                    `[Acquisition] ${variable.nom} : ` +
                    `acquisition suspendue après ` +
                    `${etat.erreurs_consecutives} échecs consécutifs.`
                );

                console.warn(
                    `[Acquisition] ${variable.nom} : ` +
                    `nouvelles tentatives espacées d'au moins ` +
                    `${INTERVALLE_RECONNEXION / 1000} secondes.`
                );
            }
        }


        // Aucune mesure n'est enregistrée
        // en cas d'échec de communication

        return;
    }


    /* Enregistrement dans MariaDB */

    try {

        if (tache.arretee) {
            return;
        }


        // Enregistrement uniquement après
        // une lecture Modbus réussie

        await pool.query(
            `INSERT INTO mesures (variable_id, valeur)
             VALUES (?, ?)`,
            [variable.id, valeur]
        );

        if (tache.arretee) {
            return;
        }

        etat.erreur_stockage = null;

        console.log(
            `[Acquisition] ${variable.nom} : ` +
            `${valeur} ${variable.unite || ""}`
        );

    } catch (error) {

        if (tache.arretee) {
            return;
        }


        // Une erreur SQL ne signifie pas
        // que l'automate est déconnecté

        etat.erreur_stockage = error.message;

        console.error(
            `[Stockage] ${variable.nom} :`,
            error.message
        );
    }
}


/* ==============================
   Démarrage d'une tâche
   ============================== */

function demarrerTache(variable) {

    const etat = initialiserEtatCommunication(variable);

    const tache = {
        configuration: variable,
        timer: null,
        arretee: false,
        etat
    };

    taches.set(variable.id, tache);


    async function executer() {

        if (tache.arretee) {
            return;
        }

        const debut = Date.now();

        await enregistrerMesure(variable, tache);

        if (tache.arretee) {
            return;
        }

        const duree = Date.now() - debut;

        let delai;

        if (etat.acquisition_suspendue) {

            // Attendre avant une nouvelle tentative.
            // Ne jamais réessayer plus rapidement que
            // la fréquence configurée par l'utilisateur.

            delai = Math.max(
                INTERVALLE_RECONNEXION,
                variable.frequence * 1000
            );

        } else {

            // Acquisition normale : prise en compte
            // du temps nécessaire à la lecture

            delai = Math.max(
                0,
                variable.frequence * 1000 - duree
            );
        }


        // Date prévue de la prochaine tentative

        etat.prochaine_tentative =
            new Date(Date.now() + delai).toISOString();

        tache.timer = setTimeout(executer, delai);
    }


    console.log(
        `[Acquisition] Tâche démarrée : ` +
        `${variable.nom} (${variable.frequence} s)`
    );


    // Première acquisition immédiate

    executer();
}


/* ==============================
   Arrêt d'une tâche
   ============================== */

function arreterTache(id) {

    const tache = taches.get(id);

    if (!tache) {
        return;
    }

    tache.arretee = true;

    clearTimeout(tache.timer);

    tache.etat.statut = "inactif";

    tache.etat.erreurs_consecutives = 0;

    tache.etat.acquisition_suspendue = false;

    tache.etat.prochaine_tentative = null;

    taches.delete(id);


    // La connexion TCP n'est pas fermée ici,
    // car elle peut être utilisée par d'autres variables.

    console.log(
        `[Acquisition] Tâche arrêtée : ` +
        tache.configuration.nom
    );
}


/* ==============================
   Comparaison des configurations
   ============================== */

function configurationModifiee(ancienne, nouvelle) {

    // Détection des modifications de configuration,
    // du changement d'automate, des paramètres réseau
    // et des paramètres de conversion

    const champs = [
        "automate_id",
        "nom",
        "adresse_ip",
        "port",
        "unit_id",
        "type_registre",
        "adresse_registre",
        "frequence",
        "unite",
        "facteur_echelle",
        "decalage"
    ];

    return champs.some(
        champ => ancienne[champ] !== nouvelle[champ]
    );
}


/* ==============================
   Synchronisation des variables
   ============================== */

async function synchroniserVariables() {

    if (synchronisationEnCours) {
        return;
    }

    synchronisationEnCours = true;

    try {

        // Récupération des variables configurées
        // avec les paramètres réseau de leur automate.
        //
        // L'adresse IP et le port sont désormais
        // récupérés directement depuis automates.

        const variables = await pool.query(`
            SELECT
                v.id,
                v.automate_id,
                v.nom,
                a.nom AS automate_nom,
                a.adresse_ip,
                a.port,
                v.unit_id,
                v.type_registre,
                v.adresse_registre,
                v.frequence,
                v.unite,
                v.facteur_echelle,
                v.decalage,
                v.active,
                v.created_at

            FROM variables v

            INNER JOIN automates a
                ON v.automate_id = a.id
        `);

        const variablesActives = variables.filter(
            variable => Boolean(variable.active)
        );

        const idsActifs = new Set(
            variablesActives.map(variable => variable.id)
        );

        const idsExistants = new Set(
            variables.map(variable => variable.id)
        );


        // Arrêter les tâches supprimées ou désactivées

        for (const id of taches.keys()) {

            if (!idsActifs.has(id)) {
                arreterTache(id);
            }
        }


        // Supprimer les états des variables supprimées

        for (const id of etatsCommunication.keys()) {

            if (!idsExistants.has(id)) {
                etatsCommunication.delete(id);
            }
        }


        // Initialiser les variables inactives

        for (const variable of variables) {

            if (!variable.active) {

                let etat = etatsCommunication.get(
                    variable.id
                );

                if (!etat) {
                    etat = initialiserEtatCommunication(
                        variable
                    );
                }

                etat.statut = "inactif";

                etat.acquisition_suspendue = false;

                etat.prochaine_tentative = null;
            }
        }


        // Ajouter ou actualiser les tâches

        for (const variable of variablesActives) {

            const tache = taches.get(variable.id);

            if (!tache) {

                demarrerTache(variable);

            } else if (
                configurationModifiee(
                    tache.configuration,
                    variable
                )
            ) {

                // Redémarrer uniquement la tâche modifiée.
                // Une modification de l'adresse IP ou du
                // port de l'automate est également détectée.

                arreterTache(variable.id);

                demarrerTache(variable);
            }
        }


        /* ==============================
           Nettoyage des connexions TCP
           inutilisées
           ============================== */

        // Les variables suspendues restent actives
        // afin de permettre leur reconnexion automatique.
        //
        // Les connexions partagées restent ouvertes
        // tant qu'au moins une variable les utilise.

        await nettoyerConnexions(variablesActives);

    } catch (error) {

        console.error(
            "[Acquisition] Erreur de synchronisation :",
            error.message
        );

    } finally {

        synchronisationEnCours = false;
    }
}


/* ==============================
   Démarrage du service
   ============================== */

function demarrerAcquisition() {

    if (timerSynchronisation !== null) {
        return;
    }

    console.log("[Acquisition] Service démarré.");

    console.log(
        `[Acquisition] Seuil de suspension : ` +
        `${SEUIL_ERREURS_CONSECUTIVES} erreurs consécutives.`
    );

    console.log(
        `[Acquisition] Intervalle minimal de reconnexion : ` +
        `${INTERVALLE_RECONNEXION / 1000} secondes.`
    );

    synchroniserVariables();

    timerSynchronisation = setInterval(
        synchroniserVariables,
        INTERVALLE_SYNCHRONISATION
    );
}


module.exports = {
    demarrerAcquisition,
    obtenirEtatCommunication
};
