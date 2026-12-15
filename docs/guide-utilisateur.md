
# Guide utilisateur — InduFlow

**SI de l'Usine Connectée — Version 1.0**

## 1. Présentation

InduFlow est une plateforme web de supervision industrielle
permettant de consulter, configurer et analyser les données
issues d'automates programmables industriels.

L'application propose une interface centralisée permettant :

- De superviser les variables industrielles en temps réel.
- De configurer les acquisitions Modbus TCP.
- De surveiller l'état des communications.
- De consulter les mesures historiques.
- D'exporter les données au format CSV.
- De gérer les utilisateurs et leurs droits d'accès.

Ce guide présente les principales fonctionnalités
et les procédures d'utilisation de l'application.

## 2. Accès à l'application

### 2.1. Accès local

Depuis le poste hébergeant les services Docker,
ouvrir un navigateur web et accéder à :

http://localhost:8080

### 2.2. Accès depuis un autre poste

Depuis un autre ordinateur du réseau local,
utiliser l'adresse IP du serveur :

```text
http://ADRESSE_IP_DU_SERVEUR:8080
```

Le serveur doit être démarré et accessible
depuis le poste utilisateur.

Aucune installation supplémentaire n'est nécessaire
sur les postes clients disposant d'un navigateur web.

### 2.3. Fonctionnement sans Internet

InduFlow peut fonctionner sans connexion Internet
après son installation.

Les ressources graphiques et les bibliothèques
nécessaires sont intégrées localement.

La communication avec les automates nécessite
cependant un accès au réseau industriel.

## 3. Connexion

La page de connexion constitue le point d'entrée
de l'application.

Pour accéder à InduFlow :

1. Renseigner le nom d'utilisateur.
2. Renseigner le mot de passe.
3. Cliquer sur le bouton « Se connecter ».

Si les identifiants sont corrects et que le compte
est actif, l'utilisateur est redirigé vers
le tableau de bord.

En cas d'erreur, un message est affiché
sur la page de connexion.

Les comptes désactivés ne peuvent pas accéder
à l'application.

Après plusieurs tentatives de connexion incorrectes,
une limitation temporaire peut être appliquée.

En cas d'oubli du mot de passe, contacter
un administrateur afin de le réinitialiser.

## 4. Navigation

L'application comporte quatre modules principaux,
accessibles depuis la barre de navigation.

| Module | Fonction |
|---|---|
| Supervision | Visualisation des mesures et surveillance des communications |
| Configuration | Gestion des variables industrielles |
| Historique | Consultation et export des données enregistrées |
| Administration | Gestion des comptes utilisateurs |

Le module Administration est réservé
aux administrateurs.

Les utilisateurs disposant d'un compte en lecture seule
peuvent consulter les variables, mais ne peuvent pas
modifier leur configuration.

La barre supérieure affiche les informations
de l'utilisateur connecté ainsi que le bouton
de déconnexion.

L'interface s'adapte aux différentes dimensions
d'écran afin de faciliter son utilisation
sur plusieurs types de postes.

## 5. Supervision

La page Supervision constitue l'interface principale
de surveillance des installations industrielles.

Elle est organisée autour de trois ensembles :

- Les indicateurs globaux.
- Les graphiques de supervision.
- Les diagnostics des communications.

### 5.1. Indicateurs globaux

Les indicateurs situés en haut du tableau de bord
présentent une synthèse de l'état du système.

| Indicateur | Description |
|---|---|
| Variables | Nombre total de variables configurées |
| Automates | Nombre de combinaisons distinctes IP, port et Unit ID |
| Mesures | Nombre total de mesures enregistrées |
| Variables en défaut | Nombre de variables actives présentant une erreur de communication |

L'indicateur des variables en défaut inclut
les acquisitions temporairement suspendues.

Le nombre d'automates affiché correspond
aux configurations de communication distinctes
et non nécessairement au nombre d'équipements physiques.

### 5.2. Graphiques de supervision

Chaque variable dispose d'une carte de supervision
présentant notamment :

- Le nom de la variable.
- Son état d'activation.
- Sa dernière valeur enregistrée.
- Son unité physique.
- La date de la dernière mesure.
- Sa fréquence d'acquisition configurée.
- Son état de communication.
- Le graphique des 50 dernières mesures.
- Les valeurs minimale, moyenne et maximale.

