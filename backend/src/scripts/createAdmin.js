const bcrypt = require("bcrypt");
const readline = require("readline");
const pool = require("../config/database");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function demander(question) {
  return new Promise((resolve) => {
    rl.question(question, resolve);
  });
}

async function creerAdministrateur() {
  try {
    console.log("=== Création d'un compte administrateur ===");

    const username = (await demander("Nom d'utilisateur : ")).trim();
    const password = await demander("Mot de passe : ");

    if (!username || !password) {
      throw new Error(
        "Le nom d'utilisateur et le mot de passe sont obligatoires.",
      );
    }

    if (username.length > 50) {
      throw new Error(
        "Le nom d'utilisateur ne doit pas dépasser 50 caractères.",
      );
    }

    if (password.length < 8) {
      throw new Error("Le mot de passe doit contenir au moins 12 caractères.");
    }

    const existingUsers = await pool.query(
      "SELECT id FROM utilisateurs WHERE username = ?",
      [username],
    );

    if (existingUsers.length > 0) {
      throw new Error("Ce nom d'utilisateur existe déjà.");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await pool.query(
      "INSERT INTO utilisateurs (username, password_hash, role, enabled) VALUES (?, ?, 'admin', TRUE)",
      [username, passwordHash],
    );

    console.log("Compte administrateur créé avec succès !");
  } catch (error) {
    console.error("Erreur :", error.message);
  } finally {
    rl.close();
    await pool.end();
  }
}

creerAdministrateur();
