const express = require("express");
const bcrypt = require("bcrypt");
const pool = require("../config/database");

const router = express.Router();

const BCRYPT_ROUNDS = 12;


/* ==================================
   Vérification des droits administrateur
   ================================== */

router.use(async (req, res, next) => {

    if (!req.session.userId) {

        return res.status(401).json({
            message: "Non authentifié."
        });
    }

    try {

        const utilisateurs = await pool.query(

            `SELECT id, username, role, enabled
             FROM utilisateurs
             WHERE id = ?`,

            [req.session.userId]
        );

        const utilisateur = utilisateurs[0];

        if (!utilisateur || !utilisateur.enabled) {

            return res.status(401).json({
                message: "Session invalide."
            });
        }

        if (utilisateur.role !== "admin") {

            return res.status(403).json({
                message: "Accès réservé aux administrateurs."
            });
        }

        req.user = utilisateur;

        next();

    } catch (error) {

        next(error);
    }
});


/* ==================================
   Fonctions utilitaires
   ================================== */

// Validation de l'identifiant

function identifiantValide(id) {

    return (
        Number.isInteger(id) &&
        id >= 1 &&
        id <= 2147483647
    );
}


// Validation du nom d'utilisateur

function nomUtilisateurValide(username) {

    return (
        typeof username === "string" &&
        username.trim().length >= 3 &&
        username.trim().length <= 50 &&
        /^[a-zA-Z0-9_.-]+$/.test(username.trim())
    );
}


// Validation du mot de passe

function motDePasseValide(password) {

    return (
        typeof password === "string" &&
        password.length >= 8 &&
        Buffer.byteLength(password, "utf8") <= 72 &&
        password.trim().length > 0
    );
}


// Validation du rôle

function roleValide(role) {

    return ["admin", "user"].includes(role);
}


// Conversion des données utilisateur

function formaterUtilisateur(utilisateur) {

    return {

        id: utilisateur.id,

        username: utilisateur.username,

        role: utilisateur.role,

        enabled: Boolean(utilisateur.enabled),

        created_at: utilisateur.created_at
    };
}


// Récupération d'un utilisateur sans son mot de passe

async function obtenirUtilisateur(id, connexion = pool) {

    const utilisateurs = await connexion.query(

        `SELECT id, username, role, enabled, created_at
         FROM utilisateurs
         WHERE id = ?`,

        [id]
    );

    if (utilisateurs.length === 0) {

        return null;
    }

    return formaterUtilisateur(utilisateurs[0]);
}


/* ==================================
   Transaction de gestion des comptes
   ================================== */

// Verrouillage des comptes pendant les modifications
// afin de protéger le dernier administrateur actif.

async function transactionUtilisateurs(operation) {

    const connexion = await pool.getConnection();

    try {

        await connexion.beginTransaction();

        const utilisateurs = await connexion.query(

            `SELECT id, username, role, enabled
             FROM utilisateurs
             ORDER BY id
             FOR UPDATE`
        );

        const resultat = await operation(
            connexion,
            utilisateurs
        );

        await connexion.commit();

        return resultat;

    } catch (error) {

        await connexion.rollback();

        throw error;

    } finally {

        connexion.release();
    }
}


// Création d'une erreur métier

function erreurMetier(status, message) {

    const erreur = new Error(message);

    erreur.status = status;

    return erreur;
}


// Gestion des erreurs liées aux utilisateurs

function gererErreur(error, res, next) {

    if (error.code === "ER_DUP_ENTRY") {

        return res.status(409).json({
            message: "Ce nom d'utilisateur est déjà utilisé."
        });
    }

    if ([400, 401, 403, 404, 409].includes(error.status)) {

        return res.status(error.status).json({
            message: error.message
        });
    }

    next(error);
}


// Vérification des droits pendant une transaction

function verifierAdministrateur(utilisateurs, id) {

    const administrateur = utilisateurs.find(
        utilisateur => Number(utilisateur.id) === Number(id)
    );

    if (!administrateur || !administrateur.enabled) {

        throw erreurMetier(
            401,
            "Session invalide."
        );
    }

    if (administrateur.role !== "admin") {

        throw erreurMetier(
            403,
            "Accès réservé aux administrateurs."
        );
    }
}


/* ==================================
   GET /api/users
   Liste des utilisateurs
   ================================== */