Les graphiques sont actualisés automatiquement.

L'échelle verticale s'adapte aux valeurs disponibles
afin de faciliter l'observation des variations.

Les couleurs des courbes permettent de distinguer
visuellement les différentes grandeurs industrielles.

### 5.3. Interaction avec les graphiques

Le survol d'un point du graphique avec la souris
permet de consulter les informations associées
à la mesure :

- La valeur enregistrée.
- L'unité physique.
- La date et l'heure de la mesure.

Les statistiques affichées sous le graphique
sont calculées à partir des mesures présentées.

Les valeurs sont formatées afin d'améliorer
leur lisibilité.

Cet arrondi d'affichage ne modifie pas
la précision des données enregistrées
dans la base de données.

### 5.4. Actualisation automatique

Les données de supervision sont actualisées
sans intervention de l'utilisateur.

Il n'est pas nécessaire de recharger manuellement
la page pour consulter les nouvelles mesures.

L'acquisition reste indépendante de l'interface.

Les mesures continuent d'être enregistrées
lorsque le navigateur est fermé, à condition
que les services Docker soient démarrés
et que les automates soient accessibles.

### 5.5. Interprétation des valeurs affichées

La valeur affichée correspond à la dernière mesure
enregistrée dans la base de données.

En cas de perte de communication, cette valeur
reste disponible.

Elle ne doit cependant pas être interprétée
comme une mesure actuelle lorsque l'acquisition
est en erreur ou suspendue.

Il est recommandé de vérifier simultanément
l'horodatage de la mesure et l'état de communication.

Les segments reliant des mesures séparées
par une interruption ne représentent pas
des acquisitions réalisées pendant cette interruption.

## 6. Surveillance des communications

### 6.1. Présentation

La section de surveillance des communications
permet de vérifier l'état des échanges Modbus TCP
entre InduFlow et les automates industriels.

Elle présente une synthèse des variables
selon leur état de fonctionnement.

### 6.2. États de communication

| État | Couleur indicative | Signification |
|---|---|---|
| Connecté | Vert | Dernière lecture Modbus réussie |
| En attente | Neutre | Acquisition en cours d'initialisation |
| En erreur | Rouge | Dernière lecture Modbus échouée |
| Suspendu | Orange | Attente avant une nouvelle tentative |
| Inactif | Gris | Acquisition désactivée |

L'état connecté indique que la dernière lecture
Modbus a réussi.

Il ne garantit pas que la communication
reste disponible à chaque instant.

### 6.3. Informations de diagnostic

Chaque variable possède une carte de diagnostic
permettant de consulter notamment :

- L'adresse IP de l'automate.
- Le port Modbus TCP.
- Le Unit ID.
- Le type et l'adresse du registre.
- La fréquence configurée.
- La date de la dernière tentative.
- La date de la dernière lecture réussie.
- Le nombre d'erreurs consécutives.
- Le nombre total d'erreurs de la tâche.
- Le dernier message d'erreur.

Les erreurs d'enregistrement dans la base de données
sont signalées séparément des erreurs Modbus.

### 6.4. Suspension automatique

Lorsqu'un automate devient inaccessible,
InduFlow tente de poursuivre les acquisitions.

Après trois erreurs consécutives, l'acquisition
de la variable concernée est temporairement suspendue.

Cette suspension permet de limiter les tentatives
répétées vers un équipement indisponible.

La variable reste activée dans sa configuration.

Les autres variables continuent leurs acquisitions
selon leurs propres états de communication.

### 6.5. Compte à rebours

Lorsqu'une acquisition est suspendue,
la carte de communication affiche un compte à rebours
avant la prochaine tentative.

Une barre de progression permet également
de visualiser l'attente.

Le délai minimal entre la fin d'une tentative
échouée et la suivante est de 30 secondes.

Si la fréquence configurée est supérieure
à 30 secondes, cette fréquence est utilisée
comme délai d'attente.

Le compte à rebours est actualisé automatiquement.

### 6.6. Rétablissement de la communication

Lorsque l'automate redevient accessible,
le service effectue une nouvelle tentative
selon la planification prévue.

Après une lecture réussie :

- La suspension est désactivée.
- L'état de communication redevient connecté.
- Le compteur d'erreurs consécutives est remis à zéro.
- L'acquisition reprend selon la fréquence configurée.

