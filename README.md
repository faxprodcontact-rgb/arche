# L'Arche

Le carnet de bord d'un bébé, pour ses parents et sa famille : biberons, tétées, réserve de lait, sommeil, couches, repas, santé, croissance, premières fois et dents. Sur le thème de l'arche de Noé, avec un verset du jour.

## Installer l'appli sur un téléphone

- **iPhone** : ouvrir l'adresse de l'appli dans Safari, toucher le bouton Partager, puis « Sur l'écran d'accueil ».
- **Android** : ouvrir l'adresse dans Chrome, menu ⋮, puis « Installer l'application ».

Au premier lancement, on saisit le prénom du bébé, sa date de naissance et les prénoms des parents. Ces informations restent dans le téléphone : rien de personnel n'est stocké dans ce dépôt.

## Le carnet partagé

Les notes sont partagées entre les téléphones de la famille grâce à une base [Supabase](https://supabase.com).

- Le premier téléphone crée le carnet. Les parents donnent ensuite à chacun un **code d'accès personnel** (Réglages → La famille → un membre → Créer un code d'accès), à taper une seule fois.
- Chacun ne voit que les parties ouvertes par les parents. Ces droits sont vérifiés par la base elle-même (règles d'accès, `supabase/migrations/`).
- L'appli marche aussi sans réseau : les notes partent dès que le réseau revient.
- Réglages → Sauvegarde permet toujours de s'envoyer une copie du carnet.

## Technique

- HTML, CSS et JavaScript en modules, sans étape de construction : GitHub Pages sert les fichiers tels quels.
- Affichage avec [Preact](https://preactjs.com) et [htm](https://github.com/developit/htm) (licence MIT), copiés dans `vendor/`.
- Polices Fraunces et Nunito (licence SIL Open Font License), copiées dans `vendor/fonts/`.
- Versets tirés de la Bible Crampon (1923), domaine public, recopiés depuis Wikisource.
- Tests : `npm test` (Node 20 ou plus récent). Les règles de la base se vérifient avec `supabase/tests/regles.sql` (transaction annulée).
- Après l'ajout ou le retrait d'un fichier, `node dev/maj-sw.mjs` met à jour la liste des fichiers gardés hors ligne.
