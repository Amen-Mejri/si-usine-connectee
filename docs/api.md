
# Documentation de l'API REST — InduFlow

**SI de l'Usine Connectée — Version 1.0**

## 1. Généralités

L'API REST assure les échanges entre l'interface utilisateur,
les services applicatifs et la base de données.

Elle est développée avec Node.js et Express.

### 1.1. URL de base

Depuis le serveur local :

```text
http://localhost:8080/api
```

Depuis un autre poste du réseau local :

```text
http://ADRESSE_IP_DU_SERVEUR:8080/api
```

Les requêtes sont transmises au backend par le reverse proxy
Nginx.

### 1.2. Format des échanges

Les échanges utilisent le format JSON, à l'exception
de l'export des mesures au format CSV.

Pour les requêtes contenant un corps JSON :

```http
Content-Type: application/json
```

### 1.3. Authentification et autorisation

L'authentification repose sur un cookie de session.

Les routes protégées nécessitent :

- Une session valide.
- Un compte utilisateur actif.
- Une version de session valide.
- Un rôle administrateur pour les opérations réservées.

Deux rôles sont disponibles :

| Rôle | Description |
|---|---|
| admin | Accès aux fonctionnalités de consultation, configuration et administration |
| user | Accès aux fonctionnalités de consultation et d'export |

Les autorisations sont vérifiées côté serveur.

### 1.4. Format des erreurs

Les erreurs applicatives sont généralement retournées
sous la forme suivante :

```json
{
    "message": "Description de l'erreur."
}
```

Le code HTTP permet d'identifier la catégorie de l'erreur.

Les exemples présentés dans cette documentation sont
illustratifs et ne correspondent pas nécessairement
aux données actuellement enregistrées.

## 2. Authentification

| Méthode | Endpoint | Description |
|---|---|---|
| POST | /auth/login | Connexion |
| POST | /auth/logout | Déconnexion |
| GET | /auth/me | Informations de l'utilisateur connecté |

### 2.1. Connexion

```http
POST /api/auth/login
```

Corps de la requête :

```json
{
    "username": "utilisateur",
    "password": "mot_de_passe"
}
```

Le backend vérifie les identifiants, l'état du compte
et le mot de passe à l'aide de bcrypt.

En cas de succès, une session utilisateur est créée.

En cas d'identifiants incorrects ou de compte désactivé,
l'accès est refusé.

Les tentatives répétées de connexion sont limitées
afin de protéger l'application contre les attaques
par force brute.

### 2.2. Consultation de la session

```http
GET /api/auth/me
```

Exemple de réponse :

```json
{
    "user": {
        "id": 1,
        "username": "administrateur",
        "role": "admin"
    }
}
```

Cette route permet au frontend de vérifier la session
et d'adapter les fonctionnalités disponibles
au rôle de l'utilisateur.

Une session invalide entraîne une réponse HTTP 401.

### 2.3. Déconnexion

```http
POST /api/auth/logout
```

Cette route détruit la session utilisateur.

### 2.4. Invalidation des sessions

Le backend utilise un mécanisme de versionnement
des sessions.

Les opérations suivantes entraînent l'invalidation
des sessions précédemment établies pour le compte concerné :

- Modification du mot de passe.
- Modification du rôle.
- Modification de l'état d'activation.

La suppression d'un compte empêche également
l'utilisation de ses anciennes sessions.

## 3. Gestion des variables industrielles

| Méthode | Endpoint | Accès |
|---|---|---|
| GET | /variables | Utilisateur connecté |
| GET | /variables/:id | Utilisateur connecté |
| POST | /variables | Administrateur |
| PUT | /variables/:id | Administrateur |
| DELETE | /variables/:id | Administrateur |

### 3.1. Liste des variables

```http
GET /api/variables
```

Retourne la liste des variables industrielles configurées,
y compris les variables inactives.

Exemple de réponse :

