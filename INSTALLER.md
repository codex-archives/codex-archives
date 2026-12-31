# Installer Codex Archives

*[English version](INSTALL.md)*

Cinq minutes, rien à installer. Il faut Windows 10 ou 11 et environ 3 Go libres.

## 1. Télécharger

Ouvre la [page de téléchargement](../../releases/latest) et clique sur le fichier qui finit par `-windows.zip` (environ 1 Go). Les autres fichiers servent aux mises à jour automatiques : tu n’en as pas besoin.

![Le fichier à télécharger](captures/tuto-download.png)

## 2. Décompresser

Dans ton dossier Téléchargements, fais un clic droit sur le zip, puis **Extraire tout…**, puis **Extraire**.

- Mets le dossier dans un endroit à toi, par exemple dans Documents ou sur le bureau. Pas dans `Program Files` : les mises à jour ne pourraient pas s’y installer.
- Ne lance pas le programme depuis l’intérieur du zip sans le décompresser : il ne marcherait pas.

## 3. Lancer

Dans le dossier décompressé, double-clique sur `CodexArchives.exe`.

Windows affichera sans doute une fenêtre bleue, **« Windows a protégé votre ordinateur »**. C’est parce que le programme n’a pas de signature payante. Clique sur **Informations complémentaires**, puis **Exécuter quand même**. Windows ne le demande qu’une fois.

Le programme s’ouvre. Tu peux faire un raccourci : clic droit sur `CodexArchives.exe`, puis **Envoyer vers**, puis **Bureau (créer un raccourci)**.

![Codex Archives au premier lancement](captures/tuto-launch-fr.png)

Le programme s’ouvre en français sur un Windows français, et en anglais ailleurs. Pour changer, clique sur **FR** ou **EN** en haut à droite.

## 4. C’est fini : les mises à jour se font seules

Tu n’as plus jamais besoin de revenir sur la page de téléchargement. Quand une nouvelle version sort, le programme la télécharge seul au lancement et l’installe la fois suivante où tu l’ouvres. Tes notes sont gardées.

Tu peux le voir dans **Paramètres**, à **Mises à jour**.

![Le réglage des mises à jour](captures/tuto-updates-fr.png)

## Un problème ?

- **« Des fichiers de Codex Archives sont abîmés ou manquants »** : le zip n’a pas été décompressé en entier. Supprime le dossier et décompresse-le de nouveau.
- **Rien ne se passe au double-clic** : vérifie que tu as ouvert le dossier décompressé, et pas le zip.
- Pour vérifier le téléchargement, compare l’empreinte SHA-256 affichée sur la page de téléchargement avec celle de ton fichier. Dans PowerShell, dans ton dossier Téléchargements : `Get-FileHash .\Codex-Archives-*-windows.zip`
