
const welcomeMessage = document.getElementById("welcome-message");
const logoutButton = document.getElementById("logout-button");
const adminMenu = document.getElementById("admin-menu");
const pageTitle = document.getElementById("page-title");

const navLinks = document.querySelectorAll(".nav-link");
const pages = document.querySelectorAll(".page");

const variableForm = document.getElementById("variable-form");
const variableMessage = document.getElementById("variable-message");
const cancelVariable = document.getElementById("cancel-variable");

const configurationPanel = document.getElementById(
    "configuration-form-panel"
);

const variablesTable = document.getElementById(
    "variables-table-body"
);

const saveVariable = document.getElementById("save-variable");

let utilisateurConnecte = null;

// Cache local des variables récupérées depuis MariaDB
let variables = [];

// Cache local des automates
let automatesConfiguration = [];

let chargementAutomates = 0;

const automateSelect = document.getElementById("automate-id");
const automateSearch = document.getElementById("automate-search");
const portAutomate = document.getElementById("port");

let operationEnCours = false;


// Titres des différentes pages

const titresPages = {
    supervision: "Tableau de bord",
    automates: "Automates",
    configuration: "Configuration",
    historique: "Historique",
    administration: "Administration"
};


// Libellés des types de registres

const typesRegistres = {
    holding_register: "Holding Register",
    input_register: "Input Register",
    coil: "Coil",
    discrete_input: "Discrete Input"
};


/* ==============================
   Authentification
   ============================== */

async function chargerUtilisateur() {

    try {

        const response = await fetch("/api/auth/me");

        if (!response.ok) {
            window.location.replace("/");
            return;
        }

        const data = await response.json();

        utilisateurConnecte = data.user;

        const role = data.user.role === "admin"
            ? "Administrateur"
            : "Utilisateur";

        welcomeMessage.textContent =
            `${data.user.username} | ${role}`;

        // Restrictions selon le rôle

        adminMenu.hidden = data.user.role !== "admin";

        configurationPanel.hidden =
            data.user.role !== "admin";

        await chargerVariables();

    } catch (error) {

        console.error(
            "Erreur de vérification de session :",
            error
        );

        window.location.replace("/");
    }
}


/* ==============================
   Navigation
   ============================== */

function afficherPage(nomPage) {

    const page = document.getElementById(nomPage);

    if (!page || !utilisateurConnecte) {
        return;
    }

    if (
        nomPage === "administration" &&
        utilisateurConnecte.role !== "admin"
    ) {
        return;
    }

    pages.forEach((element) => {
        element.classList.remove("active");
    });

    navLinks.forEach((link) => {
        link.classList.remove("active");
    });

    page.classList.add("active");

    const activeLink = document.querySelector(
        `.nav-link[data-page="${nomPage}"]`
    );

    if (activeLink) {
        activeLink.classList.add("active");
    }

    pageTitle.textContent = titresPages[nomPage];

    // Actualiser les automates et les variables
    // lors de l'ouverture de Configuration

    if (nomPage === "configuration") {

        chargerAutomatesConfiguration();

        chargerVariables();
    }
}


navLinks.forEach((link) => {

    link.addEventListener("click", () => {

        afficherPage(link.dataset.page);
    });
});


/* ==============================
   Déconnexion
   ============================== */

logoutButton.addEventListener("click", async () => {

    logoutButton.disabled = true;

    try {

        const response = await fetch("/api/auth/logout", {
            method: "POST"
        });

        if (!response.ok) {
            throw new Error("Échec de la déconnexion.");
        }

        window.location.replace("/");

    } catch (error) {

        console.error("Erreur de déconnexion :", error);

        alert(
            "Impossible de se déconnecter. Veuillez réessayer."
        );

        logoutButton.disabled = false;
    }
});


/* ==============================
   Communication avec l'API REST
   ============================== */

// Effectuer une requête vers le backend

async function requeteAPI(url, options = {}) {

    const response = await fetch(url, {

        ...options,

        credentials: "same-origin",

        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });


    // Redirection si la session a expiré

    if (response.status === 401) {

        window.location.replace("/");

        throw new Error("Session expirée.");
    }

    const data = await response.json().catch(() => null);


    // Gestion des erreurs du serveur

    if (!response.ok) {

        throw new Error(
            data?.message || `Erreur HTTP ${response.status}`
        );
    }

    if (data === null) {

        throw new Error("Réponse invalide du serveur.");
    }

    return data;
}


