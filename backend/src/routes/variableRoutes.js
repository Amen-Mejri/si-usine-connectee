
const express = require("express");
const net = require("net");
const pool = require("../config/database");

const router = express.Router();

/* =========================================
   Authentification et droits d'accès
   ========================================= */

// Vérifier que l'utilisateur est connecté
async function verifierAuthentification(req, res, next) {
    try {
        if (!req.session.userId) {
            return res.status(401).json({
                message: "Non authentifié."
            });
        }

        const users = await pool.query(
            `SELECT id, username, role
             FROM utilisateurs
             WHERE id = ? AND enabled = TRUE`,
            [req.session.userId]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: "Session invalide."
            });
        }

        req.user = users[0];

        next();

    } catch (error) {
        next(error);
    }
}

// Vérifier les droits administrateur
function verifierAdmin(req, res, next) {
    if (req.user.role !== "admin") {
        return res.status(403).json({
            message: "Accès réservé aux administrateurs."
        });
    }

    next();
}

// Toutes les routes nécessitent une authentification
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

    if (!data || typeof data !== "object") {
        return "Données invalides.";
    }

    if (
        typeof data.nom !== "string" ||
        !data.nom.trim() ||
        data.nom.trim().length > 100
    ) {
        return "Le nom de la variable est invalide.";
    }

    if (
        typeof data.adresse_ip !== "string" ||
        net.isIP(data.adresse_ip.trim()) === 0
    ) {
        return "L'adresse IP est invalide.";
    }

    if (
        !Number.isInteger(data.port) ||
        data.port < 1 ||
        data.port > 65535
    ) {
        return "Le port Modbus est invalide.";
    }

    if (
        !Number.isInteger(data.unit_id) ||
        data.unit_id < 0 ||
        data.unit_id > 255
    ) {
        return "Le Unit ID est invalide.";
    }

    if (!typesRegistres.includes(data.type_registre)) {
        return "Le type de registre est invalide.";
    }

    if (
        !Number.isInteger(data.adresse_registre) ||
        data.adresse_registre < 0 ||
        data.adresse_registre > 65535
    ) {
        return "L'adresse du registre est invalide.";
    }

    if (
        !Number.isInteger(data.frequence) ||
        data.frequence < 1 ||
        data.frequence > 86400
    ) {
        return "La fréquence d'acquisition est invalide.";
    }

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

    if (typeof data.active !== "boolean") {
        return "L'état de la variable est invalide.";
    }

    return null;
}


// Préparer les valeurs pour les requêtes SQL
function preparerValeurs(data) {
    return [
        data.nom.trim(),
        data.adresse_ip.trim(),
        data.port,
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


// Vérifier l'identifiant de la variable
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
   GET : récupérer toutes les variables
   ========================================= */

router.get("/", async (req, res, next) => {

    try {
        const variables = await pool.query(
            `SELECT *
             FROM variables
             ORDER BY id ASC`
        );

        res.json(
            variables.map(variable => ({
                ...variable,
                active: Boolean(variable.active)
            }))
        );

    } catch (error) {
        next(error);
    }
});


/* =========================================
   GET : récupérer une variable
   ========================================= */

router.get("/:id", validerId, async (req, res, next) => {

    try {
        const variables = await pool.query(
            `SELECT *
             FROM variables
             WHERE id = ?`,
            [req.variableId]
        );

        if (variables.length === 0) {
            return res.status(404).json({
                message: "Variable introuvable."
            });
        }

        res.json({
            ...variables[0],
            active: Boolean(variables[0].active)
        });

    } catch (error) {
        next(error);
    }
});


/* =========================================
   POST : ajouter une variable
   ========================================= */

router.post("/", verifierAdmin, async (req, res, next) => {

    try {
        const erreur = validerVariable(req.body);

        if (erreur) {
            return res.status(400).json({
                message: erreur
            });
        }

        const result = await pool.query(
            `INSERT INTO variables (
                nom,
                adresse_ip,
                port,
                unit_id,
                type_registre,
                adresse_registre,
                frequence,
                unite,
                facteur_echelle,
                decalage,
                active
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            preparerValeurs(req.body)
        );

        const id = Number(result.insertId);

        const variables = await pool.query(
            "SELECT * FROM variables WHERE id = ?",
            [id]
        );

        res.status(201).json({
            message: "Variable ajoutée avec succès.",
            variable: {
                ...variables[0],
                active: Boolean(variables[0].active)
            }
        });

    } catch (error) {
        next(error);
    }
});


/* =========================================
   PUT : modifier une variable
   ========================================= */

router.put(
    "/:id",
    verifierAdmin,
    validerId,
    async (req, res, next) => {

        try {
            const erreur = validerVariable(req.body);

            if (erreur) {
                return res.status(400).json({
                    message: erreur
                });
            }

            // Conserver les paramètres de conversion
            // si le formulaire ne les transmet pas encore
            const variablesExistantes = await pool.query(
                `SELECT facteur_echelle, decalage
                 FROM variables
                 WHERE id = ?`,
                [req.variableId]
            );

            if (variablesExistantes.length === 0) {
                return res.status(404).json({
                    message: "Variable introuvable."
                });
            }

            const ancienneVariable = variablesExistantes[0];

            const donnees = {
                ...req.body,
                facteur_echelle:
                    req.body.facteur_echelle ??
                    ancienneVariable.facteur_echelle,

                decalage:
                    req.body.decalage ??
                    ancienneVariable.decalage
            };

            await pool.query(
                `UPDATE variables
                 SET nom = ?,
                     adresse_ip = ?,
                     port = ?,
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
                    ...preparerValeurs(donnees),
                    req.variableId
                ]
            );

            const variables = await pool.query(
                "SELECT * FROM variables WHERE id = ?",
                [req.variableId]
            );

            if (variables.length === 0) {
                return res.status(404).json({
                    message: "Variable introuvable."
                });
            }

            res.json({
                message: "Variable modifiée avec succès.",
                variable: {
                    ...variables[0],
                    active: Boolean(variables[0].active)
                }
            });

        } catch (error) {
            next(error);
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
                "DELETE FROM variables WHERE id = ?",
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

            // Protéger les mesures historiques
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
