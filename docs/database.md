
# Base de données — InduFlow

**SI de l'Usine Connectée — Version 1.0**

## 1. Présentation

InduFlow utilise MariaDB comme système de gestion
de base de données relationnelle.

La base de données se nomme `usine_connectee`
dans la configuration par défaut.

Elle assure le stockage persistant :

- Des comptes utilisateurs.
- Des rôles et des paramètres de sécurité.
- Des configurations des variables industrielles.
- Des paramètres de conversion des mesures.
- Des mesures acquises et horodatées.

La base de données est déployée dans un conteneur
Docker indépendant du frontend et du backend.

## 2. Modèle relationnel

La base de données repose sur trois tables principales :

| Table | Responsabilité |
|---|---|
| utilisateurs | Gestion des comptes et des droits d'accès |
| variables | Configuration des variables industrielles |
| mesures | Historisation des données acquises |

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

La table `utilisateurs` est indépendante des tables
`variables` et `mesures`.

Les acquisitions sont réalisées automatiquement
par le backend et ne dépendent pas de la présence
d'un utilisateur connecté.

## 3. Dictionnaire de données

### 3.1. Table utilisateurs

Cette table contient les informations nécessaires
à l'authentification et à la gestion des autorisations.

| Champ | Type | Description |
|---|---|---|
| id | INT | Identifiant unique du compte |
| username | VARCHAR(50) | Nom d'utilisateur unique |
| password_hash | VARCHAR(255) | Empreinte du mot de passe |
| role | ENUM | Rôle admin ou user |
| enabled | BOOLEAN | État d'activation du compte |
| session_version | INT UNSIGNED | Version de session |
| created_at | DATETIME | Date de création du compte |

La clé primaire `id` est générée automatiquement.

Le champ `username` est soumis à une contrainte
d'unicité afin d'éviter les doublons.

#### Gestion des rôles

Deux rôles sont disponibles :

| Rôle | Description |
|---|---|
| admin | Consultation, configuration et administration |
| user | Consultation des données et export CSV |

Le champ `enabled` permet de désactiver un compte
sans supprimer ses informations.

#### Protection des mots de passe

Les mots de passe ne sont jamais enregistrés
en clair dans la base de données.

Le backend utilise bcrypt pour générer
une empreinte cryptographique stockée
dans le champ `password_hash`.

Cette empreinte n'est pas retournée
par les routes de consultation des utilisateurs.

#### Versionnement des sessions

Le champ `session_version` permet de contrôler
la validité des sessions utilisateurs.

Lors de la connexion, la version actuelle
est associée à la session.

Lors d'une requête protégée, le backend compare
la version enregistrée dans la session avec
celle présente dans la base de données.

Les opérations suivantes entraînent
une incrémentation de cette version :

- Modification du mot de passe.
- Modification du rôle.
- Modification de l'état d'activation.

Une différence entre les deux versions
entraîne l'invalidation de la session.

### 3.2. Table variables

Cette table contient les configurations nécessaires
à la communication avec les automates industriels.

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
| active | BOOLEAN | État d'activation de l'acquisition |
| created_at | DATETIME | Date de création |

La clé primaire `id` est générée automatiquement.

#### Types de registres

Le champ `type_registre` accepte les valeurs suivantes :

| Valeur | Description |
|---|---|
| holding_register | Registre de maintien |
| input_register | Registre d'entrée |
| coil | Bit de sortie |
| discrete_input | Bit d'entrée |

#### Paramètres de conversion

Les champs `facteur_echelle` et `decalage`
permettent de convertir les valeurs brutes
en valeurs physiques.

La formule utilisée est :

```text
Valeur physique = Valeur brute × Facteur d'échelle + Décalage
```

Les valeurs par défaut sont :

| Paramètre | Valeur par défaut |
|---|---|
| facteur_echelle | 1 |
| decalage | 0 |

Exemple de conversion :

```text
Valeur brute      = 1976
Facteur d'échelle = 0.01
Décalage          = 0

Valeur physique   = 19.76 °C
```

Dans la version actuelle d'InduFlow, seul
le facteur d'échelle est directement configurable
depuis l'interface utilisateur.

Le champ `decalage` reste présent dans la base
de données et pris en charge par le backend.