/* ==============================
   Sélection dynamique des automates
   ============================== */

async function chargerAutomatesConfiguration() {

    const numero = ++chargementAutomates;

    automateSelect.disabled = true;

    saveVariable.disabled = true;

    try {

        const data = await requeteAPI("/api/automates");

        if (numero !== chargementAutomates) {
            return;
        }

        if (!Array.isArray(data)) {

            throw new Error("Liste des automates invalide.");
        }

        automatesConfiguration = data;

        afficherOptionsAutomates();

    } catch (error) {

        if (numero !== chargementAutomates) {
            return;
        }

        automatesConfiguration = [];

        afficherOptionsAutomates();

        afficherMessage(
            "Impossible de charger les automates : " +
            error.message,
            "error"
        );

    } finally {

        if (numero === chargementAutomates) {

            automateSelect.disabled = false;

            saveVariable.disabled = operationEnCours;
        }
    }
}


/* ==============================
   Affichage des options
   ============================== */

function afficherOptionsAutomates() {

    const selection = automateSelect.value;

    const recherche = automateSearch.value
        .trim()
        .toLowerCase();

    automateSelect.replaceChildren();


    // Option par défaut

    const optionVide = new Option(

        automatesConfiguration.length

            ? "Sélectionner un automate"

            : "Aucun automate enregistré",

        ""
    );

    automateSelect.appendChild(optionVide);


    // Filtrage par nom ou adresse IP

    for (const automate of automatesConfiguration) {

        const texte =
            `${automate.nom} ${automate.adresse_ip}`
                .toLowerCase();

        if (
            texte.includes(recherche) ||
            String(automate.id) === selection
        ) {

            const option = new Option(

                `${automate.nom} — ${automate.adresse_ip}`,

                String(automate.id)
            );

            automateSelect.appendChild(option);
        }
    }


    // Conserver l'automate sélectionné

    automateSelect.value = selection;

    if (automateSelect.selectedIndex < 0) {

        automateSelect.value = "";
    }

    actualiserPortAutomate();
}


/* ==============================
   Actualisation automatique du port
   ============================== */

function actualiserPortAutomate() {

    const automate = automatesConfiguration.find(

        a => String(a.id) === automateSelect.value
    );

    portAutomate.value = automate
        ? automate.port
        : "";
}


/* ==============================
   Événements du sélecteur
   ============================== */

automateSearch.addEventListener(
    "input",
    afficherOptionsAutomates
);

automateSelect.addEventListener(
    "change",
    actualiserPortAutomate
);


/* ==============================
   Chargement des variables
   ============================== */

async function chargerVariables() {

    try {

        const data = await requeteAPI("/api/variables");

        if (!Array.isArray(data)) {

            throw new Error("Liste des variables invalide.");
        }

        variables = data;

        afficherVariables();

    } catch (error) {

        console.error("Erreur de chargement :", error);

        variablesTable.replaceChildren();

        const ligne = variablesTable.insertRow();

        const cellule = ligne.insertCell();

        cellule.colSpan = 8;

        cellule.className = "empty-table message-error";

        cellule.textContent =
            "Impossible de charger les variables : " +
            error.message;

        document.getElementById("total-variables").textContent =
            "—";
    }
}


/* ==============================
   Gestion des opérations
   ============================== */

// Bloquer les actions pendant une opération

function definirOperationEnCours(etat) {

    operationEnCours = etat;

    saveVariable.disabled =
        etat || automateSelect.disabled;

    cancelVariable.disabled = etat;

    variablesTable.querySelectorAll("button")
        .forEach(bouton => {

            bouton.disabled = etat;
        });
}


/* ==============================
   Gestion du formulaire
   ============================== */

// Récupérer les données du formulaire

function recupererFormulaire() {

    return {

        nom: document.getElementById("nom").value.trim(),

        // Identifiant de l'automate associé
        // L'adresse IP et le port sont récupérés
        // automatiquement par le backend.

        automate_id: Number(automateSelect.value),

        unit_id: Number(
            document.getElementById("unit-id").value
        ),

        type_registre: document.getElementById(
            "type-registre"
        ).value,

        adresse_registre: Number(
            document.getElementById("adresse-registre").value
        ),

        frequence: Number(
            document.getElementById("frequence").value
        ),

        unite: document.getElementById("unite").value.trim(),

        // Conversion de la valeur brute

        facteur_echelle: document.getElementById(
            "facteur-echelle"
        ).valueAsNumber,

        // Décalage fixé à zéro pour conserver
        // la compatibilité avec le backend.

        decalage: 0,

        active: document.getElementById(
            "variable-active"
        ).checked
    };
}


