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
| Validation sur automate réel après les dernières modifications | À effectuer |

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
après les dernières modifications de sécurité et de déploiement.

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
| Installation sur un deuxième ordinateur | Validé |
| Résolution du conflit de port MariaDB | Validé |
| Fonctionnement sans exposition du port MariaDB | Validé |
| Vérification du déploiement corrigé sur les deux ordinateurs | Validé |

### 4.1. Installation dans un environnement vierge

L'installation initiale a été testée dans un environnement
Docker isolé avec une base de données vierge.

Ce test a permis de vérifier l'initialisation automatique
des tables, la création du premier administrateur et
l'accessibilité des différents modules de l'application.

### 4.2. Validation de la portabilité

Un déploiement supplémentaire a été réalisé sur un ordinateur
d'UniLaSalle afin de vérifier la reproductibilité de
l'installation sur une autre machine.

Lors du démarrage des conteneurs, un conflit lié à
l'utilisation du port 3306 sur la machine hôte a empêché
le démarrage de MariaDB.

### 4.3. Correction du conflit de port

La solution consiste à supprimer l'exposition du port 3306
de MariaDB sur la machine hôte dans le fichier `compose.yaml`.

Le backend communique directement avec MariaDB à travers
le réseau interne de Docker, en utilisant le nom du service
`mariadb` et le port 3306.

Cette modification présente plusieurs avantages :

- Suppression de la dépendance au port 3306 de la machine hôte.
- Amélioration de la portabilité du déploiement.
- Réduction de l'exposition de la base de données.
- Conservation du fonctionnement de l'application.

### 4.4. Résultats après correction

La configuration corrigée a été testée avec succès sur
l'ordinateur d'UniLaSalle ainsi que sur l'ordinateur
personnel utilisé pour le développement.

Le démarrage des conteneurs et le fonctionnement de
l'application ont été confirmés sur les deux machines.

## 5. Limitations identifiées

- Communication HTTP non chiffrée.
- Stockage des sessions en mémoire.
- Dépendance à la disponibilité du réseau industriel.
- Tests principalement réalisés manuellement.
- Absence de sauvegardes automatiques.
- Absence de tests de charge à grande échelle.
- Accès direct à MariaDB depuis la machine hôte nécessitant
  une configuration supplémentaire.

## 6. Conclusion

Les essais réalisés permettent de valider les principales
fonctionnalités du système.

L'application permet l'acquisition, la supervision,
l'historisation et l'exploitation des données industrielles,
avec une gestion sécurisée des accès.

Le déploiement Docker facilite l'installation et la
reproductibilité de l'environnement.

La validation sur deux ordinateurs différents confirme
la portabilité du déploiement dans les environnements testés.

Une dernière campagne de tests sur l'automate industriel
réel permettra de finaliser la validation du système
après les dernières modifications.