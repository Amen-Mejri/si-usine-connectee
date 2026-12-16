# InduFlow — SI de l'Usine Connectée

**Plateforme web de supervision industrielle — Version 1.0**

InduFlow est une application web de supervision industrielle permettant
l'acquisition, la visualisation et l'historisation des données issues
d'automates programmables industriels via Modbus TCP.

L'application propose une interface moderne, une gestion centralisée
des automates, une configuration dynamique des variables, une surveillance
des communications et une gestion des données industrielles.

Projet réalisé à UniLaSalle Amiens dans le cadre de la formation
Production Automatisée et Usine Connectée (PAUC).

## Fonctionnalités

### Supervision industrielle

- Supervision des variables industrielles en temps réel.
- Visualisation graphique des 50 dernières mesures par variable.
- Actualisation automatique selon la fréquence configurée.
- Affichage des valeurs minimales, moyennes et maximales.
- Identification de l'automate associé à chaque graphique.
- Filtrage des graphiques par automate.
- Surveillance de l'état des communications Modbus TCP.

### Gestion des automates

- Ajout, modification et suppression des automates industriels.
- Centralisation des adresses IP et des ports Modbus TCP.
- Association de plusieurs variables à un même automate.
- Recherche dynamique par nom ou adresse IP.
- Distinction entre les automates configurés et supervisés.
- Affichage du nombre de variables associées et actives.
- Protection contre les doublons de noms et de configurations réseau.
- Protection contre la suppression des automates possédant des variables.

### Configuration et acquisition

- Ajout, modification et suppression des variables industrielles.
- Sélection dynamique de l'automate associé à chaque variable.
- Récupération automatique des paramètres réseau de l'automate.
- Configuration individuelle des paramètres d'acquisition Modbus.
- Activation et désactivation individuelle des acquisitions.
- Conversion automatique des valeurs brutes en valeurs physiques.
- Mutualisation des connexions Modbus TCP.
- Adaptation des tâches d'acquisition sans redémarrage du serveur.
- Suspension temporaire après plusieurs erreurs consécutives.
- Nouvelles tentatives automatiques de communication.
- Affichage du compte à rebours avant la prochaine tentative.

### Historisation

- Enregistrement des mesures horodatées dans MariaDB.
- Consultation des données par variable et période.
- Identification de l'automate associé à chaque variable.
- Visualisation graphique des données historiques.
- Calcul des statistiques sur la période sélectionnée.
- Consultation des mesures dans un tableau paginé.
- Export des données au format CSV.

### Administration et sécurité

- Authentification par identifiant et mot de passe.
- Gestion des utilisateurs et des droits d'accès.
- Distinction entre administrateurs et utilisateurs en lecture seule.
- Activation et désactivation des comptes.
- Réinitialisation des mots de passe.
- Gestion et invalidation des sessions.
- Protection contre les tentatives répétées de connexion.

### Interface et déploiement

- Interface moderne et responsive.
- Identité visuelle InduFlow.
- Navigation centralisée entre les différentes fonctionnalités.
- Bibliothèque Chart.js intégrée localement.
- Fonctionnement sans connexion Internet après installation.
- Déploiement conteneurisé avec Docker Compose.
- Accessibilité depuis plusieurs postes du réseau local.

## Interface utilisateur

L'application est organisée autour de six interfaces principales :

| Interface | Description |
|---|---|
| Connexion | Authentification et accès sécurisé à la plateforme |
| Supervision | Supervision en temps réel, filtrage et diagnostics |
| Automates | Gestion des équipements industriels et de leurs paramètres réseau |
| Configuration | Paramétrage des variables industrielles |
| Historique | Consultation, analyse et export des mesures enregistrées |
| Administration | Gestion des utilisateurs et des droits d'accès |

## Technologies utilisées

| Composant | Technologies |
|---|---|
| Frontend | HTML, CSS, JavaScript, Chart.js |
| Backend | Node.js, Express |
| Base de données | MariaDB |
| Communication industrielle | Modbus TCP, modbus-serial |
| Sécurité | bcrypt, express-session, Helmet, express-rate-limit |
| Déploiement | Docker, Docker Compose, Nginx |
| Gestion de versions | Git, GitHub |

