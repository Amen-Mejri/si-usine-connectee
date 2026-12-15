
# InduFlow — SI de l'Usine Connectée

**Plateforme web de supervision industrielle — Version 1.0**

InduFlow est une application web de supervision industrielle permettant
l'acquisition, la visualisation et l'historisation des données issues
d'automates programmables industriels via Modbus TCP.

L'application propose une interface moderne, une configuration dynamique
des variables, une surveillance des communications et une gestion
centralisée des données industrielles.

Projet réalisé à UniLaSalle Amiens dans le cadre de la formation
Production Automatisée et Usine Connectée (PAUC).

## Fonctionnalités

### Supervision industrielle

- Supervision des variables industrielles en temps réel.
- Visualisation graphique des 50 dernières mesures par variable.
- Actualisation automatique selon la fréquence configurée.
- Affichage des valeurs minimales, moyennes et maximales.
- Surveillance de l'état des communications Modbus TCP.

### Configuration et acquisition

- Ajout, modification et suppression des variables industrielles.
- Configuration dynamique des paramètres Modbus TCP.
- Activation et désactivation individuelle des acquisitions.
- Conversion automatique des valeurs brutes en valeurs physiques.
- Adaptation des tâches d'acquisition sans redémarrage du serveur.
- Suspension temporaire après plusieurs erreurs consécutives.
- Nouvelles tentatives automatiques de communication.
- Affichage du compte à rebours avant la prochaine tentative.

### Historisation

- Enregistrement des mesures horodatées dans MariaDB.
- Consultation des données par variable et période.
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

L'application est organisée autour de cinq interfaces principales :

| Interface | Description |
|---|---|
| Connexion | Authentification et accès sécurisé à la plateforme |
| Tableau de bord | Supervision en temps réel et état des communications |
| Configuration | Paramétrage des automates et des variables industrielles |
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
    B <-->|Modbus TCP| A[Automate industriel]
```

L'application repose sur une architecture à trois composants
déployés dans des conteneurs Docker distincts :

- **Frontend :** interface utilisateur servie par Nginx.
- **Backend :** API REST, authentification, gestion des variables
  et service d'acquisition Modbus TCP.
- **Base de données :** stockage persistant des utilisateurs,
  des variables et des mesures.

Les communications entre les conteneurs utilisent le réseau
interne de Docker Compose.

Seul le port 8080 du frontend est exposé sur la machine hôte.
Le backend et la base de données restent accessibles uniquement
depuis le réseau interne des conteneurs.

Cette configuration limite l'exposition des services internes
et évite les conflits avec les installations locales de MariaDB
ou MySQL utilisant le port 3306.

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

Les données sont conservées dans un volume Docker persistant.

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

### 7. Configurer une variable industrielle

Depuis l'onglet **Configuration**, renseigner :

- Le nom de la variable.
- L'adresse IP de l'automate.
- Le port Modbus TCP, généralement 502.
- Le Unit ID.
- Le type de registre Modbus.
- L'adresse du registre.
- La fréquence d'acquisition en secondes.
- L'unité de mesure.
- Le facteur d'échelle.
- L'état d'activation de l'acquisition.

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
| Port | 502 |
| Type de registre | Holding Register |
| Fréquence | 5 secondes |
| Unité | °C |
| Facteur d'échelle | 0.01 |

Une valeur brute de 1976 correspond ainsi à une température
de 19,76 °C.

L'adresse IP, le Unit ID et l'adresse du registre doivent
correspondre à la configuration réelle de l'automate.

L'acquisition démarre automatiquement lorsque la variable
est activée et que l'automate est accessible.

## Gestion des communications industrielles

Le service d'acquisition surveille en permanence les variables
actives et adapte automatiquement les tâches aux modifications
de configuration.

En cas d'erreur de communication :

1. L'erreur est détectée et enregistrée dans l'état de communication.
2. Aucune mesure invalide n'est enregistrée dans l'historique.
3. Les erreurs consécutives sont comptabilisées.
4. Après plusieurs échecs, l'acquisition est temporairement suspendue.
5. Une nouvelle tentative est automatiquement programmée.
6. L'acquisition reprend lorsqu'une lecture valide est obtenue.

Le tableau de bord permet de consulter les différents états :

| État | Signification |
|---|---|
| Connecté | Dernière lecture Modbus réussie |
| En attente | Acquisition en cours d'initialisation |
| En erreur | Échec de communication |
| Suspendu | Attente avant une nouvelle tentative |
| Inactif | Acquisition désactivée |

Les données précédemment enregistrées restent disponibles
dans l'historique, même lorsque l'automate est inaccessible.

## Gestion des droits d'accès

| Fonctionnalité | Administrateur | Utilisateur |
|---|:---:|:---:|
| Consulter le tableau de bord | Oui | Oui |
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

En cas de modification du schéma de la base de données,
les migrations nécessaires doivent être appliquées séparément.

## Résolution des problèmes

| Problème | Vérification recommandée |
|---|---|
| Application inaccessible | Vérifier Docker et le port 8080 |
| Backend non opérationnel | Consulter les journaux du backend |
| Erreur de connexion à MariaDB | Vérifier les paramètres du fichier `.env` |
| Automate inaccessible | Vérifier le réseau, l'adresse IP et le port Modbus |
| Acquisition suspendue | Vérifier la communication et attendre la prochaine tentative |
| Valeurs incorrectes | Vérifier le registre, le Unit ID et le facteur d'échelle |
| Graphiques non actualisés | Vérifier l'activation des variables et les communications |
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

La version actuelle est destinée à un réseau local de confiance.

Elle utilise HTTP et un stockage des sessions en mémoire.
Un déploiement en production nécessiterait notamment HTTPS,
un stockage persistant des sessions, une politique de sauvegarde
et une sécurisation renforcée du réseau industriel.

## Validation

Le déploiement Docker a été testé sur plusieurs postes.

Les fonctionnalités d'authentification, de configuration,
de supervision, d'historisation et d'administration ont fait
l'objet de tests fonctionnels.

La communication Modbus TCP a également été testée avec
un simulateur et un automate industriel réel.

La validation finale du mécanisme de suspension et de reprise
automatique sur l'automate réel reste à effectuer.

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