Il n'est normalement pas nécessaire
de redémarrer l'application.

### 6.7. Différence entre suspension et désactivation

| Suspension automatique | Désactivation manuelle |
|---|---|
| Déclenchée après des erreurs Modbus | Déclenchée par un administrateur |
| Variable toujours active | Variable inactive |
| Nouvelles tentatives automatiques | Aucune nouvelle acquisition |
| Reprise automatique après une lecture valide | Réactivation manuelle nécessaire |
| Historique conservé | Historique conservé |

## 7. Configuration des variables

La page Configuration permet de consulter
les variables industrielles enregistrées.

Les opérations d'ajout, de modification
et de suppression sont réservées
aux administrateurs.

### 7.1. Ajouter une variable

Depuis la page Configuration, compléter
le formulaire avec les paramètres de l'automate
et de la variable à acquérir.

| Paramètre | Exemple |
|---|---|
| Nom | Température |
| Adresse IP | 172.16.1.24 |
| Port | 502 |
| Unit ID | 255 |
| Type de registre | Holding Register |
| Adresse du registre | 401 |
| Fréquence | 5 secondes |
| Unité | °C |
| Facteur d'échelle | 0.01 |
| Variable active | Oui |

Les paramètres présentés constituent un exemple.

Ils doivent être adaptés à la configuration réelle
de l'automate industriel.

Activer la variable à l'aide de l'interrupteur
prévu dans le formulaire, puis enregistrer
la configuration.

La variable apparaît dans le tableau
des variables configurées.

L'acquisition démarre automatiquement
si la variable est active, si l'automate
est accessible et si les paramètres sont corrects.

### 7.2. Paramètres Modbus TCP

#### Adresse IP

L'adresse IP identifie l'automate industriel
sur le réseau.

Le serveur hébergeant InduFlow doit pouvoir
atteindre cette adresse.

#### Port

Le port Modbus TCP utilisé par défaut est 502.

Il doit correspondre au port configuré
sur l'équipement industriel.

#### Unit ID

Le Unit ID identifie l'équipement logique
ciblé par la requête Modbus.

Sa valeur dépend de la configuration
de l'automate ou de la passerelle utilisée.

#### Type de registre

Les quatre types de registres suivants
sont pris en charge :

| Type | Utilisation |
|---|---|
| Holding Register | Lecture de registres de maintien |
| Input Register | Lecture de registres d'entrée |
| Coil | Lecture de bits de sortie |
| Discrete Input | Lecture de bits d'entrée |

InduFlow utilise ces registres pour effectuer
des opérations de lecture.

#### Adresse du registre

L'adresse du registre doit correspondre
à la donnée industrielle à acquérir.

Il est nécessaire de vérifier la documentation
de l'automate, notamment les conventions
d'adressage Modbus.

### 7.3. Fréquence d'acquisition

La fréquence d'acquisition est exprimée
en secondes.

Elle définit l'intervalle souhaité
entre deux acquisitions successives.

| Fréquence | Comportement souhaité |
|---|---|
| 1 seconde | Une acquisition par seconde |
| 5 secondes | Une acquisition toutes les 5 secondes |
| 10 secondes | Une acquisition toutes les 10 secondes |
| 60 secondes | Une acquisition par minute |

Une fréquence faible permet une surveillance
plus détaillée, mais augmente le nombre
de requêtes Modbus et de mesures enregistrées.

La fréquence doit être adaptée à la dynamique
de la grandeur physique surveillée.

### 7.4. Facteur d'échelle

Certaines valeurs industrielles sont transmises
sous forme d'entiers nécessitant une conversion.

Le facteur d'échelle permet d'obtenir
la valeur physique correspondante.

La formule présentée dans l'interface est :

```text
Valeur physique = Valeur brute × Facteur d'échelle
```

Exemple pour une mesure de température :

```text
Valeur brute      = 1976
Facteur d'échelle = 0.01

Valeur physique   = 19.76 °C
```

Exemples de facteurs :

| Valeur brute | Facteur | Valeur physique |
|---:|---:|---:|
| 25 | 1 | 25 |
| 250 | 0.1 | 25 |
| 2500 | 0.01 | 25 |
| 25000 | 0.001 | 25 |

Si aucune conversion n'est nécessaire,
utiliser un facteur d'échelle égal à 1.