L'interface transmet un décalage égal à zéro
lors de l'enregistrement d'une configuration.

Cette organisation conserve la compatibilité
avec le modèle de conversion initial.

#### Activation des variables

Le champ `active` détermine si une variable
doit faire l'objet d'une acquisition automatique.

| Valeur | Comportement |
|---|---|
| TRUE | Acquisition activée |
| FALSE | Acquisition désactivée |

Le service d'acquisition consulte les configurations
toutes les deux secondes afin de détecter
les modifications.

La désactivation d'une variable ne supprime pas
ses mesures historiques.

Une suspension temporaire liée à des erreurs Modbus
ne modifie pas le champ `active`.

La variable reste activée afin de permettre
les nouvelles tentatives automatiques.

### 3.3. Table mesures

Cette table contient les données industrielles
acquises par le backend.

| Champ | Type | Description |
|---|---|---|
| id | BIGINT | Identifiant unique de la mesure |
| variable_id | INT | Référence vers la variable |
| valeur | DOUBLE | Valeur physique acquise |
| horodatage | DATETIME(3) | Date et heure de la mesure |

La clé primaire `id` est générée automatiquement.

Le type BIGINT permet de disposer d'une capacité
d'identification importante pour les acquisitions
effectuées sur de longues périodes.

Le champ `valeur` contient la valeur physique
après application des paramètres de conversion.

La valeur brute du registre Modbus n'est pas
enregistrée séparément.

Le type DATETIME(3) permet de conserver
une précision temporelle à la milliseconde.

L'horodatage est généré lors de l'insertion
de la mesure dans MariaDB.

Il correspond donc au moment de l'enregistrement
et non à un horodatage directement fourni
par l'automate industriel.

## 4. Relations et intégrité des données

### 4.1. Relation entre variables et mesures

Une variable peut posséder zéro, une ou plusieurs mesures.

Chaque mesure est associée à une seule variable
par la clé étrangère `variable_id`.

```mermaid
flowchart LR
    V["Variable industrielle"]
    V --> M1["Mesure 1"]
    V --> M2["Mesure 2"]
    V --> M3["Mesure 3"]
    V --> MN["Mesure N"]
```

Cette relation permet de retrouver l'ensemble
des mesures associées à une variable.

### 4.2. Protection de l'historique

La relation entre les tables `variables` et `mesures`
utilise une contrainte de clé étrangère avec
une restriction de suppression.

La suppression d'une variable possédant des mesures
est interdite afin de préserver son historique.

Lorsqu'un administrateur tente de supprimer
une variable associée à des mesures, le backend
refuse l'opération.

La désactivation constitue une alternative
permettant d'arrêter les acquisitions futures
tout en conservant les données existantes.

### 4.3. Unicité des utilisateurs

Le nom d'utilisateur est soumis à une contrainte
d'unicité.

Deux comptes ne peuvent pas posséder
le même nom d'utilisateur.

Cette contrainte est complétée par des contrôles
effectués dans le backend.

### 4.4. Validation des données

Le backend contrôle les paramètres reçus
avant leur insertion ou leur modification.

Les principales validations concernent :

- Les identifiants des ressources.
- Les adresses IP.
- Les ports TCP.
- Les identifiants Modbus.
- Les adresses des registres.
- Les fréquences d'acquisition.
- Les coefficients de conversion.
- Les rôles utilisateurs.
- Les états d'activation.
- Les valeurs numériques acquises.

Une mesure invalide ou issue d'une lecture Modbus
échouée n'est pas enregistrée.

## 5. Cycle d'enregistrement des mesures

```mermaid
flowchart TD
    A[Lecture du registre Modbus]
    B{Lecture réussie ?}
    C[Conversion de la valeur]
    D{Valeur valide ?}
    E[Insertion dans MariaDB]
    F[Mesure historisée]
    G[Signalement du défaut]
    H[Attente avant la prochaine tentative]

    A --> B
    B -->|Oui| C --> D
    B -->|Non| G
    D -->|Oui| E --> F --> H
    D -->|Non| G
    G --> H
    H --> A
```

L'insertion d'une mesure utilise une requête SQL
paramétrée.

```sql
INSERT INTO mesures (variable_id, valeur)
VALUES (?, ?);
```

