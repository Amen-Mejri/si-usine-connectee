
/* ==================================================
   INDUFLOW - SÉLECTEUR DYNAMIQUE DES AUTOMATES
   ================================================== */

(function () {

    "use strict";

    const recherche = document.querySelector(
        "#configuration #automate-search"
    );

    const selection = document.querySelector(
        "#configuration #automate-id"
    );

    const conteneur = recherche?.closest(
        ".automate-selector"
    );

    if (!recherche || !selection || !conteneur) {
        return;
    }

    let indexActif = -1;

    let optionsVisibles = [];

    let ouvert = false;

    let rechercheEnCours = false;


    /* ==============================
       Configuration du composant
       ============================== */

    conteneur.classList.add("automate-combobox");

    // Le select conserve l'identifiant réel.
    // Il n'est plus affiché à l'utilisateur.

    selection.hidden = true;

    selection.required = false;

    selection.setAttribute("aria-hidden", "true");

    selection.tabIndex = -1;

    recherche.type = "text";

    recherche.placeholder =
        "Sélectionner ou rechercher un automate...";

    recherche.required = true;

    recherche.setAttribute("role", "combobox");

    recherche.setAttribute("aria-autocomplete", "list");

    recherche.setAttribute("aria-expanded", "false");

    recherche.setAttribute(
        "aria-controls",
        "automate-options"
    );

    recherche.setAttribute(
        "aria-label",
        "Automate associé"
    );

    const label = document.querySelector(
        '#configuration label[for="automate-id"]'
    );

    if (label) {
        label.htmlFor = recherche.id;
    }


    /* ==============================
       Bouton d'ouverture
       ============================== */

    const bouton = document.createElement("button");

    bouton.type = "button";

    bouton.className = "automate-dropdown-toggle";

    bouton.setAttribute(
        "aria-label",
        "Afficher les automates"
    );

    bouton.setAttribute("aria-expanded", "false");

    bouton.tabIndex = -1;

    conteneur.appendChild(bouton);


    /* ==============================
       Liste déroulante
       ============================== */

    const liste = document.createElement("div");

    liste.id = "automate-options";

    liste.className = "automate-dropdown-list";

    liste.setAttribute("role", "listbox");

    liste.hidden = true;

    conteneur.appendChild(liste);


    /* ==============================
       Normalisation du texte
       ============================== */

    function normaliser(texte) {

        return String(texte ?? "")

            .normalize("NFD")

            .replace(/[\u0300-\u036f]/g, "")

            .toLowerCase()

            .trim();
    }


    /* ==============================
       Automate sélectionné
       ============================== */

    function obtenirAutomateSelectionne() {

        return automatesConfiguration.find(

            automate =>

                String(automate.id) === selection.value
        );
    }


    /* ==============================
       Validation de la sélection
       ============================== */

    function actualiserValidation() {

        const automate = obtenirAutomateSelectionne();

        recherche.setCustomValidity(

            automate

                ? ""

                : "Veuillez sélectionner un automate dans la liste."
        );
    }


    /* ==============================
       Synchronisation du champ
       ============================== */

    function synchroniserSelection() {

        if (rechercheEnCours) {
            return;
        }

        const automate = obtenirAutomateSelectionne();

        recherche.value = automate
            ? automate.nom
            : "";

        recherche.disabled = selection.disabled;

        bouton.disabled = selection.disabled;

        actualiserValidation();
    }


    /* ==============================
       Filtrage dynamique
       ============================== */

    function filtrerAutomates() {

        const texte = rechercheEnCours

            ? normaliser(recherche.value)

            : "";

        return automatesConfiguration.filter(

            automate => {

                const contenu = normaliser(

                    `${automate.nom} ${automate.adresse_ip}`
                );

                return contenu.includes(texte);
            }
        );
    }


    /* ==============================
       Affichage des résultats
       ============================== */

    function afficherListe() {

        liste.replaceChildren();

        optionsVisibles = filtrerAutomates();

        indexActif = -1;

        recherche.removeAttribute(
            "aria-activedescendant"
        );

        if (optionsVisibles.length === 0) {

            const message = document.createElement("div");

            message.className = "automate-option-empty";

            message.textContent =

                automatesConfiguration.length === 0

                    ? "Aucun automate enregistré."

                    : "Aucun automate trouvé.";

            liste.appendChild(message);

            return;
        }

        optionsVisibles.forEach((automate, index) => {

            const option = document.createElement("div");

            option.id = `automate-option-${automate.id}`;

            option.className = "automate-dropdown-option";

            option.setAttribute("role", "option");

            const estSelectionne =

                String(automate.id) === selection.value;

            option.setAttribute(

                "aria-selected",

                String(estSelectionne)
            );

            if (estSelectionne) {

                option.classList.add("selected");
            }


            // Informations de l'automate

            const informations =
                document.createElement("div");

            informations.className =
                "automate-option-information";

            const nom = document.createElement("strong");

            nom.className = "automate-option-name";

            nom.textContent = automate.nom;

            const adresse = document.createElement("span");

            adresse.className = "automate-option-ip";

            adresse.textContent =

                `${automate.adresse_ip} : ${automate.port}`;

            informations.append(nom, adresse);

            option.appendChild(informations);


            // Indicateur de sélection

            if (estSelectionne) {

                const coche = document.createElement("span");

                coche.className = "automate-option-check";

                coche.textContent = "✓";

                option.appendChild(coche);
            }


            // Conserver le focus dans le champ

            option.addEventListener("mousedown", event => {

                event.preventDefault();
            });

            option.addEventListener("click", () => {

                choisirAutomate(automate);
            });

            option.addEventListener("mouseenter", () => {

                actualiserOptionActive(index);
            });

            liste.appendChild(option);
        });
    }


    /* ==============================
       Ouverture et fermeture
       ============================== */

    function ouvrirListe() {

        if (selection.disabled) {
            return;
        }

        ouvert = true;

        liste.hidden = false;

        conteneur.classList.add("is-open");

        recherche.setAttribute("aria-expanded", "true");

        bouton.setAttribute("aria-expanded", "true");

        afficherListe();
    }


    function fermerListe() {

        ouvert = false;

        liste.hidden = true;

        indexActif = -1;

        conteneur.classList.remove("is-open");

        recherche.setAttribute("aria-expanded", "false");

        bouton.setAttribute("aria-expanded", "false");

        recherche.removeAttribute(
            "aria-activedescendant"
        );
    }


    /* ==============================
       Sélection d'un automate
       ============================== */

    function choisirAutomate(automate) {

        rechercheEnCours = false;

        // Restaurer toutes les options du select interne.

        recherche.value = "";

        afficherOptionsAutomates();

        // Enregistrer l'identifiant réel.

        selection.value = String(automate.id);

        recherche.value = automate.nom;

        // Actualiser automatiquement le port Modbus.

        selection.dispatchEvent(

            new Event("change", {
                bubbles: true
            })
        );

        actualiserValidation();

        fermerListe();

        recherche.focus({
            preventScroll: true
        });
    }


    /* ==============================
       Navigation au clavier
       ============================== */

    function actualiserOptionActive(index) {

        const elements = liste.querySelectorAll(
            ".automate-dropdown-option"
        );

        if (elements.length === 0) {
            return;
        }

        indexActif = Math.max(

            0,

            Math.min(index, elements.length - 1)
        );

        elements.forEach((element, position) => {

            element.classList.toggle(

                "highlighted",

                position === indexActif
            );
        });

        recherche.setAttribute(

            "aria-activedescendant",

            elements[indexActif].id
        );

        elements[indexActif].scrollIntoView({

            block: "nearest"
        });
    }


    /* ==============================
       Recherche en temps réel
       ============================== */

    recherche.addEventListener("input", (event) => {

    // Empêcher l'ancien gestionnaire de dashboard.js
    // d'interférer avec le nouveau sélecteur.

    event.stopImmediatePropagation();

    rechercheEnCours = true;

    selection.value = "";

    actualiserPortAutomate();

    actualiserValidation();

    ouvrirListe();

}, true);


    /* ==============================
       Ouverture au clic
       ============================== */

    recherche.addEventListener("click", () => {

        ouvrirListe();
    });

    bouton.addEventListener("mousedown", event => {

        event.preventDefault();
    });

    bouton.addEventListener("click", () => {

        if (ouvert) {

            fermerListe();

        } else {

            recherche.focus();

            ouvrirListe();
        }
    });


    /* ==============================
       Gestion des touches
       ============================== */

    recherche.addEventListener("keydown", event => {

        switch (event.key) {

            case "ArrowDown":

                event.preventDefault();

                if (!ouvert) {
                    ouvrirListe();
                }

                actualiserOptionActive(indexActif + 1);

                break;


            case "ArrowUp":

                event.preventDefault();

                if (!ouvert) {
                    ouvrirListe();
                }

                actualiserOptionActive(

                    indexActif < 0

                        ? optionsVisibles.length - 1

                        : indexActif - 1
                );

                break;


            case "Enter":

                if (ouvert) {

                    event.preventDefault();

                    if (indexActif >= 0) {

                        choisirAutomate(

                            optionsVisibles[indexActif]
                        );

                    } else if (optionsVisibles.length === 1) {

                        choisirAutomate(optionsVisibles[0]);
                    }
                }

                break;


            case "Escape":

                fermerListe();

                break;


            case "Tab":

                fermerListe();

                break;
        }
    });


    /* ==============================
       Fermeture au clic extérieur
       ============================== */

    document.addEventListener("click", event => {

        if (!conteneur.contains(event.target)) {

            fermerListe();
        }
    });


    /* ==============================
       Synchronisation avec dashboard.js
       ============================== */

    const actualiserPortOriginal =
        actualiserPortAutomate;

    actualiserPortAutomate = function () {

        actualiserPortOriginal();

        // Lors d'une modification de variable,
        // afficher automatiquement son automate.

        if (selection.value) {

            rechercheEnCours = false;

            synchroniserSelection();

        } else if (recherche.value === "") {

            rechercheEnCours = false;

            synchroniserSelection();
        }

        actualiserValidation();
    };


    /* ==============================
       Réinitialisation du formulaire
       ============================== */

    const reinitialiserOriginal =
        reinitialiserFormulaire;

    reinitialiserFormulaire = function () {

        rechercheEnCours = false;

        reinitialiserOriginal();

        synchroniserSelection();

        fermerListe();
    };


    /* ==============================
       Actualisation des automates
       ============================== */

    const observateur = new MutationObserver(() => {

        recherche.disabled = selection.disabled;

        bouton.disabled = selection.disabled;

        if (selection.disabled) {

            fermerListe();

        } else {

            synchroniserSelection();

            if (ouvert) {

                afficherListe();
            }
        }

        actualiserValidation();
    });

    observateur.observe(selection, {

        childList: true,

        attributes: true,

        attributeFilter: ["disabled"]
    });


    /* ==============================
       Initialisation
       ============================== */

    synchroniserSelection();

})();
