
# Architecture technique — InduFlow

**SI de l'Usine Connectée — Version 1.0**

## 1. Architecture générale

InduFlow repose sur une architecture web modulaire permettant
l'acquisition, le traitement, le stockage et la visualisation
des données industrielles issues d'automates programmables.

Le système repose sur trois conteneurs Docker indépendants :
Frontend, Backend et MariaDB.

```mermaid
flowchart LR
    U[Navigateur web]

    subgraph Docker Compose
        F["Nginx - Frontend"]
        B["Node.js - Backend"]
        D[("MariaDB")]
        F <-->|REST / JSON : 3000| B
        B <-->|SQL : 3306| D
    end

    U <-->|HTTP : 8080| F
    B <-->|Modbus TCP : 502| P[Automate industriel]
    P <--> C[Capteurs]
```

Cette architecture assure une séparation entre :

- La présentation des données.
- La logique applicative.
- La communication industrielle.
- Le stockage persistant des informations.

Chaque composant peut évoluer indépendamment des autres,
ce qui facilite la maintenance et les évolutions futures
de l'application.

## 2. Composants logiciels

| Composant | Responsabilité |
|---|---|
| Frontend | Interface utilisateur et visualisation des données |
| Nginx | Distribution des fichiers statiques et reverse proxy |
| Express | Traitement des requêtes REST |
| authMiddleware | Authentification et contrôle des permissions |
| modbusService | Communication avec les automates et gestion des connexions TCP |
| acquisitionService | Planification, diagnostic et enregistrement des acquisitions |
| Chart.js | Visualisation graphique des mesures |
| MariaDB | Stockage persistant des données |
| Docker Compose | Orchestration des services |

## 3. Architecture du backend

Le backend est développé avec Node.js et Express.

Son organisation repose sur une séparation entre les routes,
les services, les middlewares et la configuration de la base
de données.

```mermaid
flowchart TD
    S[server.js]
    S --> A[authRoutes.js]
    S --> V[variableRoutes.js]
    S --> M[mesureRoutes.js]
    S --> U[userRoutes.js]
    S --> AC[acquisitionService.js]

    A --> AM[authMiddleware.js]
    V --> AM
    M --> AM
    U --> AM

    M -->|États de communication| AC

    AC --> MB[modbusService.js]
    MB --> PLC[Automate industriel]

    A --> DB[database.js]
    V --> DB
    M --> DB
    U --> DB
    AM --> DB
    AC --> DB
    DB --> SQL[(MariaDB)]
```

### 3.1. Routes REST

| Fichier | Responsabilité |
|---|---|
| authRoutes.js | Connexion, déconnexion et consultation de la session |
| variableRoutes.js | Gestion des variables industrielles |
| mesureRoutes.js | Mesures, statistiques, diagnostics, historique et export CSV |
| userRoutes.js | Administration des comptes utilisateurs |

### 3.2. Services applicatifs

#### modbusService.js

Ce service assure la communication avec les automates
industriels via le protocole Modbus TCP.

Ses principales responsabilités sont :

- Établissement des connexions TCP.
- Gestion des connexions persistantes.
- Sélection du Unit ID.
- Lecture des registres Modbus.
- Conversion des valeurs brutes en valeurs physiques.
- Gestion des erreurs de communication.
- Nettoyage des connexions inutilisées.

#### acquisitionService.js

Ce service fonctionne indépendamment des requêtes
effectuées par les utilisateurs.

Il assure :

- La synchronisation des configurations.
- La création des tâches d'acquisition.
- La planification des lectures périodiques.
- L'enregistrement des mesures.
- La surveillance des communications.
- La suspension temporaire des acquisitions en défaut.
- La reprise automatique après rétablissement
  de la communication.

### 3.3. Accès à la base de données

Le fichier `database.js` centralise la configuration
de la connexion à MariaDB.

L'utilisation d'un pool de connexions permet de réutiliser
les connexions SQL et de limiter les coûts associés
à leur ouverture répétée.

Les paramètres de connexion sont fournis par les variables
d'environnement définies dans le fichier `.env`.

## 4. Architecture du frontend

Le frontend est développé avec HTML, CSS et JavaScript,
sans dépendance à un framework frontend.

