# Guide utilisateur

## 1. Connexion

Accéder à l'application depuis un navigateur :

http://localhost:8080

Renseigner le nom d'utilisateur et le mot de passe,
puis cliquer sur le bouton de connexion.

## 2. Navigation

L'application comporte quatre modules principaux :

- Supervision
- Configuration
- Historique
- Administration

Le module Administration est réservé aux administrateurs.

## 3. Supervision

La page Supervision permet de consulter :

- Le nombre de variables configurées.
- Le nombre d'automates configurés.
- Le nombre de mesures enregistrées.
- Les erreurs de communication.
- Les valeurs instantanées des variables.
- Les graphiques des 50 dernières mesures.
- Les statistiques minimales, moyennes et maximales.
- L'état des communications Modbus.

Les données sont actualisées automatiquement.

En cas de perte de communication, les dernières mesures
enregistrées restent disponibles.

## 4. Configuration

### Ajouter une variable

Depuis la page Configuration, renseigner les paramètres suivants :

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
| Décalage | 0 |

Activer la variable et enregistrer la configuration.

L'acquisition démarre automatiquement si l'automate
est accessible et les paramètres sont corrects.

### Modifier une variable

Sélectionner la variable concernée dans le tableau,
modifier ses paramètres et enregistrer.

Les modifications sont prises en compte sans redémarrage
du serveur.

### Désactiver une variable

Désactiver la variable pour interrompre son acquisition
tout en conservant ses données historiques.

### Supprimer une variable

La suppression est possible uniquement si la variable
ne possède aucune mesure enregistrée.

## 5. Historique

Pour consulter les données enregistrées :

1. Accéder à la page Historique.
2. Sélectionner une variable.
3. Définir les dates de début et de fin.
4. Lancer la recherche.

Les résultats comprennent :

- Un graphique historique.
- Le nombre de mesures.
- Les valeurs minimales, moyennes et maximales.
- Un tableau paginé des mesures horodatées.

### Export CSV

Après avoir effectué une recherche, utiliser le bouton
d'export CSV pour télécharger les données de la période.

Le fichier peut être exploité avec Microsoft Excel
ou un autre logiciel de traitement de données.

## 6. Administration

Ce module permet aux administrateurs de :

- Créer un utilisateur.
- Modifier son nom et son rôle.
- Activer ou désactiver son compte.
- Réinitialiser son mot de passe.
- Supprimer son compte.

Une modification du mot de passe, du rôle ou de l'état
du compte invalide les sessions existantes.

## 7. Droits d'accès

| Fonctionnalité | Administrateur | Utilisateur |
|---|---|---|
| Supervision | Oui | Oui |
| Consultation des variables | Oui | Oui |
| Configuration des variables | Oui | Non |
| Historique | Oui | Oui |
| Export CSV | Oui | Oui |
| Administration | Oui | Non |

## 8. Résolution des problèmes

| Problème | Vérification |
|---|---|
| Application inaccessible | Vérifier les conteneurs Docker |
| Connexion refusée | Vérifier les identifiants et l'état du compte |
| Erreur Modbus | Vérifier le réseau et les paramètres de l'automate |
| Absence de nouvelles mesures | Vérifier que la variable est active |
| Historique vide | Vérifier la variable et la période sélectionnées |
| Session expirée | Se reconnecter |

## 9. Déconnexion

Utiliser le bouton de déconnexion pour fermer la session
et revenir à la page de connexion.