/* ==============================
   Affichage des messages
   ============================== */

function afficherMessage(message, type) {

    variableMessage.textContent = message;

    variableMessage.className =
        type === "error"

            ? "message-error"

            : "message-success";
}


/* ==============================
   Réinitialisation du formulaire
   ============================== */

function reinitialiserFormulaire() {

    variableForm.reset();


    // Réinitialisation du sélecteur d'automates

    automateSearch.value = "";

    automateSelect.value = "";

    afficherOptionsAutomates();


    // Réinitialisation de l'identifiant

    document.getElementById("variable-id").value = "";


    // Facteur de conversion par défaut

    document.getElementById("facteur-echelle").value = "1";


    // Retour au mode ajout

    document.getElementById("form-title").textContent =
        "Ajouter une variable";

    document.getElementById("save-variable").textContent =
        "Ajouter la variable";


    // Effacement des messages

    variableMessage.textContent = "";

    variableMessage.className = "";
}


/* ==============================
   Ajout et modification
   ============================== */

variableForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (
        utilisateurConnecte?.role !== "admin" ||
        operationEnCours ||
        automateSelect.disabled
    ) {
        return;
    }

    const variable = recupererFormulaire();


    // Vérification des champs obligatoires

    if (
        !variable.nom ||
        !automatesConfiguration.some(
            a => Number(a.id) === variable.automate_id
        )
    ) {

        afficherMessage(
            "Veuillez remplir les champs obligatoires.",
            "error"
        );

        return;
    }


    // Vérification du facteur d'échelle

    if (!Number.isFinite(variable.facteur_echelle)) {

        afficherMessage(
            "Le facteur d'échelle est invalide.",
            "error"
        );

        return;
    }

    const id = document.getElementById("variable-id").value;


    // Protection des anciennes configurations
    // contenant un décalage différent de zéro.

    if (id) {

        const ancienneVariable = variables.find(

            v => String(v.id) === String(id)
        );

        if (
            ancienneVariable &&
            Number(ancienneVariable.decalage ?? 0) !== 0
        ) {

            const confirmation = confirm(

                "Cette variable possède un ancien décalage " +

                "différent de zéro. L'enregistrement de cette " +

                "configuration remettra ce décalage à zéro. " +

                "Voulez-vous continuer ?"
            );

            if (!confirmation) {
                return;
            }
        }
    }

    definirOperationEnCours(true);

    try {

        // POST pour ajouter
        // PUT pour modifier

        const data = await requeteAPI(

            id
                ? `/api/variables/${id}`
                : "/api/variables",

            {
                method: id ? "PUT" : "POST",

                body: JSON.stringify(variable)
            }
        );

        reinitialiserFormulaire();

        afficherMessage(data.message, "success");


        // Recharger les données depuis MariaDB

        await chargerVariables();

    } catch (error) {

        afficherMessage(error.message, "error");

    } finally {

        definirOperationEnCours(false);
    }
});


/* ==============================
   Affichage des variables
   ============================== */

