
const loginForm = document.getElementById("login-form");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const loginButton = document.getElementById("login-button");
const errorMessage = document.getElementById("login-error");

const togglePassword = document.getElementById("toggle-password");


/* ==================================================
   VISIBILITÉ DU MOT DE PASSE
   ================================================== */

togglePassword.addEventListener("click", () => {

  const afficher = passwordInput.type === "password";

  passwordInput.type = afficher ? "text" : "password";

  togglePassword.classList.toggle("password-visible", afficher);

  togglePassword.setAttribute("aria-pressed", String(afficher));

  togglePassword.setAttribute(
    "aria-label",
    afficher ? "Masquer le mot de passe" : "Afficher le mot de passe"
  );

  togglePassword.title = afficher
    ? "Masquer le mot de passe"
    : "Afficher le mot de passe";

});


/* ==================================================
   GESTION DES MESSAGES D'ERREUR
   ================================================== */

function afficherErreur(message) {
  errorMessage.textContent = message;
  errorMessage.hidden = false;
}

function masquerErreur() {
  errorMessage.textContent = "";
  errorMessage.hidden = true;
}


/* ==================================================
   VÉRIFICATION DE LA SESSION
   ================================================== */

async function verifierSession() {

  try {

    const response = await fetch("/api/auth/me");

    if (response.ok) {
      window.location.replace("/dashboard.html");
    }

  } catch (error) {

    console.error(
      "Erreur lors de la vérification de session :",
      error
    );

  }
}


/* ==================================================
   AUTHENTIFICATION
   ================================================== */

loginForm.addEventListener("submit", async (event) => {

  event.preventDefault();

  masquerErreur();

  const username = usernameInput.value.trim();
  const password = passwordInput.value;

  if (!username || !password) {

    afficherErreur("Veuillez remplir tous les champs.");

    return;
  }


  // Désactiver le bouton pendant la requête

  loginButton.disabled = true;
  loginButton.textContent = "Connexion en cours...";


  try {

    const response = await fetch("/api/auth/login", {

      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      credentials: "same-origin",

      body: JSON.stringify({
        username,
        password,
      }),

    });

    const data = await response.json();


    if (!response.ok) {

      afficherErreur(
        data.message || "Échec de la connexion."
      );

      return;
    }


    // Connexion réussie

    window.location.replace("/dashboard.html");


  } catch (error) {

    console.error("Erreur de connexion :", error);

    afficherErreur("Impossible de contacter le serveur.");


  } finally {

    loginButton.disabled = false;
    loginButton.textContent = "Se connecter";

  }

});


/* ==================================================
   INITIALISATION
   ================================================== */

verifierSession();