```json
[
    {
        "id": 4,
        "nom": "Température",
        "adresse_ip": "172.16.1.24",
        "port": 502,
        "unit_id": 255,
        "type_registre": "holding_register",
        "adresse_registre": 401,
        "frequence": 5,
        "unite": "°C",
        "facteur_echelle": 0.01,
        "decalage": 0,
        "active": true,
        "created_at": "2026-12-11T08:00:00.000Z"
    }
]
```

### 3.2. Consultation d'une variable

```http
GET /api/variables/4
```

Retourne les informations de la variable correspondant
à l'identifiant indiqué.

Si la variable n'existe pas, une réponse HTTP 404
est retournée.

### 3.3. Création d'une variable

```http
POST /api/variables
```

Exemple de corps JSON :

```json
{
    "nom": "Température",
    "adresse_ip": "172.16.1.24",
    "port": 502,
    "unit_id": 255,
    "type_registre": "holding_register",
    "adresse_registre": 401,
    "frequence": 5,
    "unite": "°C",
    "facteur_echelle": 0.01,
    "decalage": 0,
    "active": true
}
```

### 3.4. Paramètres de configuration

| Champ | Type | Description |
|---|---|---|
| nom | String | Nom de la variable |
| adresse_ip | String | Adresse IP valide de l'automate |
| port | Integer | Port TCP, de 1 à 65535 |
| unit_id | Integer | Identifiant Modbus, de 0 à 255 |
| type_registre | String | Type de registre Modbus |
| adresse_registre | Integer | Adresse du registre, de 0 à 65535 |
| frequence | Integer | Fréquence en secondes, de 1 à 86400 |
| unite | String | Unité physique de la mesure |
| facteur_echelle | Number | Coefficient multiplicateur fini |
| decalage | Number | Correction additive finie |
| active | Boolean | Activation de l'acquisition |

Les types de registres acceptés sont :

| Valeur API | Description |
|---|---|
| holding_register | Registre de maintien |
| input_register | Registre d'entrée |
| coil | Bit de sortie |
| discrete_input | Bit d'entrée |

Les paramètres sont contrôlés côté serveur avant
leur enregistrement.

### 3.5. Conversion des mesures

La formule de conversion prise en charge par le backend est :

```text
Valeur physique = Valeur brute × Facteur d'échelle + Décalage
```

Exemple :

```text
1976 × 0.01 + 0 = 19.76 °C
```

Le facteur d'échelle est configurable depuis l'interface
InduFlow.

Le décalage reste pris en charge par l'API et la base
de données, mais n'est plus directement configurable
depuis l'interface utilisateur.

L'interface transmet une valeur de décalage égale à zéro.

### 3.6. Modification d'une variable

```http
PUT /api/variables/4
```

Le corps de la requête contient les paramètres
de configuration de la variable.

Le service d'acquisition détecte automatiquement
les modifications lors de sa synchronisation périodique.

Seule la tâche concernée est redémarrée lorsque
sa configuration est modifiée.

### 3.7. Activation et désactivation

L'activation est contrôlée par le champ `active`.

La modification de ce champ s'effectue à l'aide
de la route PUT, avec les paramètres de configuration
de la variable.

```json
{
    "active": false
}
```

Cet extrait illustre uniquement le champ à modifier.
Il ne constitue pas un corps PUT complet.

La désactivation arrête les acquisitions futures
sans supprimer les mesures historiques.

### 3.8. Suppression d'une variable

```http
DELETE /api/variables/4
```

La suppression est réservée aux administrateurs.

Une variable associée à des mesures historiques
ne peut pas être supprimée directement.

Dans ce cas, une réponse HTTP 409 est retournée
afin de préserver l'intégrité des données.

Il est recommandé de désactiver la variable
pour arrêter son acquisition tout en conservant
son historique.

## 4. Mesures et supervision

Toutes les routes de cette section nécessitent
une authentification valide.

| Méthode | Endpoint | Description |
|---|---|---|
| GET | /mesures/latest | Dernière mesure de chaque variable |
| GET | /mesures/statistiques | Indicateurs globaux |
| GET | /mesures/communications | Diagnostics des communications |
| GET | /mesures/:id | Mesures récentes d'une variable |
| GET | /mesures/historique/:id | Historique d'une variable |
| GET | /mesures/export/:id | Export CSV |

