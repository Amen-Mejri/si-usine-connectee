/* ==================================================
   INDUFLOW - FILTRAGE DE LA SUPERVISION PAR AUTOMATE
   ================================================== */

(() => {

    "use strict";

    const conteneur = document.getElementById(
        "charts-container"
    );

    if (!conteneur) {
        return;
    }

    let automates = [];

    let signatureAutomates = null;

    let chargement = false;

    const INTERVALLE = 3000;


    /* ==============================
       Création de la barre de filtrage
       ============================== */

    const barre = document.createElement("div");

    barre.className = "supervision-filter-bar";

    const groupe = document.createElement("div");

    groupe.className = "supervision-filter-group";

    const label = document.createElement("label");

    label.htmlFor = "supervision-automate-filter";

    label.textContent = "Filtrer par automate";

    const select = document.createElement("select");

    select.id = "supervision-automate-filter";

    select.appendChild(
        new Option("Tous les automates", "")
    );

    const compteur = document.createElement("span");

    compteur.className = "supervision-filter-count";

    compteur.setAttribute("aria-live", "polite");

    groupe.append(label, select);

    barre.append(groupe, compteur);

    conteneur.before(barre);


    /* ==============================
       Message en absence de résultats
       ============================== */

    const messageVide = document.createElement("div");

    messageVide.className =
        "empty-state supervision-filter-empty";

    messageVide.textContent =
        "Aucune variable associée à cet automate.";

    messageVide.hidden = true;

    conteneur.after(messageVide);


    /* ==============================
       Actualisation du filtre
       ============================== */

    function appliquerFiltre() {

        const automateId = select.value;

        const cartes = conteneur.querySelectorAll(
            ".chart-card"
        );

        let nombreVisible = 0;

        cartes.forEach(carte => {

            const visible =
                automateId === "" ||
                carte.dataset.automateId === automateId;

            const etaitMasquee = carte.hidden;

            carte.hidden = !visible;

            if (visible) {

                nombreVisible++;

                if (etaitMasquee) {

                    requestAnimationFrame(() => {

                        const canvas =
                            carte.querySelector("canvas");

                        if (
                            canvas &&
                            typeof Chart !== "undefined" &&
                            !carte.hidden
                        ) {

                            const graphique =
                                Chart.getChart(canvas);

                            graphique?.resize();
                        }
                    });
                }
            }
        });

        compteur.textContent =
            `${nombreVisible} variable` +
            (nombreVisible > 1 ? "s" : "") +
            " affichée" +
            (nombreVisible > 1 ? "s" : "");

        messageVide.hidden =
            automateId === "" || nombreVisible > 0;
    }


    /* ==============================
       Actualisation des badges
       ============================== */

    function actualiserBadges() {

        const cartes = conteneur.querySelectorAll(
            ".chart-card"
        );

        cartes.forEach(carte => {

            const header = carte.querySelector(
                ".chart-card-header"
            );

            if (!header) {
                return;
            }

            const automate = automates.find(
                a => String(a.id) ===
                    carte.dataset.automateId
            );

            const nom =
                automate?.nom ||
                carte.dataset.automateNom ||
                "Non associé";

            let badge = carte.querySelector(
                ".chart-automate-badge"
            );

            if (!badge) {

                badge = document.createElement("span");

                badge.className =
                    "chart-automate-badge";

                header.after(badge);
            }

            if (badge.textContent !== nom) {

                badge.textContent = nom;
            }
        });
    }


    /* ==============================
       Options dynamiques
       ============================== */

    function actualiserOptions() {

        const selection = select.value;

        const signature = JSON.stringify(
            automates.map(a => [a.id, a.nom])
        );

        if (signature === signatureAutomates) {
            return;
        }

        signatureAutomates = signature;

        select.replaceChildren(
            new Option("Tous les automates", "")
        );

        automates.forEach(automate => {

            select.appendChild(
                new Option(
                    automate.nom,
                    String(automate.id)
                )
            );
        });

        const existe = automates.some(
            a => String(a.id) === selection
        );

        select.value = existe ? selection : "";
    }


    /* ==============================
       Chargement depuis le backend
       ============================== */

    async function chargerAutomates() {

        if (chargement) {
            return;
        }

        chargement = true;

        try {

            const response = await fetch(
                "/api/automates",
                {
                    cache: "no-store",
                    credentials: "same-origin"
                }
            );

            if (!response.ok) {

                throw new Error(
                    `Erreur HTTP ${response.status}`
                );
            }

            const data = await response.json();

            if (!Array.isArray(data)) {

                throw new Error(
                    "Liste des automates invalide."
                );
            }

            automates = data;

            actualiserOptions();

            actualiserBadges();

            appliquerFiltre();

        } catch (error) {

            console.error(
                "Erreur de chargement des automates :",
                error
            );

        } finally {

            chargement = false;
        }
    }


    /* ==============================
       Surveillance des cartes
       ============================== */

    const observateur = new MutationObserver(
        mutations => {

            const modification = mutations.some(
                mutation => {

                    if (mutation.type === "attributes") {
                        return true;
                    }

                    return [
                        ...mutation.addedNodes,
                        ...mutation.removedNodes
                    ].some(
                        noeud =>
                            noeud.nodeType === 1 &&
                            noeud.classList.contains(
                                "chart-card"
                            )
                    );
                }
            );

            if (modification) {

                actualiserBadges();

                appliquerFiltre();
            }
        }
    );

    observateur.observe(conteneur, {

        childList: true,

        subtree: true,

        attributes: true,

        attributeFilter: [
            "data-automate-id",
            "data-automate-nom"
        ]
    });


    /* ==============================
       Événements
       ============================== */

    select.addEventListener(
        "change",
        appliquerFiltre
    );


    /* ==============================
       Initialisation
       ============================== */

    chargerAutomates();

    setInterval(
        chargerAutomates,
        INTERVALLE
    );

})();