
/* ==============================
   Statistiques de supervision
   ============================== */

async function chargerStatistiquesSupervision() {

    try {

        const response = await fetch(
            "/api/mesures/statistiques"
        );

        if (!response.ok) {
            throw new Error(`Erreur HTTP ${response.status}`);
        }

        const data = await response.json();

        // Nombre de variables configurées
        document.getElementById("total-variables").textContent =
            data.total_variables;

        // Nombre d'automates configurés
        document.getElementById("total-automates").textContent =
            data.total_automates;

        // Nombre de mesures enregistrées
        document.getElementById("total-mesures").textContent =
            data.total_mesures;

        // Surveillance des communications à intégrer
        document.getElementById("total-erreurs").textContent =
            "—";

        console.log("Statistiques actualisées :", data);

    } catch (error) {

        console.error(
            "Erreur de chargement des statistiques :",
            error
        );
    }
}

/* ==============================
   Actualisation automatique
   ============================== */

async function actualiserStatistiquesSupervision() {

    await chargerStatistiquesSupervision();

    setTimeout(actualiserStatistiquesSupervision, 3000);
}

/* ==============================
   Initialisation
   ============================== */

actualiserStatistiquesSupervision();

/* ==============================
   Graphiques de supervision
   ============================== */

const conteneurGraphiques = document.getElementById("charts-container");

const cartesSupervision = new Map();

/* Création d'un élément HTML */

function creerElementSupervision(tag, classe, texte = "") {

    const element = document.createElement(tag);

    element.className = classe;
    element.textContent = texte;

    return element;
}

/* Création d'un graphique */

function creerCarteSupervision(variable) {

    const carte = creerElementSupervision(
        "article", "chart-card"
    );

    const header = creerElementSupervision(
        "div", "chart-card-header"
    );

    const titre = creerElementSupervision(
        "h3", "chart-card-title", variable.nom
    );

    const statut = creerElementSupervision(
        "span",
        variable.active ? "status-active" : "status-inactive",
        variable.active ? "Active" : "Inactive"
    );

    header.append(titre, statut);

    // Dernière valeur mesurée

    const valeurContainer = creerElementSupervision(
        "div", "chart-value-container"
    );

    const valeur = creerElementSupervision(
        "strong", "chart-value", "—"
    );

    const unite = creerElementSupervision(
        "span", "chart-unit", variable.unite || ""
    );

    valeurContainer.append(valeur, unite);

    const horodatage = creerElementSupervision(
        "div", "chart-timestamp", "Dernière mesure : —"
    );

    // Zone graphique

    const wrapper = creerElementSupervision(
        "div", "chart-wrapper"
    );

    const canvas = document.createElement("canvas");

    wrapper.appendChild(canvas);

    // Pied de carte

    const footer = creerElementSupervision(
        "div", "chart-card-footer"
    );

    const frequence = creerElementSupervision(
        "span",
        "chart-frequency",
        `Fréquence : ${variable.frequence} s`
    );

    const compteur = creerElementSupervision(
        "span", "chart-count", "0 mesure"
    );

    footer.append(frequence, compteur);

    carte.append(
        header,
        valeurContainer,
        horodatage,
        wrapper,
        footer
    );

    conteneurGraphiques.appendChild(carte);

    // Initialisation de Chart.js

    const chart = new Chart(canvas, {

        type: "line",

        data: {
            labels: [],
            datasets: [{
                label: variable.nom,
                data: [],
                borderColor: "#2563eb",
                backgroundColor: "rgba(37, 99, 235, 0.08)",
                borderWidth: 2,
                fill: true,
                tension: 0,
                pointRadius: 2
            }]
        },

        options: {

            responsive: true,
            maintainAspectRatio: false,
            animation: false,

            plugins: {
                legend: {
                    display: false
                }
            },

            scales: {

                x: {
                    title: {
                        display: true,
                        text: "Temps"
                    },

                    ticks: {
                        maxTicksLimit: 6,
                        maxRotation: 0
                    }
                },

                y: {
                    beginAtZero: false,

                    title: {
                        display: Boolean(variable.unite),
                        text: variable.unite || ""
                    }
                }
            }
        }
    });

    return {
        carte,
        chart,
        valeur,
        horodatage,
        compteur
    };
}