### 4.1. Dernières mesures

```http
GET /api/mesures/latest
```

Cette route retourne la dernière mesure enregistrée
pour chaque variable, ainsi que son état d'acquisition.

Exemple de réponse :

```json
[
    {
        "variable_id": 4,
        "nom": "Température",
        "unite": "°C",
        "frequence": 5,
        "active": true,
        "valeur": 19.76,
        "horodatage": "2026-12-11T09:36:14.641Z",
        "statut_communication": "connecte",
        "acquisition_suspendue": false,
        "prochaine_tentative": "2026-12-11T09:36:19.641Z"
    }
]
```

| Champ | Description |
|---|---|
| variable_id | Identifiant de la variable |
| nom | Nom de la variable |
| unite | Unité physique |
| frequence | Fréquence configurée en secondes |
| active | État d'activation |
| valeur | Dernière valeur enregistrée |
| horodatage | Date de la dernière mesure |
| statut_communication | État de communication |
| acquisition_suspendue | Indicateur de suspension automatique |
| prochaine_tentative | Date prévue de la prochaine tentative |

Toutes les variables configurées sont retournées,
y compris les variables inactives et celles
ne possédant encore aucune mesure.

En l'absence de mesure, les champs `valeur`
et `horodatage` sont égaux à `null`.

Une erreur de communication ne supprime pas
la dernière mesure valide.

La valeur affichée peut donc correspondre à une mesure
antérieure à l'apparition du défaut.

### 4.2. Statistiques globales

```http
GET /api/mesures/statistiques
```

Exemple de réponse :

```json
{
    "total_variables": 4,
    "total_automates": 2,
    "variables_actives": 3,
    "total_mesures": 1250,
    "total_erreurs": 1,
    "variables_connectees": 2,
    "variables_en_attente": 0
}
```

| Champ | Description |
|---|---|
| total_variables | Nombre total de variables configurées |
| total_automates | Nombre de combinaisons distinctes IP, port et Unit ID |
| variables_actives | Nombre de variables activées |
| total_mesures | Nombre total de mesures enregistrées |
| total_erreurs | Nombre de variables actives actuellement en erreur |
| variables_connectees | Nombre de variables actives dont la dernière lecture a réussi |
| variables_en_attente | Nombre de variables actives en attente |

Le champ `total_erreurs` ne représente pas
le nombre cumulé d'erreurs de communication.

Il inclut les variables suspendues, puisque leur état
interne reste `erreur`.

Le nombre de variables suspendues peut être calculé
à partir de la route `/mesures/communications`.

Le champ `total_automates` correspond à des
combinaisons distinctes de paramètres de communication.

Il ne représente pas nécessairement le nombre
d'automates physiques installés.

### 4.3. Mesures récentes d'une variable

```http
GET /api/mesures/4?limit=50
```

Paramètres :

| Paramètre | Valeur par défaut | Limites |
|---|---|---|
| id | Obligatoire | 1 à 2147483647 |
| limit | 50 | 1 à 1000 |

Exemple de réponse :

```json
{
    "variable": {
        "id": 4,
        "nom": "Température",
        "unite": "°C",
        "frequence": 5,
        "active": true
    },
    "mesures": [
        {
            "valeur": 19.76,
            "horodatage": "2026-12-11T09:36:14.641Z"
        },
        {
            "valeur": 19.77,
            "horodatage": "2026-12-11T09:36:19.641Z"
        }
    ]
}
```

Les mesures sont retournées dans l'ordre chronologique,
de la plus ancienne à la plus récente.

Cette route est notamment utilisée pour alimenter
les graphiques de supervision.

Un identifiant ou une limite invalide entraîne
une réponse HTTP 400.

Une variable inexistante entraîne une réponse HTTP 404.

## 5. Diagnostics des communications

### 5.1. Consultation des diagnostics

```http
GET /api/mesures/communications
```

Cette route retourne les paramètres et les diagnostics
de communication de chaque variable.

