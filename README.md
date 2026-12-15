# SI de l'Usine Connectée

Application web de supervision industrielle permettant
l'acquisition, la visualisation et l'historisation des données
issues d'automates programmables industriels via Modbus TCP.

Projet réalisé à UniLaSalle Amiens dans le cadre de la formation
Production Automatisée et Usine Connectée (PAUC).

## Fonctionnalités

- Supervision des variables industrielles en temps réel.
- Configuration dynamique des variables Modbus TCP.
- Acquisition automatique et conversion des mesures.
- Surveillance de l'état des communications.
- Historisation des données et export CSV.
- Gestion des utilisateurs et des droits d'accès.
- Authentification sécurisée et gestion des sessions.
- Déploiement conteneurisé avec Docker Compose.

## Technologies utilisées

| Composant | Technologies |
|---|---|
| Frontend | HTML, CSS, JavaScript, Chart.js |
| Backend | Node.js, Express |
| Base de données | MariaDB |
| Communication industrielle | Modbus TCP |
| Sécurité | bcrypt, express-session, Helmet |
| Déploiement | Docker, Docker Compose, Nginx |
| Gestion de versions | Git, GitHub |

## Architecture

```mermaid
flowchart LR
    U[Navigateur] <-->|HTTP : 8080| F[Nginx / Frontend]
    F <-->|API REST| B[Node.js / Backend]
    B <-->|SQL| D[(MariaDB)]
    B <-->|Modbus TCP| A[Automate industriel]
```

## Structure du projet

```text
si-usine-connectee/
├── backend/        # API REST et acquisition Modbus
├── frontend/       # Interface utilisateur
├── database/       # Initialisation de la base de données
├── docs/           # Documentation technique
├── docker/
├── .env.example    # Modèle de configuration
├── compose.yaml    # Configuration Docker Compose
└── README.md
```

## Installation et démarrage

### 1. Prérequis

- Git
- Docker Desktop ou Docker Engine
- Docker Compose V2
- Navigateur web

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

Modifier les mots de passe et la clé secrète de session
dans le fichier `.env`.

Ne jamais publier ce fichier sur GitHub.

### 4. Démarrer les conteneurs

```bash
docker compose up -d --build
```

Vérifier l'état des services :

```bash
docker compose ps
```

### 5. Créer un compte administrateur

```bash
docker compose exec backend node src/scripts/createAdmin.js
```

Renseigner le nom d'utilisateur, le mot de passe
et sa confirmation.

### 6. Accéder à l'application

Ouvrir dans un navigateur :

http://localhost:8080

Depuis un autre poste du réseau local :

http://ADRESSE_IP_DU_SERVEUR:8080

### 7. Configurer une variable industrielle

Depuis l'onglet Configuration, renseigner :

- Le nom de la variable.
- L'adresse IP et le port de l'automate.
- Le Unit ID.
- Le type et l'adresse du registre Modbus.
- La fréquence d'acquisition.
- L'unité, le facteur d'échelle et le décalage.

L'acquisition démarre automatiquement lorsque la variable
est activée et que l'automate est accessible.

## Commandes utiles

| Commande | Description |
|---|---|
| `docker compose up -d` | Démarrer les services |
| `docker compose up -d --build` | Reconstruire les images |
| `docker compose ps` | Vérifier les conteneurs |
| `docker compose logs -f backend` | Consulter les journaux |
| `docker compose restart` | Redémarrer les services |
| `docker compose down` | Arrêter les services |

**Attention :** `docker compose down -v` supprime les volumes
et les données enregistrées.

## Sécurité

L'application intègre une authentification par session,
un contrôle des accès par rôle, le hachage des mots de passe,
la limitation des tentatives de connexion et des en-têtes
de sécurité HTTP.

La version actuelle est destinée à un réseau local de confiance.
Elle utilise HTTP et un stockage des sessions en mémoire.

## Documentation

La documentation technique complémentaire est disponible
dans le répertoire `docs/`.

## Auteurs

- Amen Allah Mejri
- Nada Abdelkader

**UniLaSalle Amiens — PAUC — 2026/2027**