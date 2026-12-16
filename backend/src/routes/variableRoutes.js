const express = require("express");
const pool = require("../config/database");

const {
    verifierAuthentification,
    verifierAdmin
} = require("../middleware/authMiddleware");

const router = express.Router();


/* =========================================
   Authentification et droits d'accès
   ========================================= */

router.use(verifierAuthentification);


/* =========================================
   Validation des données
   ========================================= */

function validerVariable(data) {

    const typesRegistres = [
        "holding_register",
        "input_register",
        "coil",
        "discrete_input"
    ];

    if (
        !data ||
        typeof data !== "object" ||
        Array.isArray(data)
    ) {
        return "Données invalides.";
    }


    // Validation du nom

    if (
        typeof data.nom !== "string" ||
        !data.nom.trim() ||
        data.nom.trim().length > 100
    ) {
        return "Le nom de la variable est invalide.";
    }


    // Validation de l'automate associé

    if (
        !Number.isSafeInteger(data.automate_id) ||
        data.automate_id <= 0 ||
        data.automate_id > 2147483647
    ) {
        return "Veuillez sélectionner un automate valide.";
    }


    // Validation du Unit ID

    if (
        !Number.isInteger(data.unit_id) ||
        data.unit_id < 0 ||
        data.unit_id > 255
    ) {
        return "Le Unit ID est invalide.";
    }


    // Validation du type de registre

    if (!typesRegistres.includes(data.type_registre)) {
        return "Le type de registre est invalide.";
    }


    // Validation de l'adresse du registre

    if (
        !Number.isInteger(data.adresse_registre) ||
        data.adresse_registre < 0 ||
        data.adresse_registre > 65535
    ) {
        return "L'adresse du registre est invalide.";
    }


    // Validation de la fréquence

    if (
        !Number.isInteger(data.frequence) ||
        data.frequence < 1 ||
        data.frequence > 86400
    ) {
        return "La fréquence d'acquisition est invalide.";
    }


    // Validation de l'unité de mesure

    if (
        data.unite !== undefined &&
        data.unite !== null &&
        (
            typeof data.unite !== "string" ||
            data.unite.trim().length > 20
        )
    ) {
        return "L'unité de mesure est invalide.";
    }


    // Validation du facteur d'échelle

    if (
        data.facteur_echelle !== undefined &&
        !Number.isFinite(data.facteur_echelle)
    ) {
        return "Le facteur d'échelle est invalide.";
    }


    // Validation du décalage

    if (
        data.decalage !== undefined &&
        !Number.isFinite(data.decalage)
    ) {
        return "Le décalage est invalide.";
    }


    // Validation de l'état

    if (typeof data.active !== "boolean") {
        return "L'état de la variable est invalide.";
    }

    return null;
}


/* =========================================
   Préparation des valeurs SQL
   ========================================= */

function preparerValeurs(data, automate) {

    // L'adresse IP et le port sont stockés
    // exclusivement dans la table automates.

    return [
        automate.id,
        data.nom.trim(),
        data.unit_id,
        data.type_registre,
        data.adresse_registre,
        data.frequence,
        data.unite?.trim() || null,
        data.facteur_echelle ?? 1,
        data.decalage ?? 0,
        data.active
    ];
}


/* =========================================
   Validation de l'identifiant
   ========================================= */

function validerId(req, res, next) {

    const id = Number(req.params.id);

    if (
        !/^\d+$/.test(req.params.id) ||
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        id > 2147483647
    ) {
        return res.status(400).json({
            message: "Identifiant de variable invalide."
        });
    }

    req.variableId = id;

    next();
}


/* =========================================
   Requête commune de récupération
   ========================================= */

// Les informations réseau sont récupérées
// directement depuis l'automate associé.
//
// Chaque variable appartient obligatoirement
// à un automate grâce à la clé étrangère automate_id.

const requeteVariables = `
    SELECT
        v.id,
        v.automate_id,
        v.nom,

        a.nom AS automate_nom,
        a.adresse_ip AS adresse_ip,
        a.port AS port,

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
`;


/* =========================================
   Formatage des variables
   ========================================= */

function formaterVariable(variable) {

    return {
        ...variable,

        active: Boolean(variable.active)
    };
}


/* =========================================
   Récupération d'une variable
   ========================================= */

async function obtenirVariable(id, connexion = pool) {

    const variables = await connexion.query(

        `${requeteVariables}
         WHERE v.id = ?`,

        [id]
    );

    if (variables.length === 0) {
        return null;
    }

    return formaterVariable(variables[0]);
}


/* =========================================
   Récupération et verrouillage d'un automate
   ========================================= */

async function obtenirAutomate(id, connexion) {

    const automates = await connexion.query(

        `SELECT
            id,
            nom,
            adresse_ip,
            port
         FROM automates
         WHERE id = ?
         FOR UPDATE`,

        [id]
    );

    if (automates.length === 0) {
        return null;
    }

    return automates[0];
}


/* =========================================
   Annulation sécurisée d'une transaction
   ========================================= */

async function annulerTransaction(connexion) {

    if (!connexion) {
        return;
    }

    try {

        await connexion.rollback();

    } catch (error) {

        console.error(
            "Erreur rollback variable :",
            error.message
        );
    }
}


/* =========================================
   GET : récupérer toutes les variables
   ========================================= */

router.get("/", async (req, res, next) => {

    try {

        const variables = await pool.query(

            `${requeteVariables}
             ORDER BY v.id ASC`
        );

        res.json(
            variables.map(formaterVariable)
        );

    } catch (error) {

        next(error);
    }
});