Exemple de réponse pour une acquisition suspendue :

```json
[
    {
        "variable_id": 4,
        "nom": "Température",
        "adresse_ip": "172.16.1.24",
        "port": 502,
        "unit_id": 255,
        "type_registre": "holding_register",
        "adresse_registre": 401,
        "frequence": 5,
        "unite": "°C",
        "active": true,
        "statut": "erreur",
        "derniere_tentative": "2026-12-15T10:00:00.000Z",
        "derniere_reussite": "2026-12-15T09:59:45.000Z",
        "derniere_erreur": "TCP Connection Timed Out",
        "erreurs_consecutives": 3,
        "total_erreurs": 3,
        "erreur_stockage": null,
        "acquisition_suspendue": true,
        "prochaine_tentative": "2026-12-15T10:00:35.000Z"
    }
]
```

### 5.2. Champs de diagnostic

| Champ | Type | Description |
|---|---|---|
| statut | String | État interne de communication |
| derniere_tentative | String ou null | Date de début de la dernière tentative |
| derniere_reussite | String ou null | Date de la dernière lecture valide |
| derniere_erreur | String ou null | Dernier message d'erreur Modbus |
| erreurs_consecutives | Integer | Nombre d'échecs successifs |
| total_erreurs | Integer | Nombre cumulé d'erreurs depuis l'initialisation de la tâche |
| erreur_stockage | String ou null | Dernière erreur d'enregistrement SQL |
| acquisition_suspendue | Boolean | Indicateur de suspension |
| prochaine_tentative | String ou null | Date prévue de la prochaine tentative |

Les dates de diagnostic sont exprimées au format
ISO 8601.

Les compteurs sont conservés en mémoire et ne sont
pas enregistrés dans la base de données.

### 5.3. États de communication

| Valeur API | Signification |
|---|---|
| en_attente | Acquisition en cours d'initialisation ou état indisponible |
| connecte | Dernière lecture Modbus réussie |
| erreur | Dernière lecture Modbus échouée |
| inactif | Acquisition désactivée |

L'état `connecte` indique le résultat de la dernière
lecture Modbus.

Il ne garantit pas la disponibilité permanente
de la connexion TCP.

### 5.4. Suspension automatique

Après trois erreurs consécutives, le service
d'acquisition active la suspension temporaire.

La réponse contient alors :

```json
{
    "active": true,
    "statut": "erreur",
    "erreurs_consecutives": 3,
    "acquisition_suspendue": true,
    "prochaine_tentative": "2026-12-15T10:00:35.000Z"
}
```

La suspension ne constitue pas une valeur supplémentaire
du champ `statut`.

Elle est représentée par le champ booléen
`acquisition_suspendue`.

L'interface InduFlow combine ces informations
pour afficher l'état « Suspendu ».

Le délai avant une nouvelle tentative est calculé
selon la formule :

```text
Délai = max(30 secondes, Fréquence configurée)
```

Le délai est appliqué après la fin de la tentative
précédente.

La variable reste active dans la base de données.

### 5.5. Prochaine tentative

Le champ `prochaine_tentative` contient la date
prévue de la prochaine acquisition.

Il peut être égal à `null` :

- Lorsque la variable est inactive.
- Lorsque la tâche n'est pas encore initialisée.
- Lorsqu'une tentative est en cours.
- Lorsqu'aucune nouvelle tentative n'est encore planifiée.

Le frontend utilise cette date pour calculer
le compte à rebours affiché pendant une suspension.

### 5.6. Rétablissement de la communication

Après une lecture Modbus réussie :

```json
{
    "active": true,
    "statut": "connecte",
    "derniere_erreur": null,
    "erreurs_consecutives": 0,
    "total_erreurs": 3,
    "acquisition_suspendue": false
}
```

Le compteur d'erreurs consécutives est réinitialisé.

Le compteur total d'erreurs reste conservé
jusqu'à la réinitialisation de la tâche.

L'acquisition reprend selon la fréquence normale.

### 5.7. Erreurs de stockage

