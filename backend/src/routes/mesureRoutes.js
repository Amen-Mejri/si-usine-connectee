
const express = require("express");
const pool = require("../config/database");

const {
    obtenirEtatCommunication
} = require("../services/acquisitionService");

const {
    verifierAuthentification
} = require("../middleware/authMiddleware");

const router = express.Router();


/* ==============================
   Vérification de l'authentification
   ============================== */

// Toutes les routes de mesures nécessitent
// une session valide et un compte actif.

router.use(verifierAuthentification);


/* ==============================
   Fonctions utilitaires
   ============================== */

// Vérification de l'identifiant d'une variable

function identifiantValide(id) {

    return (
        Number.isInteger(id) &&
        id >= 1 &&
        id <= 2147483647
    );
}


// Conversion d'une date locale au format SQL

function convertirDateSQL(date) {

    if (typeof date !== "string") {
        return null;
    }

    const format =
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;

    if (!format.test(date)) {
        return null;
    }

    const dateNormalisee =
        date.length === 16 ? date + ":00" : date;

    const objetDate = new Date(
        dateNormalisee + "Z"
    );

    if (!Number.isFinite(objetDate.getTime())) {
        return null;
    }


    // Vérification des dates inexistantes

    if (
        objetDate.toISOString().slice(0, 19) !==
        dateNormalisee
    ) {
        return null;
    }

    return dateNormalisee.replace("T", " ");
}


// Validation de la période sélectionnée

function validerPeriode(debut, fin) {

    const dateDebut = convertirDateSQL(debut);

    const dateFin = convertirDateSQL(fin);

    if (!dateDebut || !dateFin) {

        return {
            erreur: "Les dates de début et de fin sont invalides."
        };
    }

    if (dateDebut >= dateFin) {

        return {
            erreur: "La date de fin doit être postérieure à la date de début."
        };
    }

    return {
        dateDebut,
        dateFin
    };
}


// Récupération des informations d'une variable
// et de son automate associé

async function obtenirVariable(id) {

    const variables = await pool.query(

        `SELECT
            v.id,
            v.nom,
            v.automate_id,
            a.nom AS automate_nom,
            v.unite,
            v.frequence,
            v.active

         FROM variables v

         LEFT JOIN automates a
            ON v.automate_id = a.id

         WHERE v.id = ?`,

        [id]
    );

    if (variables.length === 0) {
        return null;
    }

    return {
        ...variables[0],
        active: Boolean(variables[0].active)
    };
}


// Protection et formatage des cellules CSV