L'interface InduFlow repose sur une navigation centralisée
et des modules JavaScript spécialisés.

### 4.1. Organisation des interfaces

| Interface | Fichier HTML |
|---|---|
| Connexion | index.html |
| Tableau de bord et configuration | dashboard.html |
| Historique | historique.html |
| Administration | administration.html |

Les interfaces Historique et Administration sont chargées
dynamiquement dans le tableau de bord.

Cette organisation permet de conserver une navigation
commune sans recharger entièrement l'application
à chaque changement de section.

### 4.2. Modules JavaScript

| Module | Fichier JavaScript |
|---|---|
| Authentification | login.js |
| Navigation et configuration | dashboard.js |
| Supervision temps réel | supervision.js |
| Diagnostic des communications | communications.js |
| Historisation et export CSV | historique.js |
| Administration | administration.js |

### 4.3. Organisation des styles

| Fichier CSS | Responsabilité |
|---|---|
| style.css | Styles généraux |
| login.css | Interface de connexion |
| dashboard.css | Navigation, supervision et configuration |
| historique.css | Interface d'historisation |
| administration.css | Interface d'administration |

L'identité visuelle InduFlow repose sur :

- Une barre de navigation latérale.
- Une interface claire avec des composants harmonisés.
- Des indicateurs visuels et des graphiques interactifs.
- Des couleurs associées aux états de fonctionnement.
- Une adaptation aux différentes dimensions d'écran.

### 4.4. Ressources locales

Les graphiques sont générés avec Chart.js.

La bibliothèque est intégrée localement dans le répertoire
`frontend/libs/`.

Ce répertoire contient également le favicon de l'application.

Les ressources nécessaires à l'affichage sont distribuées
par Nginx, ce qui permet à l'interface de fonctionner
sans accès à Internet après installation.

## 5. Cycle d'acquisition des données

### 5.1. Principe général

Chaque variable industrielle possède une configuration
indépendante comprenant :

- Une adresse IP.
- Un port Modbus TCP.
- Un Unit ID.
- Un type de registre.
- Une adresse de registre.
- Une fréquence d'acquisition.
- Une unité de mesure.
- Des paramètres de conversion.
- Un état d'activation.

Une tâche d'acquisition est créée pour chaque variable active.

La première tentative de lecture est effectuée immédiatement
au démarrage de la tâche.

```mermaid
flowchart TD
    A[Démarrage de la tâche]
    B[Lecture Modbus TCP]
    C{Lecture valide ?}
    D[Conversion de la mesure]
    E[Réinitialisation des erreurs consécutives]
    F[Enregistrement dans MariaDB]
    G{Stockage réussi ?}
    H[Mise à jour du diagnostic de stockage]
    I[Signalement de l'erreur Modbus]
    J[Incrémentation des compteurs]
    K{Au moins 3 erreurs consécutives ?}
    L[Activation de la suspension]
    M[Planification normale]
    N[Planification de la prochaine tentative]

    A --> B --> C
    C -->|Oui| D --> E --> F --> G
    G -->|Oui| M
    G -->|Non| H --> M
    C -->|Non| I --> J --> K
    K -->|Non| M
    K -->|Oui| L --> N
    M --> B
    N --> B
```

### 5.2. Synchronisation dynamique

Le service vérifie les configurations enregistrées
dans MariaDB toutes les deux secondes.

Cette synchronisation permet :

- De démarrer les tâches des nouvelles variables actives.
- D'arrêter les tâches des variables désactivées.
- D'arrêter les tâches des variables supprimées.
- De redémarrer uniquement les tâches dont la configuration
  a été modifiée.
- De supprimer les états de communication devenus inutiles.
- De nettoyer les connexions TCP inutilisées.

Une protection empêche l'exécution simultanée de plusieurs
opérations de synchronisation.

Les modifications sont ainsi prises en compte sans nécessiter
de redémarrage du backend.

### 5.3. Planification des acquisitions

Chaque tâche utilise un mécanisme de planification basé
sur `setTimeout`.

En fonctionnement normal, le délai avant la prochaine
acquisition tient compte de la durée du traitement précédent.

```text
Délai = max(0, Fréquence configurée - Durée du traitement)
```