Une erreur SQL est signalée indépendamment
des erreurs Modbus.

Exemple :

```json
{
    "statut": "connecte",
    "derniere_erreur": null,
    "erreurs_consecutives": 0,
    "erreur_stockage": "Erreur de connexion à MariaDB",
    "acquisition_suspendue": false
}
```

Une communication Modbus réussie ne garantit donc pas
que la mesure a été enregistrée avec succès.

## 6. Consultation de l'historique

### 6.1. Endpoint

```http
GET /api/mesures/historique/:id
```

Cette route retourne les mesures enregistrées,
les statistiques de la période, les informations
de pagination et les données du graphique.

### 6.2. Paramètres

| Paramètre | Obligatoire | Description |
|---|---|---|
| id | Oui | Identifiant de la variable |
| debut | Oui | Date de début |
| fin | Oui | Date de fin |
| page | Non | Numéro de page, 1 par défaut |
| limit | Non | Nombre de mesures par page, 50 par défaut |

Contraintes :

| Paramètre | Limites |
|---|---|
| id | 1 à 2147483647 |
| page | 1 à 1000000 |
| limit | 1 à 500 |

Les formats de date acceptés sont :

```text
YYYY-MM-DDTHH:mm
YYYY-MM-DDTHH:mm:ss
```

Exemples :

```text
2026-12-11T08:00
2026-12-11T08:00:30
```

Les dates inexistantes ou incorrectement formatées
sont rejetées.

La date de fin doit être strictement postérieure
à la date de début.

Les paramètres sont transmis sans indication
de fuseau horaire et convertis au format SQL
sans décalage horaire explicite.

### 6.3. Filtrage temporel

La période utilise une borne de début inclusive
et une borne de fin exclusive.

```sql
WHERE horodatage >= dateDebut
  AND horodatage < dateFin
```

Cette convention évite de comptabiliser deux fois
une mesure située à la frontière de deux périodes
successives.

### 6.4. Exemple de requête

```text
GET /api/mesures/historique/4?debut=2026-12-11T08:00&fin=2026-12-11T12:00&page=1&limit=50
```

### 6.5. Exemple de réponse

```json
{
    "variable": {
        "id": 4,
        "nom": "Température",
        "unite": "°C",
        "frequence": 5,
        "active": true
    },
    "periode": {
        "debut": "2026-12-11 08:00:00",
        "fin": "2026-12-11 12:00:00"
    },
    "statistiques": {
        "total_mesures": 2,
        "minimum": 19.76,
        "moyenne": 19.77,
        "maximum": 19.78,
        "premiere_mesure": "2026-12-11T09:36:14.641Z",
        "derniere_mesure": "2026-12-11T09:36:19.641Z"
    },
    "pagination": {
        "page": 1,
        "limite": 50,
        "total_mesures": 2,
        "total_pages": 1
    },
    "mesures": [
        {
            "valeur": 19.78,
            "horodatage": "2026-12-11T09:36:19.641Z"
        },
        {
            "valeur": 19.76,
            "horodatage": "2026-12-11T09:36:14.641Z"
        }
    ],
    "graphique": [
        {
            "horodatage": "2026-12-11T09:36:14.641Z",
            "valeur": 19.76,
            "minimum": 19.76,
            "maximum": 19.76,
            "nombre_mesures": 1
        },
        {
            "horodatage": "2026-12-11T09:36:19.641Z",
            "valeur": 19.78,
            "minimum": 19.78,
            "maximum": 19.78,
            "nombre_mesures": 1
        }
    ],
    "graphique_agrege": false
}
```

### 6.6. Structure de la réponse

| Champ | Description |
|---|---|
| variable | Informations de la variable sélectionnée |
| periode | Bornes temporelles utilisées |
| statistiques | Statistiques de la période complète |
| pagination | Informations de pagination |
| mesures | Mesures de la page demandée |
| graphique | Points destinés au graphique |
| graphique_agrege | Indicateur d'agrégation temporelle |

### 6.7. Statistiques

Les statistiques sont calculées sur l'ensemble
des mesures de la période sélectionnée,
indépendamment de la pagination.