Le paramètre de décalage n'est plus directement
configurable dans l'interface actuelle.

### 7.5. Modifier une variable

Pour modifier une variable existante :

1. Identifier la variable dans le tableau.
2. Cliquer sur le bouton de modification.
3. Modifier les paramètres souhaités.
4. Enregistrer la nouvelle configuration.

Les modifications sont prises en compte
automatiquement par le service d'acquisition.

Il n'est pas nécessaire de redémarrer le serveur.

Une modification du facteur d'échelle
s'applique uniquement aux acquisitions futures.

Les mesures historiques ne sont pas recalculées.

Il est recommandé de modifier l'unité
ou la signification d'une variable avec précaution,
car les anciennes mesures restent associées
à cette même variable.

### 7.6. Désactiver une variable

Pour interrompre temporairement une acquisition :

1. Sélectionner la variable à modifier.
2. Désactiver son interrupteur d'activation.
3. Enregistrer la configuration.

Les nouvelles acquisitions sont interrompues
après la prise en compte de la modification.

Les mesures précédemment enregistrées
restent disponibles dans l'historique.

### 7.7. Réactiver une variable

Pour reprendre une acquisition désactivée :

1. Modifier la variable concernée.
2. Activer son interrupteur.
3. Enregistrer la configuration.

Le service recrée automatiquement
la tâche d'acquisition.

### 7.8. Supprimer une variable

La suppression est possible uniquement
si la variable ne possède aucune mesure enregistrée.

Pour supprimer une variable :

1. Identifier la variable dans le tableau.
2. Cliquer sur le bouton de suppression.
3. Confirmer l'opération.

Si des mesures historiques sont associées
à cette variable, la suppression est refusée.

Dans ce cas, utiliser la désactivation
afin de préserver les données existantes.

## 8. Historique des mesures

La page Historique permet de consulter
et d'analyser les mesures précédemment enregistrées.

Les données historiques restent accessibles
même lorsque les automates sont indisponibles.

### 8.1. Rechercher des mesures

Pour consulter les données enregistrées :

1. Accéder au module Historique.
2. Sélectionner une variable.
3. Définir la date et l'heure de début.
4. Définir la date et l'heure de fin.
5. Lancer la recherche.

La date de fin doit être postérieure
à la date de début.

Les variables inactives peuvent également
être sélectionnées.

### 8.2. Indicateurs statistiques

Après une recherche, quatre indicateurs
présentent les statistiques de la période.

| Indicateur | Description |
|---|---|
| Nombre de mesures | Quantité totale de mesures enregistrées |
| Minimum | Plus petite valeur de la période |
| Moyenne | Moyenne arithmétique des valeurs |
| Maximum | Plus grande valeur de la période |

Ces statistiques concernent l'ensemble
de la période sélectionnée.

Elles ne sont pas limitées aux mesures
affichées sur la page actuelle du tableau.

### 8.3. Graphique historique

Le graphique permet de visualiser l'évolution
de la grandeur physique pendant la période
sélectionnée.

Il facilite notamment :

- L'observation des variations.
- L'identification des valeurs extrêmes.
- L'analyse des tendances.
- La comparaison des différentes phases
  de fonctionnement.

Le survol du graphique permet de consulter
les informations associées aux points affichés.

Lorsque la période contient plus de 2000 mesures,
les données du graphique sont regroupées
par intervalles temporels.

Cette agrégation permet de préserver
la lisibilité et les performances de l'interface.

Un indicateur informe l'utilisateur
lorsque le graphique présente des données agrégées.

Les mesures originales restent disponibles
dans le tableau et dans l'export CSV.

### 8.4. Tableau des mesures

Le tableau présente les mesures horodatées
correspondant à la recherche.

Les mesures les plus récentes sont affichées
en premier.

La pagination permet de parcourir les résultats
sans afficher simultanément toutes les données.

Utiliser les boutons de navigation pour accéder
aux pages précédentes ou suivantes.

### 8.5. Absence de résultats

Si aucune mesure n'est disponible,
vérifier :

- La variable sélectionnée.
- La période de recherche.
- L'existence d'acquisitions pendant cette période.
- L'état historique de communication avec l'automate.

Une période sans mesure ne signifie pas
nécessairement que la variable a été supprimée.

## 9. Export CSV