Les durées sont exprimées dans la même unité de temps.

Par exemple, pour une fréquence de cinq secondes et un
traitement de 200 millisecondes, la prochaine acquisition
est programmée après 4,8 secondes.

Cette méthode limite la dérive temporelle et évite
le chevauchement des acquisitions successives
d'une même tâche.

La fréquence configurée constitue un objectif de
planification et non une garantie de temps réel strict.

### 5.4. Conversion des mesures

La conversion des mesures est réalisée selon la formule :

```text
Valeur physique = Valeur brute × Facteur d'échelle + Décalage
```

Le facteur d'échelle permet d'adapter la valeur brute
issue du registre Modbus à son unité physique.

Exemple :

```text
Valeur brute      = 1976
Facteur d'échelle = 0.01
Décalage          = 0

Valeur physique   = 19.76 °C
```

Dans la version actuelle de l'interface InduFlow,
seul le facteur d'échelle est configurable directement.

Le décalage est fixé à zéro lors de l'enregistrement
d'une configuration depuis l'interface.

Le paramètre `decalage` reste pris en charge par
le backend et la base de données afin de conserver
la compatibilité avec le modèle de conversion initial.

Les valeurs non numériques ou non finies sont rejetées
avant leur enregistrement.

### 5.5. Gestion des connexions TCP

Le service Modbus utilise des connexions TCP persistantes
afin de limiter les ouvertures et fermetures répétées
de connexions.

Une connexion peut être utilisée par plusieurs variables.

L'arrêt d'une tâche ne provoque donc pas systématiquement
la fermeture de la connexion TCP associée.

Le nettoyage des connexions inutilisées est effectué
lors de la synchronisation des variables.

Les variables dont l'acquisition est temporairement
suspendue restent considérées comme actives afin
de permettre les nouvelles tentatives automatiques.

## 6. Gestion des erreurs et reprise automatique

### 6.1. Objectif

Une indisponibilité temporaire d'un automate ne doit pas
entraîner l'arrêt complet du service d'acquisition.

Le système intègre un mécanisme de suspension automatique
permettant de réduire la fréquence des tentatives
lorsqu'une communication est durablement indisponible.

### 6.2. Paramètres de fonctionnement

| Paramètre | Valeur |
|---|---|
| Intervalle de synchronisation | 2 secondes |
| Seuil de suspension | 3 erreurs consécutives |
| Intervalle minimal de nouvelle tentative | 30 secondes |
| Reprise de l'acquisition | Automatique après une lecture valide |
| Portée de la suspension | Variable individuelle |

Ces paramètres sont définis dans `acquisitionService.js`.

### 6.3. Mécanisme de suspension

Lorsqu'une lecture Modbus échoue :

1. L'état de communication passe en erreur.
2. Le message d'erreur est conservé dans le diagnostic.
3. Le compteur d'erreurs consécutives est incrémenté.
4. Le compteur total d'erreurs est incrémenté.
5. Aucune mesure n'est enregistrée dans MariaDB.

Après trois erreurs consécutives, la tâche passe
en mode suspendu.

Le délai avant la prochaine tentative est alors calculé
selon la formule :

```text
Délai = max(30 secondes, Fréquence configurée)
```

Ce délai est appliqué après la fin de la tentative précédente.

Exemples :

| Fréquence configurée | Délai en mode suspendu |
|---|---|
| 1 seconde | 30 secondes |
| 5 secondes | 30 secondes |
| 10 secondes | 30 secondes |
| 30 secondes | 30 secondes |
| 60 secondes | 60 secondes |

Le mécanisme ne désactive pas la variable dans la base
de données.

Il modifie uniquement la planification de sa tâche
d'acquisition.

### 6.4. Reprise automatique

Lorsqu'une nouvelle tentative de lecture réussit :

- L'état de communication redevient connecté.
- Le compteur d'erreurs consécutives est remis à zéro.
- Le dernier message d'erreur Modbus est effacé.
- La suspension est désactivée.
- La mesure est transmise au processus de stockage.
- La fréquence normale d'acquisition est rétablie.

Aucune intervention de l'utilisateur ni aucun redémarrage
du backend n'est nécessaire.

