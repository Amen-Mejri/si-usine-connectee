
# Tests et validation — InduFlow

**SI de l'Usine Connectée — Version 1.0**

## 1. Objectifs

La campagne de tests vise à vérifier :

- Le fonctionnement des différents modules.
- La fiabilité de l'acquisition industrielle.
- La gestion des erreurs de communication.
- La suspension et la reprise automatique des acquisitions.
- L'intégrité des données enregistrées.
- La sécurité des accès.
- L'ergonomie de l'interface utilisateur.
- La persistance des données.
- La reproductibilité du déploiement Docker.

## 2. Méthodologie de validation

Les tests ont été principalement réalisés manuellement
au cours des différentes phases de développement.

Plusieurs environnements ont été utilisés :

- Ordinateur personnel de développement.
- Ordinateur d'UniLaSalle Amiens.
- Simulateur Modbus TCP.
- Automate industriel de la mini-usine.
- Environnement Docker avec une base existante.
- Environnement Docker isolé avec une base vierge.

Les résultats sont classés selon les états suivants :

| État | Signification |
|---|---|
| Validé | Fonctionnement vérifié lors des essais |
| Validé visuellement | Affichage et présentation vérifiés |
| À revalider | Test précédemment réussi nécessitant un nouvel essai |
| À effectuer | Test final non encore confirmé |

## 3. Tests fonctionnels

### 3.1. Authentification

| Test | Résultat |
|---|---|
| Connexion avec des identifiants valides | Validé |
| Refus des identifiants incorrects | Validé |
| Déconnexion | Validé |
| Vérification de la session utilisateur | Validé |
| Refus de connexion d'un compte désactivé | Validé |
| Connexion après réactivation du compte | Validé |

### 3.2. Configuration des variables

| Test | Résultat |
|---|---|
| Consultation des variables | Validé |
| Création d'une variable | Validé |
| Modification d'une variable | Validé |
| Activation d'une variable | Validé |
| Désactivation d'une variable | Validé |
| Modification dynamique de la configuration | Validé |
| Configuration du facteur d'échelle | Validé |
| Fonctionnement du formulaire après la refonte | À revalider |
| Suppression d'une variable sans historique | À revalider |
| Protection d'une variable possédant un historique | À revalider |

### 3.3. Supervision

| Test | Résultat |
|---|---|
| Affichage des indicateurs globaux | Validé |
| Affichage des dernières mesures | Validé |
| Affichage des graphiques | Validé |
| Actualisation automatique des données | Validé |
| Affichage des statistiques | Validé |
| Affichage des diagnostics Modbus | Validé |
| Conservation de la dernière mesure en cas d'erreur | Validé |
| Actualisation avec un automate réel après la refonte | À revalider |

### 3.4. Historique

| Test | Résultat |
|---|---|
| Sélection d'une variable | Validé |
| Filtrage par période | Validé |
| Consultation des mesures historiques | Validé |
| Affichage des statistiques historiques | Validé |
| Affichage du graphique historique | Validé |
| Pagination des mesures | Validé |
| Export CSV | Validé |
| Exploitation du fichier dans Microsoft Excel | Validé |
| Affichage des horodatages avec millisecondes | Validé |
| Agrégation sur une période de plus de 2000 mesures | À effectuer |
| Vérification de la limite de 100000 mesures par export | À effectuer |

### 3.5. Administration

| Test | Résultat |
|---|---|
| Consultation des utilisateurs | Validé |
| Création d'un utilisateur | Validé |
| Modification d'un utilisateur | Validé |
| Activation et désactivation des comptes | Validé |
| Gestion des rôles | Validé |
| Réinitialisation des mots de passe | Validé |
| Recherche et filtrage des utilisateurs | Validé |
| Fonctionnement complet après la refonte graphique | À revalider |

## 4. Tests de communication industrielle

### 4.1. Validation avec un simulateur

Un simulateur Modbus TCP a été utilisé pendant
les premières phases de développement.

Cette approche a permis de tester les communications
industrielles indépendamment de la disponibilité
de la mini-usine.

