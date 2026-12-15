const pool = require("../config/database");


/* =========================================
   Invalidation d'une session
   ========================================= */

function invaliderSession(req, res, next) {

    req.session.destroy((error) => {

        if (error) {
            return next(error);
        }

        res.clearCookie("connect.sid");

        return res.status(401).json({
            message: "Session invalide. Veuillez vous reconnecter."
        });
    });
}


/* =========================================
   Vérification de l'authentification
   ========================================= */

async function verifierAuthentification(req, res, next) {

    // Empêcher la mise en cache des données protégées

    res.setHeader("Cache-Control", "no-store");

    try {

        // Vérification de l'existence de la session

        if (!req.session || !req.session.userId) {

            return res.status(401).json({
                message: "Non authentifié."
            });
        }

        // Récupération des informations actuelles du compte

        const utilisateurs = await pool.query(

            `SELECT
                id,
                username,
                role,
                enabled,
                session_version
             FROM utilisateurs
             WHERE id = ?`,

            [req.session.userId]
        );

        const utilisateur = utilisateurs[0];


        // Vérification de l'existence et de l'état du compte

        if (!utilisateur || !utilisateur.enabled) {

            return invaliderSession(req, res, next);
        }


        // Vérification de la version de session

        if (
            req.session.sessionVersion === undefined ||
            Number(req.session.sessionVersion) !==
            Number(utilisateur.session_version)
        ) {

            return invaliderSession(req, res, next);
        }


        // Informations utilisateur accessibles aux routes

        req.user = {

            id: utilisateur.id,

            username: utilisateur.username,

            role: utilisateur.role,

            enabled: Boolean(utilisateur.enabled),

            session_version: Number(
                utilisateur.session_version
            )
        };

        next();

    } catch (error) {

        next(error);
    }
}


/* =========================================
   Vérification des droits administrateur
   ========================================= */

function verifierAdmin(req, res, next) {

    if (!req.user) {

        return res.status(401).json({
            message: "Non authentifié."
        });
    }

    if (req.user.role !== "admin") {

        return res.status(403).json({
            message: "Accès réservé aux administrateurs."
        });
    }

    next();
}


/* =========================================
   Export des middlewares
   ========================================= */

module.exports = {
    verifierAuthentification,
    verifierAdmin
};