```mermaid
stateDiagram-v2
    [*] --> En_attente

    En_attente --> Connecte : Lecture valide
    En_attente --> En_erreur : Lecture échouée

    Connecte --> Connecte : Lecture valide
    Connecte --> En_erreur : Lecture échouée

    En_erreur --> Connecte : Lecture valide
    En_erreur --> En_erreur : Moins de 3 erreurs
    En_erreur --> Suspendu : 3 erreurs consécutives

    Suspendu --> Suspendu : Nouvelle tentative échouée
    Suspendu --> Connecte : Nouvelle tentative réussie

    En_attente --> Inactif : Désactivation
    Connecte --> Inactif : Désactivation
    En_erreur --> Inactif : Désactivation
    Suspendu --> Inactif : Désactivation

    Inactif --> En_attente : Réactivation
```

### 6.5. Distinction entre communication et stockage

Les erreurs Modbus et les erreurs SQL sont traitées
séparément.

| Type d'erreur | Comportement |
|---|---|
| Erreur Modbus | Incrémentation des compteurs de communication |
| Valeur Modbus invalide | Rejet de la mesure et signalement d'une erreur de communication |
| Erreur SQL | Signalement d'une erreur de stockage |
| Erreur de synchronisation | Journalisation de l'erreur et nouvelle synchronisation ultérieure |

Une erreur SQL ne signifie pas que l'automate
est déconnecté.

Une lecture Modbus réussie peut donc être associée
à un état de communication connecté et à une erreur
de stockage.

Cette distinction facilite l'identification de l'origine
des dysfonctionnements.

### 6.6. États de communication

Les diagnostics sont conservés dans une structure
`Map` en mémoire dans le backend.

Chaque variable dispose de son propre état.

| Champ | Description |
|---|---|
| variable_id | Identifiant de la variable |
| statut | État de communication |
| derniere_tentative | Date de la dernière tentative |
| derniere_reussite | Date de la dernière lecture réussie |
| derniere_erreur | Dernier message d'erreur Modbus |
| erreurs_consecutives | Nombre d'erreurs successives |
| total_erreurs | Nombre total d'erreurs depuis l'initialisation de la tâche |
| erreur_stockage | Dernier message d'erreur de stockage |
| acquisition_suspendue | Indicateur de suspension automatique |
| prochaine_tentative | Date prévue de la prochaine acquisition |

Les dates de diagnostic sont représentées au format ISO 8601.

Les états internes possibles sont :

- `en_attente`
- `connecte`
- `erreur`
- `inactif`

La suspension est représentée séparément par le champ
booléen `acquisition_suspendue`.

L'interface utilise cette information pour afficher
un état supplémentaire intitulé « Suspendu ».

L'état connecté indique que la dernière lecture Modbus
a réussi. Il ne garantit pas que la connexion TCP
est disponible à chaque instant.

### 6.7. Persistance des diagnostics

Les diagnostics de communication sont conservés
en mémoire et ne sont pas historisés dans MariaDB.

Les compteurs sont réinitialisés lors de la création
ou du redémarrage d'une tâche.

Un redémarrage du backend entraîne également
la réinitialisation des états de communication.

Les mesures précédemment enregistrées restent
disponibles dans la base de données.

## 7. Flux de supervision

### 7.1. Acquisition et consultation

L'acquisition industrielle reste indépendante
de la consultation des données par les utilisateurs.

Les mesures sont enregistrées automatiquement
par le backend, même lorsqu'aucun navigateur
n'est connecté à l'application.

```mermaid
sequenceDiagram
    participant P as Automate
    participant A as Service d'acquisition
    participant D as MariaDB
    participant B as API REST
    participant F as Frontend

    loop Fréquence configurée
        A->>P: Lecture Modbus TCP
        P-->>A: Valeur brute
        Note over A: Conversion de la mesure
        A->>D: Enregistrement de la valeur
    end

    loop Actualisation de la supervision
        F->>B: Requête des dernières mesures
        B->>D: Consultation des mesures
        D-->>B: Données horodatées
        B-->>F: Réponse JSON
        Note over F: Actualisation des graphiques Chart.js
    end
```

### 7.2. Visualisation des mesures

Le module `supervision.js` assure :