L'identifiant de la mesure et son horodatage
sont générés par la base de données.

Les valeurs enregistrées correspondent
aux valeurs physiques converties.

Une erreur de stockage est signalée séparément
d'une erreur de communication Modbus.

## 6. Optimisation des accès

### 6.1. Index composite

Un index composite est défini sur les champs :

```sql
(variable_id, horodatage)
```

Cet index facilite les recherches par variable
et par période temporelle.

Il est notamment utilisé pour :

- La récupération des dernières mesures.
- La consultation de l'historique.
- Le calcul des statistiques.
- La pagination des résultats.
- L'export CSV.

### 6.2. Recherche historique

Exemple de requête :

```sql
SELECT valeur, horodatage
FROM mesures
WHERE variable_id = ?
  AND horodatage >= ?
  AND horodatage < ?
ORDER BY horodatage ASC;
```

L'utilisation de la clé de variable et des bornes
temporelles permet de limiter les données recherchées.

### 6.3. Calcul des statistiques

Les statistiques historiques sont calculées
directement par MariaDB.

Exemple :

```sql
SELECT
    COUNT(*) AS total_mesures,
    MIN(valeur) AS minimum,
    AVG(valeur) AS moyenne,
    MAX(valeur) AS maximum
FROM mesures
WHERE variable_id = ?
  AND horodatage >= ?
  AND horodatage < ?;
```

Cette approche évite de transférer toutes les mesures
vers le frontend uniquement pour calculer
les statistiques.

### 6.4. Pagination et agrégation

Le backend utilise la pagination SQL pour limiter
le nombre de mesures affichées simultanément
dans les tableaux.

Les graphiques historiques utilisent également
un mécanisme d'agrégation temporelle lorsque
la période contient plus de 2000 mesures.

Cette agrégation est calculée lors de la consultation.

Elle ne modifie pas les données originales
enregistrées dans MariaDB.

### 6.5. Pool de connexions

Le backend utilise un pool de connexions MariaDB
centralisé dans le fichier :

```text
backend/src/config/database.js
```

Ce mécanisme permet de réutiliser les connexions SQL
et de limiter les ouvertures répétées de connexions.

## 7. Données persistantes et temporaires

Toutes les informations utilisées par InduFlow
ne nécessitent pas un stockage permanent.

### 7.1. Données persistantes

| Information | Stockage |
|---|---|
| Comptes utilisateurs | Table utilisateurs |
| Empreintes des mots de passe | Table utilisateurs |
| Rôles et états des comptes | Table utilisateurs |
| Versions des sessions | Table utilisateurs |
| Configurations Modbus | Table variables |
| Paramètres de conversion | Table variables |
| Mesures horodatées | Table mesures |

Ces informations sont conservées après
un redémarrage du backend ou des conteneurs,
tant que le volume MariaDB est préservé.

### 7.2. Données temporaires

Les informations suivantes sont conservées
en mémoire dans le backend :

- Sessions utilisateurs.
- Tâches d'acquisition.
- États de communication.
- Compteurs d'erreurs consécutives.
- Compteurs cumulés d'erreurs.
- Messages d'erreur Modbus.
- Messages d'erreur de stockage.
- États de suspension automatique.
- Dates des prochaines tentatives.
- Connexions TCP actives.

Ces informations ne sont pas enregistrées
dans les tables MariaDB.

### 7.3. Suspension automatique

Le mécanisme de suspension automatique
ne nécessite aucune modification du schéma
de la base de données.

Les champs suivants sont gérés uniquement
dans les états de communication du backend :

| Champ | Description |
|---|---|
| acquisition_suspendue | Indicateur de suspension temporaire |
| prochaine_tentative | Date prévue de la prochaine tentative |
| erreurs_consecutives | Nombre d'échecs successifs |
| total_erreurs | Nombre cumulé d'erreurs de la tâche |
| erreur_stockage | Dernière erreur SQL |

Après trois erreurs consécutives, les tentatives
sont espacées d'au moins 30 secondes.

La variable reste active dans la table `variables`.

Lorsqu'une lecture valide est obtenue,
l'acquisition reprend normalement.

Les diagnostics sont réinitialisés lors
du redémarrage de la tâche ou du backend.