| Test | Résultat |
|---|---|
| Connexion TCP au simulateur | Validé |
| Lecture des registres Modbus | Validé |
| Récupération des valeurs numériques | Validé |
| Enregistrement des mesures | Validé |
| Acquisition périodique | Validé |
| Visualisation des données dans le frontend | Validé |

### 4.2. Validation sur un automate réel

Des essais ont été réalisés sur un automate
Schneider Electric Modicon M580 de la mini-usine
d'UniLaSalle Amiens.

L'automate est accessible depuis le réseau industriel.

Les paramètres utilisés pour la mesure de température
sont présentés ci-dessous.

| Paramètre | Valeur |
|---|---|
| Automate | Schneider Modicon M580 |
| Adresse IP | 172.16.1.24 |
| Port | 502 |
| Unit ID | 255 |
| Type de registre | Holding Register |
| Adresse du registre | 401 |
| Variable | Température |
| Unité | °C |
| Facteur d'échelle | 0.01 |
| Décalage | 0 |

### 4.3. Vérification de la connectivité

Depuis le poste de développement, la disponibilité
de l'automate a été vérifiée avec PowerShell.

```powershell
ping 172.16.1.24
```

La disponibilité du port Modbus TCP a également
été vérifiée :

```powershell
Test-NetConnection -ComputerName 172.16.1.24 -Port 502
```

Résultat obtenu :

```text
TcpTestSucceeded : True
```

La connectivité réseau et l'accessibilité
du port Modbus TCP ont ainsi été confirmées.

### 4.4. Validation de la conversion

Une valeur brute de 1976 a été récupérée
depuis le registre de température.

La conversion appliquée est :

```text
Valeur physique = Valeur brute × Facteur d'échelle + Décalage

Valeur physique = 1976 × 0.01 + 0

Valeur physique = 19.76 °C
```

La valeur convertie a été enregistrée dans MariaDB
et affichée dans l'interface de supervision.

Ce test valide l'application du facteur d'échelle.

La vérification métrologique de la température
à l'aide d'un instrument de référence ne fait pas
partie des essais réalisés.

### 4.5. Résultats des essais industriels

| Test | Résultat |
|---|---|
| Connexion à un automate industriel réel | Validé |
| Lecture des registres | Validé |
| Conversion des valeurs physiques | Validé |
| Enregistrement dans MariaDB | Validé |
| Acquisition périodique | Validé |
| Affichage des mesures dans la supervision | Validé |
| Consultation des mesures historiques réelles | Validé |
| Gestion des erreurs de communication | Validé |
| Maintien du fonctionnement du backend en cas d'erreur Modbus | Validé |
| Validation complète après les dernières modifications | À effectuer |

## 5. Tests de fiabilité des acquisitions

### 5.1. Gestion des erreurs Modbus

Le service d'acquisition doit rester opérationnel
lorsqu'un automate devient inaccessible.

Les erreurs de communication sont interceptées
afin d'éviter l'arrêt du serveur.

| Test | Résultat |
|---|---|
| Détection d'un automate inaccessible | Validé |
| Affichage d'un message d'erreur | Validé |
| Mise à jour des compteurs d'erreurs | Validé |
| Conservation des mesures précédentes | Validé |
| Maintien de l'accessibilité de l'application | Validé |
| Absence d'insertion de mesures lors d'une lecture échouée | À revalider |

### 5.2. Suspension automatique

Un mécanisme de suspension automatique a été intégré
afin de limiter les requêtes répétées vers
les équipements indisponibles.

Après trois erreurs consécutives, la tâche
d'acquisition passe en suspension temporaire.

Le délai avant la prochaine tentative est défini
par la relation suivante :

```text
Délai = max(30 secondes, Fréquence configurée)
```

La variable reste active dans la base de données.

### 5.3. Tests de suspension

| Test | Résultat |
|---|---|
| Détection des erreurs successives | Validé |
| Passage à l'état suspendu | Validé |
| Affichage de l'état suspendu dans la supervision | Validé visuellement |
| Affichage de l'état suspendu dans les communications | Validé visuellement |
| Affichage du compte à rebours | Validé visuellement |
| Affichage de la barre de progression | Validé visuellement |
| Conservation de l'état actif de la variable | Validé |
| Vérification précise du seuil de trois erreurs | À revalider |
| Vérification du délai réel entre les tentatives | À effectuer |
| Vérification avec une fréquence supérieure à 30 secondes | À effectuer |
| Reprise automatique sur un automate réel | À effectuer |

