
const pool = require("../config/database");
const { lireVariable } = require("./modbusService");

// Liste des tâches d'acquisition actives
const taches = new Map();

// Intervalle de synchronisation des configurations
const INTERVALLE_SYNCHRONISATION = 2000;

let synchronisationEnCours = false;
let timerSynchronisation = null;


/* ==============================
   Acquisition d'une mesure
   ============================== */

async function enregistrerMesure(variable, tache) {

    try {

        // Lecture de la valeur Modbus
        const valeur = await lireVariable(variable);

        // Vérifier que la tâche est toujours active
        if (tache.arretee) {
            return;
        }

        // Enregistrement dans MariaDB
        await pool.query(
            `INSERT INTO mesures (variable_id, valeur)
             VALUES (?, ?)`,
            [variable.id, valeur]
        );

        console.log(
            `[Acquisition] ${variable.nom} : ` +
            `${valeur} ${variable.unite || ""}`
        );

    } catch (error) {

        if (!tache.arretee) {
            console.error(
                `[Acquisition] ${variable.nom} :`,
                error.message
            );
        }
    }
}


/* ==============================
   Démarrage d'une tâche
   ============================== */

function demarrerTache(variable) {

    const tache = {
        configuration: variable,
        timer: null,
        arretee: false
    };

    taches.set(variable.id, tache);

    async function executer() {

        if (tache.arretee) {
            return;
        }

        const debut = Date.now();

        await enregistrerMesure(variable, tache);

        if (!tache.arretee) {

            const duree = Date.now() - debut;

            const delai = Math.max(
                0,
                variable.frequence * 1000 - duree
            );

            tache.timer = setTimeout(executer, delai);
        }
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

    taches.delete(id);

    console.log(
        `[Acquisition] Tâche arrêtée : ` +
        tache.configuration.nom
    );
}


/* ==============================
   Comparaison des configurations
   ============================== */

function configurationModifiee(ancienne, nouvelle) {

    const champs = [
        "nom",
        "adresse_ip",
        "port",
        "unit_id",
        "type_registre",
        "adresse_registre",
        "frequence",
        "unite"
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

        // Récupération des variables actives
        const variables = await pool.query(
            `SELECT *
             FROM variables
             WHERE active = TRUE`
        );

        const idsActifs = new Set(
            variables.map(variable => variable.id)
        );

        // Arrêter les tâches supprimées ou désactivées
        for (const id of taches.keys()) {

            if (!idsActifs.has(id)) {
                arreterTache(id);
            }
        }

        // Ajouter ou actualiser les tâches
        for (const variable of variables) {

            const tache = taches.get(variable.id);

            if (!tache) {

                demarrerTache(variable);

            } else if (
                configurationModifiee(
                    tache.configuration,
                    variable
                )
            ) {

                arreterTache(variable.id);

                demarrerTache(variable);
            }
        }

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

    synchroniserVariables();

    timerSynchronisation = setInterval(
        synchroniserVariables,
        INTERVALLE_SYNCHRONISATION
    );
}


module.exports = {
    demarrerAcquisition
};