Les mesures historiques restent disponibles.

## 8. Persistance et déploiement Docker

### 8.1. Volume persistant

Les données sont stockées dans le volume Docker :

```text
mariadb_data
```

Ce volume est associé au répertoire de stockage
de MariaDB dans le conteneur.

```mermaid
flowchart LR
    B[Backend Node.js]
    D[Conteneur MariaDB]
    V[(Volume mariadb_data)]

    B <-->|SQL| D
    D <-->|Lecture et écriture| V
```

La séparation entre le conteneur et le volume
permet de conserver les données lors
de la reconstruction des services.

### 8.2. Initialisation de la base

Le fichier suivant contient le schéma initial :

```text
database/init.sql
```

Il est monté dans le conteneur MariaDB
et exécuté automatiquement lors de la première
initialisation d'un volume vide.

Cette initialisation crée les tables,
les contraintes et les index nécessaires.

### 8.3. Configuration de la connexion

Les paramètres de connexion sont fournis
par les variables d'environnement.

| Variable | Description |
|---|---|
| DB_HOST | Adresse du serveur MariaDB |
| DB_PORT | Port de connexion |
| DB_NAME | Nom de la base de données |
| DB_USER | Utilisateur applicatif |
| DB_PASSWORD | Mot de passe applicatif |
| DB_ROOT_PASSWORD | Mot de passe administrateur MariaDB |

Dans le déploiement Docker Compose,
le backend utilise le nom de service `mariadb`
comme adresse du serveur.

Le port interne utilisé est 3306.

Les informations sensibles sont définies
dans le fichier `.env`, exclu du dépôt Git.

### 8.4. Isolation réseau

Le port MariaDB n'est pas exposé
sur la machine hôte.

La communication avec le backend s'effectue
sur le réseau interne de Docker Compose.

Cette configuration permet :

- D'éviter les conflits avec une installation locale
  de MariaDB ou MySQL.
- De limiter l'exposition de la base de données.
- D'améliorer la portabilité du déploiement.
- De centraliser les accès applicatifs dans le backend.

Le navigateur ne communique jamais directement
avec MariaDB.

### 8.5. Migrations

Le fichier `init.sql` n'est pas réexécuté
automatiquement lorsque le volume contient
déjà une base de données initialisée.

Toute modification ultérieure du schéma
nécessite une migration de la base existante.

Par exemple, l'ajout du mécanisme de versionnement
des sessions nécessite la présence du champ
`session_version` dans la table `utilisateurs`.

Les migrations doivent être réalisées
sans supprimer les données existantes.

## 9. Estimation du volume des données

Le nombre de mesures enregistrées dépend
du nombre de variables actives et de leurs
fréquences d'acquisition.

Pour une variable fonctionnant en continu,
le nombre théorique de mesures quotidiennes
est calculé selon :

```text
Nombre de mesures par jour = 86400 / Fréquence
```

La fréquence est exprimée en secondes.

| Fréquence | Mesures par jour | Mesures sur 30 jours |
|---|---:|---:|
| 1 seconde | 86400 | 2592000 |
| 5 secondes | 17280 | 518400 |
| 10 secondes | 8640 | 259200 |
| 30 secondes | 2880 | 86400 |
| 60 secondes | 1440 | 43200 |

Pour plusieurs variables possédant la même fréquence :

```text
Nombre total de mesures par jour =
Nombre de variables × 86400 / Fréquence
```

Par exemple, dix variables configurées
avec une fréquence de cinq secondes
peuvent générer théoriquement :

```text
172800 mesures par jour
5184000 mesures sur 30 jours
```

Ces estimations supposent un fonctionnement continu
sans erreur de communication ni erreur de stockage.

Le nombre réel de mesures peut être inférieur
en cas de suspension, d'arrêt du système
ou d'indisponibilité des automates.

L'espace disque réellement utilisé dépend
également des index, du moteur de stockage
et des structures internes de MariaDB.

## 10. Maintenance et vérification

### 10.1. Accès à MariaDB

Les opérations de maintenance peuvent être réalisées
depuis le conteneur MariaDB.

```bash
docker compose exec mariadb mariadb -u root -p
```

Le mot de passe administrateur MariaDB
est demandé lors de la connexion.

Sélectionner ensuite la base de données :