### 9.1. Télécharger les données

Pour exporter des mesures :

1. Accéder au module Historique.
2. Sélectionner une variable.
3. Définir la période souhaitée.
4. Effectuer une recherche.
5. Cliquer sur le bouton d'export CSV.

Le navigateur télécharge automatiquement
le fichier généré par le backend.

L'export concerne l'ensemble des mesures
de la période sélectionnée et non uniquement
la page actuellement affichée.

### 9.2. Contenu du fichier

Le fichier CSV contient quatre colonnes :

| Colonne | Description |
|---|---|
| Variable | Nom de la variable |
| Horodatage | Date et heure de la mesure |
| Valeur | Valeur physique enregistrée |
| Unité | Unité de mesure |

Exemple :

```csv
Variable,Horodatage,Valeur,Unité
"Température","2026-12-11 09:36:14.641",19.76,"°C"
"Température","2026-12-11 09:36:19.641",19.78,"°C"
```

Le fichier conserve la précision des valeurs
enregistrées dans la base de données.

Les dates comprennent les millisecondes.

### 9.3. Exploitation dans Microsoft Excel

Le fichier CSV peut être ouvert ou importé
dans Microsoft Excel.

Si les données apparaissent dans une seule colonne :

1. Ouvrir Excel.
2. Accéder à l'onglet Données.
3. Sélectionner l'importation depuis un fichier Texte/CSV.
4. Choisir le fichier téléchargé.
5. Sélectionner la virgule comme séparateur.
6. Vérifier l'encodage UTF-8.
7. Importer les données.

Selon les paramètres régionaux, il peut être
nécessaire de préciser que le séparateur
décimal est le point.

### 9.4. Affichage des horodatages

Excel peut appliquer automatiquement
un format de date simplifié.

Pour afficher la date complète avec
les millisecondes :

1. Sélectionner la colonne Horodatage.
2. Ouvrir le menu Format de cellule.
3. Sélectionner le format personnalisé.
4. Saisir un format adapté.

Exemple pour une version anglaise d'Excel :

```text
dd/mm/yyyy hh:mm:ss.000
```

Exemple pour une version française d'Excel :

```text
jj/mm/aaaa hh:mm:ss,000
```

Le format exact dépend de la langue
et des paramètres régionaux du logiciel.

### 9.5. Limite d'export

Un fichier CSV peut contenir jusqu'à
100 000 mesures.

Si cette limite est dépassée,
un message d'erreur est affiché.

Il est alors nécessaire de sélectionner
une période plus courte ou de répartir
l'export en plusieurs périodes.

## 10. Administration des utilisateurs

Le module Administration est exclusivement
réservé aux administrateurs.

Il permet de gérer les comptes
et les autorisations d'accès à InduFlow.

### 10.1. Indicateurs d'administration

La partie supérieure du module présente
une synthèse des comptes utilisateurs.

| Indicateur | Description |
|---|---|
| Utilisateurs | Nombre total de comptes |
| Administrateurs | Nombre de comptes administrateurs |
| Comptes actifs | Nombre de comptes activés |
| Comptes inactifs | Nombre de comptes désactivés |

### 10.2. Créer un utilisateur

Pour créer un nouveau compte :

1. Accéder au module Administration.
2. Renseigner le nom d'utilisateur.
3. Renseigner un mot de passe.
4. Sélectionner le rôle.
5. Activer le compte si nécessaire.
6. Enregistrer le compte.

Le nouvel utilisateur apparaît dans
le tableau des comptes.

### 10.3. Règles de création

Le nom d'utilisateur doit :

- Contenir entre 3 et 50 caractères.
- Être unique.
- Utiliser des lettres, des chiffres, des points,
  des tirets ou des caractères de soulignement.

Le mot de passe doit :

- Contenir au moins 8 caractères.
- Ne pas dépasser 72 octets UTF-8.
- Ne pas être constitué uniquement d'espaces.

Il est recommandé d'utiliser un mot de passe
long, unique et difficile à deviner.

### 10.4. Rôles utilisateurs

Deux rôles sont disponibles :

| Rôle | Autorisations |
|---|---|
| Administrateur | Consultation, configuration et administration |
| Utilisateur | Consultation des données et export CSV |

Le rôle doit être sélectionné selon
les responsabilités de la personne concernée.