| Champ | Description |
|---|---|
| total_mesures | Nombre de mesures |
| minimum | Valeur minimale |
| moyenne | Moyenne arithmétique |
| maximum | Valeur maximale |
| premiere_mesure | Date de la première mesure |
| derniere_mesure | Date de la dernière mesure |

En l'absence de données, les statistiques numériques
minimum, moyenne et maximum sont égales à `null`.

Les dates de première et dernière mesure
sont également égales à `null`.

### 6.8. Pagination

La pagination limite le nombre de mesures
retournées dans le tableau.

Le nombre total de pages est calculé selon :

```text
Nombre de pages = ceil(Nombre total de mesures / Limite)
```

Le décalage SQL est calculé selon :

```text
Offset = (Page - 1) × Limite
```

Les mesures paginées sont retournées dans l'ordre
chronologique décroissant.

Une page ne contenant aucune mesure retourne
un tableau vide.

### 6.9. Agrégation graphique

Afin de préserver les performances du navigateur,
le graphique est limité à environ 2000 points.

Lorsque la période contient au maximum 2000 mesures,
les mesures individuelles sont retournées.

Lorsque la période contient plus de 2000 mesures,
un regroupement temporel est appliqué.

La durée des intervalles est calculée selon :

```text
Intervalle = max(1, ceil(Durée de la période / 1999))
```

La durée et l'intervalle sont exprimés en secondes.

Chaque point agrégé contient :

| Champ | Description |
|---|---|
| horodatage | Date de la première mesure du groupe |
| valeur | Moyenne des mesures du groupe |
| minimum | Valeur minimale du groupe |
| maximum | Valeur maximale du groupe |
| nombre_mesures | Nombre de mesures regroupées |

Dans ce cas, le champ suivant est activé :

```json
{
    "graphique_agrege": true
}
```

Les points du graphique sont retournés
dans l'ordre chronologique croissant.

L'agrégation concerne uniquement la visualisation.

Les mesures originales restent conservées
dans la base de données et accessibles
par pagination ou export CSV.

## 7. Export CSV

### 7.1. Endpoint

```http
GET /api/mesures/export/:id
```

Paramètres :

| Paramètre | Obligatoire | Description |
|---|---|---|
| id | Oui | Identifiant de la variable |
| debut | Oui | Date de début |
| fin | Oui | Date de fin |

Les règles de validation des dates sont identiques
à celles de la consultation de l'historique.

### 7.2. Exemple de requête

```text
GET /api/mesures/export/4?debut=2026-12-11T08:00&fin=2026-12-11T12:00
```

### 7.3. Format du fichier

| Propriété | Valeur |
|---|---|
| Encodage | UTF-8 avec BOM |
| Séparateur de colonnes | Virgule |
| Séparateur décimal | Point |
| Fin de ligne | CRLF |
| Format de date | YYYY-MM-DD HH:mm:ss.SSS |
| Ordre des mesures | Chronologique croissant |
| Type MIME | text/csv; charset=utf-8 |

Le fichier contient quatre colonnes :

- Variable.
- Horodatage.
- Valeur.
- Unité.

Exemple :

```csv
Variable,Horodatage,Valeur,Unité
"Température","2026-12-11 09:36:14.641",19.76,"°C"
"Température","2026-12-11 09:36:19.641",19.78,"°C"
```

Les valeurs numériques conservent la précision
des mesures enregistrées.

L'export n'applique pas l'arrondi utilisé
pour l'affichage dans l'interface.

### 7.4. Nom du fichier

Le nom du fichier est généré automatiquement
à partir du nom de la variable et des dates
de début et de fin.

Exemple :

```text
Temperature_2026-12-11_2026-12-11.csv
```

Les accents et caractères incompatibles sont normalisés
afin de produire un nom de fichier exploitable.

### 7.5. En-têtes HTTP

Exemple :

```http
Content-Type: text/csv; charset=utf-8
Content-Disposition: attachment; filename="Temperature_2026-12-11_2026-12-11.csv"
Cache-Control: no-store
```