Les états de suspension ont notamment été observés
lorsque l'application fonctionnait en dehors
du réseau industriel.

Les mesures historiques restaient disponibles
malgré l'indisponibilité des automates.

### 5.4. Scénario de perte et de rétablissement

Ce scénario constitue un test final de fiabilité.

#### Conditions initiales

- Automate industriel accessible.
- Variable correctement configurée.
- Variable active.
- Fréquence configurée à cinq secondes.
- Acquisition et enregistrement opérationnels.

#### Procédure

1. Vérifier la réception régulière des mesures.
2. Interrompre la communication entre le serveur
   et l'automate dans un environnement de test autorisé.
3. Observer les erreurs de communication.
4. Vérifier l'incrémentation du compteur d'erreurs.
5. Attendre trois erreurs consécutives.
6. Vérifier le passage à l'état suspendu.
7. Observer le compte à rebours.
8. Vérifier l'absence de nouvelles mesures invalides.
9. Rétablir la communication.
10. Attendre la prochaine tentative automatique.
11. Vérifier la reprise de l'acquisition.
12. Consulter les nouvelles mesures dans l'historique.

#### Résultats attendus

- Le backend reste opérationnel.
- La variable reste active.
- Les anciennes mesures restent accessibles.
- Aucune mesure artificielle n'est enregistrée
  pendant l'interruption.
- Les tentatives sont espacées pendant la suspension.
- La communication reprend automatiquement.
- Le compteur d'erreurs consécutives revient à zéro.
- La suspension est désactivée.
- Les nouvelles mesures sont enregistrées.
- La fréquence normale d'acquisition est rétablie.

#### État de validation

À effectuer sur l'automate industriel réel.

### 5.5. Modification dynamique de la fréquence

Ce scénario permet de vérifier que la configuration
peut être modifiée sans redémarrage du serveur.

#### Procédure

1. Configurer une variable avec une fréquence
   de cinq secondes.
2. Observer plusieurs acquisitions successives.
3. Modifier la fréquence à dix secondes.
4. Enregistrer la configuration.
5. Observer les nouvelles mesures.
6. Comparer les horodatages dans l'historique.
7. Vérifier que le backend n'a pas été redémarré.

#### Résultats attendus

- La nouvelle configuration est détectée.
- La tâche concernée est adaptée automatiquement.
- Les nouvelles acquisitions suivent approximativement
  la fréquence configurée.
- Les anciennes mesures restent disponibles.
- Les autres tâches ne sont pas redémarrées
  inutilement.

Les écarts temporels peuvent dépendre de la durée
des requêtes Modbus, du stockage et de la charge
du système.

État : à revalider sur la version finale.

### 5.6. Désactivation et réactivation

#### Procédure

1. Sélectionner une variable active.
2. Vérifier la réception des mesures.
3. Désactiver la variable.
4. Attendre la prise en compte de la configuration.
5. Vérifier l'arrêt des nouvelles acquisitions.
6. Consulter les anciennes mesures.
7. Réactiver la variable.
8. Vérifier la reprise de l'acquisition.

#### Résultats attendus

- Arrêt des acquisitions après désactivation.
- Conservation de l'historique.
- Affichage de l'état inactif.
- Reprise automatique après réactivation.
- Absence de redémarrage du backend.

État : validé précédemment, à revalider
sur la version finale.

## 6. Tests de l'interface utilisateur

### 6.1. Refonte graphique InduFlow

L'interface utilisateur a fait l'objet
d'une refonte graphique complète.

Les objectifs de cette évolution sont :

- Améliorer la lisibilité des informations.
- Harmoniser les différents modules.
- Faciliter la navigation.
- Améliorer la présentation des graphiques.
- Distinguer visuellement les états de fonctionnement.
- Renforcer l'identité visuelle de l'application.

### 6.2. Validation visuelle

