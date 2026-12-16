
const express = require("express");
const net = require("net");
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

function validerAutomate(data) {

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
        return "Le nom de l'automate est invalide.";
    }

    // Validation de l'adresse IP

    if (
        typeof data.adresse_ip !== "string" ||
        net.isIP(data.adresse_ip.trim()) === 0
    ) {
        return "L'adresse IP est invalide.";
    }

    // Validation du port Modbus

    if (
        !Number.isInteger(data.port) ||
        data.port < 1 ||
        data.port > 65535
    ) {
        return "Le port Modbus est invalide.";
    }

    // Validation de la description

    if (
        data.description !== undefined &&
        data.description !== null &&
        (
            typeof data.description !== "string" ||
            data.description.trim().length > 255
        )
    ) {
        return "La description est invalide.";
    }

    return null;
}


/* =========================================
   Préparation des données
   ========================================= */

function preparerValeurs(data) {

    return [
        data.nom.trim(),
        data.adresse_ip.trim(),
        data.port,
        data.description?.trim() || null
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
            message: "Identifiant d'automate invalide."
        });
    }

    req.automateId = id;

    next();
}


/* =========================================
   Formatage des données
   ========================================= */

function formaterAutomate(automate) {

    return {
        ...automate,

        nombre_variables: Number(
            automate.nombre_variables
        ),

        variables_actives: Number(
            automate.variables_actives
        )
    };
}


/* =========================================
   Requête commune de récupération
   ========================================= */

const requeteAutomates = `
    SELECT
        a.id,
        a.nom,
        a.adresse_ip,
        a.port,
        a.description,
        a.created_at,

        (
            SELECT COUNT(*)
            FROM variables v
            WHERE v.automate_id = a.id
        ) AS nombre_variables,

        (
            SELECT COUNT(*)
            FROM variables v
            WHERE v.automate_id = a.id
              AND v.active = TRUE
        ) AS variables_actives

    FROM automates a
`;


/* =========================================
   Récupération d'un automate
   ========================================= */

async function obtenirAutomate(id) {

    const automates = await pool.query(
        `${requeteAutomates}
         WHERE a.id = ?`,
        [id]
    );

    if (automates.length === 0) {
        return null;
    }

    return formaterAutomate(automates[0]);
}


/* =========================================
   GET : récupérer tous les automates
   ========================================= */

router.get("/", async (req, res, next) => {

    try {

        const automates = await pool.query(
            `${requeteAutomates}
             ORDER BY a.nom ASC, a.id ASC`
        );

        res.json(
            automates.map(formaterAutomate)
        );

    } catch (error) {

        next(error);
    }
});


/* =========================================
   GET : récupérer un automate
   ========================================= */

router.get("/:id", validerId, async (req, res, next) => {

    try {

        const automate = await obtenirAutomate(
            req.automateId
        );

        if (!automate) {

            return res.status(404).json({
                message: "Automate introuvable."
            });
        }

        res.json(automate);

    } catch (error) {

        next(error);
    }
});


/* =========================================
   POST : ajouter un automate
   ========================================= */

router.post("/", verifierAdmin, async (req, res, next) => {

    try {

        const erreur = validerAutomate(req.body);

        if (erreur) {

            return res.status(400).json({
                message: erreur
            });
        }

        const result = await pool.query(

            `INSERT INTO automates (
                nom,
                adresse_ip,
                port,
                description
            )
             VALUES (?, ?, ?, ?)`,

            preparerValeurs(req.body)
        );

        const id = Number(result.insertId);

        const automate = await obtenirAutomate(id);

        res.status(201).json({

            message: "Automate ajouté avec succès.",

            automate
        });

    } catch (error) {

        // Protection contre les doublons

        if (error.errno === 1062) {

            return res.status(409).json({

                message:
                    "Un automate possède déjà ce nom " +
                    "ou cette adresse IP avec ce port."
            });
        }

        next(error);
    }
});


/* =========================================
   PUT : modifier un automate
   ========================================= */

router.put(
    "/:id",
    verifierAdmin,
    validerId,
    async (req, res, next) => {

        let connexion;

        try {

            const erreur = validerAutomate(req.body);

            if (erreur) {

                return res.status(400).json({
                    message: erreur
                });
            }

            connexion = await pool.getConnection();

            await connexion.beginTransaction();

            const automates = await connexion.query(

                `SELECT id
                 FROM automates
                 WHERE id = ?
                 FOR UPDATE`,

                [req.automateId]
            );

            if (automates.length === 0) {

                await connexion.rollback();

                return res.status(404).json({
                    message: "Automate introuvable."
                });
            }

            // Modification de l'automate

            await connexion.query(

                `UPDATE automates
                 SET nom = ?,
                     adresse_ip = ?,
                     port = ?,
                     description = ?
                 WHERE id = ?`,

                [
                    ...preparerValeurs(req.body),
                    req.automateId
                ]
            );

        
            await connexion.commit();

            const resultats = await connexion.query(
                `${requeteAutomates}
                 WHERE a.id = ?`,
                [req.automateId]
            );

            res.json({

                message: "Automate modifié avec succès.",

                automate: resultats.length > 0
                    ? formaterAutomate(resultats[0])
                    : null
            });

        } catch (error) {

            if (connexion) {

                try {
                    await connexion.rollback();
                } catch (rollbackError) {

                    console.error(
                        "Erreur rollback automate :",
                        rollbackError.message
                    );
                }
            }

            if (error.errno === 1062) {

                return res.status(409).json({

                    message:
                        "Un autre automate possède déjà " +
                        "ce nom ou cette adresse IP avec ce port."
                });
            }

            next(error);

        } finally {

            if (connexion) {
                connexion.release();
            }
        }
    }
);


/* =========================================
   DELETE : supprimer un automate
   ========================================= */

router.delete(
    "/:id",
    verifierAdmin,
    validerId,
    async (req, res, next) => {

        try {

            const result = await pool.query(

                `DELETE FROM automates
                 WHERE id = ?`,

                [req.automateId]
            );

            if (result.affectedRows === 0) {

                return res.status(404).json({
                    message: "Automate introuvable."
                });
            }

            res.json({
                message: "Automate supprimé avec succès."
            });

        } catch (error) {

            // Protection des variables associées

            if (error.errno === 1451) {

                return res.status(409).json({

                    message:
                        "Cet automate possède des variables " +
                        "associées. Veuillez les supprimer " +
                        "ou les réaffecter avant de supprimer " +
                        "cet automate."
                });
            }

            next(error);
        }
    }
);


module.exports = router;