### 7.6. Limite d'export

Un export est limité à 100 000 mesures.

Lorsque la période sélectionnée dépasse cette limite,
une réponse HTTP 400 est retournée.

```json
{
    "message": "L'export dépasse 100 000 mesures. Veuillez sélectionner une période plus courte."
}
```

L'utilisateur doit sélectionner une période
plus courte.

### 7.7. Protection du contenu CSV

Les champs textuels sont protégés contre
l'interprétation de formules potentiellement
malveillantes par les logiciels de tableur.

Les chaînes commençant par certains caractères
de formule sont préfixées par une apostrophe.

Les guillemets présents dans les champs textuels
sont également échappés.

### 7.8. Utilisation dans Excel

Selon les paramètres régionaux du logiciel,
il peut être nécessaire d'importer le fichier CSV
en sélectionnant explicitement :

- L'encodage UTF-8.
- La virgule comme séparateur.
- Le point comme séparateur décimal.

Pour afficher les millisecondes, le format
des cellules contenant les dates peut être personnalisé.

Exemple de format :

```text
dd/mm/yyyy hh:mm:ss.000
```

Le format exact peut dépendre de la langue
et des paramètres régionaux d'Excel.

## 8. Administration des utilisateurs

Toutes les routes de cette section sont réservées
aux administrateurs.

| Méthode | Endpoint | Description |
|---|---|---|
| GET | /users | Liste des utilisateurs |
| GET | /users/:id | Informations d'un utilisateur |
| POST | /users | Création d'un compte |
| PUT | /users/:id | Modification d'un compte |
| PATCH | /users/:id/password | Réinitialisation du mot de passe |
| DELETE | /users/:id | Suppression d'un compte |

### 8.1. Liste des utilisateurs

```http
GET /api/users
```

Exemple de réponse :

```json
[
    {
        "id": 1,
        "username": "administrateur",
        "role": "admin",
        "enabled": true,
        "created_at": "2026-12-11T08:00:00.000Z"
    },
    {
        "id": 2,
        "username": "operateur",
        "role": "user",
        "enabled": true,
        "created_at": "2026-12-11T08:15:00.000Z"
    }
]
```

Les mots de passe et leurs empreintes cryptographiques
ne sont jamais retournés dans les informations
des utilisateurs.

### 8.2. Consultation d'un utilisateur

```http
GET /api/users/2
```

Retourne les informations du compte correspondant
à l'identifiant demandé.

### 8.3. Création d'un utilisateur

```http
POST /api/users
```

Exemple :

```json
{
    "username": "operateur",
    "password": "ExempleMotDePasse2026!",
    "role": "user",
    "enabled": true
}
```

Le mot de passe est haché avec bcrypt avant
son enregistrement dans MariaDB.

Le nom d'utilisateur doit être unique.

### 8.4. Validation des comptes

| Champ | Contraintes |
|---|---|
| username | Entre 3 et 50 caractères |
| password | Au moins 8 caractères et au maximum 72 octets UTF-8 |
| role | admin ou user |
| enabled | Valeur booléenne |

Le nom d'utilisateur accepte les lettres,
les chiffres, les points, les tirets
et les caractères de soulignement.

Les mots de passe constitués uniquement
d'espaces sont refusés.

### 8.5. Modification d'un utilisateur

```http
PUT /api/users/2
```

Exemple :

```json
{
    "username": "operateur",
    "role": "user",
    "enabled": false
}
```

Le champ `enabled` permet d'activer
ou de désactiver un compte.

Une modification du rôle ou de l'état
d'activation entraîne l'invalidation
des anciennes sessions du compte.

### 8.6. Réinitialisation du mot de passe

```http
PATCH /api/users/2/password
```

Exemple :

```json
{
    "password": "NouveauMotDePasse2026!"
}
```

Le nouveau mot de passe est haché
avant son enregistrement.

Les sessions précédemment établies
par l'utilisateur concerné sont invalidées.

### 8.7. Suppression d'un utilisateur

```http
DELETE /api/users/2
```

