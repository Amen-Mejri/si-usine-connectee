/* ==============================
   Module de supervision
   ============================== */

(() => {

    const conteneurGraphiques =
        document.getElementById("charts-container");

    const indicateur =
        document.getElementById("live-indicator");

    const statutSupervision =
        document.getElementById("supervision-status");

    const cartesSupervision = new Map();

    const INTERVALLE_CONFIGURATION = 3000;
    const INTERVALLE_STATISTIQUES = 3000;
    const LIMITE_MESURES = 50;

    let erreurConfiguration = false;


    /* ==============================
       Fonctions utilitaires
       ============================== */

    async function requeteSupervision(url) {

        const response = await fetch(url, {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error(`Erreur HTTP ${response.status}`);
        }

        return await response.json();
    }


    function creerElement(tag, classe, texte = "") {

        const element = document.createElement(tag);

        element.className = classe;
        element.textContent = texte;

        return element;
    }


    function obtenirIntervalle(variable) {

        return Math.max(
            1,
            Number(variable.frequence) || 5
        ) * 1000;
    }


    /* ==============================
       Formatage des valeurs
       ============================== */

    function formaterValeur(valeur, unite = "") {

        const nombre = Number(valeur);

        if (!Number.isFinite(nombre)) {
            return "—";
        }

        const temperature =
            ["°C", "°F", "K"].includes(unite);

        if (temperature) {
            return nombre.toFixed(2);
        }

        return nombre.toLocaleString("fr-FR", {
            maximumSignificantDigits: 8
        });
    }


    /* ==============================
       Calcul de l'échelle verticale
       ============================== */

    function calculerEchelleY(valeurs, unite) {

        if (valeurs.length === 0) {

            return {
                min: undefined,
                max: undefined
            };
        }

        const minimum = Math.min(...valeurs);
        const maximum = Math.max(...valeurs);

        const moyenne =
            valeurs.reduce(
                (somme, valeur) => somme + valeur,
                0
            ) / valeurs.length;

        const amplitude = maximum - minimum;

        // Éviter d'amplifier excessivement
        // les petites variations du signal.

        const temperature =
            ["°C", "°F", "K"].includes(unite);

        const amplitudeMinimale = temperature
            ? Math.max(Math.abs(moyenne) * 0.025, 0.5)
            : Math.max(
                Math.abs(moyenne) * 0.025,
                amplitude * 1.2,
                0.000001
            );

        const amplitudeFinale = Math.max(
            amplitude * 1.2,
            amplitudeMinimale
        );

        const centre = (minimum + maximum) / 2;

        return {
            min: centre - amplitudeFinale / 2,
            max: centre + amplitudeFinale / 2
        };
    }


    /* ==============================
       Détection des interruptions
       d'acquisition
       ============================== */

    function preparerDonneesGraphique(mesures, variable) {

        const donnees = [];

        const seuilInterruption =
            obtenirIntervalle(variable) * 2.5;

        let precedent = null;

        for (const mesure of mesures) {

            const point = {
                x: new Date(mesure.horodatage).getTime(),
                y: Number(mesure.valeur)
            };

            if (
                !Number.isFinite(point.x) ||
                !Number.isFinite(point.y)
            ) {
                continue;
            }

            // Identifier les interruptions
            // sans créer de fausses mesures.

            if (
                precedent &&
                point.x - precedent.x > seuilInterruption
            ) {

                donnees.push({
                    x: (precedent.x + point.x) / 2,
                    y: null
                });
            }

            donnees.push(point);

            precedent = point;
        }

        return donnees;
    }


    /* ==============================
       Création du dégradé graphique
       ============================== */

    function creerDegrade(context) {

        const chart = context.chart;

        const { ctx, chartArea } = chart;

        if (!chartArea) {
            return "rgba(37, 99, 235, 0.08)";
        }

        const degrade = ctx.createLinearGradient(
            0,
            chartArea.top,
            0,
            chartArea.bottom
        );

        degrade.addColorStop(
            0,
            "rgba(37, 99, 235, 0.18)"
        );

        degrade.addColorStop(
            1,
            "rgba(37, 99, 235, 0.01)"
        );

        return degrade;
    }


    /* ==============================
       Statistiques de supervision
       ============================== */

    async function chargerStatistiques() {

        try {

            const data = await requeteSupervision(
                "/api/mesures/statistiques"
            );

            document.getElementById("total-variables")
                .textContent = data.total_variables;

            document.getElementById("total-automates")
                .textContent = data.total_automates;

            document.getElementById("total-mesures")
                .textContent = data.total_mesures;

            const compteurErreurs =
                document.getElementById("total-erreurs");

            compteurErreurs.textContent =
                data.total_erreurs;

            compteurErreurs.style.color =
                data.total_erreurs > 0
                    ? "#dc2626"
                    : "#16a34a";

        } catch (error) {

            console.error(
                "Erreur de chargement des statistiques :",
                error
            );
        }
    }


    async function actualiserStatistiques() {

        await chargerStatistiques();

        setTimeout(
            actualiserStatistiques,
            INTERVALLE_STATISTIQUES
        );
    }


    /* ==============================
       Création d'un indicateur
       statistique
       ============================== */

    function creerIndicateurStatistique(libelle) {

        const bloc = creerElement(
            "div", "chart-stat-item"
        );

        const label = creerElement(
            "span", "chart-stat-label", libelle
        );

        const valeur = creerElement(
            "strong", "chart-stat-value", "—"
        );

        // La mise en forme est gérée
        // par dashboard.css.

        bloc.append(label, valeur);

        return {
            bloc,
            valeur
        };
    }


    /* ==============================
       Création des graphiques
       ============================== */

    function creerCarte(variable) {

        const carte = creerElement(
            "article", "chart-card"
        );

        const header = creerElement(
            "div", "chart-card-header"
        );

        const titre = creerElement(
            "h3", "chart-card-title", variable.nom
        );

        const statut = creerElement(
            "span",
            variable.active
                ? "status-active"
                : "status-inactive",
            variable.active
                ? "Active"
                : "Inactive"
        );

        header.append(titre, statut);


        /* Dernière valeur mesurée */

        const valeurContainer = creerElement(
            "div", "chart-value-container"
        );

        const valeur = creerElement(
            "strong", "chart-value", "—"
        );

        const unite = creerElement(
            "span", "chart-unit", variable.unite || ""
        );

        valeurContainer.append(valeur, unite);

        const horodatage = creerElement(
            "div",
            "chart-timestamp",
            "Dernière mesure : —"
        );


        /* Zone graphique */

        const wrapper = creerElement(
            "div", "chart-wrapper"
        );

        const canvas = document.createElement("canvas");

        wrapper.appendChild(canvas);


        /* Statistiques du graphique */

        const statistiques = creerElement(
            "div", "chart-statistics"
        );

        const minimum =
            creerIndicateurStatistique("Minimum");

        const moyenne =
            creerIndicateurStatistique("Moyenne");

        const maximum =
            creerIndicateurStatistique("Maximum");

        statistiques.append(
            minimum.bloc,
            moyenne.bloc,
            maximum.bloc
        );


        /* Pied de carte */

        const footer = creerElement(
            "div", "chart-card-footer"
        );

        const frequence = creerElement(
            "span",
            "chart-frequency",
            `Fréquence : ${variable.frequence} s`
        );

        const compteur = creerElement(
            "span",
            "chart-count",
            "0 mesure"
        );

        footer.append(frequence, compteur);

        const messageErreur = creerElement(
            "div", "chart-error"
        );

        messageErreur.hidden = true;

        carte.append(
            header,
            valeurContainer,
            horodatage,
            wrapper,
            statistiques,
            footer,
            messageErreur
        );

        conteneurGraphiques.appendChild(carte);


        /* Initialisation de Chart.js */

        const chart = new Chart(canvas, {

            type: "line",

            data: {

                datasets: [{

                    label: variable.nom,

                    data: [],

                    borderColor: "#2563eb",

                    backgroundColor: creerDegrade,

                    borderWidth: 2,

                    borderJoinStyle: "round",

                    borderCapStyle: "round",

                    fill: true,

                    // Pas de lissage artificiel
                    // des mesures industrielles.

                    tension: 0,

                    // Relier les mesures disponibles,
                    // même après une interruption.

                    spanGaps: true,

                    // Masquer les points sauf lorsqu'ils
                    // sont isolés ou survolés.

                    pointRadius: function(context) {

                        const donnees =
                            context.dataset.data;

                        const index =
                            context.dataIndex;

                        const point = donnees[index];

                        if (!point || point.y === null) {
                            return 0;
                        }

                        const precedent =
                            donnees[index - 1];

                        const suivant =
                            donnees[index + 1];

                        const isole =
                            (!precedent || precedent.y === null) &&
                            (!suivant || suivant.y === null);

                        return isole ? 3 : 0;
                    },

                    pointHoverRadius: 5,

                    pointHitRadius: 10,

                    pointBackgroundColor: "#2563eb",

                    pointBorderColor: "#ffffff",

                    pointBorderWidth: 2
                }]
            },

            options: {

                responsive: true,

                maintainAspectRatio: false,

                animation: false,

                interaction: {

                    mode: "nearest",

                    intersect: false,

                    axis: "x"
                },

                layout: {

                    padding: {

                        top: 8,

                        right: 8,

                        bottom: 4,

                        left: 4
                    }
                },

                plugins: {

                    legend: {

                        display: false
                    },

                    tooltip: {

                        backgroundColor: "#1e293b",

                        titleColor: "#f8fafc",

                        bodyColor: "#ffffff",

                        padding: 12,

                        cornerRadius: 8,

                        displayColors: false,

                        filter: function(item) {

                            return item.parsed.y !== null;
                        },

                        callbacks: {

                            title: function(items) {

                                if (!items.length) {
                                    return "";
                                }

                                return new Date(
                                    items[0].parsed.x
                                ).toLocaleString("fr-FR");
                            },

                            label: function(context) {

                                const unite =
                                    context.chart.options
                                        .scales.y.title.text || "";

                                return (
                                    context.dataset.label +
                                    " : " +
                                    formaterValeur(
                                        context.parsed.y,
                                        unite
                                    ) +
                                    (unite ? " " + unite : "")
                                );
                            }
                        }
                    }
                },

                scales: {

                    x: {

                        type: "linear",

                        bounds: "data",

                        offset: false,

                        title: {

                            display: false
                        },

                        border: {

                            display: false
                        },

                        grid: {

                            display: false,

                            drawTicks: false
                        },

                        ticks: {

                            color: "#64748b",

                            padding: 10,

                            count: 5,

                            autoSkip: false,

                            maxTicksLimit: 5,

                            maxRotation: 0,

                            minRotation: 0,

                            font: {

                                size: 11
                            },

                            callback: function(value) {

                                return new Date(
                                    Number(value)
                                ).toLocaleTimeString("fr-FR", {

                                    hour: "2-digit",

                                    minute: "2-digit",

                                    second: "2-digit"
                                });
                            }
                        }
                    },

                    y: {

                        beginAtZero: false,

                        title: {

                            display: Boolean(variable.unite),

                            text: variable.unite || "",

                            color: "#64748b",

                            font: {

                                size: 11
                            }
                        },

                        border: {

                            display: false
                        },

                        grid: {

                            color: "rgba(148, 163, 184, 0.18)",

                            drawTicks: false
                        },

                        ticks: {

                            color: "#64748b",

                            padding: 10,

                            maxTicksLimit: 6,

                            font: {

                                size: 11
                            },

                            callback: function(value) {

                                const unite =
                                    this.chart.options
                                        .scales.y.title.text || "";

                                return formaterValeur(
                                    value,
                                    unite
                                );
                            }
                        }
                    }
                }
            }
        });

        return {

            variable,

            carte,

            chart,

            titre,

            statut,

            valeur,

            unite,

            horodatage,

            frequence,

            compteur,

            minimum: minimum.valeur,

            moyenne: moyenne.valeur,

            maximum: maximum.valeur,

            messageErreur,

            timer: null,

            chargement: false,

            charge: false,

            supprime: false,

            erreur: false,

            dernierHorodatage: null
        };
    }


    /* ==============================
       Actualisation des statistiques
       d'un graphique
       ============================== */

    function actualiserStatistiquesGraphique(
        element,
        valeurs
    ) {

        if (valeurs.length === 0) {

            element.minimum.textContent = "—";

            element.moyenne.textContent = "—";

            element.maximum.textContent = "—";

            return;
        }

        const minimum = Math.min(...valeurs);

        const maximum = Math.max(...valeurs);

        const moyenne =
            valeurs.reduce(
                (somme, valeur) => somme + valeur,
                0
            ) / valeurs.length;

        const unite = element.variable.unite || "";

        const suffixe = unite ? " " + unite : "";

        element.minimum.textContent =
            formaterValeur(minimum, unite) + suffixe;

        element.moyenne.textContent =
            formaterValeur(moyenne, unite) + suffixe;

        element.maximum.textContent =
            formaterValeur(maximum, unite) + suffixe;
    }


    /* ==============================
       Actualisation des axes
       ============================== */

    function actualiserAxes(element, donnees) {

        const pointsValides = donnees.filter(
            point =>
                point.y !== null &&
                Number.isFinite(point.y) &&
                Number.isFinite(point.x)
        );

        const valeurs = pointsValides.map(
            point => point.y
        );

        const axeX = element.chart.options.scales.x;

        const axeY = element.chart.options.scales.y;

        if (pointsValides.length === 0) {

            delete axeX.min;
            delete axeX.max;

            delete axeY.min;
            delete axeY.max;

            return;
        }


        /* Échelle horizontale */

        const premierTemps = pointsValides[0].x;

        const dernierTemps =
            pointsValides[pointsValides.length - 1].x;

        if (premierTemps === dernierTemps) {

            const marge =
                obtenirIntervalle(element.variable);

            axeX.min = premierTemps - marge;

            axeX.max = dernierTemps + marge;

        } else {

            axeX.min = premierTemps;

            axeX.max = dernierTemps;
        }


        /* Échelle verticale */

        const echelle = calculerEchelleY(
            valeurs,
            element.variable.unite || ""
        );

        axeY.min = echelle.min;

        axeY.max = echelle.max;
    }


    /* ==============================
       État de la supervision
       ============================== */

    function actualiserEtatSupervision() {

        const elements = [...cartesSupervision.values()];

        if (erreurConfiguration) {

            indicateur.className = "live-indicator error";

            statutSupervision.textContent =
                "Erreur de chargement";

            return;
        }

        if (elements.length === 0) {

            indicateur.className =
                "live-indicator inactive";

            statutSupervision.textContent =
                "Aucune variable";

            return;
        }

        if (elements.some(element => element.erreur)) {

            indicateur.className =
                "live-indicator error";

            statutSupervision.textContent =
                "Erreur de récupération des mesures";

            return;
        }

        const nombreActives = elements.filter(
            element => element.variable.active
        ).length;

        if (nombreActives > 0) {

            indicateur.className =
                "live-indicator active";

            statutSupervision.textContent =
                `Actualisation active (${nombreActives})`;

        } else {

            indicateur.className =
                "live-indicator inactive";

            statutSupervision.textContent =
                "Aucune acquisition active";
        }
    }


    /* ==============================
       Chargement des mesures
       ============================== */

    async function chargerMesures(element) {

        // Empêcher les requêtes simultanées

        if (element.chargement || element.supprime) {
            return;
        }

        element.chargement = true;

        try {

            const id = element.variable.variable_id;

            const data = await requeteSupervision(
                `/api/mesures/${id}?limit=${LIMITE_MESURES}`
            );

            if (element.supprime) {
                return;
            }

            const mesures = data.mesures;

            if (!Array.isArray(mesures)) {

                throw new Error(
                    "Mesures invalides."
                );
            }

            // Préparation des données chronologiques

            const mesuresValides = mesures.filter(
                mesure =>
                    mesure.valeur !== null &&
                    mesure.valeur !== undefined &&
                    Number.isFinite(Number(mesure.valeur)) &&
                    Number.isFinite(
                        new Date(mesure.horodatage).getTime()
                    )
            ).sort(
                (a, b) =>
                    new Date(a.horodatage).getTime() -
                    new Date(b.horodatage).getTime()
            );

            element.compteur.textContent =
                `${mesuresValides.length} mesure(s)`;

            // Préparation du graphique avec détection
            // des interruptions d'acquisition

            const donnees = preparerDonneesGraphique(
                mesuresValides,
                element.variable
            );

            element.chart.data.datasets[0].data =
                donnees;

            // Calcul des statistiques

            const valeurs = mesuresValides.map(
                mesure => Number(mesure.valeur)
            );

            actualiserStatistiquesGraphique(
                element,
                valeurs
            );

            // Adaptation automatique des axes

            actualiserAxes(
                element,
                donnees
            );

            if (mesuresValides.length > 0) {

                const derniereMesure =
                    mesuresValides[mesuresValides.length - 1];

                element.valeur.textContent =
                    formaterValeur(
                        derniereMesure.valeur,
                        element.variable.unite || ""
                    );

                element.horodatage.textContent =
                    "Dernière mesure : " +
                    new Date(
                        derniereMesure.horodatage
                    ).toLocaleString("fr-FR");

                element.dernierHorodatage =
                    derniereMesure.horodatage;

            } else {

                element.valeur.textContent = "—";

                element.horodatage.textContent =
                    "Dernière mesure : —";

                element.dernierHorodatage = null;
            }

            // Actualisation sans recréer le graphique

            element.chart.update("none");

            element.messageErreur.hidden = true;

            element.erreur = false;

            element.charge = true;

            document.getElementById("last-refresh")
                .textContent =
                    "Dernière actualisation : " +
                    new Date().toLocaleTimeString("fr-FR");

        } catch (error) {

            if (element.supprime) {
                return;
            }

            element.erreur = true;

            element.messageErreur.textContent =
                error.message;

            element.messageErreur.hidden = false;

            console.error(
                "Erreur de récupération des mesures :",
                error
            );

        } finally {

            element.chargement = false;

            actualiserEtatSupervision();
        }
    }


    /* ==============================
       Gestion des actualisations
       ============================== */

    function arreterActualisation(element) {

        if (element.timer !== null) {

            clearTimeout(element.timer);

            element.timer = null;
        }
    }


    function programmerActualisation(element) {

        arreterActualisation(element);

        if (
            !element.variable.active ||
            element.supprime
        ) {
            return;
        }

        element.timer = setTimeout(async () => {

            element.timer = null;

            if (
                !element.variable.active ||
                element.supprime
            ) {
                return;
            }

            const debut = Date.now();

            await chargerMesures(element);

            // Prendre en compte la durée de la requête

            if (
                element.variable.active &&
                !element.supprime &&
                element.timer === null
            ) {

                const duree = Date.now() - debut;

                const delai = Math.max(
                    100,
                    obtenirIntervalle(element.variable) - duree
                );

                element.timer = setTimeout(() => {

                    element.timer = null;

                    lancerActualisation(element);

                }, delai);
            }

        }, obtenirIntervalle(element.variable));
    }


    async function lancerActualisation(element) {

        if (
            element.supprime ||
            !element.variable.active
        ) {
            return;
        }

        const debut = Date.now();

        await chargerMesures(element);

        if (
            element.variable.active &&
            !element.supprime &&
            element.timer === null
        ) {

            const delai = Math.max(
                100,
                obtenirIntervalle(element.variable) -
                (Date.now() - debut)
            );

            element.timer = setTimeout(() => {

                element.timer = null;

                lancerActualisation(element);

            }, delai);
        }
    }


    /* ==============================
       Modification d'une variable
       ============================== */

    function actualiserConfiguration(element, variable) {

        const ancienneVariable = element.variable;

        const frequenceModifiee =
            Number(ancienneVariable.frequence) !==
            Number(variable.frequence);

        const statutModifie =
            ancienneVariable.active !== variable.active;

        const affichageModifie =
            ancienneVariable.nom !== variable.nom ||
            ancienneVariable.unite !== variable.unite;

        element.variable = variable;

        element.titre.textContent = variable.nom;

        element.unite.textContent = variable.unite || "";

        element.statut.className =
            variable.active
                ? "status-active"
                : "status-inactive";

        element.statut.textContent =
            variable.active
                ? "Active"
                : "Inactive";

        element.frequence.textContent =
            `Fréquence : ${variable.frequence} s`;

        // Mise à jour du nom et de l'unité

        if (affichageModifie) {

            element.chart.data.datasets[0].label =
                variable.nom;

            element.chart.options.scales.y.title.text =
                variable.unite || "";

            element.chart.options.scales.y.title.display =
                Boolean(variable.unite);

            const donnees =
                element.chart.data.datasets[0].data;

            const valeurs = donnees.filter(
                point =>
                    point.y !== null &&
                    Number.isFinite(point.y)
            ).map(
                point => point.y
            );

            actualiserStatistiquesGraphique(
                element,
                valeurs
            );

            actualiserAxes(
                element,
                donnees
            );

            if (valeurs.length > 0) {

                element.valeur.textContent =
                    formaterValeur(
                        valeurs[valeurs.length - 1],
                        variable.unite || ""
                    );
            }

            element.chart.update("none");
        }

        // Adaptation de la fréquence sans
        // recharger la page

        if (statutModifie || frequenceModifiee) {

            arreterActualisation(element);

            if (variable.active) {

                lancerActualisation(element);

            } else {

                // Récupération des dernières mesures
                // avant l'arrêt de l'actualisation

                chargerMesures(element);
            }
        }
    }


    /* ==============================
       Suppression d'un graphique
       ============================== */

    function supprimerCarte(id) {

        const element = cartesSupervision.get(id);

        if (!element) {
            return;
        }

        element.supprime = true;

        arreterActualisation(element);

        element.chart.destroy();

        element.carte.remove();

        cartesSupervision.delete(id);
    }


    /* ==============================
       Synchronisation des variables
       ============================== */

    async function synchroniserVariables() {

        try {

            if (typeof Chart === "undefined") {

                throw new Error(
                    "Chart.js non chargé."
                );
            }

            const variables = await requeteSupervision(
                "/api/mesures/latest"
            );

            if (!Array.isArray(variables)) {

                throw new Error(
                    "Liste des variables invalide."
                );
            }

            const identifiants = new Set(
                variables.map(
                    variable => variable.variable_id
                )
            );

            // Supprimer les variables
            // qui n'existent plus

            for (const id of cartesSupervision.keys()) {

                if (!identifiants.has(id)) {

                    supprimerCarte(id);
                }
            }

            // Affichage en absence de variables

            if (variables.length === 0) {

                conteneurGraphiques.replaceChildren(

                    creerElement(
                        "div",
                        "empty-state",
                        "Aucune variable configurée."
                    )
                );

            } else {

                const messageVide =
                    conteneurGraphiques.querySelector(
                        ".empty-state"
                    );

                if (messageVide) {

                    messageVide.remove();
                }
            }

            // Création ou actualisation des cartes

            for (const variable of variables) {

                const id = variable.variable_id;

                if (!cartesSupervision.has(id)) {

                    const element = creerCarte(variable);

                    cartesSupervision.set(
                        id,
                        element
                    );

                    if (variable.active) {

                        lancerActualisation(element);

                    } else {

                        chargerMesures(element);
                    }

                } else {

                    const element =
                        cartesSupervision.get(id);

                    actualiserConfiguration(
                        element,
                        variable
                    );

                    // Une variable inactive conserve
                    // son historique.

                    if (!variable.active) {

                        if (
                            !element.charge ||
                            element.erreur ||
                            variable.horodatage !==
                            element.dernierHorodatage
                        ) {

                            chargerMesures(element);
                        }

                    } else if (
                        element.timer === null &&
                        !element.chargement
                    ) {

                        programmerActualisation(element);
                    }
                }
            }

            erreurConfiguration = false;

        } catch (error) {

            erreurConfiguration = true;

            console.error(
                "Erreur de synchronisation des variables :",
                error
            );

        } finally {

            actualiserEtatSupervision();
        }
    }


    /* ==============================
       Synchronisation automatique
       ============================== */

    async function actualiserConfigurationAutomatique() {

        await synchroniserVariables();

        setTimeout(
            actualiserConfigurationAutomatique,
            INTERVALLE_CONFIGURATION
        );
    }


    /* ==============================
       Initialisation
       ============================== */

    actualiserStatistiques();

    actualiserConfigurationAutomatique();

})();