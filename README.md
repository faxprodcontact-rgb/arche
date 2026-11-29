# L'Arche

Le carnet de bord d'un bébé, pour ses parents et sa famille : biberons, tétées, réserve de lait, sommeil, couches, repas, santé, croissance, premières fois et dents. Sur le thème de l'arche de Noé, avec un verset du jour.

## Installer l'appli sur un téléphone

- **iPhone** : ouvrir l'adresse de l'appli dans Safari, toucher le bouton Partager, puis « Sur l'écran d'accueil ».
- **Android** : ouvrir l'adresse dans Chrome, menu ⋮, puis « Installer l'application ».

Au premier lancement, on saisit le prénom du bébé, sa date de naissance et les prénoms des parents. Ces informations restent dans le téléphone : rien de personnel n'est stocké dans ce dépôt.

## Les données

Pour l'instant, chaque téléphone garde ses propres notes. Réglages → Sauvegarde permet de s'envoyer une copie (WhatsApp, e-mail…) et de la récupérer sans rien effacer. Le partage entre téléphones viendra avec une base de données en ligne.

## Technique

- HTML, CSS et JavaScript en modules, sans étape de construction : GitHub Pages sert les fichiers tels quels.
- Affichage avec [Preact](https://preactjs.com) et [htm](https://github.com/developit/htm) (licence MIT), copiés dans `vendor/`.
- Polices Fraunces et Nunito (licence SIL Open Font License), copiées dans `vendor/fonts/`.
- Versets tirés de la Bible Crampon (1923), domaine public, recopiés depuis Wikisource.
- Tests : `npm test` (Node 20 ou plus récent).
- Après l'ajout ou le retrait d'un fichier, `node dev/maj-sw.mjs` met à jour la liste des fichiers gardés hors ligne.
