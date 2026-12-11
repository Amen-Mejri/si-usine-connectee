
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

    function formaterDate(date) {

        if (!date) return "—";

        return new Date(date).toLocaleString("fr-FR");
    }

    function obtenirStatut(statut) {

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

        carte.dataset.statut = variable.statut;

        const header = creerElement(
            "div", "communication-header"
        );

        const titre = creerElement(
            "h3",
            "communication-title",
            variable.nom
        );

        const statut = obtenirStatut(variable.statut);

        const badge = creerElement(
            "span",
            statut.classe,
            statut.texte
        );

        header.append(titre, badge);

        /* Informations de connexion */

        const adresse = creerElement(
            "div",
            "communication-address",
            `Automate : ${variable.adresse_ip}:${variable.port}` +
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
                "Fréquence d'acquisition",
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
                variable => variable.statut === etat.statut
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

})();