| Élément | Résultat |
|---|---|
| Nouvelle identité visuelle InduFlow | Validé visuellement |
| Nouvelle page de connexion | Validé visuellement |
| Barre de navigation | Validé visuellement |
| Indicateurs de supervision | Validé visuellement |
| Cartes des variables | Validé visuellement |
| Graphiques de supervision | Validé visuellement |
| Cartes de communication | Validé visuellement |
| Indicateurs de suspension | Validé visuellement |
| Formulaire de configuration | Validé visuellement |
| Tableau des variables | Validé visuellement |
| Interface historique | Validé visuellement |
| Tableau des mesures | Validé visuellement |
| Interface d'administration | Validé visuellement |
| Alignement des champs et interrupteurs | Validé visuellement |
| Favicon InduFlow | Validé visuellement |

### 6.3. Lisibilité des données

| Test | Résultat |
|---|---|
| Affichage des unités physiques | Validé visuellement |
| Formatage des valeurs numériques | Validé visuellement |
| Adaptation de l'échelle verticale | Validé visuellement |
| Distinction des courbes par couleur | Validé visuellement |
| Affichage des dates sur plusieurs journées | Validé visuellement |
| Affichage des statistiques sous les graphiques | Validé visuellement |
| Distinction entre activation et communication | Validé visuellement |

Les modifications de présentation ne doivent pas
modifier la précision des mesures enregistrées.

Les valeurs sont formatées uniquement
pour leur affichage dans le navigateur.

### 6.4. Fonctionnement hors connexion Internet

La bibliothèque Chart.js est intégrée localement
dans le répertoire frontend/libs/.

Cette modification permet de générer les graphiques
sans dépendre d'un serveur externe.

| Test | Résultat |
|---|---|
| Chargement local de Chart.js | Validé |
| Affichage des graphiques sans Internet avant la refonte | Validé |
| Chargement des ressources de la version finale sans Internet | À revalider |

### 6.5. Adaptation aux dimensions d'écran

L'interface utilise des règles CSS adaptatives
afin de modifier la disposition des composants
selon la largeur de l'écran.

Une validation complète sur plusieurs résolutions
et appareils reste à effectuer.

| Environnement | Résultat |
|---|---|
| Navigateur sur ordinateur de développement | Validé visuellement |
| Écran de petite largeur | À effectuer |
| Tablette | À effectuer |
| Smartphone | À effectuer |
| Compatibilité entre plusieurs navigateurs | À effectuer |

### 6.6. Gestion du cache

Lors de la refonte graphique, certains navigateurs
conservaient les anciennes ressources CSS
et JavaScript.

Les solutions utilisées ont été :

- Actualisation forcée du navigateur.
- Suppression du cache.
- Versionnement de certaines ressources.
- Reconstruction du conteneur frontend.

Lorsque nécessaire, les commandes suivantes
ont permis de reconstruire entièrement
l'image frontend :

```bash
docker compose build --no-cache frontend
docker compose up -d --no-deps --force-recreate frontend
```

L'affichage des nouvelles interfaces a ensuite
été confirmé.

## 7. Tests de sécurité

### 7.1. Authentification et autorisations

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

### 7.2. Protections administratives

Les règles suivantes sont implémentées
dans le backend :

- Interdiction de supprimer son propre compte.
- Interdiction de désactiver son propre compte.
- Interdiction de retirer son propre rôle administrateur.
- Protection du dernier administrateur actif.
- Refus des noms d'utilisateur en double.
- Invalidation des sessions après changement de rôle.

Ces protections doivent être incluses
dans les tests finaux de non-régression.

### 7.3. Vérification HTTP

Les commandes suivantes permettent de vérifier
l'accessibilité des services et la protection
des routes.

```powershell
curl.exe -I http://localhost:8080/
curl.exe -i http://localhost:8080/api/health
curl.exe -i http://localhost:8080/api/health/database
curl.exe -i http://localhost:8080/api/variables
```

Résultats obtenus lors des essais précédents :

| Requête | Résultat |
|---|---|
| Frontend | HTTP 200 OK |
| Backend | HTTP 200 OK |
| Vérification MariaDB | HTTP 200 OK |
| API protégée sans session | HTTP 401 Unauthorized |

### 7.4. Contrôle des droits d'accès

#### Scénario