- L'actualisation des indicateurs de supervision.
- L'affichage des dernières valeurs enregistrées.
- La visualisation des 50 dernières mesures par variable.
- Le calcul des valeurs minimales, moyennes et maximales.
- L'adaptation de l'échelle des graphiques.
- L'affichage des unités et des dates de mesure.
- L'affichage de l'état des acquisitions.

L'actualisation de l'interface repose sur des requêtes
HTTP périodiques vers l'API REST.

Il ne s'agit pas d'une communication WebSocket.

### 7.3. Surveillance des communications

Le module `communications.js` interroge périodiquement
l'API afin de récupérer les états de communication.

Il affiche notamment :

- Le nombre de variables connectées.
- Le nombre de variables en erreur.
- Le nombre de variables suspendues.
- Les variables en attente ou inactives.
- Les paramètres de communication.
- La date de la dernière lecture réussie.
- Les compteurs d'erreurs.
- Les messages de diagnostic.

Lorsqu'une acquisition est suspendue, un compte à rebours
indique le temps restant avant la prochaine tentative.

Le compte à rebours est calculé à partir de la date
transmise par le backend et actualisé localement
dans le navigateur.

Cette actualisation locale évite de solliciter
l'API à chaque seconde.

## 8. Architecture de l'historisation

Les mesures sont enregistrées dans MariaDB avec
leur identifiant de variable, leur valeur physique
et leur horodatage.

Le module d'historisation permet de consulter
les données indépendamment de l'état actuel
de communication avec les automates.

```mermaid
sequenceDiagram
    participant U as Utilisateur
    participant F as Frontend
    participant B as API REST
    participant D as MariaDB

    U->>F: Sélection de la variable et de la période
    F->>B: Requête historique
    B->>D: Recherche des mesures
    D-->>B: Mesures et statistiques
    B-->>F: Résultats JSON
    F-->>U: Graphique et tableau paginé

    U->>F: Export CSV
    F->>B: Requête d'export
    B->>D: Lecture des mesures sélectionnées
    D-->>B: Données
    B-->>F: Fichier CSV
    F-->>U: Téléchargement
```

Le backend prend en charge :

- Le filtrage par variable.
- Le filtrage par période.
- Le calcul des statistiques.
- La pagination des mesures.
- L'agrégation des données pour les graphiques volumineux.
- La génération des fichiers CSV.

La pagination et l'agrégation permettent de limiter
le volume des données transférées et affichées
simultanément dans le navigateur.

Les mesures historiques originales sont conservées
dans MariaDB.

## 9. Architecture réseau

| Service | Port | Accessibilité |
|---|---|---|
| Nginx | 8080 (hôte) / 80 (conteneur) | Réseau local |
| Backend | 3000 | Réseau Docker interne |
| MariaDB | 3306 | Réseau Docker interne |
| Automate | 502 par défaut | Réseau industriel |

Nginx redirige les requêtes `/api/` vers le backend.

Le navigateur ne communique pas directement avec MariaDB
ou les automates industriels.

Le backend communique avec MariaDB à travers le réseau
interne de Docker en utilisant le nom du service `mariadb`
et le port 3306.

Le port MariaDB n'est pas exposé sur la machine hôte.

Cette configuration permet :

- D'éviter les conflits de ports sur les ordinateurs hôtes.
- D'améliorer la portabilité du déploiement.
- De limiter l'exposition de la base de données.
- De conserver une communication interne entre les services.

L'accès à MariaDB pour les opérations de maintenance reste
possible depuis son conteneur à l'aide de Docker Compose.

### 9.1. Déploiement sur un réseau local

```mermaid
flowchart LR
    PC1[Poste utilisateur]
    PC2[Poste utilisateur]

    subgraph Serveur hôte
        subgraph Docker Compose
            F[Nginx]
            B[Backend]
            D[(MariaDB)]

            F <-->|REST| B
            B <-->|SQL| D
        end
    end

    PC1 <-->|HTTP 8080| F
    PC2 <-->|HTTP 8080| F
    B <-->|Modbus TCP| PLC[Automate industriel]
```

Les utilisateurs accèdent à l'application en utilisant
l'adresse IP du serveur et le port 8080.

Le serveur doit disposer d'une connectivité réseau
permettant d'atteindre les automates configurés.

