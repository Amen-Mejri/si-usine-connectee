# Architecture du SI de l'Usine Connectée

## 1. Architecture générale

Le système repose sur trois conteneurs Docker indépendants :
Frontend, Backend et MariaDB.

```mermaid
flowchart LR
    U[Navigateur web]

    subgraph Docker Compose
        F["Nginx - Frontend"]
        B["Node.js - Backend"]
        D[("MariaDB")]
        F <-->|REST / JSON| B
        B <-->|SQL| D
    end

    U <-->|HTTP : 8080| F
    B <-->|Modbus TCP : 502| P[Automate industriel]
    P <--> C[Capteurs]
```

## 2. Composants logiciels

| Composant | Responsabilité |
|---|---|
| Frontend | Interface utilisateur et visualisation des données |
| Nginx | Distribution des fichiers statiques et reverse proxy |
| Express | Traitement des requêtes REST |
| authMiddleware | Authentification et contrôle des permissions |
| modbusService | Communication avec les automates |
| acquisitionService | Planification et enregistrement des acquisitions |
| MariaDB | Stockage persistant des données |

## 3. Architecture du backend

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

## 4. Architecture du frontend

| Module | Fichier JavaScript |
|---|---|
| Authentification | login.js |
| Navigation et configuration | dashboard.js |
| Supervision temps réel | supervision.js |
| Diagnostic des communications | communications.js |
| Historisation et export CSV | historique.js |
| Administration | administration.js |

Les graphiques sont générés avec Chart.js, installé localement
afin de permettre un fonctionnement sans accès à Internet.

## 5. Cycle d'acquisition des données

```mermaid
flowchart TD
    A[Chargement des variables actives]
    B[Connexion Modbus TCP]
    C[Lecture du registre]
    D{Lecture réussie ?}
    E[Conversion de la valeur]
    F[Enregistrement dans MariaDB]
    G[Mise à jour des diagnostics]
    H[Signalement de l'erreur]
    I[Attente avant la prochaine acquisition]

    A --> B --> C --> D
    D -->|Oui| E --> F --> G
    D -->|Non| H --> G
    G --> I --> B
```

Chaque variable possède sa propre fréquence d'acquisition.

Le service vérifie périodiquement les modifications de configuration
et adapte automatiquement les tâches sans redémarrage du serveur.

La conversion des mesures est réalisée selon la formule :

Valeur physique = Valeur brute × Facteur d'échelle + Décalage

## 6. Flux de supervision

```mermaid
sequenceDiagram
    participant F as Frontend
    participant B as Backend
    participant D as MariaDB

    F->>B: Requête des dernières mesures
    B->>D: Lecture des données
    D-->>B: Mesures horodatées
    B-->>F: Réponse JSON
    Note over F: Actualisation des graphiques Chart.js
```

Le frontend interroge périodiquement l'API REST.
L'acquisition industrielle reste indépendante de la consultation
des données par les utilisateurs.

## 7. Architecture réseau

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

## 8. Sécurité

- Authentification par session.
- Contrôle des accès par rôle (RBAC).
- Hachage des mots de passe avec bcrypt.
- Versionnement et invalidation des sessions.
- Limitation des tentatives de connexion.
- Validation des données côté serveur.
- Requêtes SQL paramétrées.
- En-têtes de sécurité Helmet et Nginx.

## 9. Persistance des données

Les données MariaDB sont conservées dans le volume Docker
`mariadb_data`.

La reconstruction des conteneurs ne supprime pas les données.

Le fichier `database/init.sql` initialise automatiquement
les tables lors de la première création de la base de données.

Les modifications ultérieures du schéma nécessitent
une migration de la base existante.

## 10. Limitations

- Communication HTTP non chiffrée.
- Sessions stockées en mémoire.
- Dépendance à la disponibilité du réseau industriel.
- Déploiement destiné à un réseau local de confiance.
- L'accès direct à MariaDB depuis la machine hôte nécessite
  une configuration supplémentaire.