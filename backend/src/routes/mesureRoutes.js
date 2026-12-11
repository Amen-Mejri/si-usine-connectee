
const express = require("express");
const pool = require("../config/database");

const router = express.Router();

/* ==============================
   Vérification de l'authentification
   ============================== */

router.use(async (req, res, next) => {

    if (!req.session.userId) {
        return res.status(401).json({
            message: "Non authentifié."
        });
    }

    try {

        const utilisateurs = await pool.query(
            `SELECT id, role
             FROM utilisateurs
             WHERE id = ? AND enabled = TRUE`,
            [req.session.userId]
        );

        if (utilisateurs.length === 0) {
            return res.status(401).json({
                message: "Session invalide."
            });
        }

        req.user = utilisateurs[0];

        next();

    } catch (error) {
        next(error);
    }
});


/* ==============================
   Dernière mesure de chaque variable
   ============================== */

router.get("/latest", async (req, res, next) => {

    try {

        const mesures = await pool.query(`
            SELECT
                v.id AS variable_id,
                v.nom,
                v.unite,
                v.frequence,
                v.active,
                m.valeur,
                m.horodatage
            FROM variables v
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

        res.json(mesures.map(mesure => ({
            ...mesure,
            active: Boolean(mesure.active)
        })));

    } catch (error) {
        next(error);
    }
});


/* ==============================
   Statistiques du tableau de bord
   ============================== */

router.get("/statistiques", async (req, res, next) => {

    try {

        const variables = await pool.query(`
            SELECT
                COUNT(*) AS total_variables,
                COUNT(
                    DISTINCT adresse_ip, port, unit_id
                ) AS total_automates,
                COUNT(
                    CASE WHEN active = TRUE THEN 1 END
                ) AS variables_actives
            FROM variables
        `);

        const mesures = await pool.query(`
            SELECT COUNT(*) AS total_mesures
            FROM mesures
        `);

        res.json({
            total_variables: Number(
                variables[0].total_variables
            ),
            total_automates: Number(
                variables[0].total_automates
            ),
            variables_actives: Number(
                variables[0].variables_actives
            ),
            total_mesures: Number(
                mesures[0].total_mesures
            )
        });

    } catch (error) {
        next(error);
    }
});


/* ==============================
   Mesures d'une variable
   ============================== */

router.get("/:id", async (req, res, next) => {

    try {

        const id = Number(req.params.id);
        const limite = Number(req.query.limit ?? 50);

        if (
            !Number.isInteger(id) ||
            id < 1 ||
            id > 2147483647
        ) {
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

        const variables = await pool.query(
            `SELECT id, nom, unite, frequence, active
             FROM variables
             WHERE id = ?`,
            [id]
        );

        if (variables.length === 0) {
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
            variable: {
                ...variables[0],
                active: Boolean(variables[0].active)
            },
            mesures: mesures.reverse()
        });

    } catch (error) {
        next(error);
    }
});


module.exports = router;
