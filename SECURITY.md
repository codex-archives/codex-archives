# Sécurité

## Signaler une faille

N’ouvre pas d’issue publique. Utilise l’onglet **Security** du dépôt, puis **Report a vulnerability** : le message reste privé. Décris ce que tu as fait, ce qui s’est passé et la version du programme.

Seule la dernière version reçoit des corrections.

## Comment le programme se protège

- L’interface tourne dans le bac à sable de Chromium, sans accès direct aux fichiers ni à Node.js. Les règles du processus principal sont réunies dans `app/garde.js`.
- La fenêtre n’affiche que la page du programme. Les liens s’ouvrent dans ton navigateur, en http ou https seulement.
- Les documents importés (Word, EPUB, HTML, Markdown) sont nettoyés par `app/js/propre.js` : pas de script, pas d’image chargée depuis Internet, pas de mise en page qui recouvre le programme.
- Tout ce que le programme relit sur le disque (notes, tableaux, réglages) est contrôlé par `app/js/valide.js`. Un fichier abîmé ou trafiqué est ignoré sans être effacé et sans bloquer les autres.
- Il refuse de démarrer avec une option de lancement qui l’ouvrirait au débogage à distance ou couperait ses protections.
- Les traductions de l’interface ne peuvent contenir que du texte : `outils/langues/traduire.mjs` refuse les balises, le code et les caractères invisibles.
- Les actualités sont lues en https, jamais vers une adresse du réseau local.
- À chaque lancement, il compare ses fichiers avec les empreintes enregistrées à la fabrication et regarde si son moteur Electron est à jour (`app/controle.js`). Cela repère un fichier abîmé ou manquant. Cela n’arrête pas quelqu’un qui modifierait exprès le programme et sa liste d’empreintes.
- Les mises à jour s’installent toutes seules (`app/maj.js`), sauf si tu décoches l’option. Le programme n’accepte que des fichiers dont l’empreinte figure dans une liste signée (Ed25519) ; la clé de signature n’est ni dans ce dépôt ni sur GitHub. Si la pose échoue, l’ancienne version est remise.

## Limites connues

- Le fichier `.exe` n’est pas signé. Compare son empreinte SHA-256 avec celle de la page de téléchargement.
- Tes notes et tes documents sont enregistrés sans chiffrement dans `%APPDATA%\Codex Archives`. Toute personne ou tout programme qui a accès à ta session Windows peut les lire.
- Une image collée dans une note depuis un site web peut rester hébergée sur ce site : il voit alors une connexion quand tu ouvres la note.
- Un programme malveillant déjà présent sur ton PC peut modifier les fichiers de Codex Archives, comme ceux de tout logiciel non installé par Windows. Aucune des protections ci-dessus n’arrête ça.