## Architecture

```mermaid
flowchart LR
    U[Navigateur] <-->|HTTP : 8080| F[Nginx / Frontend]
    F <-->|API REST : 3000| B[Node.js / Backend]
    B <-->|SQL : 3306| D[(MariaDB)]
    B <-->|Modbus TCP| A1[Automate 1]
    B <-->|Modbus TCP| A2[Automate 2]
    B <-->|Modbus TCP| AN[Automate N]
```

L'application repose sur une architecture à trois composants
déployés dans des conteneurs Docker distincts :

- **Frontend :** interface utilisateur servie par Nginx.
- **Backend :** API REST, authentification, gestion des automates,
  gestion des variables et service d'acquisition Modbus TCP.
- **Base de données :** stockage persistant des utilisateurs,
  des automates, des variables et des mesures.

Les communications entre les conteneurs utilisent le réseau
interne de Docker Compose.

Seul le port 8080 du frontend est exposé sur la machine hôte.
Le backend et la base de données restent accessibles uniquement
depuis le réseau interne des conteneurs.

Cette configuration limite l'exposition des services internes
et évite les conflits avec les installations locales de MariaDB
ou MySQL utilisant le port 3306.

### Organisation des données

La base de données repose sur quatre tables principales :

| Table | Description |
|---|---|
| utilisateurs | Comptes utilisateurs et droits d'accès |
| automates | Identification et paramètres réseau des équipements |
| variables | Configuration des variables et paramètres d'acquisition |
| mesures | Historique des valeurs industrielles horodatées |

```mermaid
erDiagram
    AUTOMATES ||--o{ VARIABLES : contient
    VARIABLES ||--o{ MESURES : genere
```

Chaque variable est obligatoirement associée à un automate.

Les paramètres réseau sont centralisés dans la table `automates`
et récupérés automatiquement par le service d'acquisition.

Chaque variable conserve ses propres paramètres Modbus,
notamment le Unit ID, le type de registre, l'adresse du registre
et la fréquence d'acquisition.

Cette organisation évite la duplication des paramètres réseau
et facilite la configuration de plusieurs équipements industriels.

## Structure du projet

```text
si-usine-connectee/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── scripts/
│   │   ├── services/
│   │   └── server.js
│   ├── Dockerfile
│   ├── package.json
│   └── package-lock.json
├── frontend/
│   ├── css/
│   ├── js/
│   ├── libs/
│   ├── index.html
│   ├── dashboard.html
│   ├── automates.html
│   ├── historique.html
│   ├── administration.html
│   ├── Dockerfile
│   └── nginx.conf
├── database/
│   └── init.sql
├── docs/
│   ├── architecture.md
│   ├── api.md
│   ├── database.md
│   ├── guide-utilisateur.md
│   └── tests.md
├── .env.example
├── .gitignore
├── compose.yaml
└── README.md
```

## Installation et démarrage

### 1. Prérequis

- Git.
- Docker Desktop ou Docker Engine.
- Docker Compose V2.
- Navigateur web récent.
- Connexion Internet pour le téléchargement initial des images
  Docker et des dépendances.
- Accès au réseau industriel pour communiquer avec les automates.

Aucune installation locale de Node.js, MariaDB ou Nginx
n'est nécessaire.

### 2. Cloner le dépôt

```bash
git clone https://github.com/Amen-Mejri/si-usine-connectee.git
cd si-usine-connectee
```

### 3. Configurer l'environnement

Créer un fichier `.env` à partir de `.env.example`.

Sous Windows (PowerShell) :

```powershell
Copy-Item .env.example .env
```

Sous Linux ou macOS :

```bash
cp .env.example .env
```

Modifier les mots de passe de la base de données et la clé
secrète de session dans le fichier `.env`.

Utiliser des mots de passe distincts et une clé de session
longue et aléatoire.

**Ne jamais publier le fichier `.env` sur GitHub.**