### 10.5. Rechercher un utilisateur

Le tableau des comptes dispose de fonctionnalités
de recherche et de filtrage.

Il est possible de rechercher un compte
par son nom d'utilisateur et de filtrer
les résultats selon le rôle ou l'état du compte.

Ces fonctionnalités facilitent la gestion
d'un nombre important d'utilisateurs.

### 10.6. Modifier un utilisateur

Pour modifier un compte :

1. Identifier l'utilisateur dans le tableau.
2. Cliquer sur le bouton de modification.
3. Modifier son nom, son rôle ou son état.
4. Enregistrer les modifications.

Une modification du rôle ou de l'état
d'activation invalide les sessions existantes
du compte concerné.

### 10.7. Désactiver un compte

La désactivation permet d'interdire
temporairement l'accès à l'application
sans supprimer le compte.

Pour désactiver un utilisateur :

1. Modifier le compte concerné.
2. Désactiver l'interrupteur « Compte actif ».
3. Enregistrer les modifications.

Les sessions existantes deviennent invalides.

L'utilisateur ne peut plus accéder
à l'application tant que son compte
n'est pas réactivé.

### 10.8. Réactiver un compte

Pour rétablir l'accès d'un utilisateur :

1. Modifier le compte concerné.
2. Activer l'interrupteur « Compte actif ».
3. Enregistrer les modifications.

L'utilisateur peut ensuite se reconnecter
avec ses identifiants.

### 10.9. Réinitialiser un mot de passe

Pour modifier le mot de passe d'un utilisateur :

1. Identifier le compte concerné.
2. Cliquer sur l'action de réinitialisation
   du mot de passe.
3. Renseigner le nouveau mot de passe.
4. Valider l'opération.

L'ancien mot de passe devient inutilisable.

Les sessions existantes sont invalidées.

L'utilisateur doit se reconnecter
avec son nouveau mot de passe.

### 10.10. Supprimer un utilisateur

Pour supprimer un compte :

1. Identifier l'utilisateur dans le tableau.
2. Cliquer sur le bouton de suppression.
3. Confirmer l'opération.

Le compte supprimé ne peut plus accéder
à l'application.

La suppression d'un utilisateur n'entraîne
pas la suppression des mesures industrielles.

### 10.11. Restrictions administratives

Afin de garantir la continuité
de l'administration, certaines opérations
sont interdites :

- Supprimer son propre compte.
- Désactiver son propre compte.
- Retirer son propre rôle administrateur.
- Supprimer ou désactiver le dernier
  administrateur actif.
- Créer plusieurs comptes avec le même
  nom d'utilisateur.

Un message informe l'administrateur
lorsqu'une opération est refusée.

## 11. Droits d'accès

Les fonctionnalités disponibles dépendent
du rôle associé au compte utilisateur.

| Fonctionnalité | Administrateur | Utilisateur |
|---|:---:|:---:|
| Accéder à la supervision | Oui | Oui |
| Consulter les communications | Oui | Oui |
| Consulter les variables | Oui | Oui |
| Ajouter une variable | Oui | Non |
| Modifier une variable | Oui | Non |
| Activer ou désactiver une variable | Oui | Non |
| Supprimer une variable | Oui | Non |
| Consulter l'historique | Oui | Oui |
| Exporter les mesures | Oui | Oui |
| Consulter les comptes utilisateurs | Oui | Non |
| Créer un utilisateur | Oui | Non |
| Modifier un utilisateur | Oui | Non |
| Réinitialiser un mot de passe | Oui | Non |
| Supprimer un utilisateur | Oui | Non |

Les autorisations sont contrôlées
par le backend.

Une fonctionnalité interdite ne peut pas
être utilisée en accédant directement
à une route de l'API.

## 12. Résolution des problèmes

### 12.1. Problèmes courants

