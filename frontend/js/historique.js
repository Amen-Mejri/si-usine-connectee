/* ==============================
   Module Historique des données
   ============================== */

(() => {

    const conteneur = document.getElementById("historique");

    if (!conteneur) {
        return;
    }

    let graphique = null;

    let rechercheActuelle = null;

    let pageActuelle = 1;

    let totalPages = 0;

    let chargementEnCours = false;

    let exportEnCours = false;

    let moduleInitialise = false;

    let initialisationEnCours = false;

    let elements = {};


    /* ==============================
       Fonctions utilitaires
       ============================== */

    async function requeteHistorique(url) {

        const response = await fetch(url, {
            cache: "no-store",
            credentials: "same-origin"
        });

        if (response.status === 401) {

            window.location.href = "/";

            throw new Error("Session expirée.");
        }

        if (!response.ok) {

            const erreur = await response.json()
                .catch(() => ({}));

            throw new Error(
                erreur.message ||
                `Erreur HTTP ${response.status}`
            );
        }

        return await response.json();
    }


    function creerElement(tag, texte = "") {

        const element = document.createElement(tag);

        element.textContent = texte;

        return element;
    }


    /* ==============================
       Formatage des valeurs
       ============================== */

    function formaterValeur(valeur, unite = "") {

    if (
        valeur === null ||
        valeur === undefined ||
        valeur === ""
    ) {
        return "—";
    }

    const nombre = Number(valeur);

    if (!Number.isFinite(nombre)) {
        return "—";
    }

    const uniteNormalisee = String(unite)
        .trim()
        .toLowerCase();

    // Température et humidité : deux décimales

    if (
        uniteNormalisee === "°c" ||
        uniteNormalisee === "°f" ||
        uniteNormalisee === "%"
    ) {
        return nombre.toLocaleString("fr-FR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    // Autres variables : précision adaptative

    return nombre.toLocaleString("fr-FR", {
        maximumSignificantDigits: 6
    });
}


    function formaterValeurAvecUnite(
        valeur,
        unite = ""
    ) {

        const texte = formaterValeur(
            valeur,
            unite
        );

        if (texte === "—") {
            return texte;
        }

        return texte + (unite ? " " + unite : "");
    }


    function formaterNombre(nombre) {

        return Number(nombre).toLocaleString("fr-FR");
    }


    /* ==============================
       Formatage des dates
       ============================== */

    function formaterDateLocale(date) {

        const objetDate = new Date(date);

        if (!Number.isFinite(objetDate.getTime())) {
            return "—";
        }

        return objetDate.toLocaleString("fr-FR", {

            day: "2-digit",

            month: "2-digit",

            year: "numeric",

            hour: "2-digit",

            minute: "2-digit",

            second: "2-digit"
        });
    }


    function formaterHorodatage(date) {

        const objetDate = new Date(date);

        if (!Number.isFinite(objetDate.getTime())) {
            return "—";
        }

        const millisecondes = String(
            objetDate.getMilliseconds()
        ).padStart(3, "0");

        return (
            formaterDateLocale(objetDate) +
            "." +
            millisecondes
        );
    }


    // Conversion au format datetime-local
    // sans décalage lié à UTC.

    function dateVersInput(date) {

        const annee = date.getFullYear();

        const mois = String(
            date.getMonth() + 1
        ).padStart(2, "0");

        const jour = String(
            date.getDate()
        ).padStart(2, "0");

        const heures = String(
            date.getHours()
        ).padStart(2, "0");

        const minutes = String(
            date.getMinutes()
        ).padStart(2, "0");

        return (
            `${annee}-${mois}-${jour}` +
            `T${heures}:${minutes}`
        );
    }


    /* ==============================
       Gestion des messages
       ============================== */

    function afficherMessage(
        message,
        type = "info"
    ) {

        elements.message.textContent = message;

        elements.message.className =
            `historique-message ${type}`;

        elements.message.hidden = false;
    }


    function masquerMessage() {

        elements.message.hidden = true;

        elements.message.textContent = "";
    }


    /* ==============================
       Récupération des éléments HTML
       ============================== */

    function recupererElements() {

        elements = {

            formulaire:
                document.getElementById(
                    "historique-form"
                ),

            variable:
                document.getElementById(
                    "historique-variable"
                ),

            debut:
                document.getElementById(
                    "historique-debut"
                ),

            fin:
                document.getElementById(
                    "historique-fin"
                ),

            rechercher:
                document.getElementById(
                    "historique-rechercher"
                ),

            exporter:
                document.getElementById(
                    "historique-exporter"
                ),

            message:
                document.getElementById(
                    "historique-message"
                ),

            etatVide:
                document.getElementById(
                    "historique-etat-vide"
                ),

            resultats:
                document.getElementById(
                    "historique-resultats"
                ),

            total:
                document.getElementById(
                    "historique-total"
                ),

            minimum:
                document.getElementById(
                    "historique-minimum"
                ),

            moyenne:
                document.getElementById(
                    "historique-moyenne"
                ),

            maximum:
                document.getElementById(
                    "historique-maximum"
                ),

            titreGraphique:
                document.getElementById(
                    "historique-titre-graphique"
                ),

            periode:
                document.getElementById(
                    "historique-periode"
                ),

            aggregation:
                document.getElementById(
                    "historique-aggregation"
                ),

            canvas:
                document.getElementById(
                    "historique-chart"
                ),

            infoGraphique:
                document.getElementById(
                    "historique-info-graphique"
                ),

            limite:
                document.getElementById(
                    "historique-limite"
                ),

            tableau:
                document.getElementById(
                    "historique-table-body"
                ),

            paginationInfo:
                document.getElementById(
                    "historique-pagination-info"
                ),

            premierePage:
                document.getElementById(
                    "historique-premiere-page"
                ),

            pagePrecedente:
                document.getElementById(
                    "historique-page-precedente"
                ),

            pageActuelle:
                document.getElementById(
                    "historique-page-actuelle"
                ),

            pageSuivante:
                document.getElementById(
                    "historique-page-suivante"
                ),

            dernierePage:
                document.getElementById(
                    "historique-derniere-page"
                )
        };

        // Vérification de la présence des éléments

        for (const [nom, element] of Object.entries(elements)) {

            if (!element) {

                throw new Error(
                    `Élément Historique introuvable : ${nom}`
                );
            }
        }
    }


    /* ==============================
       Initialisation des dates
       ============================== */

    function initialiserDates() {

        const maintenant = new Date();

        const debut = new Date(
            maintenant.getTime() -
            24 * 60 * 60 * 1000
        );

        // Arrondir la date de fin à la minute
        // suivante pour inclure les mesures récentes.

        const fin = new Date(maintenant);

        fin.setSeconds(0, 0);

        fin.setMinutes(fin.getMinutes() + 1);

        elements.debut.value = dateVersInput(debut);

        elements.fin.value = dateVersInput(fin);
    }


    /* ==============================
   Chargement des variables
   ============================== */

async function chargerVariables() {

    const selectionActuelle =
        elements.variable.value;

    const variables = await requeteHistorique(
        "/api/variables"
    );

    if (!Array.isArray(variables)) {

        throw new Error(
            "Liste des variables invalide."
        );
    }

    const fragment =
        document.createDocumentFragment();

    const optionInitiale =
        creerElement(
            "option",
            "Sélectionner une variable"
        );

    optionInitiale.value = "";

    fragment.appendChild(optionInitiale);

    for (const variable of variables) {

        let libelle = variable.nom;

        // Ajouter le nom de l'automate associé.

        if (variable.automate_nom) {

            libelle += ` — ${variable.automate_nom}`;

        } else {

            libelle += " — Non associé";
        }

        // Ajouter l'unité de mesure.

        if (variable.unite) {

            libelle += ` (${variable.unite})`;
        }

        // Identifier les variables inactives.

        if (!variable.active) {

            libelle += " — Inactive";
        }

        const option = creerElement(
            "option",
            libelle
        );

        option.value = String(variable.id);

        fragment.appendChild(option);
    }

    elements.variable.replaceChildren(fragment);

    // Conserver la sélection précédente.

    const selectionExiste = variables.some(
        variable =>
            String(variable.id) === selectionActuelle
    );

    if (selectionExiste) {

        elements.variable.value =
            selectionActuelle;

    } else if (variables.length > 0) {

        elements.variable.value =
            String(variables[0].id);
    }

    elements.rechercher.disabled =
        variables.length === 0;

    if (variables.length === 0) {

        afficherMessage(
            "Aucune variable configurée.",
            "warning"
        );
    }
}


    /* ==============================
       Validation des filtres
       ============================== */

    function recupererFiltres() {

        const id = Number(elements.variable.value);

        const debut = elements.debut.value;

        const fin = elements.fin.value;

        if (!Number.isInteger(id) || id < 1) {

            throw new Error(
                "Veuillez sélectionner une variable."
            );
        }

        if (!debut || !fin) {

            throw new Error(
                "Veuillez renseigner les dates de début et de fin."
            );
        }

        if (
            !Number.isFinite(new Date(debut).getTime()) ||
            !Number.isFinite(new Date(fin).getTime())
        ) {

            throw new Error(
                "Les dates sélectionnées sont invalides."
            );
        }

        if (debut >= fin) {

            throw new Error(
                "La date de fin doit être postérieure à la date de début."
            );
        }

        return {

            id,

            debut,

            fin
        };
    }


    /* ==============================
       Gestion du chargement
       ============================== */

    function definirChargement(actif) {

        chargementEnCours = actif;

        elements.rechercher.disabled =
            actif || exportEnCours ||
            elements.variable.options.length <= 1;

        elements.rechercher.textContent =
            actif
                ? "Chargement..."
                : "Rechercher";

        elements.exporter.disabled =
            actif ||
            exportEnCours ||
            !rechercheActuelle ||
            totalPages === 0;

        elements.variable.disabled =
            actif || exportEnCours;

        elements.debut.disabled =
            actif || exportEnCours;

        elements.fin.disabled =
            actif || exportEnCours;

        elements.limite.disabled =
            actif || exportEnCours;

        actualiserBoutonsPagination();
    }


    /* ==============================
       Affichage des statistiques
       ============================== */

    function afficherStatistiques(data) {

        const statistiques = data.statistiques;

        const unite = data.variable.unite || "";

        elements.total.textContent =
            formaterNombre(
                statistiques.total_mesures
            );

        elements.minimum.textContent =
            formaterValeurAvecUnite(
                statistiques.minimum,
                unite
            );

        elements.moyenne.textContent =
            formaterValeurAvecUnite(
                statistiques.moyenne,
                unite
            );

        elements.maximum.textContent =
            formaterValeurAvecUnite(
                statistiques.maximum,
                unite
            );
    }


    /* ==============================
       Dégradé du graphique
       ============================== */

    function creerDegrade(context) {

        const { ctx, chartArea } = context.chart;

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
       Calcul de l'échelle verticale
       ============================== */

    function calculerEchelleY(valeurs, unite) {

        if (valeurs.length === 0) {

            return {};
        }

        const minimum = Math.min(...valeurs);

        const maximum = Math.max(...valeurs);

        const amplitude = maximum - minimum;

        const centre = (minimum + maximum) / 2;

        const temperature =
            ["°C", "°F", "K"].includes(unite);

        const amplitudeMinimale = temperature

            ? Math.max(
                Math.abs(centre) * 0.025,
                0.5
            )

            : Math.max(
                Math.abs(centre) * 0.025,
                0.000001
            );

        const amplitudeFinale = Math.max(
            amplitude * 1.2,
            amplitudeMinimale
        );

        return {

            min:
                centre - amplitudeFinale / 2,

            max:
                centre + amplitudeFinale / 2
        };
    }


    /* ==============================
       Formatage de l'axe temporel
       ============================== */

    function formaterAxeTemps(
        valeur,
        duree
    ) {

        const date = new Date(Number(valeur));

        if (duree <= 24 * 60 * 60 * 1000) {

            return date.toLocaleTimeString("fr-FR", {

                hour: "2-digit",

                minute: "2-digit",

                ...(duree <= 10 * 60 * 1000
                    ? { second: "2-digit" }
                    : {})
            });
        }

        return date.toLocaleString("fr-FR", {

            day: "2-digit",

            month: "2-digit",

            ...(duree <= 7 * 24 * 60 * 60 * 1000
                ? {
                    hour: "2-digit",
                    minute: "2-digit"
                }
                : {})
        });
    }


    /* ==============================
       Affichage du graphique
       ============================== */

    function afficherGraphique(data) {

        if (typeof Chart === "undefined") {

            throw new Error(
                "Chart.js non chargé."
            );
        }

        const variable = data.variable;

        const unite = variable.unite || "";

        const agrege = Boolean(
            data.graphique_agrege
        );

        const points = data.graphique.filter(
            point =>
                point.valeur !== null &&
                Number.isFinite(Number(point.valeur)) &&
                Number.isFinite(
                    new Date(point.horodatage).getTime()
                )
        ).map(point => ({

            x: new Date(point.horodatage).getTime(),

            y: Number(point.valeur),

            minimum: Number(
                point.minimum ?? point.valeur
            ),

            maximum: Number(
                point.maximum ?? point.valeur
            ),

            nombre_mesures: Number(
                point.nombre_mesures ?? 1
            )
        })).sort(
            (a, b) => a.x - b.x
        );

        elements.titreGraphique.textContent =
            `Évolution — ${variable.nom}`;

        elements.periode.textContent =

            formaterDateLocale(
                data.periode.debut.replace(" ", "T")
            ) +

            " — " +

            formaterDateLocale(
                data.periode.fin.replace(" ", "T")
            );

        elements.aggregation.hidden = !agrege;


        /* Informations sur les données */

        if (points.length === 0) {

            elements.infoGraphique.textContent =
                "Aucune mesure enregistrée sur cette période.";

        } else if (agrege) {

            elements.infoGraphique.textContent =

                `${formaterNombre(points.length)} points ` +

                `agrégés représentant ` +

                `${formaterNombre(data.statistiques.total_mesures)} mesures. ` +

                "La courbe représente les moyennes par intervalle. " +

                "Les valeurs minimales et maximales sont disponibles au survol.";

        } else {

            elements.infoGraphique.textContent =

                `${formaterNombre(points.length)} mesures affichées. ` +

                "Survolez le graphique pour consulter les valeurs détaillées.";
        }


        /* Calcul des limites des axes */

        const valeurs = points.flatMap(
            point => [
                point.y,
                point.minimum,
                point.maximum
            ]
        ).filter(Number.isFinite);

        const echelleY = calculerEchelleY(
            valeurs,
            unite
        );

        let premierTemps;

        let dernierTemps;

        if (points.length > 0) {

            premierTemps = points[0].x;

            dernierTemps =
                points[points.length - 1].x;

            if (premierTemps === dernierTemps) {

                const marge = Math.max(
                    1000,
                    Number(variable.frequence) * 1000
                );

                premierTemps -= marge;

                dernierTemps += marge;
            }

        } else {

            premierTemps = new Date(
                data.periode.debut.replace(" ", "T")
            ).getTime();

            dernierTemps = new Date(
                data.periode.fin.replace(" ", "T")
            ).getTime();
        }

        const duree = dernierTemps - premierTemps;


        /* Suppression de l'ancien graphique */

        if (graphique) {

            graphique.destroy();

            graphique = null;
        }


        /* Création du graphique */

        graphique = new Chart(elements.canvas, {

            type: "line",

            data: {

                datasets: [{

                    label: agrege
                        ? `${variable.nom} — Moyenne`
                        : variable.nom,

                    data: points,

                    borderColor: "#2563eb",

                    backgroundColor: creerDegrade,

                    borderWidth: 2,

                    borderJoinStyle: "round",

                    borderCapStyle: "round",

                    fill: true,

                    tension: 0,

                    spanGaps: true,

                    pointRadius:
                        points.length === 1 ? 4 : 0,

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

                        top: 10,

                        right: 12,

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

                        callbacks: {

                            title: function(items) {

                                if (!items.length) {

                                    return "";
                                }

                                return formaterHorodatage(
                                    items[0].parsed.x
                                );
                            },

                            label: function(context) {

                                const point = context.raw;

                                if (!agrege) {

                                    return (

                                        variable.nom +

                                        " : " +

                                        formaterValeurAvecUnite(
                                            point.y,
                                            unite
                                        )
                                    );
                                }

                                return [

                                    "Moyenne : " +
                                    formaterValeurAvecUnite(
                                        point.y,
                                        unite
                                    ),

                                    "Minimum : " +
                                    formaterValeurAvecUnite(
                                        point.minimum,
                                        unite
                                    ),

                                    "Maximum : " +
                                    formaterValeurAvecUnite(
                                        point.maximum,
                                        unite
                                    ),

                                    "Nombre de mesures : " +
                                    formaterNombre(
                                        point.nombre_mesures
                                    )
                                ];
                            }
                        }
                    }
                },

                scales: {

                    x: {

                        type: "linear",

                        min: premierTemps,

                        max: dernierTemps,

                        border: {

                            display: false
                        },

                        grid: {

                            display: false,

                            drawTicks: false
                        },

                        ticks: {

                            color: "#64748b",

                            padding: 12,

                            maxTicksLimit: 7,

                            maxRotation: 0,

                            minRotation: 0,

                            font: {

                                size: 11
                            },

                            callback: function(valeur) {

                                return formaterAxeTemps(
                                    valeur,
                                    duree
                                );
                            }
                        }
                    },

                    y: {

                        beginAtZero: false,

                        ...echelleY,

                        title: {

                            display: Boolean(unite),

                            text: unite,

                            color: "#64748b"
                        },

                        border: {

                            display: false
                        },

                        grid: {

                            color:
                                "rgba(148, 163, 184, 0.18)",

                            drawTicks: false
                        },

                        ticks: {

                            color: "#64748b",

                            padding: 10,

                            maxTicksLimit: 6,

                            font: {

                                size: 11
                            },

                            callback: function(valeur) {

                                return formaterValeur(
                                    valeur,
                                    unite
                                );
                            }
                        }
                    }
                }
            }
        });
    }


    /* ==============================
       Affichage du tableau
       ============================== */

    function afficherTableau(data) {

        const mesures = data.mesures;

        const variable = data.variable;

        const fragment =
            document.createDocumentFragment();

        if (mesures.length === 0) {

            const ligne = creerElement("tr");

            const cellule = creerElement(
                "td",
                "Aucune mesure disponible."
            );

            cellule.colSpan = 4;

            ligne.appendChild(cellule);

            fragment.appendChild(ligne);

        } else {

            for (const mesure of mesures) {

                const ligne = creerElement("tr");

                ligne.append(

                    creerElement(
                        "td",
                        formaterHorodatage(
                            mesure.horodatage
                        )
                    ),

                    creerElement(
                        "td",
                        variable.nom
                    ),

                    creerElement(
                        "td",
                        formaterValeur(
                            mesure.valeur,
                            variable.unite || ""
                        )
                    ),

                    creerElement(
                        "td",
                        variable.unite || "—"
                    )
                );

                fragment.appendChild(ligne);
            }
        }

        elements.tableau.replaceChildren(fragment);
    }


    /* ==============================
       Gestion de la pagination
       ============================== */

    function actualiserBoutonsPagination() {

        const bloque =
            chargementEnCours ||
            exportEnCours ||
            !rechercheActuelle ||
            totalPages === 0;

        elements.premierePage.disabled =
            bloque || pageActuelle <= 1;

        elements.pagePrecedente.disabled =
            bloque || pageActuelle <= 1;

        elements.pageSuivante.disabled =
            bloque || pageActuelle >= totalPages;

        elements.dernierePage.disabled =
            bloque || pageActuelle >= totalPages;
    }


    function afficherPagination(data) {

        const pagination = data.pagination;

        pageActuelle = Number(pagination.page);

        totalPages = Number(pagination.total_pages);

        const total = Number(
            pagination.total_mesures
        );

        const limite = Number(
            pagination.limite
        );

        if (total === 0) {

            elements.paginationInfo.textContent =
                "0 mesure";

            elements.pageActuelle.textContent =
                "Page 0 / 0";

        } else {

            const premiereMesure =
                (pageActuelle - 1) * limite + 1;

            const derniereMesure = Math.min(
                pageActuelle * limite,
                total
            );

            elements.paginationInfo.textContent =

                `${formaterNombre(premiereMesure)}–` +

                `${formaterNombre(derniereMesure)} sur ` +

                `${formaterNombre(total)} mesures`;

            elements.pageActuelle.textContent =

                `Page ${pageActuelle} / ${totalPages}`;
        }

        actualiserBoutonsPagination();
    }


    /* ==============================
       Recherche historique
       ============================== */

    async function rechercherHistorique(
        page = 1,
        nouvelleRecherche = false
    ) {

        if (
            chargementEnCours ||
            exportEnCours
        ) {

            return;
        }

        masquerMessage();

        try {

            const filtres = nouvelleRecherche

                ? recupererFiltres()

                : rechercheActuelle;

            if (!filtres) {

                return;
            }

            definirChargement(true);

            const parametres = new URLSearchParams({

                debut: filtres.debut,

                fin: filtres.fin,

                page: String(page),

                limit: elements.limite.value
            });

            const data = await requeteHistorique(

                `/api/mesures/historique/${filtres.id}` +

                `?${parametres.toString()}`
            );

            if (
                !data.variable ||
                !data.statistiques ||
                !data.pagination ||
                !Array.isArray(data.mesures) ||
                !Array.isArray(data.graphique)
            ) {

                throw new Error(
                    "Réponse historique invalide."
                );
            }


            /* Affichage des résultats */

            elements.etatVide.hidden = true;

            elements.resultats.hidden = false;

            afficherStatistiques(data);

            // Recréer le graphique uniquement
            // lors d'une nouvelle recherche.

            if (nouvelleRecherche || !graphique) {

                afficherGraphique(data);
            }

            afficherTableau(data);

            afficherPagination(data);

            rechercheActuelle = { ...filtres };


            /* Message de résultat */

            if (data.statistiques.total_mesures === 0) {

                afficherMessage(

                    "Aucune mesure enregistrée pour cette période.",

                    "warning"
                );

            } else if (nouvelleRecherche) {

                afficherMessage(

                    `${formaterNombre(data.statistiques.total_mesures)} ` +

                    "mesure(s) trouvée(s).",

                    "success"
                );
            }

        } catch (error) {

            // Éviter de conserver des résultats
            // incohérents après une recherche échouée.

            reinitialiserRecherche();

            afficherMessage(
                error.message,
                "error"
            );

            console.error(
                "[Historique] Erreur de recherche :",
                error
            );

        } finally {

            definirChargement(false);
        }
    }


    /* ==============================
       Export CSV
       ============================== */

    async function exporterCSV() {

        if (
            !rechercheActuelle ||
            chargementEnCours ||
            exportEnCours ||
            totalPages === 0
        ) {

            return;
        }

        exportEnCours = true;

        masquerMessage();

        definirChargement(false);

        elements.exporter.textContent =
            "Export en cours...";

        try {

            const parametres = new URLSearchParams({

                debut: rechercheActuelle.debut,

                fin: rechercheActuelle.fin
            });

            const response = await fetch(

                `/api/mesures/export/${rechercheActuelle.id}` +

                `?${parametres.toString()}`,

                {

                    cache: "no-store",

                    credentials: "same-origin"
                }
            );

            if (response.status === 401) {

                window.location.href = "/";

                throw new Error("Session expirée.");
            }

            if (!response.ok) {

                const erreur = await response.json()
                    .catch(() => ({}));

                throw new Error(

                    erreur.message ||

                    `Erreur HTTP ${response.status}`
                );
            }

            const typeContenu =
                response.headers.get("Content-Type") || "";

            if (!typeContenu.includes("text/csv")) {

                throw new Error(
                    "Le fichier reçu n'est pas un CSV valide."
                );
            }


            /* Récupération du nom du fichier */

            const disposition =
                response.headers.get(
                    "Content-Disposition"
                ) || "";

            const correspondance =
                disposition.match(
                    /filename="([^"]+)"/i
                );

            const nomFichier = correspondance

                ? correspondance[1]

                : "historique_mesures.csv";


            /* Téléchargement du fichier */

            const blob = await response.blob();

            const url = URL.createObjectURL(blob);

            const lien = document.createElement("a");

            lien.href = url;

            lien.download = nomFichier;

            document.body.appendChild(lien);

            lien.click();

            lien.remove();

            setTimeout(() => {

                URL.revokeObjectURL(url);

            }, 1000);

            afficherMessage(

                "Téléchargement du fichier CSV lancé.",

                "success"
            );

        } catch (error) {

            afficherMessage(
                error.message,
                "error"
            );

            console.error(
                "[Historique] Erreur d'export :",
                error
            );

        } finally {

            exportEnCours = false;

            elements.exporter.textContent =
                "Exporter CSV";

            definirChargement(false);
        }
    }


    /* ==============================
       Réinitialisation des résultats
       ============================== */

    function reinitialiserRecherche() {

        rechercheActuelle = null;

        pageActuelle = 1;

        totalPages = 0;

        elements.resultats.hidden = true;

        elements.etatVide.hidden = false;

        elements.exporter.disabled = true;

        if (graphique) {

            graphique.destroy();

            graphique = null;
        }

        masquerMessage();

        actualiserBoutonsPagination();
    }


    /* ==============================
       Gestion des événements
       ============================== */

    function initialiserEvenements() {

        // Nouvelle recherche

        elements.formulaire.addEventListener(
            "submit",
            event => {

                event.preventDefault();

                rechercherHistorique(1, true);
            }
        );


        // Export CSV

        elements.exporter.addEventListener(
            "click",
            exporterCSV
        );


        // Première page

        elements.premierePage.addEventListener(
            "click",
            () => rechercherHistorique(1)
        );


        // Page précédente

        elements.pagePrecedente.addEventListener(
            "click",
            () => {

                if (pageActuelle > 1) {

                    rechercherHistorique(
                        pageActuelle - 1
                    );
                }
            }
        );


        // Page suivante

        elements.pageSuivante.addEventListener(
            "click",
            () => {

                if (pageActuelle < totalPages) {

                    rechercherHistorique(
                        pageActuelle + 1
                    );
                }
            }
        );


        // Dernière page

        elements.dernierePage.addEventListener(
            "click",
            () => {

                if (totalPages > 0) {

                    rechercherHistorique(
                        totalPages
                    );
                }
            }
        );


        // Modification du nombre de mesures
        // affichées par page

        elements.limite.addEventListener(
            "change",
            () => {

                if (rechercheActuelle) {

                    rechercherHistorique(1);
                }
            }
        );


        // Réinitialisation après modification
        // des filtres de recherche

        const filtres = [

            elements.variable,

            elements.debut,

            elements.fin
        ];

        for (const filtre of filtres) {

            filtre.addEventListener(
                "change",
                reinitialiserRecherche
            );
        }
    }


    /* ==============================
       Chargement du fragment HTML
       ============================== */

    async function initialiserHistorique() {

        if (
            moduleInitialise ||
            initialisationEnCours
        ) {

            return;
        }

        initialisationEnCours = true;

        try {

            const response = await fetch(
                "historique.html",
                {

                    cache: "no-store",

                    credentials: "same-origin"
                }
            );

            if (!response.ok) {

                throw new Error(
                    "Impossible de charger historique.html."
                );
            }

            const html = await response.text();

            // Chargement d'un fragment HTML local
            // appartenant à l'application.

            conteneur.innerHTML = html;

            recupererElements();

            initialiserDates();

            await chargerVariables();

            initialiserEvenements();

            moduleInitialise = true;

            console.log(
                "[Historique] Module initialisé."
            );

        } catch (error) {

            const message = creerElement(

                "div",

                "Impossible de charger le module Historique : " +

                error.message
            );

            message.className = "panel";

            conteneur.replaceChildren(message);

            console.error(
                "[Historique] Erreur d'initialisation :",
                error
            );

        } finally {

            initialisationEnCours = false;
        }
    }


    /* ==============================
       Activation de la page
       ============================== */

    async function activerHistorique() {

        if (!moduleInitialise) {

            await initialiserHistorique();

            return;
        }

        if (
            chargementEnCours ||
            exportEnCours
        ) {

            return;
        }

        try {

            const ancienneSelection =
                elements.variable.value;

            // Actualiser la liste pour tenir compte
            // des modifications de configuration.

            await chargerVariables();

            if (
                ancienneSelection !==
                elements.variable.value
            ) {

                reinitialiserRecherche();
            }

            // Redimensionnement après réaffichage
            // d'une page précédemment masquée.

            if (graphique) {

                graphique.resize();
            }

        } catch (error) {

            afficherMessage(
                error.message,
                "error"
            );
        }
    }


    /* ==============================
       Surveillance de la navigation
       ============================== */

    let pageVisible =
        conteneur.classList.contains("active");

    const observateur = new MutationObserver(() => {

        const active =
            conteneur.classList.contains("active");

        if (active && !pageVisible) {

            activerHistorique();
        }

        pageVisible = active;
    });

    observateur.observe(conteneur, {

        attributes: true,

        attributeFilter: ["class"]
    });


    /* ==============================
       Initialisation
       ============================== */

    if (pageVisible) {

        activerHistorique();
    }

})();