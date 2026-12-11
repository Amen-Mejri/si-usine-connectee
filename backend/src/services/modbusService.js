
const ModbusRTU = require("modbus-serial");

/* ==============================
   Gestion des connexions Modbus
   ============================== */

// Liste des connexions TCP persistantes
const connexions = new Map();

// Délai maximal de réponse Modbus
const TIMEOUT_MODBUS = 3000;


/* ==============================
   Identification d'une connexion
   ============================== */

function obtenirCleConnexion(variable) {

    return JSON.stringify([
        variable.adresse_ip,
        Number(variable.port)
    ]);
}


/* ==============================
   Création d'une connexion
   ============================== */

function creerConnexion(variable) {

    const connexion = {
        adresse_ip: variable.adresse_ip,
        port: Number(variable.port),
        client: null,
        erreur: null,
        fileAttente: Promise.resolve()
    };

    return connexion;
}


/* ==============================
   Récupération d'une connexion
   ============================== */

function obtenirConnexion(variable) {

    const cle = obtenirCleConnexion(variable);

    if (!connexions.has(cle)) {

        connexions.set(
            cle,
            creerConnexion(variable)
        );
    }

    return connexions.get(cle);
}


/* ==============================
   Gestion de la file d'attente
   ============================== */

function ajouterRequete(connexion, operation) {

    // Exécution séquentielle des requêtes
    // destinées au même automate

    const requete = connexion.fileAttente.then(
        () => operation()
    );

    // Une erreur ne doit pas bloquer
    // les prochaines requêtes

    connexion.fileAttente = requete.catch(() => {});

    return requete;
}


/* ==============================
   Fermeture sécurisée du client
   ============================== */

async function fermerConnexion(connexion) {

    const client = connexion.client;

    connexion.client = null;
    connexion.erreur = null;

    if (!client) {
        return;
    }

    try {

        // Limiter le temps d'attente de fermeture

        await new Promise((resolve) => {

            let terminee = false;

            const terminer = () => {

                if (terminee) {
                    return;
                }

                terminee = true;

                clearTimeout(timer);

                resolve();
            };

            const timer = setTimeout(() => {

                console.warn(
                    "[Modbus] Délai de fermeture dépassé."
                );

                terminer();

            }, TIMEOUT_MODBUS);

            try {

                client.close((error) => {

                    if (error) {

                        console.warn(
                            "[Modbus] Erreur de fermeture :",
                            error.message
                        );
                    }

                    terminer();
                });

            } catch (error) {

                console.warn(
                    "[Modbus] Erreur de fermeture :",
                    error.message
                );

                terminer();
            }
        });

    } catch (error) {

        console.warn(
            "[Modbus] Erreur de fermeture :",
            error.message
        );
    }
}


/* ==============================
   Ouverture ou réutilisation
   d'une connexion TCP
   ============================== */

async function connecterAutomate(connexion) {

    // Réutiliser la connexion existante
    // si elle est toujours opérationnelle

    if (
        connexion.client &&
        connexion.client.isOpen &&
        !connexion.erreur
    ) {

        return connexion.client;
    }

    // Fermer une ancienne connexion défaillante

    if (connexion.client) {

        await fermerConnexion(connexion);
    }

    const client = new ModbusRTU();

    connexion.client = client;
    connexion.erreur = null;

    // Configuration du délai de réponse

    client.setTimeout(TIMEOUT_MODBUS);

    // Gestion des erreurs asynchrones

    client.on("error", (error) => {

        // Ignorer les événements provenant
        // d'une ancienne connexion remplacée

        if (connexion.client !== client) {
            return;
        }

        connexion.erreur = error;

        console.warn(
            `[Modbus] ${connexion.adresse_ip}:` +
            `${connexion.port} :`,
            error.message
        );
    });

    try {

        console.log(
            `[Modbus] Connexion à l'automate ` +
            `${connexion.adresse_ip}:${connexion.port}`
        );

        await client.connectTCP(
            connexion.adresse_ip,
            {
                port: connexion.port
            }
        );

        if (connexion.erreur) {
            throw connexion.erreur;
        }

        console.log(
            `[Modbus] Automate connecté : ` +
            `${connexion.adresse_ip}:${connexion.port}`
        );

        return client;

    } catch (error) {

        await fermerConnexion(connexion);

        throw error;
    }
}


/* ==============================
   Conversion de la valeur brute
   en valeur physique
   ============================== */

