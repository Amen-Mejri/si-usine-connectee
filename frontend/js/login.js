const loginForm = document.getElementById("login-form");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const loginButton = document.getElementById("login-button");
const errorMessage = document.getElementById("login-error");

// Afficher un message d'erreur
function afficherErreur(message) {
  errorMessage.textContent = message;
  errorMessage.hidden = false;
}

// Masquer le message d'erreur
function masquerErreur() {
  errorMessage.textContent = "";
  errorMessage.hidden = true;
}

// Vérifier si l'utilisateur est déjà connecté
async function verifierSession() {
  try {
    const response = await fetch("/api/auth/me");

    if (response.ok) {
      window.location.replace("/dashboard.html");
    }
  } catch (error) {
    console.error("Erreur lors de la vérification de session :", error);
  }
}

// Traiter le formulaire de connexion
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
      afficherErreur(data.message || "Échec de la connexion.");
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

// Vérification automatique au chargement
verifierSession();