1. Créer un compte avec le rôle user.
2. Se connecter avec ce compte.
3. Accéder à la supervision.
4. Consulter les variables.
5. Consulter l'historique.
6. Effectuer un export CSV.
7. Vérifier l'absence des fonctionnalités réservées.
8. Vérifier le refus d'une opération administrative
   depuis l'API.

#### Résultats attendus

- Consultation des données autorisée.
- Export CSV autorisé.
- Modification des variables interdite.
- Administration des comptes interdite.
- Réponse HTTP 403 pour une opération interdite
  nécessitant le rôle administrateur.

État : contrôle des droits validé précédemment,
à revalider après la refonte.

## 8. Tests de la base de données

### 8.1. Initialisation et persistance

| Test | Résultat |
|---|---|
| Création automatique des tables | Validé |
| Initialisation d'une base vierge | Validé |
| Enregistrement des comptes | Validé |
| Enregistrement des variables | Validé |
| Enregistrement des mesures | Validé |
| Conservation des données après reconstruction | Validé |
| Consultation des données historiques | Validé |

### 8.2. Intégrité des données

| Test | Résultat |
|---|---|
| Unicité des noms d'utilisateur | Validé |
| Association des mesures aux variables | Validé |
| Conservation des mesures après désactivation | Validé |
| Protection contre la suppression d'une variable avec historique | À revalider |
| Absence de mesures invalides après une erreur Modbus | À revalider |
| Gestion d'une indisponibilité temporaire de MariaDB | À effectuer |

### 8.3. Vérification des données

La consultation de la base peut être réalisée
depuis le conteneur MariaDB.

```bash
docker compose exec mariadb mariadb -u root -p
```

Sélection de la base :

```sql
USE usine_connectee;
```

Vérification des tables :

```sql
SHOW TABLES;
```

Tables attendues :

```text
utilisateurs
variables
mesures
```

Vérification du nombre de mesures :

```sql
SELECT COUNT(*) AS total_mesures
FROM mesures;
```

Consultation des dernières mesures :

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

Ces requêtes permettent de vérifier
les données indépendamment de l'interface.

## 9. Tests de déploiement Docker

### 9.1. Validation générale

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
| Reconstruction du frontend InduFlow | Validé |
| Installation complète de la version finale sur un deuxième poste | À revalider |

### 9.2. Installation dans un environnement vierge

L'installation initiale a été testée dans
un environnement Docker isolé disposant
d'une base de données vierge.

Cet environnement était indépendant
de la base principale de développement.

Les vérifications ont porté sur :

- La création automatique des tables.
- L'absence de données initiales.
- La création du premier administrateur.
- La connexion à l'application.
- L'accessibilité des différents modules.
- Le fonctionnement de l'interface sans mesures.

L'environnement de test a ensuite été supprimé
sans affecter les données principales.

### 9.3. Validation de la portabilité

Un déploiement supplémentaire a été réalisé
sur un ordinateur d'UniLaSalle afin de vérifier
la reproductibilité de l'installation.

Lors du démarrage des conteneurs,
un conflit lié à l'utilisation du port 3306
sur la machine hôte a empêché
le démarrage de MariaDB.

### 9.4. Correction du conflit de port

La solution consiste à supprimer l'exposition
du port 3306 de MariaDB sur la machine hôte
dans le fichier compose.yaml.

Le backend communique directement avec MariaDB
à travers le réseau interne de Docker,
en utilisant le nom du service mariadb
et le port 3306.

Cette modification présente plusieurs avantages :

- Suppression de la dépendance au port 3306
  de la machine hôte.
- Amélioration de la portabilité.
- Réduction de l'exposition de MariaDB.
- Conservation du fonctionnement de l'application.

### 9.5. Résultats après correction

La configuration corrigée a été testée
avec succès sur :

- L'ordinateur personnel de développement.
- L'ordinateur d'UniLaSalle.

Le démarrage des conteneurs et le fonctionnement
de l'application ont été confirmés
sur les deux machines.

### 9.6. Vérification de l'état des services

La commande suivante permet de consulter
l'état des conteneurs :

```bash
docker compose ps
```

États attendus :

