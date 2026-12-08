const welcomeMessage = document.getElementById("welcome-message");
const logoutButton = document.getElementById("logout-button");
const adminMenu = document.getElementById("admin-menu");
const pageTitle = document.getElementById("page-title");

const navLinks = document.querySelectorAll(".nav-link");
const pages = document.querySelectorAll(".page");

let utilisateurConnecte = null;

// Titres des différentes pages
const titresPages = {
  supervision: "Tableau de bord",
  configuration: "Configuration",
  historique: "Historique",
  administration: "Administration",
};

// Vérifier la session et afficher l'utilisateur connecté
async function chargerUtilisateur() {
  try {
    const response = await fetch("/api/auth/me");

    if (!response.ok) {
      window.location.replace("/");
      return;
    }

    const data = await response.json();

    utilisateurConnecte = data.user;

    const role = data.user.role === "admin" ? "Administrateur" : "Utilisateur";

    welcomeMessage.textContent = `${data.user.username} | ${role}`;

    // Afficher le menu Administration uniquement aux admins
    adminMenu.hidden = data.user.role !== "admin";
  } catch (error) {
    console.error("Erreur de vérification de session :", error);

    window.location.replace("/");
  }
}

// Navigation entre les différentes pages
function afficherPage(nomPage) {
  const page = document.getElementById(nomPage);

  if (!page || !utilisateurConnecte) {
    return;
  }

  // Vérification du rôle pour la page Administration
  if (nomPage === "administration" && utilisateurConnecte.role !== "admin") {
    return;
  }

  // Masquer toutes les pages
  pages.forEach((element) => {
    element.classList.remove("active");
  });

  // Désactiver les boutons du menu
  navLinks.forEach((link) => {
    link.classList.remove("active");
  });

  // Afficher la page sélectionnée
  page.classList.add("active");

  const activeLink = document.querySelector(
    `.nav-link[data-page="${nomPage}"]`,
  );

  if (activeLink) {
    activeLink.classList.add("active");
  }

  // Actualiser le titre
  pageTitle.textContent = titresPages[nomPage];
}

// Gestion des clics sur le menu
navLinks.forEach((link) => {
  link.addEventListener("click", () => {
    afficherPage(link.dataset.page);
  });
});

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

// Initialisation du tableau de bord
chargerUtilisateur();
