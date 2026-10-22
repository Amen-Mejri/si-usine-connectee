const statusElement = document.getElementById("server-status");
const checkButton = document.getElementById("check-server");

async function checkServerConnection() {
  statusElement.textContent = "Vérification en cours...";

  try {
    const response = await fetch("/api/health");

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();

    statusElement.textContent = `Connecté : ${data.message}`;
  } catch (error) {
    statusElement.textContent = "Connexion au serveur impossible.";
    console.error("Erreur de connexion :", error);
  }
}

checkButton.addEventListener("click", checkServerConnection);

checkServerConnection();
