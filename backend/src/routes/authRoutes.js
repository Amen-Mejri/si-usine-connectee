const express = require("express");
const bcrypt = require("bcrypt");
const { rateLimit } = require("express-rate-limit");
const pool = require("../config/database");

const {
    verifierAuthentification
} = require("../middleware/authMiddleware");

const router = express.Router();


/* =========================================
   Désactivation du cache
   ========================================= */

router.use((req, res, next) => {

    res.setHeader("Cache-Control", "no-store");

    next();
});


/* =========================================
   Protection contre les attaques par
   force brute
   ========================================= */

const limiteConnexion = rateLimit({

    windowMs: 15 * 60 * 1000, // 15 minutes

    limit: 10,

    standardHeaders: "draft-8",

    legacyHeaders: false,

    skipSuccessfulRequests: true,

    message: {
        message:
            "Trop de tentatives de connexion. " +
            "Veuillez réessayer ultérieurement."
    }
});


/* =========================================
   POST /api/auth/login
   Connexion d'un utilisateur
   ========================================= */

router.post("/login", limiteConnexion, async (req, res, next) => {

    try {

        const { username, password } = req.body || {};


        // Vérification des champs obligatoires

        if (
            typeof username !== "string" ||
            typeof password !== "string" ||
            !username.trim() ||
            !password
        ) {

            return res.status(400).json({
                message:
                    "Nom d'utilisateur et mot de passe obligatoires."
            });
        }

        const nomUtilisateur = username.trim();


        // Validation de la taille des identifiants

        if (
            nomUtilisateur.length > 50 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {

            return res.status(400).json({
                message: "Format des identifiants invalide."
            });
        }


        // Recherche de l'utilisateur et de sa version de session

        const utilisateurs = await pool.query(

            `SELECT
                id,
                username,
                password_hash,
                role,
                enabled,
                session_version
             FROM utilisateurs
             WHERE username = ?`,

            [nomUtilisateur]
        );

        const utilisateur = utilisateurs[0];


        // Vérification de l'existence et de l'état du compte

        if (!utilisateur || !utilisateur.enabled) {

            return res.status(401).json({
                message: "Identifiants incorrects."
            });
        }


        // Vérification du mot de passe

        const motDePasseValide = await bcrypt.compare(

            password,

            utilisateur.password_hash
        );

        if (!motDePasseValide) {

            return res.status(401).json({
                message: "Identifiants incorrects."
            });
        }


        // Renouvellement de l'identifiant de session
        // Protection contre la fixation de session

        req.session.regenerate((error) => {

            if (error) {
                return next(error);
            }


            // Enregistrement des informations de session

            req.session.userId = utilisateur.id;

            req.session.sessionVersion = Number(
                utilisateur.session_version
            );


            // Sauvegarde de la session avant la réponse

            req.session.save((saveError) => {

                if (saveError) {
                    return next(saveError);
                }

                res.json({

                    message: "Connexion réussie.",

                    user: {

                        id: utilisateur.id,

                        username: utilisateur.username,

                        role: utilisateur.role
                    }
                });
            });
        });

    } catch (error) {

        next(error);
    }
});


/* =========================================
   GET /api/auth/me
   Récupération de l'utilisateur connecté
   ========================================= */

router.get("/me", verifierAuthentification, (req, res) => {

    res.json({

        user: {

            id: req.user.id,

            username: req.user.username,

            role: req.user.role
        }
    });
});


/* =========================================
   POST /api/auth/logout
   Déconnexion de l'utilisateur
   ========================================= */

router.post("/logout", (req, res, next) => {

    req.session.destroy((error) => {

        if (error) {
            return next(error);
        }


        // Suppression du cookie de session

        res.clearCookie("connect.sid");


        res.json({
            message: "Déconnexion réussie."
        });
    });
});


module.exports = router;