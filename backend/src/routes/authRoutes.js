const express = require("express");
const bcrypt = require("bcrypt");
const pool = require("../config/database");

const router = express.Router();

// Connexion d'un utilisateur
router.post("/login", async (req, res, next) => {
  try {
    const { username, password } = req.body || {};

    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !username.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Nom d'utilisateur et mot de passe obligatoires.",
      });
    }

    const users = await pool.query(
      `SELECT id, username, password_hash, role, enabled
       FROM utilisateurs
       WHERE username = ?`,
      [username.trim()],
    );

    const user = users[0];

    if (!user || !user.enabled) {
      return res.status(401).json({
        message: "Identifiants incorrects.",
      });
    }

    const passwordValid = await bcrypt.compare(password, user.password_hash);

    if (!passwordValid) {
      return res.status(401).json({
        message: "Identifiants incorrects.",
      });
    }

    // Renouveler l'identifiant de session après connexion
    req.session.regenerate((error) => {
      if (error) return next(error);

      req.session.userId = user.id;

      req.session.save((saveError) => {
        if (saveError) return next(saveError);

        res.json({
          message: "Connexion réussie.",
          user: {
            id: user.id,
            username: user.username,
            role: user.role,
          },
        });
      });
    });
  } catch (error) {
    next(error);
  }
});

// Récupération de l'utilisateur connecté
router.get("/me", async (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({
      message: "Non authentifié.",
    });
  }

  try {
    const users = await pool.query(
      `SELECT id, username, role
       FROM utilisateurs
       WHERE id = ? AND enabled = TRUE`,
      [req.session.userId],
    );

    if (users.length === 0) {
      return res.status(401).json({
        message: "Session invalide.",
      });
    }

    res.json({ user: users[0] });
  } catch (error) {
    next(error);
  }
});

// Déconnexion
router.post("/logout", (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error);

    res.clearCookie("connect.sid");

    res.json({
      message: "Déconnexion réussie.",
    });
  });
});

module.exports = router;
