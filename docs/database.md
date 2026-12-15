# Base de données

## Présentation

Le système utilise MariaDB pour stocker les comptes utilisateurs,
les configurations des variables industrielles et les mesures acquises.

La base de données se nomme `usine_connectee`.

## Modèle relationnel

```mermaid
erDiagram
    UTILISATEURS {
        int id PK
        varchar username UK
        varchar password_hash
        enum role
        boolean enabled
        int session_version
        datetime created_at
    }

    VARIABLES {
        int id PK
        varchar nom
        varchar adresse_ip
        int port
        int unit_id
        enum type_registre
        int adresse_registre
        int frequence
        varchar unite
        double facteur_echelle
        double decalage
        boolean active
        datetime created_at
    }

    MESURES {
        bigint id PK
        int variable_id FK
        double valeur
        datetime horodatage
    }

    VARIABLES ||--o{ MESURES : possede
```

## Dictionnaire de données

### Table utilisateurs

| Champ | Type | Description |
|---|---|---|
| id | INT | Identifiant unique |
| username | VARCHAR(50) | Nom d'utilisateur unique |
| password_hash | VARCHAR(255) | Mot de passe haché |
| role | ENUM | admin ou user |
| enabled | BOOLEAN | État du compte |
| session_version | INT UNSIGNED | Version de session |
| created_at | DATETIME | Date de création |

### Table variables

| Champ | Type | Description |
|---|---|---|
| id | INT | Identifiant unique |
| nom | VARCHAR(100) | Nom de la variable |
| adresse_ip | VARCHAR(45) | Adresse IP de l'automate |
| port | INT | Port Modbus TCP |
| unit_id | INT | Identifiant Modbus |
| type_registre | ENUM | Type de registre |
| adresse_registre | INT | Adresse du registre |
| frequence | INT | Intervalle d'acquisition en secondes |
| unite | VARCHAR(20) | Unité physique |
| facteur_echelle | DOUBLE | Coefficient multiplicateur |
| decalage | DOUBLE | Correction additive |
| active | BOOLEAN | État de la variable |
| created_at | DATETIME | Date de création |

### Table mesures

| Champ | Type | Description |
|---|---|---|
| id | BIGINT | Identifiant unique |
| variable_id | INT | Référence vers la variable |
| valeur | DOUBLE | Valeur physique acquise |
| horodatage | DATETIME(3) | Date et heure de la mesure |

## Relations et intégrité

Une variable peut posséder plusieurs mesures.

Chaque mesure est associée à une seule variable par
la clé étrangère `variable_id`.

La suppression d'une variable possédant des mesures
est interdite afin de préserver son historique.

Le nom d'utilisateur est soumis à une contrainte d'unicité.

## Optimisation

Un index composite est défini sur :

```sql
(variable_id, horodatage)
```

Cet index facilite les recherches historiques par variable
et par période.

## Persistance

Les données sont stockées dans le volume Docker `mariadb_data`.

Le fichier `database/init.sql` contient le schéma initial
de la base de données.

Il est exécuté automatiquement lors de la première
initialisation du volume MariaDB.

Toute modification ultérieure du schéma nécessite une migration
de la base existante.

La suppression du volume entraîne la perte des données.