| Service | État attendu |
|---|---|
| MariaDB | Running / Healthy |
| Backend | Running / Healthy |
| Frontend | Running |

Les contrôles de santé permettent de vérifier
la disponibilité de MariaDB et du backend.

Le frontend doit être accessible à l'adresse :

```text
http://localhost:8080
```

### 9.7. Consultation des journaux

En cas de dysfonctionnement, les journaux
peuvent être consultés avec les commandes suivantes :

```bash
docker compose logs -f backend
```

```bash
docker compose logs -f mariadb
```

```bash
docker compose logs -f frontend
```

Ces informations facilitent l'identification
des erreurs de démarrage, de communication
et de stockage.

## 10. Tests de non-régression

Les évolutions apportées à InduFlow nécessitent
une vérification des fonctionnalités existantes.

La campagne finale doit couvrir les scénarios
suivants.

### 10.1. Authentification

- [ ] Connexion administrateur.
- [ ] Connexion utilisateur.
- [ ] Refus des identifiants incorrects.
- [ ] Déconnexion.
- [ ] Protection des routes administratives.

### 10.2. Configuration

- [ ] Création d'une variable de test.
- [ ] Modification de ses paramètres.
- [ ] Modification du facteur d'échelle.
- [ ] Modification de la fréquence.
- [ ] Désactivation.
- [ ] Réactivation.
- [ ] Suppression d'une variable sans historique.
- [ ] Refus de suppression d'une variable avec historique.

### 10.3. Supervision

- [ ] Affichage des indicateurs globaux.
- [ ] Réception des nouvelles mesures.
- [ ] Actualisation automatique des graphiques.
- [ ] Affichage des unités.
- [ ] Affichage des statistiques.
- [ ] Affichage des diagnostics Modbus.

### 10.4. Fiabilité des acquisitions

- [ ] Détection d'une perte de communication.
- [ ] Incrémentation des compteurs d'erreurs.
- [ ] Suspension après trois erreurs consécutives.
- [ ] Vérification du délai de nouvelle tentative.
- [ ] Actualisation du compte à rebours.
- [ ] Conservation de la dernière mesure valide.
- [ ] Reprise automatique après rétablissement.
- [ ] Réinitialisation des erreurs consécutives.
- [ ] Reprise de l'enregistrement des mesures.

### 10.5. Historique

- [ ] Recherche par période.
- [ ] Affichage des statistiques.
- [ ] Affichage du graphique.
- [ ] Pagination.
- [ ] Consultation d'une variable inactive.
- [ ] Export CSV.
- [ ] Vérification du contenu dans Excel.

### 10.6. Administration

- [ ] Création d'un utilisateur de test.
- [ ] Modification du compte.
- [ ] Recherche et filtrage.
- [ ] Désactivation du compte.
- [ ] Réactivation du compte.
- [ ] Réinitialisation du mot de passe.
- [ ] Modification du rôle.
- [ ] Invalidation des anciennes sessions.
- [ ] Vérification des protections administratives.
- [ ] Suppression du compte de test.

### 10.7. Déploiement

- [ ] Reconstruction des images Docker.
- [ ] Vérification des états des conteneurs.
- [ ] Vérification des routes de santé.
- [ ] Conservation des données.
- [ ] Accès depuis un autre poste.
- [ ] Fonctionnement sans accès à Internet.
- [ ] Communication avec l'automate réel.

Les cases doivent être cochées uniquement après
exécution et confirmation des tests correspondants
sur la version finale.

## 11. Critères d'acceptation

La version finale est considérée comme
fonctionnellement validée lorsque les critères
suivants sont satisfaits :

| Domaine | Critère |
|---|---|
| Authentification | Accès réservé aux comptes autorisés |
| Configuration | Modification dynamique des variables |
| Acquisition | Lecture périodique des données Modbus |
| Conversion | Application correcte du facteur d'échelle |
| Supervision | Actualisation automatique des mesures |
| Fiabilité | Maintien du backend en cas d'erreur |
| Suspension | Espacement des tentatives après trois échecs |
| Récupération | Reprise automatique après rétablissement |
| Historique | Consultation des données enregistrées |
| Export | Production d'un fichier CSV exploitable |
| Administration | Respect des rôles et restrictions |
| Persistance | Conservation des données après reconstruction |
| Déploiement | Installation reproductible sur plusieurs postes |
| Fonctionnement hors Internet | Disponibilité des ressources locales |