function formaterCelluleCSV(valeur) {

    let texte = String(valeur ?? "");


    // Protection contre les formules malveillantes
    // lors de l'ouverture du fichier dans Excel

    if (
        typeof valeur === "string" &&
        /^[\s]*[=+\-@]/.test(texte)
    ) {
        texte = "'" + texte;
    }


    // Échappement des guillemets

    return '"' + texte.replace(/"/g, '""') + '"';
}


/* ==============================
   Dernière mesure de chaque variable
   ============================== */

router.get("/latest", async (req, res, next) => {

    try {

        const mesures = await pool.query(`
            SELECT
                v.id AS variable_id,
                v.nom,
                v.automate_id,
                a.nom AS automate_nom,
                v.unite,
                v.frequence,
                v.active,
                m.valeur,
                m.horodatage

            FROM variables v

            LEFT JOIN automates a
                ON v.automate_id = a.id

            LEFT JOIN mesures m
                ON m.id = (
                    SELECT m2.id
                    FROM mesures m2
                    WHERE m2.variable_id = v.id
                    ORDER BY m2.horodatage DESC, m2.id DESC
                    LIMIT 1
                )

            ORDER BY v.id
        `);

        res.json(mesures.map(mesure => {

            const active = Boolean(mesure.active);

            const etat = obtenirEtatCommunication(
                mesure.variable_id
            );

            return {
                ...mesure,
                active,

                statut_communication: !active
                    ? "inactif"
                    : etat?.statut === "inactif"
                        ? "en_attente"
                        : etat?.statut ?? "en_attente",

                acquisition_suspendue:
                    active && Boolean(
                        etat?.acquisition_suspendue
                    ),

                prochaine_tentative:
                    active
                        ? etat?.prochaine_tentative ?? null
                        : null
            };
        }));

    } catch (error) {

        next(error);
    }
});


/* ==============================
   Statistiques du tableau de bord
   ============================== */

router.get("/statistiques", async (req, res, next) => {

    try {

        // Statistiques des variables

        const variables = await pool.query(`
            SELECT
                COUNT(*) AS total_variables,

                COUNT(
                    CASE WHEN active = TRUE THEN 1 END
                ) AS variables_actives

            FROM variables
        `);


        // Nombre réel d'automates configurés.
        //
        // Un automate est comptabilisé une seule fois,
        // indépendamment du nombre de variables
        // et des Unit ID utilisés.

        const automates = await pool.query(`
            SELECT COUNT(*) AS total_automates
            FROM automates
        `);


        // Automates possédant au moins
        // une variable active

        const automatesSupervises = await pool.query(`
            SELECT
                COUNT(DISTINCT automate_id)
                    AS automates_supervises

            FROM variables

            WHERE active = TRUE
              AND automate_id IS NOT NULL
        `);


        // Nombre total de mesures enregistrées

        const mesures = await pool.query(`
            SELECT COUNT(*) AS total_mesures
            FROM mesures
        `);


        // Récupération des variables actives

        const variablesActives = await pool.query(`
            SELECT id
            FROM variables
            WHERE active = TRUE
        `);


        let totalErreurs = 0;
        let variablesConnectees = 0;
        let variablesEnAttente = 0;
        let variablesSuspendues = 0;


        // Analyse des états de communication

        for (const variable of variablesActives) {

            const etat = obtenirEtatCommunication(
                variable.id
            );

            if (etat?.statut === "erreur") {

                totalErreurs++;

            } else if (etat?.statut === "connecte") {

                variablesConnectees++;

            } else {

                variablesEnAttente++;
            }

            if (etat?.acquisition_suspendue) {

                variablesSuspendues++;
            }
        }


        // Construction de la réponse

        res.json({

            total_variables: Number(
                variables[0].total_variables
            ),

            total_automates: Number(
                automates[0].total_automates
            ),

            automates_supervises: Number(
                automatesSupervises[0].automates_supervises
            ),

            variables_actives: Number(
                variables[0].variables_actives
            ),

            total_mesures: Number(
                mesures[0].total_mesures
            ),

            total_erreurs: totalErreurs,

            variables_connectees: variablesConnectees,

            variables_en_attente: variablesEnAttente,

            variables_suspendues: variablesSuspendues
        });

    } catch (error) {

        next(error);
    }
});


/* ==============================
   État des communications Modbus
   ============================== */

router.get("/communications", async (req, res, next) => {

    try {

        // Récupération des variables avec
        // les informations de leur automate

        const variables = await pool.query(`
            SELECT
                v.id,
                v.nom,
                v.automate_id,
                a.nom AS automate_nom,
                a.adresse_ip,
                a.port,
                v.unit_id,
                v.type_registre,
                v.adresse_registre,
                v.frequence,
                v.unite,
                v.active

            FROM variables v

            LEFT JOIN automates a
                ON v.automate_id = a.id

            ORDER BY v.id
        `);

        const communications = variables.map(variable => {

            const active = Boolean(variable.active);

            const etat = obtenirEtatCommunication(
                variable.id
            );

            let statut = "en_attente";

            if (!active) {

                statut = "inactif";

            } else if (
                etat &&
                etat.statut !== "inactif"
            ) {

                statut = etat.statut;
            }

            return {

                variable_id: variable.id,

                nom: variable.nom,

                automate_id: variable.automate_id,

                automate_nom: variable.automate_nom,

                adresse_ip: variable.adresse_ip,

                port: variable.port,

                unit_id: variable.unit_id,

                type_registre: variable.type_registre,

                adresse_registre: variable.adresse_registre,

                frequence: variable.frequence,

                unite: variable.unite,

                active,

                statut,

                derniere_tentative:
                    etat?.derniere_tentative ?? null,

                derniere_reussite:
                    etat?.derniere_reussite ?? null,

                derniere_erreur:
                    etat?.derniere_erreur ?? null,

                erreurs_consecutives:
                    etat?.erreurs_consecutives ?? 0,

                total_erreurs:
                    etat?.total_erreurs ?? 0,

                erreur_stockage:
                    etat?.erreur_stockage ?? null,

                acquisition_suspendue:
                    active && Boolean(
                        etat?.acquisition_suspendue
                    ),

                prochaine_tentative:
                    active
                        ? etat?.prochaine_tentative ?? null
                        : null
            };
        });

        res.json(communications);

    } catch (error) {

        next(error);
    }
});


/* ==============================
   Historique des mesures
   ============================== */

router.get("/historique/:id", async (req, res, next) => {

    try {

        const id = Number(req.params.id);

        const page = Number(req.query.page ?? 1);

        const limite = Number(req.query.limit ?? 50);


        /* Validation des paramètres */

        if (!identifiantValide(id)) {

            return res.status(400).json({
                message: "Identifiant invalide."
            });
        }

        if (
            !Number.isSafeInteger(page) ||
            page < 1 ||
            page > 1000000
        ) {

            return res.status(400).json({
                message: "Numéro de page invalide."
            });
        }

        if (
            !Number.isInteger(limite) ||
            limite < 1 ||
            limite > 500
        ) {

            return res.status(400).json({
                message: "Limite invalide (1 à 500)."
            });
        }

        const periode = validerPeriode(
            req.query.debut,
            req.query.fin
        );

        if (periode.erreur) {

            return res.status(400).json({
                message: periode.erreur
            });
        }

        const { dateDebut, dateFin } = periode;


        /* Vérification de la variable */

        const variable = await obtenirVariable(id);

        if (!variable) {

            return res.status(404).json({
                message: "Variable introuvable."
            });
        }


        /* Statistiques de la période complète */

        const resultatStatistiques = await pool.query(

            `SELECT
                COUNT(*) AS total_mesures,
                MIN(valeur) AS minimum,
                AVG(valeur) AS moyenne,
                MAX(valeur) AS maximum,
                MIN(horodatage) AS premiere_mesure,
                MAX(horodatage) AS derniere_mesure

             FROM mesures

             WHERE variable_id = ?
               AND horodatage >= ?
               AND horodatage < ?`,

            [id, dateDebut, dateFin]
        );

        const statistiques = resultatStatistiques[0];

        const totalMesures = Number(
            statistiques.total_mesures
        );

        const totalPages = Math.ceil(
            totalMesures / limite
        );

        const decalage = (page - 1) * limite;


        /* Récupération des mesures paginées */

        const mesures = await pool.query(

            `SELECT valeur, horodatage

             FROM mesures

             WHERE variable_id = ?
               AND horodatage >= ?
               AND horodatage < ?

             ORDER BY horodatage DESC, id DESC

             LIMIT ? OFFSET ?`,

            [
                id,
                dateDebut,
                dateFin,
                limite,
                decalage
            ]
        );


        /* Données destinées au graphique */

        // Limiter le nombre de points affichés
        // afin de préserver les performances.

        const LIMITE_GRAPHIQUE = 2000;

        let graphique = [];

        let graphiqueAgrege = false;

        if (
            totalMesures > 0 &&
            totalMesures <= LIMITE_GRAPHIQUE
        ) {

            // Toutes les mesures sont affichées
            // lorsque leur nombre est raisonnable.

            graphique = await pool.query(

                `SELECT valeur, horodatage

                 FROM mesures

                 WHERE variable_id = ?
                   AND horodatage >= ?
                   AND horodatage < ?

                 ORDER BY horodatage ASC, id ASC

                 LIMIT ?`,

                [
                    id,
                    dateDebut,
                    dateFin,
                    LIMITE_GRAPHIQUE
                ]
            );

        } else if (totalMesures > LIMITE_GRAPHIQUE) {

            // Regroupement temporel des mesures
            // pour les périodes de longue durée.

            graphiqueAgrege = true;

            const dureeSecondes = (
                new Date(
                    dateFin.replace(" ", "T") + "Z"
                ).getTime() -
                new Date(
                    dateDebut.replace(" ", "T") + "Z"
                ).getTime()
            ) / 1000;

            const intervalle = Math.max(
                1,
                Math.ceil(
                    dureeSecondes /
                    (LIMITE_GRAPHIQUE - 1)
                )
            );

            graphique = await pool.query(

                `SELECT
                    MIN(horodatage) AS horodatage,
                    AVG(valeur) AS valeur,
                    MIN(valeur) AS minimum,
                    MAX(valeur) AS maximum,
                    COUNT(*) AS nombre_mesures

                 FROM mesures

                 WHERE variable_id = ?
                   AND horodatage >= ?
                   AND horodatage < ?

                 GROUP BY FLOOR(
                    TIMESTAMPDIFF(
                        SECOND, ?, horodatage
                    ) / ?
                 )

                 ORDER BY horodatage ASC`,

                [
                    id,
                    dateDebut,
                    dateFin,
                    dateDebut,
                    intervalle
                ]
            );
        }


        /* Construction de la réponse */

        res.json({

            variable,

            periode: {

                debut: dateDebut,

                fin: dateFin
            },

            statistiques: {

                total_mesures: totalMesures,

                minimum:
                    statistiques.minimum === null
                        ? null
                        : Number(statistiques.minimum),

                moyenne:
                    statistiques.moyenne === null
                        ? null
                        : Number(statistiques.moyenne),

                maximum:
                    statistiques.maximum === null
                        ? null
                        : Number(statistiques.maximum),

                premiere_mesure:
                    statistiques.premiere_mesure,

                derniere_mesure:
                    statistiques.derniere_mesure
            },

            pagination: {

                page,

                limite,

                total_mesures: totalMesures,

                total_pages: totalPages
            },

            mesures,

            graphique: graphique.map(point => ({

                horodatage: point.horodatage,

                valeur: Number(point.valeur),

                minimum: Number(
                    point.minimum ?? point.valeur
                ),

                maximum: Number(
                    point.maximum ?? point.valeur
                ),

                nombre_mesures: Number(
                    point.nombre_mesures ?? 1
                )
            })),

            graphique_agrege: graphiqueAgrege
        });

    } catch (error) {

        next(error);
    }
});


/* ==============================
   Export des mesures au format CSV
   ============================== */

router.get("/export/:id", async (req, res, next) => {

    try {

        const id = Number(req.params.id);


        /* Validation des paramètres */

        if (!identifiantValide(id)) {

            return res.status(400).json({
                message: "Identifiant invalide."
            });
        }

        const periode = validerPeriode(
            req.query.debut,
            req.query.fin
        );

        if (periode.erreur) {

            return res.status(400).json({
                message: periode.erreur
            });
        }

        const { dateDebut, dateFin } = periode;


        /* Vérification de la variable */

        const variable = await obtenirVariable(id);

        if (!variable) {

            return res.status(404).json({
                message: "Variable introuvable."
            });
        }


        /* Vérification du volume à exporter */

        const LIMITE_EXPORT = 100000;

        const resultat = await pool.query(

            `SELECT COUNT(*) AS total

             FROM mesures

             WHERE variable_id = ?
               AND horodatage >= ?
               AND horodatage < ?`,

            [id, dateDebut, dateFin]
        );

        const total = Number(resultat[0].total);

        if (total > LIMITE_EXPORT) {

            return res.status(400).json({
                message:
                    "L'export dépasse 100 000 mesures. " +
                    "Veuillez sélectionner une période plus courte."
            });
        }


        /* Récupération des mesures */

        const mesures = await pool.query(

            `SELECT
                valeur,
                LEFT(
                    DATE_FORMAT(
                        horodatage,
                        '%Y-%m-%d %H:%i:%s.%f'
                    ),
                    23
                ) AS horodatage

             FROM mesures

             WHERE variable_id = ?
               AND horodatage >= ?
               AND horodatage < ?

             ORDER BY horodatage ASC, id ASC

             LIMIT ?`,

            [
                id,
                dateDebut,
                dateFin,
                LIMITE_EXPORT + 1
            ]
        );

        if (mesures.length > LIMITE_EXPORT) {

            return res.status(400).json({
                message:
                    "L'export dépasse 100 000 mesures. " +
                    "Veuillez sélectionner une période plus courte."
            });
        }


        /* Construction du fichier CSV */

        // Format CSV standard :
        // séparateur de colonnes : virgule
        // séparateur décimal : point

        const SEPARATEUR = ",";

        const lignes = [
            [
                "Variable",
                "Horodatage",
                "Valeur",
                "Unité"
            ].join(SEPARATEUR)
        ];

        for (const mesure of mesures) {

            // Conserver la précision de la valeur
            // enregistrée dans la base de données.

            const valeur = String(
                mesure.valeur
            );

            const ligne = [

                formaterCelluleCSV(
                    variable.nom
                ),

                formaterCelluleCSV(
                    mesure.horodatage
                ),

                valeur,

                formaterCelluleCSV(
                    variable.unite || ""
                )

            ].join(SEPARATEUR);

            lignes.push(ligne);
        }


        // BOM UTF-8 pour la reconnaissance
        // des accents et des unités dans Excel.

        const contenuCSV =
            "\uFEFF" + lignes.join("\r\n") + "\r\n";


        /* Nom du fichier */

        const nomVariable = variable.nom
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-zA-Z0-9_-]/g, "_")
            .slice(0, 80);

        const debutFichier =
            dateDebut.slice(0, 10);

        const finFichier =
            dateFin.slice(0, 10);

        const nomFichier =
            `${nomVariable}_${debutFichier}_${finFichier}.csv`;


        /* Envoi du fichier au navigateur */

        res.setHeader(
            "Content-Type",
            "text/csv; charset=utf-8"
        );

        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${nomFichier}"`
        );

        res.setHeader(
            "Cache-Control",
            "no-store"
        );

        res.send(contenuCSV);

    } catch (error) {

        next(error);
    }
});


/* ==============================
   Mesures récentes d'une variable
   ============================== */

router.get("/:id", async (req, res, next) => {

    try {

        const id = Number(req.params.id);

        const limite = Number(req.query.limit ?? 50);

        if (!identifiantValide(id)) {

            return res.status(400).json({
                message: "Identifiant invalide."
            });
        }

        if (
            !Number.isInteger(limite) ||
            limite < 1 ||
            limite > 1000
        ) {

            return res.status(400).json({
                message: "Limite invalide (1 à 1000)."
            });
        }

        const variable = await obtenirVariable(id);

        if (!variable) {

            return res.status(404).json({
                message: "Variable introuvable."
            });
        }

        const mesures = await pool.query(

            `SELECT valeur, horodatage

             FROM mesures

             WHERE variable_id = ?

             ORDER BY horodatage DESC, id DESC

             LIMIT ?`,

            [id, limite]
        );

        res.json({

            variable,

            mesures: mesures.reverse()
        });

    } catch (error) {

        next(error);
    }
});


module.exports = router;
