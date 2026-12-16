
/* ==================================================
   INDUFLOW - MODULE DE GESTION DES AUTOMATES
   ================================================== */

(function () {

    "use strict";

    const page = document.getElementById("automates");

    if (!page) {
        return;
    }


    /* ==============================
       État du module
       ============================== */

    let automates = [];

    let moduleInitialise = false;

    let initialisationEnCours = false;

    let chargementEnCours = false;

    let operationEnCours = false;

    let elements = {};


    /* ==============================
       Vérification des permissions
       ============================== */

    function estAdministrateur() {

        return utilisateurConnecte?.role === "admin";
    }


    /* ==============================
       Initialisation du module
       ============================== */

    async function initialiserModule() {

        if (
            moduleInitialise ||
            initialisationEnCours
        ) {
            return;
        }

        initialisationEnCours = true;

        try {

            // Chargement du fragment HTML

            const response = await fetch(
                "automates.html",
                {
                    cache: "no-cache"
                }
            );

            if (!response.ok) {

                throw new Error(
                    "Impossible de charger la page des automates."
                );
            }

            page.innerHTML = await response.text();


            // Récupération des éléments HTML

            elements = {

                formulaire:
                    document.getElementById("automate-form"),

                panneauFormulaire:
                    document.getElementById("automate-form-panel"),

                titreFormulaire:
                    document.getElementById("automate-form-title"),

                id:
                    document.getElementById("automate-id"),

                nom:
                    document.getElementById("automate-nom"),

                adresseIP:
                    document.getElementById("automate-ip"),

                port:
                    document.getElementById("automate-port"),

                description:
                    document.getElementById("automate-description"),

                enregistrer:
                    document.getElementById("save-automate"),

                annuler:
                    document.getElementById("cancel-automate"),

                actualiser:
                    document.getElementById("refresh-automates"),

                recherche:
                    document.getElementById("automates-search"),

                compteurResultats:
                    document.getElementById("automates-results-count"),

                tableau:
                    document.getElementById("automates-table-body"),

                message:
                    document.getElementById("automate-message"),

                total:
                    document.getElementById("automates-total"),

                supervises:
                    document.getElementById("automates-supervises"),

                variables:
                    document.getElementById("automates-variables")
            };


            // Restrictions selon le rôle

            elements.panneauFormulaire.hidden =
                !estAdministrateur();


            // Événements

            elements.formulaire.addEventListener(
                "submit",
                enregistrerAutomate
            );

            elements.annuler.addEventListener(
                "click",
                () => {

                    if (!operationEnCours) {

                        reinitialiserFormulaire();
                    }
                }
            );

            elements.actualiser.addEventListener(
                "click",
                async () => {

                    effacerMessage();

                    await chargerAutomates();
                }
            );

            elements.recherche.addEventListener(
                "input",
                afficherAutomates
            );

            moduleInitialise = true;

            await chargerAutomates();

        } catch (error) {

            console.error(
                "Erreur d'initialisation des automates :",
                error
            );

            const message = document.createElement("p");

            message.className = "message-error";

            message.textContent = error.message;

            page.replaceChildren(message);

        } finally {

            initialisationEnCours = false;
        }
    }


    /* ==============================
       Gestion des messages
       ============================== */

    function afficherMessage(message, type) {

        elements.message.textContent = message;

        elements.message.className =
            type === "error"
                ? "message-error"
                : "message-success";
    }


    function effacerMessage() {

        elements.message.textContent = "";

        elements.message.className = "";
    }


    /* ==============================
       Gestion des opérations
       ============================== */

    function actualiserControles() {

        const bloque =
            operationEnCours || chargementEnCours;

        elements.enregistrer.disabled = bloque;

        elements.annuler.disabled = bloque;

        elements.actualiser.disabled = bloque;

        elements.formulaire
            .querySelectorAll("input, textarea")
            .forEach(champ => {

                champ.disabled = bloque;
            });

        elements.tableau
            .querySelectorAll("button")
            .forEach(bouton => {

                bouton.disabled =
                    bloque ||
                    bouton.dataset.protege === "true";
            });
    }


    function definirOperationEnCours(etat) {

        operationEnCours = etat;

        actualiserControles();
    }


    /* ==============================
       Chargement des automates
       ============================== */

    async function chargerAutomates() {

        if (chargementEnCours) {
            return;
        }

        chargementEnCours = true;

        actualiserControles();

        try {

            const data = await requeteAPI(
                "/api/automates"
            );

            if (!Array.isArray(data)) {

                throw new Error(
                    "Liste des automates invalide."
                );
            }

            automates = data;

            actualiserIndicateurs();

            afficherAutomates();

        } catch (error) {

            console.error(
                "Erreur de chargement des automates :",
                error
            );

            afficherMessage(
                "Impossible de charger les automates : " +
                error.message,
                "error"
            );

            automates = [];

            elements.total.textContent = "—";

            elements.supervises.textContent = "—";

            elements.variables.textContent = "—";

            elements.compteurResultats.textContent =
                "Chargement impossible";

            afficherTableauVide(
                "Impossible de récupérer les automates."
            );

        } finally {

            chargementEnCours = false;

            actualiserControles();
        }
    }


    /* ==============================
       Actualisation des indicateurs
       ============================== */

    function actualiserIndicateurs() {

        const total = automates.length;

        const supervises = automates.filter(
            automate =>
                Number(automate.variables_actives) > 0
        ).length;

        const nombreVariables = automates.reduce(

            (somme, automate) =>

                somme +
                Number(automate.nombre_variables ?? 0),

            0
        );

        elements.total.textContent =
            total.toLocaleString("fr-FR");

        elements.supervises.textContent =
            supervises.toLocaleString("fr-FR");

        elements.variables.textContent =
            nombreVariables.toLocaleString("fr-FR");
    }


    /* ==============================
       Normalisation de la recherche
       ============================== */

    function normaliserTexte(texte) {

        return String(texte ?? "")

            .normalize("NFD")

            .replace(/[\u0300-\u036f]/g, "")

            .toLowerCase()

            .trim();
    }


    /* ==============================
       Filtrage des automates
       ============================== */

    function filtrerAutomates() {

        const recherche = normaliserTexte(
            elements.recherche.value
        );

        if (!recherche) {

            return automates;
        }

        return automates.filter(automate => {

            const contenu = normaliserTexte([

                automate.nom,

                automate.adresse_ip,

                automate.port,

                automate.description

            ].join(" "));

            return contenu.includes(recherche);
        });
    }


    /* ==============================
       Tableau vide
       ============================== */

    function afficherTableauVide(message) {

        elements.tableau.replaceChildren();

        const ligne = document.createElement("tr");

        const cellule = document.createElement("td");

        cellule.colSpan = 6;

        cellule.className = "empty-table";

        cellule.textContent = message;

        ligne.appendChild(cellule);

        elements.tableau.appendChild(ligne);
    }


    /* ==============================
       Création des cellules
       ============================== */

    function creerCellule(texte, classe = "") {

        const cellule = document.createElement("td");

        cellule.textContent = texte;

        if (classe) {

            cellule.className = classe;
        }

        return cellule;
    }


    /* ==============================
       Affichage des automates
       ============================== */

    function afficherAutomates() {

        const resultats = filtrerAutomates();

        elements.tableau.replaceChildren();

        elements.compteurResultats.textContent =
            `${resultats.length} automate(s) sur ${automates.length}`;


        if (resultats.length === 0) {

            afficherTableauVide(

                automates.length === 0

                    ? "Aucun automate enregistré."

                    : "Aucun automate ne correspond à la recherche."
            );

            return;
        }


        for (const automate of resultats) {

            const ligne = document.createElement("tr");

            const nombreVariables = Number(
                automate.nombre_variables ?? 0
            );

            const variablesActives = Number(
                automate.variables_actives ?? 0
            );


            /* Nom et description */

            const celluleNom = document.createElement("td");

            const nom = document.createElement("strong");

            nom.className = "automate-name";

            nom.textContent = automate.nom;

            celluleNom.appendChild(nom);

            if (automate.description) {

                const description =
                    document.createElement("span");

                description.className =
                    "automate-description";

                description.textContent =
                    automate.description;

                celluleNom.appendChild(description);
            }

            ligne.appendChild(celluleNom);


            /* Paramètres réseau */

            ligne.appendChild(

                creerCellule(
                    automate.adresse_ip,
                    "automate-network"
                )
            );

            ligne.appendChild(

                creerCellule(
                    automate.port,
                    "automate-network"
                )
            );


            /* Variables associées */

            const celluleVariables =
                document.createElement("td");

            const total =
                document.createElement("strong");

            total.className =
                "automate-variable-count";

            total.textContent = nombreVariables;

            const actives =
                document.createElement("span");

            actives.className =
                "automate-active-count";

            actives.textContent =
                `${variablesActives} active(s)`;

            celluleVariables.append(total, actives);

            ligne.appendChild(celluleVariables);


            /* État de supervision */

            const celluleEtat =
                document.createElement("td");

            const statut =
                document.createElement("span");

            if (variablesActives > 0) {

                statut.className =
                    "automate-status automate-status-supervised";

                statut.textContent = "Supervisé";

            } else {

                statut.className =
                    "automate-status automate-status-inactive";

                statut.textContent = "Non supervisé";
            }

            celluleEtat.appendChild(statut);

            ligne.appendChild(celluleEtat);


            /* Actions */

            const celluleActions =
                document.createElement("td");

            if (estAdministrateur()) {

                const actions =
                    document.createElement("div");

                actions.className = "automate-actions";


                // Modification

                const boutonModifier =
                    document.createElement("button");

                boutonModifier.type = "button";

                boutonModifier.className = "btn-edit";

                boutonModifier.textContent = "Modifier";

                boutonModifier.addEventListener(
                    "click",
                    () => modifierAutomate(automate.id)
                );


                // Suppression

                const boutonSupprimer =
                    document.createElement("button");

                boutonSupprimer.type = "button";

                boutonSupprimer.className = "btn-delete";

                boutonSupprimer.textContent = "Supprimer";

                boutonSupprimer.dataset.protege =
                    String(nombreVariables > 0);


                // Protection des automates utilisés

                if (nombreVariables > 0) {

                    boutonSupprimer.disabled = true;

                    boutonSupprimer.title =
                        "Cet automate possède des variables associées.";

                } else {

                    boutonSupprimer.title =
                        "Supprimer cet automate";
                }

                boutonSupprimer.addEventListener(
                    "click",
                    () => supprimerAutomate(automate.id)
                );

                actions.append(
                    boutonModifier,
                    boutonSupprimer
                );

                celluleActions.appendChild(actions);

            } else {

                const lectureSeule =
                    document.createElement("span");

                lectureSeule.className =
                    "automate-readonly";

                lectureSeule.textContent =
                    "Lecture seule";

                celluleActions.appendChild(lectureSeule);
            }

            ligne.appendChild(celluleActions);

            elements.tableau.appendChild(ligne);
        }

        actualiserControles();
    }


    /* ==============================
       Réinitialisation du formulaire
       ============================== */

    function reinitialiserFormulaire() {

        elements.formulaire.reset();

        elements.id.value = "";

        elements.port.value = "502";

        elements.titreFormulaire.textContent =
            "Ajouter un automate";

        elements.enregistrer.textContent =
            "Ajouter l'automate";

        effacerMessage();
    }


    /* ==============================
       Récupération du formulaire
       ============================== */

    function recupererFormulaire() {

        return {

            nom: elements.nom.value.trim(),

            adresse_ip:
                elements.adresseIP.value.trim(),

            port:
                elements.port.valueAsNumber,

            description:
                elements.description.value.trim()
        };
    }


    /* ==============================
       Validation du formulaire
       ============================== */

    function validerFormulaire(automate) {

        if (
            !automate.nom ||
            automate.nom.length > 100
        ) {

            return "Le nom de l'automate est invalide.";
        }

        if (
            !automate.adresse_ip ||
            automate.adresse_ip.length > 45
        ) {

            return "Veuillez renseigner une adresse IP.";
        }

        if (
            !Number.isInteger(automate.port) ||
            automate.port < 1 ||
            automate.port > 65535
        ) {

            return "Le port doit être compris entre 1 et 65535.";
        }

        if (automate.description.length > 255) {

            return "La description est trop longue.";
        }

        // La validation complète de l'adresse IP
        // est effectuée par le backend.

        return null;
    }


    /* ==============================
       Ajout et modification
       ============================== */

    async function enregistrerAutomate(event) {

        event.preventDefault();

        if (
            !estAdministrateur() ||
            operationEnCours ||
            chargementEnCours
        ) {
            return;
        }

        effacerMessage();

        const automate = recupererFormulaire();

        const erreur = validerFormulaire(automate);

        if (erreur) {

            afficherMessage(erreur, "error");

            return;
        }

        const id = elements.id.value;


        // Avertissement en cas de modification
        // des paramètres réseau d'un automate utilisé

        if (id) {

            const ancienAutomate = automates.find(
                element => String(element.id) === id
            );

            if (
                ancienAutomate &&
                Number(ancienAutomate.nombre_variables) > 0 &&
                (
                    ancienAutomate.adresse_ip !== automate.adresse_ip ||
                    Number(ancienAutomate.port) !== automate.port
                )
            ) {

                const confirmation = confirm(

                    "Cet automate possède des variables associées.\n\n" +

                    "La modification de son adresse IP ou de son port " +

                    "modifiera les paramètres de communication de toutes " +

                    "ses variables.\n\n" +

                    "Voulez-vous continuer ?"
                );

                if (!confirmation) {
                    return;
                }
            }
        }

        definirOperationEnCours(true);

        try {

            const data = await requeteAPI(

                id
                    ? `/api/automates/${id}`
                    : "/api/automates",

                {
                    method: id ? "PUT" : "POST",

                    body: JSON.stringify(automate)
                }
            );

            reinitialiserFormulaire();

            afficherMessage(
                data.message,
                "success"
            );

            await chargerAutomates();


            // Actualisation du cache des variables
            // après une modification d'automate

            await chargerVariables();


            // Notification destinée aux autres modules

            document.dispatchEvent(
                new CustomEvent("automates:modifies")
            );

        } catch (error) {

            afficherMessage(
                error.message,
                "error"
            );

        } finally {

            definirOperationEnCours(false);
        }
    }


    /* ==============================
       Modification d'un automate
       ============================== */

    function modifierAutomate(id) {

        if (
            !estAdministrateur() ||
            operationEnCours ||
            chargementEnCours
        ) {
            return;
        }

        const automate = automates.find(

            element =>
                String(element.id) === String(id)
        );

        if (!automate) {
            return;
        }

        elements.id.value = automate.id;

        elements.nom.value = automate.nom;

        elements.adresseIP.value =
            automate.adresse_ip;

        elements.port.value = automate.port;

        elements.description.value =
            automate.description ?? "";

        elements.titreFormulaire.textContent =
            "Modifier un automate";

        elements.enregistrer.textContent =
            "Enregistrer les modifications";

        effacerMessage();

        elements.panneauFormulaire.scrollIntoView({

            behavior: "smooth",

            block: "start"
        });

        elements.nom.focus({
            preventScroll: true
        });
    }


    /* ==============================
       Suppression d'un automate
       ============================== */

    async function supprimerAutomate(id) {

        if (
            !estAdministrateur() ||
            operationEnCours ||
            chargementEnCours
        ) {
            return;
        }

        const automate = automates.find(

            element =>
                String(element.id) === String(id)
        );

        if (!automate) {
            return;
        }

        if (Number(automate.nombre_variables) > 0) {

            afficherMessage(

                "Cet automate possède des variables associées. " +

                "Veuillez les supprimer ou les réaffecter.",

                "error"
            );

            return;
        }

        const confirmation = confirm(

            `Voulez-vous vraiment supprimer l'automate "${automate.nom}" ?`
        );

        if (!confirmation) {
            return;
        }

        definirOperationEnCours(true);

        try {

            const data = await requeteAPI(

                `/api/automates/${id}`,

                {
                    method: "DELETE"
                }
            );

            if (String(elements.id.value) === String(id)) {

                reinitialiserFormulaire();
            }

            afficherMessage(
                data.message,
                "success"
            );

            await chargerAutomates();

            await chargerVariables();

            document.dispatchEvent(
                new CustomEvent("automates:modifies")
            );

        } catch (error) {

            afficherMessage(
                error.message,
                "error"
            );

        } finally {

            definirOperationEnCours(false);
        }
    }


    /* ==============================
       Activation de la page
       ============================== */

    async function activerPage() {

        if (!page.classList.contains("active")) {
            return;
        }

        if (!moduleInitialise) {

            await initialiserModule();

        } else if (!operationEnCours) {

            await chargerAutomates();
        }
    }


    /* ==============================
       Surveillance de la navigation
       ============================== */

    const observateur = new MutationObserver(() => {

        if (page.classList.contains("active")) {

            activerPage();
        }
    });

    observateur.observe(page, {

        attributes: true,

        attributeFilter: ["class"]
    });


    // Actualisation si la page est déjà active

    if (page.classList.contains("active")) {

        activerPage();
    }

})();