| Problème | Vérification recommandée |
|---|---|
| Application inaccessible | Vérifier le démarrage des conteneurs Docker |
| Accès distant impossible | Vérifier l'adresse IP du serveur et le pare-feu |
| Connexion refusée | Vérifier les identifiants et l'état du compte |
| Trop de tentatives de connexion | Attendre la fin de la limitation temporaire |
| Erreur Modbus | Vérifier le réseau et les paramètres de l'automate |
| Acquisition suspendue | Vérifier l'automate et attendre la prochaine tentative |
| Absence de nouvelles mesures | Vérifier l'activation et l'état de communication |
| Valeur physique incorrecte | Vérifier le registre et le facteur d'échelle |
| Erreur de stockage | Vérifier le fonctionnement de MariaDB |
| Historique vide | Vérifier la variable et la période sélectionnées |
| Export refusé | Réduire la période sélectionnée |
| CSV mal affiché dans Excel | Vérifier les séparateurs et le format des dates |
| Ancienne interface affichée | Vider le cache du navigateur |
| Session expirée ou invalidée | Se reconnecter |

### 12.2. Vérification des services Docker

Depuis le poste hébergeant l'application,
ouvrir un terminal dans le répertoire du projet.

Exécuter :

```bash
docker compose ps
```

Vérifier que les services frontend,
backend et MariaDB sont démarrés.

Pour consulter les journaux du backend :

```bash
docker compose logs -f backend
```

Pour consulter les journaux de MariaDB :

```bash
docker compose logs -f mariadb
```

### 12.3. Vérification de la communication industrielle

En cas d'erreur Modbus, vérifier :

1. Que l'automate est sous tension.
2. Que le serveur est connecté au réseau industriel.
3. Que l'adresse IP de l'automate est correcte.
4. Que le port Modbus TCP est accessible.
5. Que le Unit ID correspond à l'équipement.
6. Que le type et l'adresse du registre sont corrects.
7. Que la variable est activée.

Depuis Windows, il est possible de vérifier
l'accessibilité de l'automate avec PowerShell.

Exemple :

```powershell
ping 172.16.1.24
```

Pour vérifier le port Modbus TCP :

```powershell
Test-NetConnection -ComputerName 172.16.1.24 -Port 502
```

Le résultat suivant indique que le port TCP
est accessible depuis le poste testé :

```text
TcpTestSucceeded : True
```

Ce résultat ne garantit pas que le Unit ID
ou l'adresse du registre sont corrects.

### 12.4. Actualisation de l'interface

Après une mise à jour de l'application,
le navigateur peut conserver d'anciens fichiers
CSS ou JavaScript dans son cache.

Effectuer une actualisation forcée :

```text
Ctrl + F5
```

Si le problème persiste, vider le cache
du navigateur.

L'administrateur du serveur peut également
reconstruire le conteneur frontend :

```bash
docker compose build --no-cache frontend
docker compose up -d --no-deps --force-recreate frontend
```

Cette opération ne supprime pas
les mesures enregistrées dans MariaDB.

## 13. Bonnes pratiques d'utilisation

Pour garantir une utilisation cohérente
de l'application :

- Vérifier les paramètres Modbus avant
  d'activer une nouvelle variable.
- Choisir une fréquence adaptée à la grandeur
  physique surveillée.
- Vérifier les unités et les facteurs d'échelle.
- Consulter régulièrement les diagnostics
  de communication.
- Vérifier l'horodatage avant d'interpréter
  une valeur affichée.
- Désactiver les variables inutilisées.
- Préserver les données historiques.
- Utiliser des comptes individuels.
- Attribuer le rôle administrateur uniquement
  aux personnes autorisées.
- Utiliser des mots de passe suffisamment robustes.
- Effectuer régulièrement des sauvegardes
  de la base de données.

La version actuelle d'InduFlow est destinée
à un réseau local de confiance.

Elle ne doit pas être directement exposée
sur Internet sans sécurisation supplémentaire.

## 14. Déconnexion

Pour quitter l'application, utiliser
le bouton de déconnexion situé
dans la barre supérieure.

La session est fermée et l'utilisateur
est redirigé vers la page de connexion.

Il est recommandé de se déconnecter
après utilisation, notamment sur
un poste partagé.

La déconnexion n'interrompt pas
les acquisitions industrielles.

Les mesures continuent d'être enregistrées
tant que les services sont démarrés
et que les communications sont opérationnelles.

## 15. Documentation complémentaire

Pour obtenir davantage d'informations,
consulter les documents suivants :

- [Présentation et installation](../README.md)
- [Architecture technique](architecture.md)
- [Documentation de l'API REST](api.md)
- [Base de données](database.md)
- [Tests et validation](tests.md)

---

**InduFlow — Version 1.0**

**UniLaSalle Amiens — PAUC — 2026/2027**