### 4. Démarrer les conteneurs

Vérifier que Docker est démarré, puis exécuter :

```bash
docker compose up -d --build
```

Vérifier l'état des services :

```bash
docker compose ps
```

Les trois services doivent être démarrés :

| Service | État attendu |
|---|---|
| usine-connectee-db | Running / Healthy |
| usine-connectee-backend | Running / Healthy |
| usine-connectee-frontend | Running |

Lors du premier démarrage, la base de données est initialisée
automatiquement à partir du fichier `database/init.sql`.

Les quatre tables et leurs relations sont créées automatiquement.

Les données sont conservées dans un volume Docker persistant.

Aucun automate ni aucune variable ne sont préconfigurés.
L'administrateur peut enregistrer librement les équipements
correspondant à son environnement industriel.

### 5. Créer un compte administrateur

Lors de la première installation, exécuter :

```bash
docker compose exec backend node src/scripts/createAdmin.js
```

Renseigner le nom d'utilisateur, le mot de passe et sa confirmation.

Ce compte permet d'accéder à l'ensemble des fonctionnalités
de configuration et d'administration.

### 6. Accéder à l'application

Depuis le poste hébergeant les conteneurs :

http://localhost:8080

Depuis un autre poste du réseau local :

```text
http://ADRESSE_IP_DU_SERVEUR:8080
```

Les deux postes doivent disposer d'une connectivité réseau
permettant d'atteindre le serveur.

Sous Windows, l'adresse IP du serveur peut être obtenue avec :

```powershell
ipconfig
```

Sous Linux :

```bash
ip addr
```

Le pare-feu du serveur doit autoriser les connexions entrantes
sur le port TCP 8080 depuis le réseau local autorisé.

### 7. Enregistrer un automate industriel

Depuis l'onglet **Automates**, renseigner :

- Le nom de l'automate.
- Son adresse IP.
- Son port Modbus TCP, généralement 502.
- Une description facultative.

Exemple de configuration :

| Paramètre | Valeur |
|---|---|
| Nom | Zone 4 |
| Adresse IP | 172.16.1.24 |
| Port Modbus TCP | 502 |
| Description | Automate Schneider Modicon M580 |

Cet exemple correspond à un équipement utilisé dans le cadre
du projet à UniLaSalle Amiens.

Les paramètres doivent être adaptés à la configuration réelle
du réseau industriel.

L'interface permet également de rechercher, modifier et supprimer
les automates enregistrés.

Un automate possédant des variables associées ne peut pas
être supprimé.

### 8. Configurer une variable industrielle

Depuis l'onglet **Configuration**, renseigner :

- Le nom de la variable.
- L'automate associé.
- Le Unit ID.
- Le type de registre Modbus.
- L'adresse du registre.
- La fréquence d'acquisition en secondes.
- L'unité de mesure.
- Le facteur d'échelle.
- L'état d'activation de l'acquisition.

La sélection de l'automate s'effectue à l'aide d'une liste
déroulante avec recherche dynamique par nom ou adresse IP.

Le port Modbus TCP est automatiquement renseigné à partir
de l'automate sélectionné.

Les types de registres pris en charge sont :

| Type | Description |
|---|---|
| Holding Register | Registre de maintien |
| Input Register | Registre d'entrée |
| Coil | Bit de sortie |
| Discrete Input | Bit d'entrée |

Le facteur d'échelle permet de convertir une valeur brute
en une valeur physique.

La formule utilisée dans l'interface est :

```text
Valeur physique = Valeur brute × Facteur d'échelle
```

Exemple de configuration pour une température :

| Paramètre | Valeur |
|---|---|
| Nom | Température |
| Automate | Zone 4 |
| Port | 502 |
| Unit ID | 255 |
| Type de registre | Holding Register |
| Adresse du registre | 401 |
| Fréquence | 5 secondes |
| Unité | °C |
| Facteur d'échelle | 0.01 |

Une valeur brute de 1976 correspond ainsi à une température
de 19,76 °C.