Une connexion Internet n'est pas nécessaire au fonctionnement
de l'application après installation des dépendances
et des images Docker.

## 10. Sécurité

### 10.1. Authentification

L'application utilise une authentification par session
avec `express-session`.

Les mots de passe sont hachés avec bcrypt avant
leur enregistrement dans MariaDB.

Les tentatives répétées de connexion sont limitées
afin de réduire les risques d'attaques par force brute.

### 10.2. Contrôle des accès

Deux rôles sont disponibles :

- Administrateur.
- Utilisateur en lecture seule.

Les permissions sont vérifiées côté serveur
par les middlewares d'authentification
et d'autorisation.

```mermaid
flowchart TD
    A[Requête API protégée]
    B{Session valide ?}
    C{Compte actif et version de session valide ?}
    D{Route réservée aux administrateurs ?}
    E{Utilisateur administrateur ?}
    F[Exécution de la requête]
    G[HTTP 401]
    H[HTTP 403]

    A --> B
    B -->|Non| G
    B -->|Oui| C
    C -->|Non| G
    C -->|Oui| D
    D -->|Non| F
    D -->|Oui| E
    E -->|Oui| F
    E -->|Non| H
```

### 10.3. Invalidation des sessions

Le système utilise un mécanisme de versionnement
des sessions associé aux comptes utilisateurs.

Certaines modifications administratives, notamment
le changement de mot de passe, de rôle ou d'état
d'activation, entraînent l'invalidation des sessions
précédemment établies.

### 10.4. Protection des données et des échanges

Les mécanismes complémentaires comprennent :

- Validation des données côté serveur.
- Requêtes SQL paramétrées.
- En-têtes de sécurité Helmet et Nginx.
- Politique de sécurité du contenu (CSP).
- Cookies de session HttpOnly.
- Isolation du backend et de MariaDB.
- Configuration des secrets par variables d'environnement.

## 11. Persistance des données

Les données MariaDB sont conservées dans le volume Docker
`mariadb_data`.

La reconstruction des conteneurs ne supprime pas les données.

Le fichier `database/init.sql` initialise automatiquement
les tables lors de la première création de la base de données.

Les modifications ultérieures du schéma nécessitent
une migration de la base existante.

### 11.1. Données persistantes

- Comptes utilisateurs.
- Paramètres des variables industrielles.
- Paramètres de conversion.
- Mesures horodatées.

### 11.2. Données temporaires

- Sessions utilisateurs.
- Tâches d'acquisition.
- États de communication.
- Compteurs d'erreurs.
- Dates des prochaines tentatives.
- Connexions TCP actives.

Ces informations temporaires sont conservées
en mémoire dans le backend.

Les tâches d'acquisition sont automatiquement recréées
à partir des configurations persistantes lors
du démarrage du service.

## 12. Limitations et perspectives d'évolution

### 12.1. Limitations actuelles

- Communication HTTP non chiffrée.
- Sessions stockées en mémoire.
- Diagnostics de communication non historisés.
- Dépendance à la disponibilité du réseau industriel.
- Fréquences d'acquisition non garanties en temps réel strict.
- Actualisation du frontend par requêtes HTTP périodiques.
- Déploiement destiné à un réseau local de confiance.
- Absence de mécanisme de sauvegarde automatique.
- L'accès direct à MariaDB depuis la machine hôte nécessite
  une configuration supplémentaire.

La validation finale du mécanisme de suspension
et de reprise automatique sur l'automate réel
reste à effectuer.

### 12.2. Perspectives d'évolution

Les évolutions envisageables comprennent :

- Mise en place du protocole HTTPS.
- Stockage persistant des sessions.
- Historisation des défauts de communication.
- Gestion des alarmes et notifications.
- Configuration de seuils de surveillance.
- Sauvegarde automatique de la base de données.
- Intégration de protocoles industriels supplémentaires.
- Optimisation des performances pour un nombre important
  de variables.
- Communication temps réel par WebSocket.

Ces perspectives ne font pas partie des fonctionnalités
implémentées dans la version actuelle.

---

**InduFlow — Version 1.0**

**UniLaSalle Amiens — PAUC — 2026/2027**
