(function () {

    "use strict";

    /* ==========================================
       MODULE ADMINISTRATION
       Gestion des utilisateurs et des droits
       ========================================== */

    const section = document.getElementById("administration");

    if (!section) return;

    let moduleInitialise = false;
    let initialisationEnCours = false;

    let utilisateurs = [];
    let utilisateurConnecte = null;
    let operationEnCours = false;

    let elements = {};


    /* ==========================================
       Communication avec l'API
       ========================================== */

    async function requeteAPI(url, options = {}) {

        const reponse = await fetch(url, {

            ...options,

            credentials: "same-origin",

            headers: {
                "Content-Type": "application/json",
                ...options.headers
            }
        });

        if (reponse.status === 401) {

            window.location.href = "/";

            throw new Error("Session expirée.");
        }

        const donnees = await reponse.json();

        if (!reponse.ok) {

            throw new Error(
                donnees.message ||
                "Une erreur est survenue."
            );
        }

        return donnees;
    }


    /* ==========================================
       Initialisation du module
       ========================================== */

    async function initialiserAdministration() {

        if (initialisationEnCours) return;

        if (moduleInitialise) {

            if (!operationEnCours) {
                await chargerUtilisateurs();
            }

            return;
        }

        initialisationEnCours = true;

        try {

            // Vérification de l'utilisateur connecté

            const session = await requeteAPI("/api/auth/me");

            utilisateurConnecte = session.user;

            if (utilisateurConnecte.role !== "admin") {

                section.textContent =
                    "Accès réservé aux administrateurs.";

                return;
            }


            // Chargement du fragment HTML

            const reponse = await fetch(
                "administration.html",
                { cache: "no-store" }
            );

            if (!reponse.ok) {

                throw new Error(
                    "Impossible de charger la page Administration."
                );
            }

            section.innerHTML = await reponse.text();


            // Initialisation des éléments et événements

            recupererElements();

            initialiserEvenements();

            moduleInitialise = true;

            await chargerUtilisateurs();

        } catch (error) {

            console.error(
                "[Administration] Erreur d'initialisation :",
                error
            );

            section.textContent = "";

            const message = document.createElement("div");

            message.className = "panel";

            message.textContent =
                "Impossible de charger le module Administration : " +
                error.message;

            section.appendChild(message);

        } finally {

            initialisationEnCours = false;
        }
    }


    /* ==========================================
       Récupération des éléments HTML
       ========================================== */

    function recupererElements() {

        const ids = {

            total: "administration-total",

            admins: "administration-admins",

            actifs: "administration-actifs",

            inactifs: "administration-inactifs",

            form: "administration-form",

            formTitle: "administration-form-title",

            formDescription: "administration-form-description",

            userId: "administration-user-id",

            username: "administration-username",

            password: "administration-password",

            passwordGroup: "administration-password-group",

            togglePassword: "administration-toggle-password",

            role: "administration-role",

            enabled: "administration-enabled",

            save: "administration-save",

            cancel: "administration-cancel",

            formMessage: "administration-form-message",

            refresh: "administration-refresh",

            search: "administration-search",

            filterRole: "administration-filter-role",

            filterStatus: "administration-filter-status",

            tableBody: "administration-table-body",

            tableMessage: "administration-table-message",

            resultsCount: "administration-results-count",

            passwordDialog: "administration-password-dialog",

            passwordForm: "administration-password-form",

            passwordUserId: "administration-password-user-id",

            passwordUsername: "administration-password-username",

            newPassword: "administration-new-password",

            confirmPassword: "administration-confirm-password",

            passwordMessage: "administration-password-message",

            passwordCancel: "administration-password-cancel",

            passwordSave: "administration-password-save",

            deleteDialog: "administration-delete-dialog",

            deleteUserId: "administration-delete-user-id",

            deleteUsername: "administration-delete-username",

            deleteMessage: "administration-delete-message",

            deleteCancel: "administration-delete-cancel",

            deleteConfirm: "administration-delete-confirm"
        };

        elements = {};

        for (const [nom, id] of Object.entries(ids)) {

            elements[nom] = document.getElementById(id);

            if (!elements[nom]) {

                throw new Error(
                    `Élément HTML introuvable : ${id}`
                );
            }
        }
    }


    /* ==========================================
       Gestion des messages
       ========================================== */

    function afficherMessage(element, message, type = "info") {

        element.textContent = message;

        element.className =
            `administration-message ${type}`;

        element.hidden = false;
    }


    function masquerMessage(element) {

        element.hidden = true;

        element.textContent = "";

        element.className = "administration-message";
    }


    /* ==========================================
       Gestion des opérations en cours
       ========================================== */

    function definirOperationEnCours(etat) {

        operationEnCours = etat;

        elements.save.disabled = etat;

        elements.cancel.disabled = etat;

        elements.refresh.disabled = etat;

        elements.passwordSave.disabled = etat;

        elements.passwordCancel.disabled = etat;

        elements.deleteConfirm.disabled = etat;

        elements.deleteCancel.disabled = etat;

        elements.username.disabled = etat;

        elements.password.disabled = etat;

        elements.togglePassword.disabled = etat;

        elements.newPassword.disabled = etat;

        elements.confirmPassword.disabled = etat;

        const modificationComptePersonnel =
            Number(elements.userId.value) ===
            Number(utilisateurConnecte.id);

        elements.role.disabled =
            etat || modificationComptePersonnel;

        elements.enabled.disabled =
            etat || modificationComptePersonnel;

        afficherUtilisateurs();
    }


    /* ==========================================
       Chargement des utilisateurs
       ========================================== */

    async function chargerUtilisateurs() {

        try {

            const donnees = await requeteAPI("/api/users");

            if (!Array.isArray(donnees)) {

                throw new Error(
                    "Format de réponse utilisateur invalide."
                );
            }

            utilisateurs = donnees;

            actualiserStatistiques();

            afficherUtilisateurs();

            return true;

        } catch (error) {

            afficherMessage(

                elements.tableMessage,

                "Impossible de récupérer les utilisateurs : " +
                error.message,

                "error"
            );

            return false;
        }
    }


    /* ==========================================
       Mise à jour des statistiques
       ========================================== */

    function actualiserStatistiques() {

        const total = utilisateurs.length;

        const administrateurs = utilisateurs.filter(

            utilisateur => utilisateur.role === "admin"

        ).length;

        const actifs = utilisateurs.filter(

            utilisateur => Boolean(utilisateur.enabled)

        ).length;

        const inactifs = total - actifs;

        elements.total.textContent = total;

        elements.admins.textContent = administrateurs;

        elements.actifs.textContent = actifs;

        elements.inactifs.textContent = inactifs;
    }


    /* ==========================================
       Recherche et filtrage
       ========================================== */

    function filtrerUtilisateurs() {

        const recherche = elements.search.value

            .trim()

            .toLowerCase();

        const role = elements.filterRole.value;

        const statut = elements.filterStatus.value;

        return utilisateurs.filter(utilisateur => {

            const correspondRecherche =

                utilisateur.username

                    .toLowerCase()

                    .includes(recherche);

            const correspondRole =

                role === "all" ||

                utilisateur.role === role;

            const correspondStatut =

                statut === "all" ||

                (
                    statut === "active" &&
                    Boolean(utilisateur.enabled)
                ) ||

                (
                    statut === "inactive" &&
                    !utilisateur.enabled
                );

            return (

                correspondRecherche &&

                correspondRole &&

                correspondStatut
            );
        });
    }


    /* ==========================================
       Fonctions d'affichage
       ========================================== */

    function formaterDate(date) {

        if (!date) return "—";

        const objetDate = new Date(date);

        if (Number.isNaN(objetDate.getTime())) {

            return "—";
        }

        return objetDate.toLocaleString("fr-FR", {

            day: "2-digit",

            month: "2-digit",

            year: "numeric",

            hour: "2-digit",

            minute: "2-digit"
        });
    }


    function creerElement(balise, classe, texte) {

        const element = document.createElement(balise);

        if (classe) {

            element.className = classe;
        }

        if (texte !== undefined) {

            element.textContent = texte;
        }

        return element;
    }


    function estComptePersonnel(utilisateur) {

        return (

            Number(utilisateur.id) ===

            Number(utilisateurConnecte.id)
        );
    }


    function estDernierAdministrateurActif(utilisateur) {

        if (

            utilisateur.role !== "admin" ||

            !utilisateur.enabled

        ) {

            return false;
        }

        const administrateursActifs = utilisateurs.filter(

            element =>

                element.role === "admin" &&

                Boolean(element.enabled)
        );

        return administrateursActifs.length <= 1;
    }


    /* ==========================================
       Affichage du tableau
       ========================================== */

    function afficherUtilisateurs() {

        const utilisateursFiltres =
            filtrerUtilisateurs();

        elements.tableBody.textContent = "";


        // Aucun utilisateur correspondant

        if (utilisateursFiltres.length === 0) {

            const ligne = document.createElement("tr");

            const cellule = creerElement(

                "td",

                "administration-table-empty",

                "Aucun utilisateur correspondant."
            );

            cellule.colSpan = 6;

            ligne.appendChild(cellule);

            elements.tableBody.appendChild(ligne);
        }


        // Construction des lignes du tableau

        for (const utilisateur of utilisateursFiltres) {

            const ligne = document.createElement("tr");

            const comptePersonnel =
                estComptePersonnel(utilisateur);

            if (comptePersonnel) {

                ligne.classList.add("current-user");
            }


            // Identifiant

            ligne.appendChild(

                creerElement(

                    "td",

                    "",

                    utilisateur.id
                )
            );


            // Informations utilisateur

            const celluleUtilisateur =
                document.createElement("td");

            const informations = creerElement(

                "div",

                "administration-user-info"
            );

            const initiales = utilisateur.username

                .slice(0, 2)

                .toUpperCase();

            const avatar = creerElement(

                "div",

                "administration-user-avatar",

                initiales
            );

            const details = creerElement(

                "div",

                "administration-user-details"
            );

            const nom = creerElement(

                "span",

                "administration-username",

                utilisateur.username
            );

            details.appendChild(nom);

            if (comptePersonnel) {

                details.appendChild(

                    creerElement(

                        "span",

                        "administration-current-user",

                        "Vous"
                    )
                );
            }

            informations.appendChild(avatar);

            informations.appendChild(details);

            celluleUtilisateur.appendChild(informations);

            ligne.appendChild(celluleUtilisateur);


            // Rôle

            const celluleRole =
                document.createElement("td");

            const roleAdmin =
                utilisateur.role === "admin";

            const badgeRole = creerElement(

                "span",

                "administration-role-badge " +

                (roleAdmin ? "admin" : "user"),

                roleAdmin
                    ? "Administrateur"
                    : "Utilisateur"
            );

            celluleRole.appendChild(badgeRole);

            ligne.appendChild(celluleRole);


            // État du compte

            const celluleEtat =
                document.createElement("td");

            const actif =
                Boolean(utilisateur.enabled);

            const badgeEtat = creerElement(

                "span",

                "administration-status-badge " +

                (actif ? "active" : "inactive"),

                actif ? "Actif" : "Inactif"
            );

            celluleEtat.appendChild(badgeEtat);

            ligne.appendChild(celluleEtat);


            // Date de création

            ligne.appendChild(

                creerElement(

                    "td",

                    "administration-date",

                    formaterDate(utilisateur.created_at)
                )
            );


            // Actions disponibles

            const celluleActions =
                document.createElement("td");

            const actions = creerElement(

                "div",

                "administration-table-actions"
            );


            // Bouton Modifier

            const boutonModifier = creerElement(

                "button",

                "administration-action-btn edit",

                "Modifier"
            );

            boutonModifier.type = "button";

            boutonModifier.disabled = operationEnCours;

            boutonModifier.addEventListener(

                "click",

                () => modifierUtilisateur(utilisateur)
            );


            // Bouton Mot de passe

            const boutonPassword = creerElement(

                "button",

                "administration-action-btn password",

                "Mot de passe"
            );

            boutonPassword.type = "button";

            boutonPassword.disabled = operationEnCours;

            boutonPassword.addEventListener(

                "click",

                () => ouvrirDialogPassword(utilisateur)
            );


            // Bouton Supprimer

            const boutonSupprimer = creerElement(

                "button",

                "administration-action-btn delete",

                "Supprimer"
            );

            boutonSupprimer.type = "button";

            boutonSupprimer.disabled =

                operationEnCours ||

                comptePersonnel ||

                estDernierAdministrateurActif(utilisateur);

            if (comptePersonnel) {

                boutonSupprimer.title =

                    "Vous ne pouvez pas supprimer votre compte.";

            } else if (

                estDernierAdministrateurActif(utilisateur)

            ) {

                boutonSupprimer.title =

                    "Impossible de supprimer le dernier administrateur.";
            }

            boutonSupprimer.addEventListener(

                "click",

                () => ouvrirDialogSuppression(utilisateur)
            );


            actions.appendChild(boutonModifier);

            actions.appendChild(boutonPassword);

            actions.appendChild(boutonSupprimer);

            celluleActions.appendChild(actions);

            ligne.appendChild(celluleActions);

            elements.tableBody.appendChild(ligne);
        }


        // Nombre de résultats affichés

        const nombre = utilisateursFiltres.length;

        elements.resultsCount.textContent =

            `${nombre} utilisateur${nombre > 1 ? "s" : ""}` +

            ` sur ${utilisateurs.length}`;
    }


    /* ==========================================
       Validation des données
       ========================================== */

    function validerUsername(username) {

        return (

            username.length >= 3 &&

            username.length <= 50 &&

            /^[a-zA-Z0-9_.-]+$/.test(username)
        );
    }


    function validerPassword(password) {

        return (

            typeof password === "string" &&

            password.length >= 8 &&

            password.trim().length > 0 &&

            new TextEncoder().encode(password).length <= 72
        );
    }


    /* ==========================================
       Visibilité du mot de passe
       ========================================== */

    function basculerVisibilitePassword() {

        const visible =
            elements.password.type === "text";

        elements.password.type =

            visible ? "password" : "text";

        elements.togglePassword.textContent =

            visible ? "Afficher" : "Masquer";

        elements.togglePassword.setAttribute(

            "aria-pressed",

            String(!visible)
        );

        elements.togglePassword.setAttribute(

            "aria-label",

            visible

                ? "Afficher le mot de passe"

                : "Masquer le mot de passe"
        );
    }


    function masquerPassword() {

        elements.password.type = "password";

        elements.togglePassword.textContent = "Afficher";

        elements.togglePassword.setAttribute(

            "aria-pressed",

            "false"
        );

        elements.togglePassword.setAttribute(

            "aria-label",

            "Afficher le mot de passe"
        );
    }


    /* ==========================================
       Réinitialisation du formulaire principal
       ========================================== */

    function reinitialiserFormulaire() {

        elements.form.reset();

        elements.userId.value = "";

        elements.username.value = "";

        elements.password.value = "";

        elements.role.value = "user";

        elements.enabled.checked = true;

        elements.role.disabled = false;

        elements.enabled.disabled = false;

        elements.passwordGroup.hidden = false;

        elements.password.required = true;

        elements.formTitle.textContent =

            "Ajouter un utilisateur";

        elements.formDescription.textContent =

            "Créer un compte et définir ses droits d'accès.";

        elements.save.textContent =

            "Ajouter l'utilisateur";

        masquerPassword();

        masquerMessage(elements.formMessage);
    }


    /* ==========================================
       Passage en mode modification
       ========================================== */

    function modifierUtilisateur(utilisateur) {

        if (operationEnCours) return;

        masquerMessage(elements.formMessage);

        elements.userId.value = utilisateur.id;

        elements.username.value = utilisateur.username;

        elements.role.value = utilisateur.role;

        elements.enabled.checked =

            Boolean(utilisateur.enabled);


        // Le mot de passe est modifié séparément

        elements.password.value = "";

        elements.password.required = false;

        elements.passwordGroup.hidden = true;

        masquerPassword();


        // Protection du compte personnel

        const comptePersonnel =
            estComptePersonnel(utilisateur);

        elements.role.disabled = comptePersonnel;

        elements.enabled.disabled = comptePersonnel;


        // Adaptation du formulaire

        elements.formTitle.textContent =

            "Modifier un utilisateur";

        elements.formDescription.textContent =

            `Modification du compte ${utilisateur.username}.`;

        elements.save.textContent =

            "Enregistrer les modifications";


        if (comptePersonnel) {

            afficherMessage(

                elements.formMessage,

                "Vous ne pouvez pas désactiver votre propre " +

                "compte ni retirer vos droits administrateur.",

                "info"
            );
        }


        // Retour vers le formulaire

        elements.formTitle.scrollIntoView({

            behavior: "smooth",

            block: "start"
        });

        elements.username.focus({

            preventScroll: true
        });
    }


    /* ==========================================
       Création et modification d'un utilisateur
       ========================================== */

    async function enregistrerUtilisateur(event) {

        event.preventDefault();

        if (operationEnCours) return;

        masquerMessage(elements.formMessage);

        const id = elements.userId.value;

        const modification = Boolean(id);

        const username = elements.username.value.trim();

        const password = elements.password.value;

        const role = elements.role.value;

        const enabled = elements.enabled.checked;


        // Validation du nom d'utilisateur

        if (!validerUsername(username)) {

            afficherMessage(

                elements.formMessage,

                "Le nom d'utilisateur doit contenir entre " +

                "3 et 50 caractères autorisés.",

                "error"
            );

            return;
        }


        // Validation du mot de passe à la création

        if (!modification && !validerPassword(password)) {

            afficherMessage(

                elements.formMessage,

                "Le mot de passe doit contenir au moins " +

                "8 caractères et ne pas dépasser 72 octets.",

                "error"
            );

            return;
        }


        // Préparation des données

        const donnees = {

            username,

            role,

            enabled
        };

        if (!modification) {

            donnees.password = password;
        }

        definirOperationEnCours(true);

        elements.save.textContent = "Enregistrement...";

        try {

            const url = modification

                ? `/api/users/${id}`

                : "/api/users";

            const resultat = await requeteAPI(url, {

                method: modification ? "PUT" : "POST",

                body: JSON.stringify(donnees)
            });


            // Mise à jour du nom du compte connecté

            if (

                modification &&

                Number(id) === Number(utilisateurConnecte.id)

            ) {

                utilisateurConnecte.username =

                    resultat.utilisateur.username;

                const welcomeMessage =

                    document.getElementById("welcome-message");

                if (welcomeMessage) {

                    welcomeMessage.textContent =

                        `Bienvenue, ${utilisateurConnecte.username}`;
                }
            }


            // Actualisation du formulaire et du tableau

            reinitialiserFormulaire();

            afficherMessage(

                elements.formMessage,

                resultat.message,

                "success"
            );

            masquerMessage(elements.tableMessage);

            await chargerUtilisateurs();

        } catch (error) {

            afficherMessage(

                elements.formMessage,

                error.message,

                "error"
            );

        } finally {

            definirOperationEnCours(false);

            elements.save.textContent =

                elements.userId.value

                    ? "Enregistrer les modifications"

                    : "Ajouter l'utilisateur";
        }
    }


    /* ==========================================
       Réinitialisation du mot de passe
       ========================================== */

    function ouvrirDialogPassword(utilisateur) {

        if (operationEnCours) return;

        elements.passwordForm.reset();

        elements.passwordUserId.value = utilisateur.id;

        elements.passwordUsername.textContent =

            utilisateur.username;

        masquerMessage(elements.passwordMessage);

        elements.passwordDialog.showModal();

        elements.newPassword.focus();
    }


    function fermerDialogPassword() {

        if (operationEnCours) return;

        elements.passwordDialog.close();
    }


    async function reinitialiserMotDePasse(event) {

        event.preventDefault();

        if (operationEnCours) return;

        masquerMessage(elements.passwordMessage);

        const id = elements.passwordUserId.value;

        const password = elements.newPassword.value;

        const confirmation = elements.confirmPassword.value;


        // Validation du nouveau mot de passe

        if (!validerPassword(password)) {

            afficherMessage(

                elements.passwordMessage,

                "Le mot de passe doit contenir au moins " +

                "8 caractères et ne pas dépasser 72 octets.",

                "error"
            );

            return;
        }


        // Vérification de la confirmation

        if (password !== confirmation) {

            afficherMessage(

                elements.passwordMessage,

                "Les mots de passe ne correspondent pas.",

                "error"
            );

            return;
        }

        definirOperationEnCours(true);

        elements.passwordSave.textContent =

            "Réinitialisation...";

        try {

            const resultat = await requeteAPI(

                `/api/users/${id}/password`,

                {

                    method: "PATCH",

                    body: JSON.stringify({

                        password
                    })
                }
            );

            elements.passwordDialog.close();

            afficherMessage(

                elements.tableMessage,

                resultat.message,

                "success"
            );

        } catch (error) {

            afficherMessage(

                elements.passwordMessage,

                error.message,

                "error"
            );

        } finally {

            definirOperationEnCours(false);

            elements.passwordSave.textContent =

                "Réinitialiser";
        }
    }


    /* ==========================================
       Suppression d'un utilisateur
       ========================================== */

    function ouvrirDialogSuppression(utilisateur) {

        if (

            operationEnCours ||

            estComptePersonnel(utilisateur) ||

            estDernierAdministrateurActif(utilisateur)

        ) {

            return;
        }

        elements.deleteUserId.value = utilisateur.id;

        elements.deleteUsername.textContent =

            utilisateur.username;

        masquerMessage(elements.deleteMessage);

        elements.deleteDialog.showModal();

        elements.deleteCancel.focus();
    }


    function fermerDialogSuppression() {

        if (operationEnCours) return;

        elements.deleteDialog.close();
    }


    async function supprimerUtilisateur() {

        if (operationEnCours) return;

        const id = elements.deleteUserId.value;

        if (!id) return;

        masquerMessage(elements.deleteMessage);

        definirOperationEnCours(true);

        elements.deleteConfirm.textContent =

            "Suppression...";

        try {

            const resultat = await requeteAPI(

                `/api/users/${id}`,

                {

                    method: "DELETE"
                }
            );

            elements.deleteDialog.close();


            // Réinitialisation du formulaire si nécessaire

            if (elements.userId.value === id) {

                reinitialiserFormulaire();
            }

            afficherMessage(

                elements.tableMessage,

                resultat.message,

                "success"
            );

            await chargerUtilisateurs();

        } catch (error) {

            afficherMessage(

                elements.deleteMessage,

                error.message,

                "error"
            );

        } finally {

            definirOperationEnCours(false);

            elements.deleteConfirm.textContent =

                "Supprimer";
        }
    }


    /* ==========================================
       Actualisation manuelle
       ========================================== */

    async function actualiserUtilisateurs() {

        if (operationEnCours) return;

        masquerMessage(elements.tableMessage);

        definirOperationEnCours(true);

        elements.refresh.textContent =

            "Actualisation...";

        try {

            const succes = await chargerUtilisateurs();

            if (succes) {

                afficherMessage(

                    elements.tableMessage,

                    "Liste des utilisateurs actualisée.",

                    "success"
                );
            }

        } finally {

            definirOperationEnCours(false);

            elements.refresh.textContent =

                "Actualiser";
        }
    }


    /* ==========================================
       Initialisation des événements
       ========================================== */

    function initialiserEvenements() {

        // Formulaire principal

        elements.form.addEventListener(

            "submit",

            enregistrerUtilisateur
        );

        elements.cancel.addEventListener(

            "click",

            reinitialiserFormulaire
        );

        elements.togglePassword.addEventListener(

            "click",

            basculerVisibilitePassword
        );


        // Recherche et filtres

        elements.search.addEventListener(

            "input",

            afficherUtilisateurs
        );

        elements.filterRole.addEventListener(

            "change",

            afficherUtilisateurs
        );

        elements.filterStatus.addEventListener(

            "change",

            afficherUtilisateurs
        );


        // Actualisation

        elements.refresh.addEventListener(

            "click",

            actualiserUtilisateurs
        );


        // Réinitialisation du mot de passe

        elements.passwordForm.addEventListener(

            "submit",

            reinitialiserMotDePasse
        );

        elements.passwordCancel.addEventListener(

            "click",

            fermerDialogPassword
        );


        // Suppression d'un utilisateur

        elements.deleteConfirm.addEventListener(

            "click",

            supprimerUtilisateur
        );

        elements.deleteCancel.addEventListener(

            "click",

            fermerDialogSuppression
        );


        // Protection des fenêtres pendant une opération

        elements.passwordDialog.addEventListener(

            "cancel",

            event => {

                if (operationEnCours) {

                    event.preventDefault();
                }
            }
        );

        elements.deleteDialog.addEventListener(

            "cancel",

            event => {

                if (operationEnCours) {

                    event.preventDefault();
                }
            }
        );


        // Nettoyage des données sensibles

        elements.passwordDialog.addEventListener(

            "close",

            () => {

                elements.passwordForm.reset();

                elements.passwordUserId.value = "";

                elements.passwordUsername.textContent = "";

                masquerMessage(elements.passwordMessage);
            }
        );

        elements.deleteDialog.addEventListener(

            "close",

            () => {

                elements.deleteUserId.value = "";

                elements.deleteUsername.textContent = "";

                masquerMessage(elements.deleteMessage);
            }
        );
    }


    /* ==========================================
       Détection de l'ouverture de la page
       ========================================== */

    const observateur = new MutationObserver(() => {

        if (section.classList.contains("active")) {

            initialiserAdministration();
        }
    });

    observateur.observe(section, {

        attributes: true,

        attributeFilter: ["class"]
    });


    // Initialisation si la page est déjà active

    if (section.classList.contains("active")) {

        initialiserAdministration();
    }

})();