L'adresse IP, le Unit ID et l'adresse du registre doivent
correspondre à la configuration réelle de l'automate.

L'acquisition démarre automatiquement lorsque la variable
est activée et que l'automate est accessible.

### 9. Superviser les variables

Depuis l'onglet **Supervision**, les graphiques et les indicateurs
sont automatiquement actualisés.

Chaque graphique indique le nom de l'automate associé.

Le filtre par automate permet d'afficher uniquement les variables
appartenant à un équipement particulier.

L'option **Tous les automates** permet de retrouver la vue globale.

Un automate est considéré comme supervisé lorsqu'il possède
au moins une variable active.

## Gestion des communications industrielles

Le service d'acquisition surveille en permanence les variables
actives et adapte automatiquement les tâches aux modifications
de configuration.

Les paramètres réseau sont récupérés depuis l'automate associé
à chaque variable.

Les modifications de l'adresse IP ou du port d'un automate
sont automatiquement prises en compte par les acquisitions.

En cas d'erreur de communication :

1. L'erreur est détectée et enregistrée dans l'état de communication.
2. Aucune mesure invalide n'est enregistrée dans l'historique.
3. Les erreurs consécutives sont comptabilisées.
4. Après trois échecs consécutifs, l'acquisition est temporairement suspendue.
5. Une nouvelle tentative est automatiquement programmée.
6. L'acquisition reprend lorsqu'une lecture valide est obtenue.

Le délai minimal entre deux tentatives pendant la suspension
est de 30 secondes.

Le tableau de bord permet de consulter les différents états :

| État | Signification |
|---|---|
| Connecté | Dernière lecture Modbus réussie |
| En attente | Acquisition en cours d'initialisation |
| En erreur | Échec de communication |
| Suspendu | Attente avant une nouvelle tentative |
| Inactif | Acquisition désactivée |

Les diagnostics affichent notamment le nom de l'automate,
son adresse IP, son port et le Unit ID utilisé.

Les données précédemment enregistrées restent disponibles
dans l'historique, même lorsque l'automate est inaccessible.

## Gestion des droits d'accès

| Fonctionnalité | Administrateur | Utilisateur |
|---|:---:|:---:|
| Consulter le tableau de bord | Oui | Oui |
| Filtrer la supervision | Oui | Oui |
| Consulter les automates | Oui | Oui |
| Configurer les automates | Oui | Non |
| Consulter les variables | Oui | Oui |
| Configurer les variables | Oui | Non |
| Consulter l'historique | Oui | Oui |
| Exporter les mesures | Oui | Oui |
| Gérer les utilisateurs | Oui | Non |

Les autorisations sont contrôlées côté serveur afin d'empêcher
les opérations non autorisées, indépendamment de l'interface
utilisateur.

## Commandes utiles

| Commande | Description |
|---|---|
| `docker compose up -d` | Démarrer les services |
| `docker compose up -d --build` | Reconstruire et démarrer les services |
| `docker compose ps` | Vérifier l'état des conteneurs |
| `docker compose logs -f backend` | Consulter les journaux du backend |
| `docker compose logs -f mariadb` | Consulter les journaux de la base de données |
| `docker compose restart` | Redémarrer les services |
| `docker compose down` | Arrêter et supprimer les conteneurs |
| `docker compose up -d --build --no-deps frontend` | Reconstruire uniquement le frontend |
| `docker compose up -d --build --no-deps backend` | Reconstruire uniquement le backend |

**Attention :** la commande `docker compose down -v` supprime
les volumes Docker associés au projet et les données enregistrées.

## Mise à jour de l'application

Pour récupérer la dernière version du projet :

```bash
git switch main
git pull --ff-only origin main
docker compose up -d --build
```

Les données existantes sont conservées tant que le volume
MariaDB n'est pas supprimé.

Le fichier `database/init.sql` est exécuté automatiquement
lors de l'initialisation d'une nouvelle base de données.

Une nouvelle installation dispose directement du schéma
nécessaire à la gestion des automates, sans modification
manuelle de la base de données.

En cas de modification future du schéma, les bases existantes
devront être adaptées séparément.

