const welcomeMessage = document.getElementById("welcome-message");
const logoutButton = document.getElementById("logout-button");

// Vérifier la session et afficher l'utilisateur connecté
async function chargerUtilisateur() {
  try {
    const response = await fetch("/api/auth/me");

    if (!response.ok) {
      window.location.replace("/");
      return;
    }

    const data = await response.json();

    welcomeMessage.textContent = `Bienvenue ${data.user.username} ! Rôle : ${data.user.role}`;
  } catch (error) {
    console.error("Erreur de vérification de session :", error);
    window.location.replace("/");
  }
}

// Déconnecter l'utilisateur
logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;

  try {
    const response = await fetch("/api/auth/logout", {
      method: "POST",
    });

    if (!response.ok) {
      throw new Error("Échec de la déconnexion.");
    }

    window.location.replace("/");
  } catch (error) {
    console.error("Erreur de déconnexion :", error);
    alert("Impossible de se déconnecter. Veuillez réessayer.");
    logoutButton.disabled = false;
  }
});

chargerUtilisateur();