router.get("/", async (req, res, next) => {

    try {

        const utilisateurs = await pool.query(

            `SELECT id, username, role, enabled, created_at
             FROM utilisateurs
             ORDER BY id ASC`
        );

        res.json(
            utilisateurs.map(formaterUtilisateur)
        );

    } catch (error) {

        next(error);
    }
});


/* ==================================
   GET /api/users/:id
   Récupération d'un utilisateur
   ================================== */

router.get("/:id", async (req, res, next) => {

    try {

        const id = Number(req.params.id);

        if (!identifiantValide(id)) {

            return res.status(400).json({
                message: "Identifiant utilisateur invalide."
            });
        }

        const utilisateur = await obtenirUtilisateur(id);

        if (!utilisateur) {

            return res.status(404).json({
                message: "Utilisateur introuvable."
            });
        }

        res.json(utilisateur);

    } catch (error) {

        next(error);
    }
});


/* ==================================
   POST /api/users
   Création d'un utilisateur
   ================================== */

router.post("/", async (req, res, next) => {

    try {

        const {

            username,

            password,

            role = "user",

            enabled = true

        } = req.body || {};


        // Validation des données

        if (!nomUtilisateurValide(username)) {

            return res.status(400).json({

                message:
                    "Le nom d'utilisateur doit contenir entre " +
                    "3 et 50 caractères autorisés."
            });
        }

        if (!motDePasseValide(password)) {

            return res.status(400).json({

                message:
                    "Le mot de passe doit contenir au moins " +
                    "8 caractères et ne pas dépasser 72 octets."
            });
        }

        if (!roleValide(role)) {

            return res.status(400).json({
                message: "Rôle utilisateur invalide."
            });
        }

        if (typeof enabled !== "boolean") {

            return res.status(400).json({
                message: "État du compte invalide."
            });
        }


        // Hachage du mot de passe

        const passwordHash = await bcrypt.hash(
            password,
            BCRYPT_ROUNDS
        );


        // Création du compte

        const utilisateur = await transactionUtilisateurs(

            async (connexion, utilisateurs) => {

                verifierAdministrateur(
                    utilisateurs,
                    req.user.id
                );

                const resultat = await connexion.query(

                    `INSERT INTO utilisateurs
                     (username, password_hash, role, enabled)
                     VALUES (?, ?, ?, ?)`,

                    [
                        username.trim(),
                        passwordHash,
                        role,
                        enabled
                    ]
                );

                return await obtenirUtilisateur(

                    Number(resultat.insertId),

                    connexion
                );
            }
        );

        res.status(201).json({

            message: "Utilisateur créé avec succès.",

            utilisateur
        });

    } catch (error) {

        gererErreur(error, res, next);
    }
});


/* ==================================
   PUT /api/users/:id
   Modification d'un utilisateur
   ================================== */

router.put("/:id", async (req, res, next) => {

    try {

        const id = Number(req.params.id);

        if (!identifiantValide(id)) {

            return res.status(400).json({
                message: "Identifiant utilisateur invalide."
            });
        }

        const {

            username,

            role,

            enabled

        } = req.body || {};


        // Validation des données

        if (!nomUtilisateurValide(username)) {

            return res.status(400).json({
                message: "Nom d'utilisateur invalide."
            });
        }

        if (!roleValide(role)) {

            return res.status(400).json({
                message: "Rôle utilisateur invalide."
            });
        }

        if (typeof enabled !== "boolean") {

            return res.status(400).json({
                message: "État du compte invalide."
            });
        }


        const utilisateurModifie =
            await transactionUtilisateurs(

                async (connexion, utilisateurs) => {

                    verifierAdministrateur(
                        utilisateurs,
                        req.user.id
                    );

                    const utilisateur = utilisateurs.find(

                        element => Number(element.id) === id
                    );

                    if (!utilisateur) {

                        throw erreurMetier(
                            404,
                            "Utilisateur introuvable."
                        );
                    }


                    // Protection du compte connecté

                    if (id === Number(req.user.id)) {

                        if (!enabled) {

                            throw erreurMetier(

                                403,

                                "Vous ne pouvez pas désactiver " +
                                "votre propre compte."
                            );
                        }

                        if (role !== "admin") {

                            throw erreurMetier(

                                403,

                                "Vous ne pouvez pas retirer " +
                                "vos propres droits administrateur."
                            );
                        }
                    }


                    // Protection du dernier administrateur actif

                    const administrateursActifs =
                        utilisateurs.filter(

                            element =>
                                element.role === "admin" &&
                                Boolean(element.enabled)
                        );

                    const retireDroitsAdministrateur =

                        utilisateur.role === "admin" &&

                        Boolean(utilisateur.enabled) &&

                        (role !== "admin" || !enabled);

                    if (

                        retireDroitsAdministrateur &&

                        administrateursActifs.length <= 1

                    ) {

                        throw erreurMetier(

                            409,

                            "Le système doit conserver au moins " +
                            "un administrateur actif."
                        );
                    }


                    // Mise à jour du compte

                    await connexion.query(

                        `UPDATE utilisateurs
                         SET username = ?,
                             role = ?,
                             enabled = ?
                         WHERE id = ?`,

                        [
                            username.trim(),
                            role,
                            enabled,
                            id
                        ]
                    );

                    return await obtenirUtilisateur(
                        id,
                        connexion
                    );
                }
            );

        res.json({

            message: "Utilisateur modifié avec succès.",

            utilisateur: utilisateurModifie
        });

    } catch (error) {

        gererErreur(error, res, next);
    }
});