/* =========================================
   GET : récupérer une variable
   ========================================= */

router.get(
    "/:id",
    validerId,
    async (req, res, next) => {

        try {

            const variable = await obtenirVariable(
                req.variableId
            );

            if (!variable) {

                return res.status(404).json({
                    message: "Variable introuvable."
                });
            }

            res.json(variable);

        } catch (error) {

            next(error);
        }
    }
);


/* =========================================
   POST : ajouter une variable
   ========================================= */

router.post(
    "/",
    verifierAdmin,
    async (req, res, next) => {

        let connexion;

        try {

            const erreur = validerVariable(req.body);

            if (erreur) {

                return res.status(400).json({
                    message: erreur
                });
            }


            // Démarrage de la transaction

            connexion = await pool.getConnection();

            await connexion.beginTransaction();


            // Vérification de l'automate associé

            const automate = await obtenirAutomate(
                req.body.automate_id,
                connexion
            );

            if (!automate) {

                await connexion.rollback();

                return res.status(404).json({
                    message: "Automate introuvable."
                });
            }


            // Enregistrement de la variable
            //
            // Les paramètres réseau ne sont pas
            // dupliqués dans la table variables.

            const result = await connexion.query(

                `INSERT INTO variables (
                    automate_id,
                    nom,
                    unit_id,
                    type_registre,
                    adresse_registre,
                    frequence,
                    unite,
                    facteur_echelle,
                    decalage,
                    active
                )
                 VALUES (
                    ?, ?, ?, ?, ?,
                    ?, ?, ?, ?, ?
                 )`,

                preparerValeurs(
                    req.body,
                    automate
                )
            );

            const id = Number(result.insertId);


            // Récupération de la variable créée

            const variable = await obtenirVariable(
                id,
                connexion
            );

            await connexion.commit();

            res.status(201).json({

                message: "Variable ajoutée avec succès.",

                variable
            });

        } catch (error) {

            await annulerTransaction(connexion);

            next(error);

        } finally {

            if (connexion) {
                connexion.release();
            }
        }
    }
);


/* =========================================
   PUT : modifier une variable
   ========================================= */

router.put(
    "/:id",
    verifierAdmin,
    validerId,
    async (req, res, next) => {

        let connexion;

        try {

            const erreur = validerVariable(req.body);

            if (erreur) {

                return res.status(400).json({
                    message: erreur
                });
            }


            // Démarrage de la transaction

            connexion = await pool.getConnection();

            await connexion.beginTransaction();


            // Vérification de l'automate associé

            const automate = await obtenirAutomate(
                req.body.automate_id,
                connexion
            );

            if (!automate) {

                await connexion.rollback();

                return res.status(404).json({
                    message: "Automate introuvable."
                });
            }


            // Récupération de la variable existante

            const variablesExistantes =
                await connexion.query(

                    `SELECT
                        id,
                        facteur_echelle,
                        decalage
                     FROM variables
                     WHERE id = ?
                     FOR UPDATE`,

                    [req.variableId]
                );

            if (variablesExistantes.length === 0) {

                await connexion.rollback();

                return res.status(404).json({
                    message: "Variable introuvable."
                });
            }

            const ancienneVariable =
                variablesExistantes[0];


            // Conservation des paramètres de conversion
            // lorsqu'ils ne sont pas transmis

            const donnees = {

                ...req.body,

                facteur_echelle:
                    req.body.facteur_echelle ??
                    ancienneVariable.facteur_echelle,

                decalage:
                    req.body.decalage ??
                    ancienneVariable.decalage
            };


            // Modification de la variable
            //
            // Un changement d'automate est réalisé
            // uniquement via la clé étrangère automate_id.

            await connexion.query(

                `UPDATE variables
                 SET automate_id = ?,
                     nom = ?,
                     unit_id = ?,
                     type_registre = ?,
                     adresse_registre = ?,
                     frequence = ?,
                     unite = ?,
                     facteur_echelle = ?,
                     decalage = ?,
                     active = ?
                 WHERE id = ?`,

                [
                    ...preparerValeurs(
                        donnees,
                        automate
                    ),

                    req.variableId
                ]
            );


            // Récupération de la variable modifiée

            const variable = await obtenirVariable(
                req.variableId,
                connexion
            );

            await connexion.commit();

            res.json({

                message: "Variable modifiée avec succès.",

                variable
            });

        } catch (error) {

            await annulerTransaction(connexion);

            next(error);

        } finally {

            if (connexion) {
                connexion.release();
            }
        }
    }
);


/* =========================================
   DELETE : supprimer une variable
   ========================================= */

router.delete(
    "/:id",
    verifierAdmin,
    validerId,
    async (req, res, next) => {

        try {

            const result = await pool.query(

                `DELETE FROM variables
                 WHERE id = ?`,

                [req.variableId]
            );

            if (result.affectedRows === 0) {

                return res.status(404).json({
                    message: "Variable introuvable."
                });
            }

            res.json({
                message: "Variable supprimée avec succès."
            });

        } catch (error) {


            // Protection des mesures historiques

            if (error.errno === 1451) {

                return res.status(409).json({

                    message:
                        "Cette variable possède des mesures " +
                        "enregistrées. Veuillez la désactiver " +
                        "au lieu de la supprimer."
                });
            }

            next(error);
        }
    }
);


module.exports = router;