/* Chargement des mesures */

async function chargerGraphiquesSupervision() {

    const indicateur = document.getElementById("live-indicator");

    const statutSupervision = document.getElementById(
        "supervision-status"
    );

    try {

        // Vérification de Chart.js

        if (typeof Chart === "undefined") {
            throw new Error("Chart.js non chargé.");
        }

        // Récupération des variables

        const response = await fetch("/api/mesures/latest");

        if (!response.ok) {
            throw new Error(`Erreur HTTP ${response.status}`);
        }

        const listeVariables = await response.json();

        if (!Array.isArray(listeVariables)) {
            throw new Error("Liste des variables invalide.");
        }

        // Réinitialisation des anciens graphiques

        for (const element of cartesSupervision.values()) {
            element.chart.destroy();
        }

        cartesSupervision.clear();

        conteneurGraphiques.replaceChildren();

        // Vérification des variables disponibles

        if (listeVariables.length === 0) {

            conteneurGraphiques.appendChild(
                creerElementSupervision(
                    "div",
                    "empty-state",
                    "Aucune variable configurée."
                )
            );

            indicateur.className = "live-indicator inactive";

            statutSupervision.textContent =
                "Aucune variable";

            return;
        }

        // Création des graphiques

        for (const variable of listeVariables) {

            const element = creerCarteSupervision(variable);

            cartesSupervision.set(
                variable.variable_id,
                element
            );

            try {

                const responseMesures = await fetch(
                    `/api/mesures/${variable.variable_id}?limit=50`
                );

                if (!responseMesures.ok) {
                    throw new Error(
                        `Erreur HTTP ${responseMesures.status}`
                    );
                }

                const data = await responseMesures.json();

                const mesures = data.mesures;

                if (!Array.isArray(mesures)) {
                    throw new Error("Mesures invalides.");
                }

                // Nombre de mesures affichées

                element.compteur.textContent =
                    `${mesures.length} mesure(s)`;

                if (mesures.length === 0) {
                    continue;
                }

                // Dernière valeur enregistrée

                const derniereMesure =
                    mesures[mesures.length - 1];

                element.valeur.textContent =
                    derniereMesure.valeur;

                element.horodatage.textContent =
                    "Dernière mesure : " +
                    new Date(
                        derniereMesure.horodatage
                    ).toLocaleString("fr-FR");

                // Axe horizontal

                element.chart.data.labels = mesures.map(
                    mesure => new Date(
                        mesure.horodatage
                    ).toLocaleTimeString("fr-FR")
                );

                // Axe vertical

                element.chart.data.datasets[0].data =
                    mesures.map(
                        mesure => Number(mesure.valeur)
                    );

                element.chart.update();

            } catch (error) {

                element.carte.appendChild(
                    creerElementSupervision(
                        "div",
                        "chart-error",
                        error.message
                    )
                );

                console.error(error);
            }
        }

        // État de la supervision

        indicateur.className = "live-indicator inactive";

        statutSupervision.textContent = "Données chargées";

        document.getElementById("last-refresh").textContent =
            "Dernière actualisation : " +
            new Date().toLocaleTimeString("fr-FR");

    } catch (error) {

        indicateur.className = "live-indicator error";

        statutSupervision.textContent = "Erreur de chargement";

        console.error(
            "Erreur de supervision :",
            error
        );
    }
}

/* Initialisation des graphiques */

/* ==============================
   Actualisation automatique des graphiques
   ============================== */

async function actualiserGraphiquesSupervision() {

    await chargerGraphiquesSupervision();

    setTimeout(actualiserGraphiquesSupervision, 3000);
}

actualiserGraphiquesSupervision();