Supprime le compte correspondant
à l'identifiant demandé.

### 8.8. Restrictions administratives

Afin de garantir la continuité de l'administration,
plusieurs protections sont appliquées :

- Interdiction de supprimer son propre compte.
- Interdiction de désactiver son propre compte.
- Interdiction de retirer son propre rôle administrateur.
- Protection du dernier administrateur actif.
- Vérification de l'unicité des noms d'utilisateur.

Les opérations incompatibles avec ces règles
sont refusées par le backend.

Les opérations administratives sensibles
utilisent des transactions SQL afin de préserver
la cohérence des comptes utilisateurs.

## 9. Vérification des services

Les routes suivantes sont accessibles
sans authentification.

| Méthode | Endpoint | Description |
|---|---|---|
| GET | /health | État du backend |
| GET | /health/database | Vérification de la connexion à MariaDB |

### 9.1. Vérification du backend

```http
GET /api/health
```

Cette route permet de vérifier que le serveur
Express répond aux requêtes HTTP.

### 9.2. Vérification de la base de données

```http
GET /api/health/database
```

Cette route vérifie la disponibilité
de la connexion à MariaDB.

Elle est également utilisée par le mécanisme
de contrôle de santé du conteneur backend.

### 9.3. Vérification manuelle

Sous Windows :

```powershell
curl.exe http://localhost:8080/api/health
curl.exe http://localhost:8080/api/health/database
```

Sous Linux ou macOS :

```bash
curl http://localhost:8080/api/health
curl http://localhost:8080/api/health/database
```

## 10. Codes de réponse HTTP

| Code | Signification |
|---|---|
| 200 | Requête réussie |
| 201 | Ressource créée |
| 400 | Données ou paramètres invalides |
| 401 | Authentification requise ou session invalide |
| 403 | Accès interdit |
| 404 | Ressource introuvable |
| 409 | Conflit avec les données existantes |
| 413 | Requête trop volumineuse |
| 429 | Trop de tentatives de connexion |
| 500 | Erreur interne du serveur |

### 10.1. Exemples d'erreurs

Identifiant invalide :

```json
{
    "message": "Identifiant invalide."
}
```

Variable inexistante :

```json
{
    "message": "Variable introuvable."
}
```

Période incorrecte :

```json
{
    "message": "La date de fin doit être postérieure à la date de début."
}
```

Limite de pagination invalide :

```json
{
    "message": "Limite invalide (1 à 500)."
}
```

## 11. Récapitulatif des limites techniques

| Paramètre | Limite |
|---|---|
| Identifiant de variable | 1 à 2147483647 |
| Port Modbus TCP | 1 à 65535 |
| Unit ID | 0 à 255 |
| Adresse de registre | 0 à 65535 |
| Fréquence d'acquisition | 1 à 86400 secondes |
| Mesures récentes par requête | 1000 maximum |
| Mesures historiques par page | 500 maximum |
| Numéro de page | 1000000 maximum |
| Points du graphique historique | Environ 2000 |
| Mesures par export CSV | 100000 maximum |
| Seuil de suspension | 3 erreurs consécutives |
| Délai minimal en suspension | 30 secondes |
| Synchronisation des configurations | 2 secondes |

## 12. Sécurité de l'API

L'API intègre les mécanismes suivants :

- Authentification par session.
- Vérification de l'état des comptes.
- Versionnement des sessions.
- Contrôle des autorisations par rôle.
- Validation des paramètres.
- Requêtes SQL paramétrées.
- Hachage des mots de passe.
- Limitation des tentatives de connexion.
- Limitation de la taille des requêtes JSON.
- Protection des données exportées au format CSV.
- En-têtes de sécurité HTTP.

L'API est accessible par l'intermédiaire de Nginx.

Le port du backend n'est pas directement exposé
sur la machine hôte.

La version actuelle est destinée à un réseau local
de confiance et ne doit pas être directement exposée
sur Internet sans sécurisation supplémentaire.

---

**InduFlow — Version 1.0**

**UniLaSalle Amiens — PAUC — 2026/2027**
