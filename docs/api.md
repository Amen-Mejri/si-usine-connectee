# Documentation de l'API REST

## Généralités

URL de base : http://localhost:8080/api

Les échanges utilisent le format JSON, à l'exception
de l'export CSV.

L'authentification repose sur un cookie de session.

## Authentification

| Méthode | Endpoint | Description |
|---|---|---|
| POST | /auth/login | Connexion |
| POST | /auth/logout | Déconnexion |
| GET | /auth/me | Informations de l'utilisateur connecté |

Exemple de connexion :

```json
{
    "username": "utilisateur",
    "password": "mot_de_passe"
}
```

## Gestion des variables

| Méthode | Endpoint | Accès |
|---|---|---|
| GET | /variables | Utilisateur connecté |
| GET | /variables/:id | Utilisateur connecté |
| POST | /variables | Administrateur |
| PUT | /variables/:id | Administrateur |
| DELETE | /variables/:id | Administrateur |

Exemple de configuration d'une variable :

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

## Mesures et supervision

Toutes les routes suivantes nécessitent une authentification.

| Méthode | Endpoint | Description |
|---|---|---|
| GET | /mesures/latest | Dernières mesures |
| GET | /mesures/statistiques | Indicateurs globaux |
| GET | /mesures/communications | État des communications |
| GET | /mesures/:id | Dernières mesures d'une variable |
| GET | /mesures/historique/:id | Historique d'une variable |
| GET | /mesures/export/:id | Export CSV |

### Consultation de l'historique

Paramètres :

| Paramètre | Description |
|---|---|
| debut | Date de début |
| fin | Date de fin |
| page | Numéro de page |
| limit | Nombre de mesures par page |

Exemple :

```text
GET /api/mesures/historique/4?debut=2026-12-11T08:00&fin=2026-12-11T12:00&page=1&limit=50
```

### Export CSV

```text
GET /api/mesures/export/4?debut=2026-12-11T08:00&fin=2026-12-11T12:00
```

## Administration des utilisateurs

Toutes les routes suivantes sont réservées aux administrateurs.

| Méthode | Endpoint | Description |
|---|---|---|
| GET | /users | Liste des utilisateurs |
| GET | /users/:id | Informations d'un utilisateur |
| POST | /users | Création d'un compte |
| PUT | /users/:id | Modification d'un compte |
| PATCH | /users/:id/password | Réinitialisation du mot de passe |
| DELETE | /users/:id | Suppression d'un compte |

## Vérification des services

| Méthode | Endpoint | Description |
|---|---|---|
| GET | /health | État du backend |
| GET | /health/database | Connexion à MariaDB |

Ces deux routes sont accessibles sans authentification.

## Codes de réponse HTTP

| Code | Signification |
|---|---|
| 200 | Requête réussie |
| 201 | Ressource créée |
| 400 | Données invalides |
| 401 | Authentification requise ou session invalide |
| 403 | Accès interdit |
| 404 | Ressource introuvable |
| 409 | Conflit avec les données existantes |
| 413 | Requête trop volumineuse |
| 429 | Trop de tentatives de connexion |
| 500 | Erreur interne du serveur |