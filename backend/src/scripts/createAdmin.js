const bcrypt = require("bcrypt");
const readline = require("readline");
const { Writable } = require("stream");
const pool = require("../config/database");

// Flux de sortie permettant de masquer les mots de passe
let masquerSaisie = false;

const sortie = new Writable({
  write(chunk, encoding, callback) {
    if (!masquerSaisie) {
      process.stdout.write(chunk, encoding);
    }

    callback();
  },
});

const rl = readline.createInterface({
  input: process.stdin,
  output: sortie,
  terminal: true,
});

// Saisie classique
function demander(question) {
  return new Promise((resolve) => {
    rl.question(question, resolve);
  });
}

// Saisie masquée pour les mots de passe
function demanderMotDePasse(question) {
  return new Promise((resolve) => {
    process.stdout.write(question);

    masquerSaisie = true;

    rl.question("", (reponse) => {
      masquerSaisie = false;
      process.stdout.write("\n");

      resolve(reponse);
    });
  });
}

// Validation du nom d'utilisateur
function nomUtilisateurValide(username) {
  return (
    typeof username === "string" &&
    username.length >= 3 &&
    username.length <= 50 &&
    /^[a-zA-Z0-9_.-]+$/.test(username)
  );
}

// Validation du mot de passe
function motDePasseValide(password) {
  return (
    typeof password === "string" &&
    password.length >= 8 &&
    password.trim().length > 0 &&
    Buffer.byteLength(password, "utf8") <= 72
  );
}

// Création du compte administrateur
async function creerAdministrateur() {
  try {
    console.log("========================================");
    console.log(" Création d'un compte administrateur");
    console.log("========================================");

    const username = (
      await demander("Nom d'utilisateur : ")
    ).trim();

    if (!nomUtilisateurValide(username)) {
      throw new Error(
        "Le nom d'utilisateur doit contenir entre 3 et 50 caractères autorisés (lettres, chiffres, _, . et -)."
      );
    }

    const password = await demanderMotDePasse(
      "Mot de passe : "
    );

    if (!motDePasseValide(password)) {
      throw new Error(
        "Le mot de passe doit contenir au moins 8 caractères et ne pas dépasser 72 octets."
      );
    }

    const confirmation = await demanderMotDePasse(
      "Confirmer le mot de passe : "
    );

    if (password !== confirmation) {
      throw new Error(
        "Les mots de passe ne correspondent pas."
      );
    }

    // Vérification de l'existence du compte
    const existingUsers = await pool.query(
      "SELECT id FROM utilisateurs WHERE username = ?",
      [username]
    );

    if (existingUsers.length > 0) {
      throw new Error(
        "Ce nom d'utilisateur existe déjà."
      );
    }

    // Hachage sécurisé du mot de passe
    const passwordHash = await bcrypt.hash(password, 12);

    // Enregistrement dans la base de données
    await pool.query(
      `INSERT INTO utilisateurs
        (username, password_hash, role, enabled)
       VALUES (?, ?, 'admin', TRUE)`,
      [username, passwordHash]
    );

    console.log("\nCompte administrateur créé avec succès !");
    console.log(`Nom d'utilisateur : ${username}`);
    console.log("Rôle : Administrateur");
    console.log("État : Actif");

  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      console.error(
        "\nErreur : Ce nom d'utilisateur existe déjà."
      );
    } else {
      console.error("\nErreur :", error.message);
    }

    process.exitCode = 1;

  } finally {
    rl.close();
    await pool.end();
  }
}

creerAdministrateur();