/* ==================================
   PATCH /api/users/:id/password
   Réinitialisation du mot de passe
   ================================== */

router.patch("/:id/password", async (req, res, next) => {

    try {

        const id = Number(req.params.id);

        if (!identifiantValide(id)) {

            return res.status(400).json({
                message: "Identifiant utilisateur invalide."
            });
        }

        const { password } = req.body || {};

        if (!motDePasseValide(password)) {

            return res.status(400).json({

                message:
                    "Le mot de passe doit contenir au moins " +
                    "8 caractères et ne pas dépasser 72 octets."
            });
        }


        // Hachage du nouveau mot de passe

        const passwordHash = await bcrypt.hash(

            password,

            BCRYPT_ROUNDS
        );


        await transactionUtilisateurs(

            async (connexion, utilisateurs) => {

                verifierAdministrateur(
                    utilisateurs,
                    req.user.id
                );

                const utilisateur = utilisateurs.find(

                    element => Number(element.id) === id
                );

                if (!utilisateur) {

                    throw erreurMetier(

                        404,

                        "Utilisateur introuvable."
                    );
                }


                // Mise à jour du mot de passe

                await connexion.query(

                    `UPDATE utilisateurs
                     SET password_hash = ?
                     WHERE id = ?`,

                    [
                        passwordHash,
                        id
                    ]
                );
            }
        );

        res.json({

            message:
                "Mot de passe réinitialisé avec succès."
        });

    } catch (error) {

        gererErreur(error, res, next);
    }
});


/* ==================================
   DELETE /api/users/:id
   Suppression d'un utilisateur
   ================================== */

router.delete("/:id", async (req, res, next) => {

    try {

        const id = Number(req.params.id);

        if (!identifiantValide(id)) {

            return res.status(400).json({
                message: "Identifiant utilisateur invalide."
            });
        }


        // Interdire la suppression du compte connecté

        if (id === Number(req.user.id)) {

            return res.status(403).json({

                message:
                    "Vous ne pouvez pas supprimer " +
                    "votre propre compte."
            });
        }


        await transactionUtilisateurs(

            async (connexion, utilisateurs) => {

                verifierAdministrateur(
                    utilisateurs,
                    req.user.id
                );

                const utilisateur = utilisateurs.find(

                    element => Number(element.id) === id
                );

                if (!utilisateur) {

                    throw erreurMetier(

                        404,

                        "Utilisateur introuvable."
                    );
                }


                // Protection du dernier administrateur actif

                const administrateursActifs =
                    utilisateurs.filter(

                        element =>
                            element.role === "admin" &&
                            Boolean(element.enabled)
                    );

                if (

                    utilisateur.role === "admin" &&

                    Boolean(utilisateur.enabled) &&

                    administrateursActifs.length <= 1

                ) {

                    throw erreurMetier(

                        409,

                        "Impossible de supprimer le dernier " +
                        "administrateur actif."
                    );
                }


                // Suppression du compte

                await connexion.query(

                    `DELETE FROM utilisateurs
                     WHERE id = ?`,

                    [id]
                );
            }
        );

        res.json({

            message: "Utilisateur supprimé avec succès."
        });

    } catch (error) {

        gererErreur(error, res, next);
    }
});


module.exports = router;