function convertirValeur(valeurBrute, variable) {

    valeurBrute = Number(valeurBrute);

    if (!Number.isFinite(valeurBrute)) {

        throw new Error(
            "Valeur Modbus brute invalide."
        );
    }

    // Paramètres de conversion

    const facteurEchelle = Number(
        variable.facteur_echelle ?? 1
    );

    const decalage = Number(
        variable.decalage ?? 0
    );

    if (
        !Number.isFinite(facteurEchelle) ||
        !Number.isFinite(decalage)
    ) {

        throw new Error(
            "Paramètres de conversion invalides."
        );
    }

    // Valeur physique = Valeur brute × Facteur + Décalage

    const valeur =
        valeurBrute * facteurEchelle + decalage;

    if (!Number.isFinite(valeur)) {

        throw new Error(
            "Valeur Modbus convertie invalide."
        );
    }

    return valeur;
}


/* ==============================
   Lecture d'un registre Modbus
   ============================== */

async function lireRegistre(client, variable) {

    // Identification de l'automate
    // avant chaque requête

    client.setID(Number(variable.unit_id));

    const adresse = Number(
        variable.adresse_registre
    );

    let resultat;

    switch (variable.type_registre) {

        case "holding_register":

            resultat =
                await client.readHoldingRegisters(
                    adresse, 1
                );

            break;

        case "input_register":

            resultat =
                await client.readInputRegisters(
                    adresse, 1
                );

            break;

        case "coil":

            resultat =
                await client.readCoils(
                    adresse, 1
                );

            break;

        case "discrete_input":

            resultat =
                await client.readDiscreteInputs(
                    adresse, 1
                );

            break;

        default:

            throw new Error(
                "Type de registre Modbus non supporté."
            );
    }

    // Vérification de la réponse Modbus

    if (
        !resultat ||
        !Array.isArray(resultat.data) ||
        resultat.data.length === 0
    ) {

        throw new Error(
            "Réponse Modbus vide ou invalide."
        );
    }

    return resultat.data[0];
}


/* ==============================
   Lecture d'une variable Modbus
   ============================== */

async function lireVariable(variable) {

    const connexion = obtenirConnexion(variable);

    // Ajouter la lecture à la file d'attente
    // de l'automate concerné

    return ajouterRequete(connexion, async () => {

        let valeurBrute;

        try {

            // Ouverture ou réutilisation
            // de la connexion TCP

            const client =
                await connecterAutomate(connexion);

            // Lecture du registre

            valeurBrute = await lireRegistre(
                client,
                variable
            );

            // Vérification des erreurs asynchrones

            if (connexion.erreur) {

                throw connexion.erreur;
            }

        } catch (error) {

            // Fermer la connexion défaillante
            // pour permettre une reconnexion
            // lors de la prochaine acquisition

            await fermerConnexion(connexion);

            throw new Error(
                `Erreur Modbus (${variable.nom}) : ` +
                error.message
            );
        }

        // Conversion de la valeur brute
        // sans fermer la connexion TCP

        try {

            return convertirValeur(
                valeurBrute,
                variable
            );

        } catch (error) {

            throw new Error(
                `Erreur Modbus (${variable.nom}) : ` +
                error.message
            );
        }
    });
}


/* ==============================
   Nettoyage des connexions
   inutilisées
   ============================== */

async function nettoyerConnexions(variablesActives) {

    // Identifier les connexions nécessaires
    // aux variables actuellement actives

    const clesActives = new Set(
        variablesActives.map(
            variable => obtenirCleConnexion(variable)
        )
    );

    const fermetures = [];

    for (const [cle, connexion] of connexions) {

        if (!clesActives.has(cle)) {

            connexions.delete(cle);

            const fermeture = ajouterRequete(
                connexion,
                async () => {

                    await fermerConnexion(connexion);

                    console.log(
                        `[Modbus] Connexion inutilisée fermée : ` +
                        `${connexion.adresse_ip}:${connexion.port}`
                    );
                }
            );

            fermetures.push(fermeture);
        }
    }

    await Promise.allSettled(fermetures);
}


/* ==============================
   Fermeture de toutes
   les connexions Modbus
   ============================== */

async function fermerToutesConnexions() {

    const fermetures = [];

    for (const connexion of connexions.values()) {

        fermetures.push(
            ajouterRequete(
                connexion,
                () => fermerConnexion(connexion)
            )
        );
    }

    connexions.clear();

    await Promise.allSettled(fermetures);
}


/* ==============================
   Exportation des fonctions
   ============================== */

module.exports = {
    lireVariable,
    nettoyerConnexions,
    fermerToutesConnexions
};