## 12. Anomalies rencontrées et corrections

| Anomalie | Correction | État |
|---|---|---|
| Erreurs TCP non gérées | Gestion des erreurs et sécurisation des connexions Modbus | Corrigé |
| Graphiques indisponibles sans Internet | Intégration locale de Chart.js | Corrigé |
| Valeurs industrielles nécessitant une conversion | Ajout du facteur d'échelle | Corrigé |
| Échelle graphique peu adaptée aux variations | Adaptation dynamique de l'axe vertical | Corrigé |
| Tentatives répétées vers un automate inaccessible | Suspension automatique et délai de nouvelle tentative | Implémenté, validation finale en attente |
| Conflit du port MariaDB sur un autre ordinateur | Suppression de l'exposition du port 3306 | Corrigé |
| Anciennes ressources graphiques conservées | Gestion du cache et reconstruction du frontend | Corrigé |
| Présentation incohérente de certains interrupteurs | Harmonisation des dimensions et alignements CSS | Corrigé |

## 13. Limitations identifiées

Malgré les résultats obtenus, certaines limitations
restent présentes dans la version actuelle :

- Communication HTTP non chiffrée.
- Stockage des sessions en mémoire.
- Dépendance à la disponibilité du réseau industriel.
- Tests principalement réalisés manuellement.
- Absence de suite complète de tests automatisés.
- Absence de sauvegardes automatiques.
- Absence de tests de charge à grande échelle.
- Absence de validation métrologique des capteurs.
- Diagnostics de communication non historisés.
- Absence de politique automatique de rétention
  des mesures.
- Validation multi-navigateurs non exhaustive.
- Validation sur appareils mobiles non exhaustive.
- Accès direct à MariaDB depuis la machine hôte
  nécessitant une configuration supplémentaire.

Les graphiques peuvent relier des mesures séparées
par une interruption de communication.

Ces segments ne représentent pas des mesures
effectivement acquises pendant l'interruption.

La distinction graphique spécifique des interruptions
reste une amélioration possible.

La reprise automatique des acquisitions doit encore
être confirmée sur l'automate réel après les dernières
modifications.

## 14. Perspectives d'amélioration des tests

Les améliorations envisageables comprennent :

- Automatisation des tests de l'API REST.
- Tests unitaires des fonctions de validation.
- Tests d'intégration avec un simulateur Modbus.
- Tests automatisés des interfaces utilisateur.
- Tests de charge avec plusieurs variables actives.
- Mesure des performances du backend.
- Mesure de la consommation des ressources Docker.
- Tests de fonctionnement sur de longues périodes.
- Simulation des interruptions réseau.
- Tests de sauvegarde et de restauration.
- Intégration des tests dans une chaîne CI/CD GitHub.

Ces améliorations permettraient de renforcer
la fiabilité du système et de faciliter
ses évolutions futures.

## 15. Conclusion

Les essais réalisés permettent de valider
les principales fonctionnalités d'InduFlow.

L'application assure l'acquisition, la supervision,
l'historisation et l'exploitation des données
industrielles, avec un contrôle des accès
fondé sur les rôles utilisateurs.

Les essais réalisés sur un automate industriel réel
ont confirmé la capacité du système à récupérer,
convertir et enregistrer des données Modbus TCP.

Le déploiement Docker facilite l'installation
et la reproductibilité de l'environnement.

La validation sur deux ordinateurs différents
confirme la portabilité du déploiement
dans les environnements testés.

La refonte graphique améliore la présentation
des informations et harmonise les différents
modules de l'application.

Le mécanisme de suspension automatique complète
la gestion des erreurs de communication
en limitant les tentatives répétées vers
les équipements indisponibles.

Une dernière campagne de tests sur l'automate
industriel réel permettra de confirmer
le fonctionnement de l'ensemble des fonctionnalités
après les dernières évolutions.

---

**InduFlow — Version 1.0**

**UniLaSalle Amiens — PAUC — 2026/2027**
