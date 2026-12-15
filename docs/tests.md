# Tests et validation

## Objectif

Vérifier le fonctionnement des différents modules,
la fiabilité de l'acquisition industrielle,
la sécurité des accès et le déploiement Docker.

## 1. Tests fonctionnels

| Test | Résultat |
|---|---|
| Connexion avec des identifiants valides | Validé |
| Refus des identifiants incorrects | Validé |
| Déconnexion | Validé |
| Création d'une variable | Validé |
| Modification d'une variable | Validé |
| Activation et désactivation d'une variable | Validé |
| Affichage des graphiques | Validé |
| Consultation de l'historique | Validé |
| Filtrage par période | Validé |
| Export CSV | Validé |
| Création et modification des utilisateurs | Validé |
| Gestion des rôles | Validé |

## 2. Tests de communication industrielle

| Test | Résultat |
|---|---|
| Connexion à un simulateur Modbus TCP | Validé |
| Connexion à un automate industriel réel | Validé |
| Lecture des registres | Validé |
| Conversion des valeurs physiques | Validé |
| Enregistrement des mesures | Validé |
| Acquisition périodique | Validé |
| Gestion des pertes de communication | Validé |
| Maintien du fonctionnement du backend en cas d'erreur Modbus | Validé |

### Exemple de mesure

Configuration utilisée sur la mini-usine :

- Adresse IP : 172.16.1.24
- Port : 502
- Registre : 401
- Variable : Température
- Facteur d'échelle : 0.01

Résultat :

Valeur brute : 1976

Valeur convertie : 19.76 °C

Une nouvelle vérification sur l'automate réel est à effectuer
après les dernières modifications de sécurité.

## 3. Tests de sécurité

| Test | Résultat |
|---|---|
| Protection des routes sans authentification | Validé |
| Restriction des fonctionnalités administrateur | Validé |
| Refus de connexion d'un compte désactivé | Validé |
| Réactivation d'un compte | Validé |
| Invalidation de session après désactivation | Validé |
| Invalidation de session après changement de mot de passe | Validé |
| Limitation des tentatives de connexion | Validé |
| En-têtes de sécurité Nginx | Validé |
| En-têtes de sécurité Helmet | Validé |

### Vérification HTTP

```powershell
curl.exe -I http://localhost:8080/
curl.exe -i http://localhost:8080/api/health
curl.exe -i http://localhost:8080/api/variables
```

| Requête | Résultat obtenu |
|---|---|
| Frontend | HTTP 200 OK |
| Backend | HTTP 200 OK |
| API protégée sans session | HTTP 401 Unauthorized |

## 4. Tests de déploiement Docker

| Test | Résultat |
|---|---|
| Validation de compose.yaml | Validé |
| Construction de l'image backend | Validé |
| Construction de l'image frontend | Validé |
| Démarrage de MariaDB | Validé |
| Démarrage du backend | Validé |
| Démarrage de Nginx | Validé |
| Initialisation d'une base vierge | Validé |
| Création du premier administrateur | Validé |
| Conservation des données après reconstruction | Validé |
| Accès depuis le réseau local | Validé |

L'installation initiale a été testée dans un environnement
Docker isolé avec une base de données vierge.

## 5. Limitations identifiées

- Communication HTTP non chiffrée.
- Stockage des sessions en mémoire.
- Dépendance à la disponibilité du réseau industriel.
- Tests principalement réalisés manuellement.
- Absence de sauvegardes automatiques.
- Absence de tests de charge à grande échelle.

## 6. Conclusion

Les essais réalisés permettent de valider les principales
fonctionnalités du système.

L'application permet l'acquisition, la supervision,
l'historisation et l'exploitation des données industrielles,
avec une gestion sécurisée des accès.

Le déploiement Docker facilite l'installation et la
reproductibilité de l'environnement.