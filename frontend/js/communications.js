
/* ==============================
   Surveillance des communications
   Modbus TCP
   ============================== */

(() => {

    const conteneur = document.getElementById(
        "communications-container"
    );

    const INTERVALLE_ACTUALISATION = 3000;

    if (!conteneur) return;

    /* ==============================
       Fonctions utilitaires
       ============================== */

    function creerElement(tag, classe, texte = "") {

        const element = document.createElement(tag);

        element.className = classe;
        element.textContent = texte;

        return element;
    }

    function formaterNom(nom) {

        const texte = String(nom || "");

        return texte.charAt(0).toUpperCase() +
            texte.slice(1);
    }


    function formaterDate(date) {

        if (!date) return "—";

        return new Date(date).toLocaleString("fr-FR");
    }

    function obtenirStatut(statut) {

        if (statut === "suspendu") {

            return {
                texte: "Acquisition suspendue",
                classe: "status-suspended"
            };
        }

        switch (statut) {

            case "connecte":

                return {
                    texte: "Connecté",
                    classe: "status-active"
                };

            case "erreur":

                return {
                    texte: "Erreur de communication",
                    classe: "status-error"
                };

            case "inactif":

                return {
                    texte: "Inactif",
                    classe: "status-inactive"
                };

            default:

                return {
                    texte: "En attente",
                    classe: "status-warning"
                };
        }
    }

    /* ==============================
       Création d'une information
       ============================== */

    function creerInformation(label, valeur) {

        const information = creerElement(
            "div", "communication-information"
        );

        const titre = creerElement(
            "span", "communication-label", label
        );

        const contenu = creerElement(
            "strong",
            "communication-value",
            String(valeur ?? "—")
        );

        information.append(titre, contenu);

        return information;
    }

    /* ==============================
       Création d'une carte
       de communication
       ============================== */

    function creerCarteCommunication(variable) {

        const carte = creerElement(
            "article", "communication-card"
        );

        const statutAffiche =
            variable.active && variable.acquisition_suspendue
                ? "suspendu"
                : variable.statut;

        carte.dataset.statut = statutAffiche;

        const header = creerElement(
            "div", "communication-header"
        );

        const titre = creerElement(
            "h3",
            "communication-title",
            formaterNom(variable.nom)
        );

        const statut = obtenirStatut(statutAffiche);

        const badge = creerElement(
            "span",
            statut.classe,
            statut.texte
        );

        header.append(titre, badge);

        /* Informations de connexion */

        /* Informations de connexion */

        const nomAutomate =
            variable.automate_nom || "Non associé";

        const adresse = creerElement(
            "div",
            "communication-address",
            `Automate : ${nomAutomate}` +
            ` — ${variable.adresse_ip}:${variable.port}` +
            ` — Unit ID : ${variable.unit_id}`
        );

        const informations = creerElement(
            "div", "communication-details"
        );

        informations.append(

            creerInformation(
                "Dernière tentative",
                formaterDate(variable.derniere_tentative)
            ),

            creerInformation(
                "Dernière lecture réussie",
                formaterDate(variable.derniere_reussite)
            ),

            creerInformation(
                "Échecs consécutifs",
                variable.erreurs_consecutives
            ),

            creerInformation(
                "Total des échecs (session)",
                variable.total_erreurs
            ),

            creerInformation(
                "Fréquence configurée",
                `${variable.frequence} s`
            ),

            creerInformation(
                "Adresse du registre",
                variable.adresse_registre
            )
        );

        carte.append(
            header,
            adresse,
            informations
        );

        /* Suspension et reconnexion automatique */

        if (
            variable.active &&
            variable.acquisition_suspendue
        ) {

            const suspension = creerElement(
                "div", "communication-suspension"
            );

            const titreSuspension = creerElement(
                "strong",
                "suspension-title",
                "Acquisition temporairement suspendue"
            );

            const description = creerElement(
                "p",
                "suspension-description",
                "Les dernières mesures valides sont conservées. " +
                "La reprise est automatique."
            );

            const ligne = creerElement(
                "div", "reconnection-row"
            );

            const label = creerElement(
                "span", "", "Prochaine tentative"
            );

            const compteur = creerElement(
                "strong",
                "reconnection-countdown",
                "Calcul..."
            );

            compteur.dataset.prochaineTentative =
                variable.prochaine_tentative || "";

            const intervalle = Math.max(
                30,
                Number(variable.frequence) || 5
            );

            compteur.dataset.intervalle = intervalle;

            ligne.append(label, compteur);

            const progression = creerElement(
                "div", "reconnection-progress"
            );

            const barre = creerElement(
                "div", "reconnection-progress-bar"
            );

            progression.appendChild(barre);

            suspension.append(
                titreSuspension,
                description,
                ligne,
                progression
            );

            carte.appendChild(suspension);
        }

        /* Affichage des erreurs Modbus */

        if (
            variable.statut === "erreur" &&
            variable.derniere_erreur
        ) {

            const erreur = creerElement(
                "div", "communication-error"
            );

            erreur.append(

                creerElement(
                    "strong",
                    "",
                    "Erreur Modbus"
                ),

                creerElement(
                    "div",
                    "",
                    variable.derniere_erreur
                )
            );

            carte.appendChild(erreur);
        }

        /* Affichage des erreurs de stockage */

        if (
            variable.active &&
            variable.erreur_stockage
        ) {

            const erreurStockage = creerElement(
                "div", "communication-storage-error"
            );

            erreurStockage.append(

                creerElement(
                    "strong",
                    "",
                    "Erreur de stockage MariaDB"
                ),

                creerElement(
                    "div",
                    "",
                    variable.erreur_stockage
                )
            );

            carte.appendChild(erreurStockage);
        }

        return carte;
    }

    /* ==============================
       Résumé des communications
       ============================== */

    function creerResume(variables) {

        const resume = creerElement(
            "div", "communication-summary"
        );

        const etats = [

            {
                statut: "suspendu",
                label: "Suspendues",
                classe: "communication-summary-suspended"
            },

            {
                statut: "connecte",
                label: "Connectées",
                classe: "communication-summary-success"
            },

            {
                statut: "erreur",
                label: "En erreur",
                classe: "communication-summary-error"
            },

            {
                statut: "en_attente",
                label: "En attente",
                classe: "communication-summary-warning"
            },

            {
                statut: "inactif",
                label: "Inactives",
                classe: "communication-summary-inactive"
            }
        ];

        for (const etat of etats) {

            const nombre = variables.filter(
                variable => {

                    const statut =
                        variable.active &&
                        variable.acquisition_suspendue
                            ? "suspendu"
                            : variable.statut;

                    return statut === etat.statut;
                }
            ).length;

            const indicateur = creerElement(
                "div",
                `communication-summary-item ${etat.classe}`
            );

            indicateur.append(

                creerElement(
                    "strong", "", String(nombre)
                ),

                creerElement(
                    "span", "", etat.label
                )
            );

            resume.appendChild(indicateur);
        }

        return resume;
    }

    /* ==============================
       Affichage des communications
       ============================== */

    function afficherCommunications(variables) {

        conteneur.className = "communications-container";

        conteneur.replaceChildren();

        if (variables.length === 0) {

            conteneur.appendChild(

                creerElement(
                    "div",
                    "empty-state",
                    "Aucune variable configurée."
                )
            );

            return;
        }

        const description = creerElement(
            "div",
            "communication-description",
            "État des dernières lectures Modbus par variable."
        );

        conteneur.appendChild(description);

        conteneur.appendChild(
            creerResume(variables)
        );

        const grille = creerElement(
            "div", "communications-grid"
        );

        for (const variable of variables) {

            grille.appendChild(
                creerCarteCommunication(variable)
            );
        }

        conteneur.appendChild(grille);

        const actualisation = creerElement(
            "div",
            "communication-refresh",
            "Dernière actualisation : " +
            new Date().toLocaleTimeString("fr-FR") +
            " — Actualisation automatique toutes les 3 s"
        );

        conteneur.appendChild(actualisation);
    }

    /* ==============================
       Récupération des données
       ============================== */

    function actualiserComptesRebours() {

        const compteurs = conteneur.querySelectorAll(
            ".reconnection-countdown"
        );

        for (const compteur of compteurs) {

            const date =
                compteur.dataset.prochaineTentative;

            const temps = Date.parse(date);

            const intervalle = Number(
                compteur.dataset.intervalle
            ) || 30;

            const secondes = Number.isFinite(temps)
                ? Math.max(
                    0,
                    Math.ceil((temps - Date.now()) / 1000)
                )
                : 0;

            compteur.textContent =
                secondes > 0
                    ? secondes + " s"
                    : "Reconnexion en cours...";

            const barre = compteur
                .closest(".communication-suspension")
                ?.querySelector(".reconnection-progress-bar");

            if (barre) {

                const pourcentage = Math.min(
                    100,
                    Math.max(
                        0,
                        secondes / intervalle * 100
                    )
                );

                barre.style.width = pourcentage + "%";
            }
        }
    }


    async function chargerCommunications() {

        try {

            const response = await fetch(
                "/api/mesures/communications",
                {
                    cache: "no-store"
                }
            );

            if (!response.ok) {

                throw new Error(
                    `Erreur HTTP ${response.status}`
                );
            }

            const variables = await response.json();

            if (!Array.isArray(variables)) {

                throw new Error(
                    "Données de communication invalides."
                );
            }

            afficherCommunications(variables);

            actualiserComptesRebours();

        } catch (error) {

            conteneur.className =
                "communications-container";

            conteneur.replaceChildren(

                creerElement(
                    "div",
                    "communication-error",
                    "Impossible de récupérer l'état " +
                    "des communications : " +
                    error.message
                )
            );

            console.error(
                "Erreur de surveillance Modbus :",
                error
            );
        }
    }

    /* ==============================
       Actualisation automatique
       ============================== */

    async function actualiserCommunications() {

        await chargerCommunications();

        setTimeout(
            actualiserCommunications,
            INTERVALLE_ACTUALISATION
        );
    }

    /* ==============================
       Initialisation
       ============================== */

    actualiserCommunications();

    setInterval(
        actualiserComptesRebours,
        1000
    );

})();
