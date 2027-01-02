# Codex Archives

*[Version française](README.fr.md)*

A library of ancient texts for Windows, free and usable offline: the Greek New Testament, its manuscripts and variants, Greek and Latin authors, the councils and the Church Fathers. The interface is available in English and French.

![Home](captures/home-en.png)

## Install

1. Open the [Releases](../../releases/latest) page and download `Codex-Archives-1.0.8-windows.zip` (about 1 GB).
2. Extract the whole folder. You need about 3 GB of free space, zip included.
3. Run `CodexArchives.exe`.

**Windows will probably show “Windows protected your PC”.** That is because the program has no paid signature. Click “More info”, then “Run anyway”. You can first compare the file’s SHA-256 hash with the one on the download page:

```powershell
Get-FileHash .\Codex-Archives-1.0.8-windows.zip
```

On first launch, the Bailly dictionary is prepared on your PC for a few seconds. This only happens once.

The program opens in French on a French Windows and in English everywhere else. To change it, click the flag at the top right.

## What’s inside

- **New Testament**: seven Greek editions and the Vulgate, ten French and English translations, word-for-word interlinear, variants, 130 ancient manuscripts.
- **Library**: more than 530 authors, 2,443 works, 39 million words in Greek and Latin, searchable by form and by lemma. About 1,280 works have an English translation and 1,020 a French one, sometimes incomplete.
- **Dictionaries**: LSJ (Greek-English), Lewis & Short (Latin-English), Bailly 2020 (Greek-French).
- **Fathers and councils**: 1,109 works by the Fathers, their verse-by-verse comments, the first seven ecumenical councils.
- **Mushaf**: a separate world for the Quran, opened from the home page. All 114 surahs in Arabic (text from [Tanzil](https://tanzil.net)), with an English or French translation alongside and search. For surah 1: word for word, readings, commentary and hadiths. Also early folios and 13 diagrams on the schools of thought.
- **To explore**: map, timeline, formation of the New Testament, personal notes and boards.

**An interactive map of the ancient world.** Where the authors came from, where the councils met and where the manuscripts are kept today.

![Map of the ancient world](captures/map-en.png)

**130 New Testament manuscripts, transcribed.** Here Papyrus 46, one of the oldest copies of Paul’s letters. Letters lost in the gaps are shown in grey.

![Papyrus 46](captures/manuscript-en.png)

**Word-for-word interlinear.** The meaning and the form under each word.

![Interlinear](captures/interlinear-en.png)

**Eleven themes, each in light and dark.** Seven have their own ancient decor. Here are six of them.

![Six themes](captures/themes-en.png)

**Mushaf, the Quran in its own world.** Seven animated themes of its own, from Hijaz to Indonesia.

![Mushaf](captures/mushaf-en.png)

## Known limits

- Mushaf is a first step: the word-for-word, readings, commentary and hadiths cover surah 1 only, and its Arabic authors are only listed. Both translations (1861 and 1869) number the verses differently; they were matched to the Arabic by computation, then partly checked. The word-for-word, notes and diagrams have not been reviewed by a specialist in Arabic; the commentary and hadiths are machine translations.

- Many translations come from old scanned books, read by a machine and then matched to the original text automatically. Reading errors, missing passages and misalignments remain. Nobody has proofread everything: for serious work, check a printed edition.
- Some translations are in the public domain in the United States but may not be in your country. See [LICENCES.en.txt](LICENCES.en.txt).
- The English interface is a machine translation that has not been reviewed by a specialist. Some French and English translations of texts are also machine translations, not reviewed by a specialist; they are marked in the program.
- Not every work has an English translation. The Bailly dictionary is in French.
- The short meaning shown under each word is the first sense in the dictionary. It is not always the sense of the passage.

Found a mistake in a text, a reference or a license? Open an [issue](../../issues).

## Internet connection

The program works offline. It only connects to look for a new version at each launch and download it (GitHub) and to check whether its engine is up to date (registry.npmjs.org); to download the spell-checker dictionary (Google server, once); and for pages you open yourself: news, Wikipedia summaries, manuscript photos, museum images of Quran folios.

## Security

Documents you import are cleaned before being displayed, and the program only installs its own signed updates. Details, limits and how to report a vulnerability are in [SECURITY.md](SECURITY.md) (in French).

## Licenses

The **code** is under [GPL-3.0-or-later](LICENSE). Each **data** source keeps its own license, listed in [LICENCES.en.txt](LICENCES.en.txt) and on the program’s “Sources and licenses” page. Some of them forbid commercial use (LASLA, PROIEL, Fourth Century Christianity, Bailly 2020), so the complete program cannot be sold.

Bailly 2020 is shipped as its original file, unmodified. © Gérard Gréco, André Charbonnet, Mark De Wilde, Bernard Maréchal, CC BY-NC-ND 4.0.