function afficherVariables() {

    variablesTable.replaceChildren();

    if (variables.length === 0) {

        const ligne = document.createElement("tr");

        const cellule = document.createElement("td");

        cellule.colSpan = 8;

        cellule.className = "empty-table";

        cellule.textContent = "Aucune variable configurée.";

        ligne.appendChild(cellule);

        variablesTable.appendChild(ligne);

    } else {

        variables.forEach((variable) => {

            const ligne = document.createElement("tr");

            const nom = String(variable.nom || "");

            const nomFormate =
                nom.charAt(0).toUpperCase() + nom.slice(1);

            const typeRegistre =
                typesRegistres[variable.type_registre] ||
                variable.type_registre;


            // Affichage du nom de l'automate
            // à la place de son adresse IP

            const valeurs = [

                nomFormate,

                variable.automate_nom || "Non associé",

                variable.port,

                `${typeRegistre} : ${variable.adresse_registre}`,

                `${variable.frequence} s`,

                variable.unite || "—"
            ];

            valeurs.forEach((valeur) => {

                const cellule = document.createElement("td");

                cellule.textContent = valeur;

                ligne.appendChild(cellule);
            });


            /* État de la variable */

            const celluleEtat = document.createElement("td");

            const statut = document.createElement("span");

            statut.className = variable.active

                ? "status-active"

                : "status-inactive";

            statut.textContent = variable.active

                ? "Active"

                : "Inactive";

            celluleEtat.appendChild(statut);

            ligne.appendChild(celluleEtat);


            /* Boutons d'action */

            const celluleActions =
                document.createElement("td");

            if (utilisateurConnecte?.role === "admin") {


                // Bouton Modifier

                const boutonModifier =
                    document.createElement("button");

                boutonModifier.type = "button";

                boutonModifier.className = "btn-edit";

                boutonModifier.textContent = "Modifier";

                boutonModifier.disabled = operationEnCours;

                boutonModifier.addEventListener("click", () => {

                    modifierVariable(variable.id);
                });


                // Bouton Supprimer

                const boutonSupprimer =
                    document.createElement("button");

                boutonSupprimer.type = "button";

                boutonSupprimer.className = "btn-delete";

                boutonSupprimer.textContent = "Supprimer";

                boutonSupprimer.disabled = operationEnCours;

                boutonSupprimer.addEventListener("click", () => {

                    supprimerVariable(variable.id);
                });


                // Ajouter les boutons

                celluleActions.appendChild(boutonModifier);

                celluleActions.appendChild(boutonSupprimer);

            } else {

                celluleActions.textContent = "Lecture seule";
            }

            ligne.appendChild(celluleActions);

            variablesTable.appendChild(ligne);
        });
    }

    actualiserIndicateurs();
}


/* ==============================
   Modification d'une variable
   ============================== */

function modifierVariable(id) {

    if (
        utilisateurConnecte?.role !== "admin" ||
        operationEnCours
    ) {
        return;
    }

    const variable = variables.find((v) => v.id === id);

    if (!variable) {
        return;
    }


    // Charger les valeurs dans le formulaire

    document.getElementById("variable-id").value =
        variable.id;

    document.getElementById("nom").value =
        variable.nom;


    // Sélection automatique de l'automate associé

    automateSearch.value = "";

    afficherOptionsAutomates();

    automateSelect.value =
        String(variable.automate_id ?? "");


    // Actualiser automatiquement le port Modbus

    actualiserPortAutomate();


    // Paramètres de communication et d'acquisition

    document.getElementById("unit-id").value =
        variable.unit_id;

    document.getElementById("type-registre").value =
        variable.type_registre;

    document.getElementById("adresse-registre").value =
        variable.adresse_registre;

    document.getElementById("frequence").value =
        variable.frequence;

    document.getElementById("unite").value =
        variable.unite ?? "";


    // Charger le facteur de conversion

    document.getElementById("facteur-echelle").value =
        variable.facteur_echelle ?? 1;


    // État de l'acquisition

    document.getElementById("variable-active").checked =
        variable.active;


    // Passer le formulaire en mode modification

    document.getElementById("form-title").textContent =
        "Modifier une variable";

    document.getElementById("save-variable").textContent =
        "Enregistrer les modifications";


    // Effacer les anciens messages

    variableMessage.textContent = "";

    variableMessage.className = "";


    // Défilement vers le formulaire

    configurationPanel.scrollIntoView({

        behavior: "smooth"
    });
}


/* ==============================
   Suppression d'une variable
   ============================== */

async function supprimerVariable(id) {

    if (
        utilisateurConnecte?.role !== "admin" ||
        operationEnCours
    ) {
        return;
    }

    const confirmation = confirm(

        "Voulez-vous vraiment supprimer cette variable ?"
    );

    if (!confirmation) {
        return;
    }

    definirOperationEnCours(true);

    try {

        const data = await requeteAPI(

            `/api/variables/${id}`,

            {
                method: "DELETE"
            }
        );

        reinitialiserFormulaire();

        afficherMessage(data.message, "success");


        // Actualiser la liste depuis MariaDB

        await chargerVariables();

    } catch (error) {

        afficherMessage(error.message, "error");

    } finally {

        definirOperationEnCours(false);
    }
}


/* ==============================
   Indicateurs du tableau de bord
   ============================== */

function actualiserIndicateurs() {

    document.getElementById("total-variables").textContent =
        variables.length;


    // Les autres indicateurs sont actualisés
    // par le module de supervision.
}


/* ==============================
   Annulation
   ============================== */

cancelVariable.addEventListener("click", () => {

    if (!operationEnCours) {

        reinitialiserFormulaire();
    }
});


/* ==============================
   Initialisation
   ============================== */

chargerUtilisateur();