```sql
USE usine_connectee;
```

Si le nom de la base a été personnalisé
dans le fichier `.env`, utiliser ce nom.

### 10.2. Vérification des tables

```sql
SHOW TABLES;
```

Les trois tables applicatives attendues sont :

```text
utilisateurs
variables
mesures
```

### 10.3. Vérification du schéma

```sql
DESCRIBE utilisateurs;
DESCRIBE variables;
DESCRIBE mesures;
```

### 10.4. Vérification des index

```sql
SHOW INDEX FROM mesures;
```

### 10.5. Consultation du nombre de données

```sql
SELECT COUNT(*) AS total_utilisateurs
FROM utilisateurs;

SELECT COUNT(*) AS total_variables
FROM variables;

SELECT COUNT(*) AS total_mesures
FROM mesures;
```

### 10.6. Consultation des dernières mesures

```sql
SELECT
    v.nom,
    m.valeur,
    v.unite,
    m.horodatage
FROM mesures m
INNER JOIN variables v
    ON m.variable_id = v.id
ORDER BY m.horodatage DESC, m.id DESC
LIMIT 10;
```

Cette requête permet de vérifier rapidement
l'enregistrement des données industrielles.

## 11. Sécurité des données

La protection de la base de données repose
sur plusieurs mécanismes :

- Hachage des mots de passe avec bcrypt.
- Contraintes d'intégrité relationnelle.
- Unicité des noms d'utilisateur.
- Validation des données côté serveur.
- Requêtes SQL paramétrées.
- Contrôle des autorisations par rôle.
- Utilisation d'un compte MariaDB applicatif.
- Configuration des secrets par variables d'environnement.
- Isolation du port MariaDB.
- Absence d'accès direct depuis le frontend.

Les opérations administratives sensibles
utilisent des transactions SQL afin de préserver
la cohérence des comptes utilisateurs.

## 12. Conservation et sauvegarde des données

### 12.1. Conservation des données

Les commandes suivantes préservent normalement
le volume de données MariaDB :

```bash
docker compose restart
docker compose down
docker compose up -d --build
```

En revanche, la commande suivante supprime
les volumes associés au projet :

```bash
docker compose down -v
```

**Attention : cette commande entraîne la perte
des données enregistrées dans le volume MariaDB.**

Elle ne doit pas être utilisée pour une mise
à jour normale de l'application.

### 12.2. Sauvegarde

La persistance du volume Docker ne constitue
pas une sauvegarde indépendante.

Il est recommandé d'effectuer des sauvegardes
régulières de la base de données, notamment
avant une migration ou une opération
de maintenance importante.

La version actuelle ne dispose pas
d'un mécanisme de sauvegarde automatique intégré.

## 13. Limitations et perspectives

### 13.1. Limitations actuelles

- Absence de sauvegarde automatique.
- Absence de politique de suppression automatique
  des anciennes mesures.
- Croissance progressive du volume de données.
- Diagnostics de communication non historisés.
- Sessions utilisateurs conservées en mémoire.
- Valeurs brutes Modbus non conservées séparément.
- Absence de versionnement historique
  des configurations industrielles.

Une modification du facteur d'échelle ne recalcule
pas les mesures déjà enregistrées.

Les anciennes mesures conservent les valeurs physiques
calculées au moment de leur acquisition.

De même, le nom et l'unité associés à une variable
sont récupérés depuis sa configuration actuelle.

Une modification de l'unité doit donc être effectuée
avec précaution afin de préserver la cohérence
de l'interprétation des données historiques.

### 13.2. Perspectives d'évolution

Les améliorations envisageables comprennent :

- Sauvegarde et restauration automatisées.
- Politique de rétention des mesures.
- Archivage des données anciennes.
- Historisation des erreurs de communication.
- Journalisation des opérations administratives.
- Versionnement des configurations industrielles.
- Conservation optionnelle des valeurs brutes.
- Stockage persistant des sessions.
- Optimisation du stockage pour les acquisitions
  à grande échelle.

Ces fonctionnalités constituent des perspectives
d'évolution et ne sont pas intégrées
dans la version actuelle.

---

**InduFlow — Version 1.0**

**UniLaSalle Amiens — PAUC — 2026/2027**
