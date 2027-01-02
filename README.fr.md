# Codex Archives

*[English version](README.md)*

Une bibliothèque de textes antiques pour Windows, gratuite et utilisable hors connexion : le Nouveau Testament grec, ses manuscrits et ses variantes, les auteurs grecs et latins, les conciles et les Pères de l’Église.

![Accueil](captures/accueil.png)

## Installer

1. Ouvre la page [Releases](../../releases/latest) et télécharge `Codex-Archives-1.0.8-windows.zip` (environ 1 Go).
2. Décompresse tout le dossier. Il faut environ 3 Go libres, zip compris.
3. Lance `CodexArchives.exe`.

**Windows affichera sans doute « Windows a protégé votre ordinateur ».** Le programme n’a pas de signature payante, c’est pour ça. Clique sur « Informations complémentaires », puis « Exécuter quand même ». Tu peux d’abord comparer l’empreinte SHA-256 du fichier avec celle de la page de téléchargement :

```powershell
Get-FileHash .\Codex-Archives-1.0.8-windows.zip
```

Au premier lancement, le dictionnaire Bailly se prépare sur ton PC pendant quelques secondes. Ça n’arrive qu’une fois.

## Ce qu’il y a dedans

- **Nouveau Testament** : sept éditions grecques et la Vulgate, dix traductions françaises et anglaises, interlinéaire mot à mot, variantes, 130 manuscrits anciens.
- **Bibliothèque** : plus de 530 auteurs, 2 443 œuvres, 39 millions de mots en grec et en latin, avec recherche par forme et par lemme. Environ 1 280 œuvres ont une traduction anglaise et 1 020 une traduction française, parfois incomplète.
- **Dictionnaires** : Bailly 2020 (grec-français), LSJ (grec-anglais), Lewis & Short (latin-anglais).
- **Pères et conciles** : 1 109 œuvres des Pères, leurs commentaires verset par verset, les sept premiers conciles œcuméniques.
- **Mushaf** : un monde à part pour le Coran, qui s’ouvre depuis l’accueil. Les 114 sourates en arabe (texte de [Tanzil](https://tanzil.net)), avec une traduction française ou anglaise en face et la recherche. Pour la sourate 1 : mot à mot, lectures, commentaire et hadiths. Aussi des feuillets anciens et 13 schémas sur les écoles de pensée.
- **Deux langues** : l’interface est en français et en anglais. Le drapeau en haut à droite permet de changer.
- **Pour explorer** : carte, frise chronologique, formation du Nouveau Testament, notes et tableaux personnels.

**Une carte interactive du monde antique.** D’où viennent les auteurs, où se sont tenus les conciles, où sont gardés les manuscrits.

![Carte du monde antique](captures/carte.png)

**130 manuscrits du Nouveau Testament, transcrits.** Ici le papyrus 46, l’une des plus anciennes copies des lettres de Paul. Les lettres perdues dans les trous sont en gris.

![Papyrus 46](captures/manuscrit.png)

**Le lexique et l’interlinéaire mot à mot.**

![Lexique](captures/lexique.png)
![Interlinéaire](captures/interlineaire.png)

**Onze thèmes, chacun en clair et en sombre.** Sept ont leur propre décor antique. En voici six.

![Six thèmes](captures/themes.png)

**Mushaf, le Coran dans son propre monde.** Il a sept thèmes animés à lui, du Hijaz à l’Indonésie.

![Mushaf](captures/mushaf.png)

## Limites à connaître

- Mushaf est un premier pas : le mot à mot, les lectures, le commentaire et les hadiths ne couvrent que la sourate 1, et les auteurs arabes sont juste cités. Les deux traductions (1861 et 1869) comptent les versets autrement ; elles ont été remises en face de l’arabe par calcul, puis vérifiées en partie. Le mot à mot, les fiches et les schémas n’ont pas été relus par un arabisant ; le commentaire et les hadiths sont des traductions automatiques.

- Beaucoup de traductions viennent de livres anciens numérisés, lus par une machine puis mis en face du texte automatiquement. Il reste des fautes de lecture, des passages manquants et des décalages. Personne n’a tout relu : pour un travail sérieux, vérifie dans une édition imprimée.
- Certaines traductions sont dans le domaine public aux États-Unis, mais peut-être pas dans ton pays. Voir [LICENCES.txt](LICENCES.txt).
- Certaines traductions, françaises et anglaises, sont des traductions automatiques qui n’ont pas été relues par un spécialiste. Elles sont signalées dans le programme.
- Les commentaires et les écrits des Pères sont en anglais.
- L’interface anglaise est une traduction automatique, non relue par un spécialiste.
- Le sens court affiché sous chaque mot est le premier sens du dictionnaire. Ce n’est pas toujours celui du passage.

Une erreur dans un texte, une référence ou une licence ? Ouvre une [issue](../../issues).

## Connexion internet

Le programme marche sans connexion. Il se connecte seulement pour chercher à chaque lancement une nouvelle version et la télécharger (GitHub) et si son moteur est à jour (registry.npmjs.org), pour télécharger le dictionnaire du correcteur orthographique (serveur de Google, une seule fois), et pour les pages que tu ouvres toi-même : actualités, résumés Wikipédia, photos de manuscrits, images de feuillets du Coran venues des musées.

## Sécurité

Les documents que tu importes sont nettoyés avant d’être affichés, et le programme n’installe que ses propres mises à jour, signées. À chaque lancement, il vérifie que ses fichiers sont intacts ; le résultat s’affiche dans les paramètres. Le détail, les limites et la façon de signaler une faille sont dans [SECURITY.md](SECURITY.md).

## Licences

Le **code** est sous [GPL-3.0-or-later](LICENSE) : tu peux le reprendre et le modifier, à condition que ta version reste libre elle aussi.

Les **données** gardent chacune leur licence. Le détail est dans [LICENCES.txt](LICENCES.txt) et dans la page « Sources et licences » du programme. Certaines interdisent l’usage commercial (LASLA, PROIEL, Fourth Century Christianity, Bailly 2020). Le programme complet ne peut donc pas être vendu.

Le Bailly 2020 est fourni dans son fichier d’origine, sans modification. © Gérard Gréco, André Charbonnet, Mark De Wilde, Bernard Maréchal, CC BY-NC-ND 4.0.

## Lancer depuis le code

Il faut Node.js. Les bases de textes sont trop lourdes pour le dépôt : prends les fichiers `.sqlite` dans `resources/app/data` du zip Windows et copie-les dans `app/data`.

```bash
npm install
npm start
```

Les bibliothèques de `app/vendor` sont les fichiers officiels, copiés sans changement. Pour les mettre à jour ou vérifier qu’elles n’ont pas bougé :

```bash
npm run bibliotheques              # compare
npm run bibliotheques -- --copier  # remplace par les versions de package.json
```

## Dons

Codex Archives est gratuit et le restera. Un don ne débloque rien, il aide seulement le projet à avancer.

## Traduire l’interface

Le code est écrit en français. Les textes anglais sont dans `outils/langues/en.json` (français → anglais). Après une modification des textes, `npm run langues` refait le dossier `app/lang/en` et signale ce qui n’est pas traduit. Ne modifie pas ce dossier à la main.