## Résolution des problèmes

| Problème | Vérification recommandée |
|---|---|
| Application inaccessible | Vérifier Docker et le port 8080 |
| Backend non opérationnel | Consulter les journaux du backend |
| Erreur de connexion à MariaDB | Vérifier les paramètres du fichier `.env` |
| Aucun automate disponible | Enregistrer un automate depuis l'onglet Automates |
| Création d'un automate refusée | Vérifier les doublons de nom ou d'adresse IP et port |
| Suppression d'un automate refusée | Vérifier les variables associées |
| Automate inaccessible | Vérifier le réseau, l'adresse IP et le port Modbus |
| Acquisition suspendue | Vérifier la communication et attendre la prochaine tentative |
| Valeurs incorrectes | Vérifier le registre, le Unit ID et le facteur d'échelle |
| Graphiques non actualisés | Vérifier l'activation des variables et les communications |
| Graphiques non visibles | Vérifier le filtre par automate |
| Ancienne interface affichée | Reconstruire le frontend et vider le cache du navigateur |
| Accès distant impossible | Vérifier l'adresse IP du serveur et le pare-feu |

Pour reconstruire complètement le frontend sans utiliser
le cache Docker :

```bash
docker compose build --no-cache frontend
docker compose up -d --no-deps --force-recreate frontend
```

## Sécurité

L'application intègre plusieurs mécanismes de sécurité :

- Hachage des mots de passe avec bcrypt.
- Authentification par session.
- Contrôle des accès par rôle.
- Vérification des autorisations côté serveur.
- Validation des données reçues par l'API.
- Limitation des tentatives de connexion.
- Invalidation des sessions après certaines modifications
  des comptes utilisateurs.
- En-têtes de sécurité HTTP.
- Isolation du backend et de la base de données.
- Gestion des informations sensibles par variables d'environnement.
- Protection de l'intégrité référentielle des données.

La version actuelle est destinée à un réseau local de confiance.

Elle utilise HTTP et un stockage des sessions en mémoire.
Un déploiement en production nécessiterait notamment HTTPS,
un stockage persistant des sessions, une politique de sauvegarde
et une sécurisation renforcée du réseau industriel.

## Validation

Le déploiement Docker a été testé sur plusieurs postes
au cours du développement.

Les fonctionnalités d'authentification, de configuration,
de supervision, d'historisation et d'administration ont fait
l'objet de tests fonctionnels.

La communication Modbus TCP a également été testée avec
un simulateur et un automate industriel réel.

La gestion des automates a fait l'objet de vérifications
portant notamment sur l'association des variables, la recherche
dynamique et le filtrage de la supervision.

La normalisation de la base de développement a été réalisée
sans perte d'enregistrements, en conservant les associations,
les identifiants des variables et les mesures historiques.

La validation exhaustive de la version finale sur une nouvelle
installation et des mécanismes de reprise sur les équipements
industriels réels reste à compléter.

Les scénarios de validation sont détaillés dans la documentation
des tests.

## Documentation

La documentation technique complémentaire est disponible
dans le répertoire `docs/`.

| Document | Description |
|---|---|
| [Architecture technique](docs/architecture.md) | Organisation des composants et fonctionnement du système |
| [Documentation API](docs/api.md) | Description des routes et des échanges REST |
| [Base de données](docs/database.md) | Structure des tables et relations |
| [Guide utilisateur](docs/guide-utilisateur.md) | Utilisation des différentes interfaces |
| [Tests et validation](docs/tests.md) | Scénarios de test et résultats de validation |

## Gestion du développement

Le développement du projet repose sur Git et GitHub :

- Organisation du développement par branches fonctionnelles.
- Commits descriptifs.
- Pull Requests pour l'intégration des fonctionnalités.
- Relecture du code avant fusion dans la branche principale.
- Documentation des évolutions techniques.

## Auteurs

- Amen Allah Mejri
- Nada Abdelkader

---

**InduFlow — Version 1.0**

**UniLaSalle Amiens — PAUC — 2026/2027**