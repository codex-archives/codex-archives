/* Mushaf : Coran (114 sourates ; mot à mot, apparat et fiches pour la sourate 1), hadiths, manuscrits, œuvres et auteurs. Un seul fichier pour le français et l'anglais. */
(() => {
  const EN = document.documentElement.lang === 'en', L = (f, e) => EN ? e : f;
  const $$ = (s, r) => [...r.querySelectorAll(s)], esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ar = (t, c = '') => `<span class="ar ${c}" lang="ar" dir="rtl">${esc(t)}</span>`;
  const note = t => `<p class="pack-note">${icon('info', 16)} <span>${t}</span></p>`;

  // ---------------------------------------------------------------- texte : lecture de Hafs d'après Asim. Mot : arabe, prononciation, français, anglais, racine, forme
  const V = [
    [['بِسْمِ', 'bi-smi', 'au nom', 'in the name', 'سمو', 'bi- (par) + nom, génitif', 'bi- (by) + noun, genitive'], ['اللَّهِ', 'llāhi', 'de Dieu', 'of God', 'أله', 'nom propre, génitif', 'proper name, genitive'], ['الرَّحْمَٰنِ', 'r-raḥmāni', 'le Tout-clément', 'the Compassionate', 'رحم', 'adjectif intensif, génitif', 'intensive adjective, genitive'], ['الرَّحِيمِ', 'r-raḥīmi', 'le Miséricordieux', 'the Merciful', 'رحم', 'adjectif, génitif', 'adjective, genitive']],
    [['الْحَمْدُ', 'al-ḥamdu', 'la louange', 'praise', 'حمد', 'nom, nominatif', 'noun, nominative'], ['لِلَّهِ', 'li-llāhi', 'est à Dieu', 'belongs to God', 'أله', 'li- (à) + nom propre, génitif', 'li- (to) + proper name, genitive'], ['رَبِّ', 'rabbi', 'Seigneur', 'Lord', 'ربب', 'nom, génitif', 'noun, genitive'], ['الْعَالَمِينَ', 'l-‘ālamīna', 'des mondes', 'of the worlds', 'علم', 'nom, pluriel, génitif', 'noun, plural, genitive']],
    [['الرَّحْمَٰنِ', 'ar-raḥmāni', 'le Tout-clément', 'the Compassionate', 'رحم', 'adjectif intensif, génitif', 'intensive adjective, genitive'], ['الرَّحِيمِ', 'r-raḥīmi', 'le Miséricordieux', 'the Merciful', 'رحم', 'adjectif, génitif', 'adjective, genitive']],
    [['مَالِكِ', 'māliki', 'maître', 'master', 'ملك', 'participe actif, génitif', 'active participle, genitive'], ['يَوْمِ', 'yawmi', 'du jour', 'of the day', 'يوم', 'nom, génitif', 'noun, genitive'], ['الدِّينِ', 'd-dīni', 'de la rétribution', 'of recompense', 'دين', 'nom, génitif', 'noun, genitive']],
    [['إِيَّاكَ', 'iyyāka', 'c’est toi que', 'You alone', '', 'pronom objet, 2e personne', 'object pronoun, 2nd person'], ['نَعْبُدُ', 'na‘budu', 'nous adorons', 'we worship', 'عبد', 'verbe, inaccompli, 1re pers. pluriel', 'verb, imperfect, 1st pers. plural'], ['وَإِيَّاكَ', 'wa-iyyāka', 'et c’est toi que', 'and You alone', '', 'wa- (et) + pronom objet', 'wa- (and) + object pronoun'], ['نَسْتَعِينُ', 'nasta‘īnu', 'nous appelons à l’aide', 'we ask for help', 'عون', 'verbe, forme X, inaccompli, 1re pers. pluriel', 'verb, form X, imperfect, 1st pers. plural']],
    [['اهْدِنَا', 'ihdinā', 'guide-nous', 'guide us', 'هدي', 'impératif + pronom « nous »', 'imperative + pronoun “us”'], ['الصِّرَاطَ', 'ṣ-ṣirāṭa', 'sur la voie', 'on the path', 'صرط', 'nom, accusatif', 'noun, accusative'], ['الْمُسْتَقِيمَ', 'l-mustaqīma', 'droite', 'straight', 'قوم', 'participe actif, forme X, accusatif', 'active participle, form X, accusative']],
    [['صِرَاطَ', 'ṣirāṭa', 'la voie', 'the path', 'صرط', 'nom, accusatif', 'noun, accusative'], ['الَّذِينَ', 'lladhīna', 'de ceux que', 'of those whom', '', 'pronom relatif, pluriel', 'relative pronoun, plural'], ['أَنْعَمْتَ', 'an‘amta', 'tu as comblés', 'You have blessed', 'نعم', 'verbe, forme IV, accompli, 2e pers.', 'verb, form IV, perfect, 2nd pers.'], ['عَلَيْهِمْ', '‘alayhim', '(sur eux)', '(upon them)', '', 'ʿalā (sur) + pronom', 'ʿalā (upon) + pronoun'], ['غَيْرِ', 'ghayri', 'non pas', 'not', 'غير', 'nom, génitif', 'noun, genitive'], ['الْمَغْضُوبِ', 'l-maghḍūbi', 'ceux qui subissent la colère', 'those under anger', 'غضب', 'participe passif, génitif', 'passive participle, genitive'], ['عَلَيْهِمْ', '‘alayhim', '(sur eux)', '(upon them)', '', 'ʿalā (sur) + pronom', 'ʿalā (upon) + pronoun'], ['وَلَا', 'wa-lā', 'ni', 'nor', '', 'wa- (et) + négation', 'wa- (and) + negation'], ['الضَّالِّينَ', 'ḍ-ḍāllīna', 'les égarés', 'those who go astray', 'ضلل', 'participe actif, pluriel, génitif', 'active participle, plural, genitive']]];
  const TR = L(
    ['Au nom du Dieu clément et miséricordieux.', 'Louange à Dieu, maître de l’univers,', 'Le clément, le miséricordieux,', 'Souverain au jour de la rétribution.', 'C’est toi que nous adorons, c’est toi dont nous implorons le secours.', 'Dirige-nous dans le sentier droit,', 'Dans le sentier de ceux que tu as comblés de tes bienfaits, non pas de ceux qui ont encouru ta colère, ni de ceux qui s’égarent.'],
    ['In the Name of God, the Compassionate, the Merciful', 'Praise be to God, Lord of the worlds!', 'The compassionate, the merciful!', 'King on the day of reckoning!', 'Thee only do we worship, and to Thee do we cry for help.', 'Guide Thou us on the straight path,', 'The path of those to whom Thou hast been gracious;—with whom thou art not angry, and who go not astray.']);
  const TRN = L('Traduction : Kazimirski, 1869 (domaine public)', 'Translation: Rodwell, 1861 (public domain)');
  // petit dictionnaire, par racine
  const DICO = {
    'سمو': L('Nom. Les grammairiens de Bassora rattachent ism à l’idée d’élévation (س م و), ceux de Koufa à l’idée de marque (و س م).', 'Name. The grammarians of Basra link ism to the idea of height (س م و), those of Kufa to the idea of a mark (و س م).'),
    'أله': L('Divinité. Allâh est le nom propre du Dieu unique ; ilâh veut dire « un dieu ».', 'Deity. Allah is the proper name of the one God; ilah means “a god”.'),
    'رحم': L('Être clément, avoir pitié. De la même racine : rahim, « la matrice ».', 'To be merciful, to have pity. From the same root: rahim, “the womb”.'),
    'حمد': L('Louer, rendre grâce. De la même racine : Muhammad, Ahmad.', 'To praise, to give thanks. From the same root: Muhammad, Ahmad.'),
    'ربب': L('Être le maître ; élever, prendre soin. Rabb : seigneur, maître.', 'To be master; to raise, to take care of. Rabb: lord, master.'),
    'علم': L('Savoir ; marque, signe. ‘Âlam : monde, ensemble des êtres créés.', 'To know; mark, sign. ʿAlam: world, the whole of created beings.'),
    'ملك': L('Posséder, régner. Mâlik : possesseur ; malik : roi. Les deux mots s’écrivent de la même façon dans les vieux manuscrits : voir l’apparat.', 'To own, to reign. Malik (long a): owner; malik (short a): king. In old manuscripts both are written alike: see the apparatus.'),
    'يوم': L('Jour ; aussi, un moment ou une époque.', 'Day; also a moment or an age.'),
    'دين': L('Rétribution, jugement ; aussi religion ; de la même racine : dayn, « dette ».', 'Recompense, judgement; also religion; from the same root: dayn, “debt”.'),
    'عبد': L('Servir, adorer. ‘Abd : serviteur, esclave.', 'To serve, to worship. ʿAbd: servant, slave.'),
    'عون': L('Aider. À la forme X, ista‘âna : demander de l’aide.', 'To help. In form X, istaʿana: to ask for help.'),
    'هدي': L('Guider, montrer la route. Hudâ : guidance.', 'To guide, to show the way. Huda: guidance.'),
    'صرط': L('Chemin, route. Mot souvent rapproché du latin strata, « route pavée », passé par le grec et l’araméen.', 'Road, way. Often linked to Latin strata, “paved road”, through Greek and Aramaic.'),
    'قوم': L('Se tenir debout. Mustaqîm : droit ; qiyâma : résurrection.', 'To stand. Mustaqim: straight; qiyama: resurrection.'),
    'نعم': L('Être doux, agréable ; forme IV : accorder un bienfait. Ni‘ma : bienfait, grâce.', 'To be pleasant; form IV: to grant a favour. Niʿma: favour, grace.'),
    'غير': L('Autre que, sauf ; sert aussi à nier.', 'Other than, except; also used to negate.'),
    'غضب': L('Être en colère. Ghadab : colère.', 'To be angry. Ghadab: anger.'),
    'ضلل': L('Se perdre, s’écarter du chemin.', 'To get lost, to stray from the path.') };

  // ---------------------------------------------------------------- apparat : [mot, lectures canoniques (les dix), lectures non canoniques, remarque] ; lecture : [forme, explication, lecteurs, source]
  const S = { sab: 'Ibn Mujâhid, al-Sab‘a', tay: 'al-Dânî, al-Taysîr', nas: 'Ibn al-Jazarî, al-Nashr', mab: 'Ibn Mihrân, al-Mabsût', bay: 'al-Dânî, al-Bayân' };
  const IK = n => L('Ibn Kathîr (m. 1373), Tafsîr, sur 1:', 'Ibn Kathir (d. 1373), Tafsir, on 1:') + n;
  const LIK = L('Ibn Kathîr (le lecteur)', 'Ibn Kathir (the reader)');
  const SIRAT = ['الصِّرَاطَ', [
    ['الصِّرَاطَ', L('avec un ṣâd', 'with a ṣad'), L('les autres lecteurs', 'the other readers'), ''],
    ['السِّرَاطَ', L('avec un sîn', 'with a sin'), L('Qunbul (pour ', 'Qunbul (for ') + LIK + L('), Ruways (pour Ya‘qûb)', '), Ruways (for Yaʿqub)'), ''],
    ['', L('un son entre ṣâd et zây', 'a sound between ṣad and zay'), L('Hamza, par Khalaf ; en partie par Khallâd', 'Hamza, through Khalaf; in part through Khallad'), S.sab + ', p. 105-106 ; ' + S.tay + ', p. 129-130 ; ' + S.nas + ', 1/271-272']], []];
  const AP = [
    [['بِسْمِ اللَّهِ …', [['', L('comptée comme un verset de la sourate', 'counted as a verse of the surah'), L('comptes de La Mecque et de Koufa', 'the counts of Mecca and Kufa'), S.bay + ', p. 139'], ['', L('non comptée comme un verset', 'not counted as a verse'), L('les autres comptes', 'the other counts'), '']], []]],
    [['الْحَمْدُ لِلَّهِ', [['الْحَمْدُ لِلَّهِ', L('nominatif', 'nominative'), L('tous les lecteurs', 'all the readers'), '']], [
      ['الْحَمْدَ لِلَّهِ', L('accusatif', 'accusative'), 'Sufyân ibn ‘Uyayna, Ru’ba ibn al-‘Ajjâj', IK(2)],
      ['الْحَمْدُ لُلَّهِ', L('le li- prend le son u du mot d’avant', 'li- takes the u sound of the word before'), 'Ibn Abî ‘Abla', IK(2)],
      ['الْحَمْدِ لِلَّهِ', L('la fin prend le son i du mot d’après', 'the ending takes the i sound of the word after'), 'al-Hasan, Zayd ibn ‘Alî', IK(2)]]]],
    [['الرَّحِيمِ مَالِكِ', [['', L('les deux m se fondent quand on enchaîne avec le verset 4', 'the two m sounds merge when read on into verse 4'), L('al-Sûsî (pour Abû ‘Amr)', 'al-Susi (for Abu ʿAmr)'), S.tay + ', p. 132']], []]],
    [['مَالِكِ', [
      ['مَالِكِ', L('mâlik, « maître, possesseur »', 'malik with long a, “master, owner”'), '‘Âsim, al-Kisâ’î, Ya‘qûb, Khalaf', S.sab + ', p. 104 ; ' + S.nas + ', 1/271'],
      ['مَلِكِ', L('malik, « roi »', 'malik with short a, “king”'), 'Nâfi‘, ' + LIK + ', Abû ‘Amr, Ibn ‘Âmir, Hamza, Abû Ja‘far', S.tay + ', p. 129 ; ' + S.mab + ', p. 86']], [
      ['مَلْكِ', L('le l sans voyelle', 'l without a vowel'), L('Abû ‘Amr, par ‘Abd al-Wârith', 'Abu ʿAmr, through ʿAbd al-Warith'), S.sab + ', p. 105'],
      ['مَلَكَ يَوْمَ', L('un verbe : « il a régné sur le jour »', 'a verb: “he ruled the day”'), L('rapporté d’Abû Hanîfa ; jugé très étrange par Ibn Kathîr', 'reported from Abu Hanifa; judged very strange by Ibn Kathir'), IK(4)]],
      L('La traduction affichée suit « roi » (souverain), le texte arabe affiché « maître ».', 'The translation shown follows “king”; the Arabic text shown has “master”.')]],
    [['إِيَّاكَ', [['إِيَّاكَ', L('y redoublé', 'doubled y'), L('tous les lecteurs', 'all the readers'), '']], [
      ['إِيَاكَ', L('y simple', 'single y'), L('‘Amr ibn Fâ’id ; rejetée par Ibn Kathîr', 'ʿAmr ibn Faʾid; rejected by Ibn Kathir'), IK(5)],
      ['أَيَّاكَ', L('a au début', 'initial a'), L('« certains », sans nom', '“some”, unnamed'), IK(5)],
      ['هياك', L('h à la place du a', 'h in place of the first letter'), L('« certains », sans nom', '“some”, unnamed'), IK(5)]]],
     ['نَسْتَعِينُ', [['نَسْتَعِينُ', L('na- au début', 'initial na-'), L('tous les lecteurs', 'all the readers'), '']], [
      ['نِسْتَعِينُ', L('ni- au début : usage des Asad, des Rabî‘a et des Tamîm', 'initial ni-: usage of the Asad, Rabiʿa and Tamim'), 'Yahyâ ibn Waththâb, al-A‘mash', IK(5)]]]],
    [SIRAT],
    [['صِرَاطَ', [['', L('mêmes lectures qu’au verset 6', 'same readings as in verse 6'), '', '']], []],
     ['عَلَيْهِمْ', [
      ['عَلَيْهِمْ', '‘alayhim', L('les autres lecteurs', 'the other readers'), ''],
      ['عَلَيْهُمْ', '‘alayhum', 'Hamza, Ya‘qûb', S.sab + ', p. 108 ; ' + S.nas + ', 1/272'],
      ['عَلَيْهِمُو', '‘alayhimû', LIK + L(', Abû Ja‘far ; Qâlûn au choix', ', Abu Jaʿfar; Qalun optionally'), S.sab + ', p. 108 ; ' + S.nas + ', 1/273']], []],
     ['غَيْرِ', [['غَيْرِ', L('génitif', 'genitive'), L('tous les lecteurs', 'all the readers'), '']], [
      ['غَيْرَ', L('accusatif', 'accusative'), LIK + L(', par Bakkâr ; attribuée aussi à ‘Umar et au Prophète, selon al-Zamakhsharî', ', through Bakkar; also ascribed to ʿUmar and the Prophet, according to al-Zamakhshari'), S.sab + ', p. 112 ; ' + IK(7)]]],
     ['وَلَا الضَّالِّينَ', [['وَلَا الضَّالِّينَ', L('« ni des égarés »', '“nor of those astray”'), L('tous les lecteurs', 'all the readers'), '']], [
      ['وَغَيْرِ الضَّالِّينَ', L('« et non des égarés »', '“and not of those astray”'), L('‘Umar ibn al-Khattâb, Ubayy ibn Ka‘b ; Ibn Kathîr y voit une explication du sens, non un autre texte', 'ʿUmar ibn al-Khattab, Ubayy ibn Kaʿb; Ibn Kathir sees in it an explanation of the meaning, not another text'), IK(7)]]]]];
  const lat = s => EN ? s.replace(/‘/g, 'ʿ').replace(/’/g, 'ʾ').replace(/[âîûÂÎÛ]/g, c => 'aiuAIU'['âîûÂÎÛ'.indexOf(c)]).replace(/ ; /g, '; ') : s;   // noms : â î û en français, sans accent en anglais

  const LECTEURS = [   // les dix lecteurs, ville ; 1:4 ; 1:6 ; 1:7
    ['Nâfi‘', L('Médine', 'Medina'), 'مَلِكِ', 'ص', '‘alayhim'], ['Ibn Kathîr', L('La Mecque', 'Mecca'), 'مَلِكِ', L('ص (al-Bazzî), س (Qunbul)', 'ص (al-Bazzi), س (Qunbul)'), '‘alayhimû'], ['Abû ‘Amr', L('Bassora', 'Basra'), 'مَلِكِ', 'ص', '‘alayhim'],
    ['Ibn ‘Âmir', L('Damas', 'Damascus'), 'مَلِكِ', 'ص', '‘alayhim'], ['‘Âsim', L('Koufa', 'Kufa'), 'مَالِكِ', 'ص', '‘alayhim'], ['Hamza', L('Koufa', 'Kufa'), 'مَلِكِ', L('entre ṣâd et zây', 'between ṣad and zay'), '‘alayhum'],
    ['al-Kisâ’î', L('Koufa', 'Kufa'), 'مَالِكِ', 'ص', '‘alayhim'], ['Abû Ja‘far', L('Médine', 'Medina'), 'مَلِكِ', 'ص', '‘alayhimû'], ['Ya‘qûb', L('Bassora', 'Basra'), 'مَالِكِ', L('ص (Rawh), س (Ruways)', 'ص (Rawh), س (Ruways)'), '‘alayhum'], ['Khalaf', L('Koufa', 'Kufa'), 'مَالِكِ', 'ص', '‘alayhim']];

  // ---------------------------------------------------------------- commentaire : [arabe, traduction, de qui]
  const COM = [
    ['اسمان مشتقان من الرحمة على وجه المبالغة، ورحمن أشد مبالغة من رحيم', L('Deux noms tirés de « miséricorde », qui marquent l’intensité ; rahmân est plus fort que rahîm.', 'Two names drawn from “mercy”, marking intensity; rahman is stronger than rahim.'), 'Ibn Kathîr'],
    ['الشكر لله خالصاً دون سائر ما يعبد من دونه، ودون كل ما برأ من خلقه', L('La gratitude envers Dieu seul, et non envers ce qu’on adore en dehors de lui, ni envers rien de ce qu’il a créé.', 'Gratitude to God alone, and not to whatever is worshipped besides Him, nor to anything He has created.'), L('al-Tabarî, cité par Ibn Kathîr', 'al-Tabari, quoted by Ibn Kathir')],
    ['إنما وصف نفسه بالرحمن الرحيم بعد قوله رب العالمين ليكون من باب قرن الترغيب بعد الترهيب', L('S’il se dit clément et miséricordieux après avoir dit « Seigneur des mondes », c’est pour joindre l’espérance à la crainte.', 'If He calls Himself compassionate and merciful after saying “Lord of the worlds”, it is to join hope to fear.'), L('al-Qurtubî, cité par Ibn Kathîr', 'al-Qurtubi, quoted by Ibn Kathir')],
    ['ويوم الدين يوم الحساب للخلائق وهو يوم القيامة يدينهم بأعمالهم إن خيراً فخير وإن شراً فشر إلا من عفا عنه', L('Le jour de la rétribution est le jour où les créatures rendent compte, celui de la Résurrection : il les paie selon leurs actes, le bien par le bien, le mal par le mal, sauf ceux à qui il pardonne.', 'The day of recompense is the day when creatures give account, the day of Resurrection: He repays them by their deeds, good for good, evil for evil, except those He pardons.'), L('Ibn ‘Abbâs, cité par Ibn Kathîr', 'Ibn ʿAbbas, quoted by Ibn Kathir')],
    ['وقدم المفعول وهو إياك وكرر للاهتمام والحصر أي لا نعبد إلا إياك ولا نتوكل إلا عليك وهذا هو كمال الطاعة', L('L’objet, « toi », est placé devant et répété pour insister et exclure tout autre : nous n’adorons que toi, nous ne nous appuyons que sur toi. C’est l’obéissance parfaite.', 'The object, “You”, is put first and repeated to stress it and exclude all others: we worship only You, we rely only on You. This is perfect obedience.'), 'Ibn Kathîr'],
    ['أجمعت الأمة من أهل التأويل جميعاً على أن الصراط المستقيم هو الطريق الواضح الذي لا اعوجاج فيه', L('Tous les interprètes sont d’accord : la voie droite est le chemin clair, sans aucun détour.', 'All the interpreters agree: the straight path is the clear road with no bend in it.'), L('al-Tabarî, cité par Ibn Kathîr', 'al-Tabari, quoted by Ibn Kathir')],
    ['صراط الذين أنعمت عليهم بطاعتك وعبادتك من ملائكتك وأنبيائك والصديقين والشهداء والصالحين', L('La voie de ceux à qui tu as donné de t’obéir et de t’adorer : tes anges, tes prophètes, les véridiques, les martyrs et les vertueux.', 'The path of those to whom You granted obedience and worship of You: Your angels, Your prophets, the truthful, the martyrs and the righteous.'), L('Ibn ‘Abbâs, cité par Ibn Kathîr ; il renvoie à 4:69', 'Ibn ʿAbbas, quoted by Ibn Kathir, who refers to 4:69')]];
  // ---------------------------------------------------------------- hadiths : versets liés, recueil, rapporteur, arabe, traduction
  const HAD = [
    { v: [2, 3, 4, 5, 6, 7], r: L('Muslim, Sahîh, n° 395', 'Muslim, Sahih, no. 395'), p: L('d’après Abû Hurayra', 'from Abu Hurayra'), t: L('La prière partagée en deux', 'The prayer divided in two'), a: 'قال الله تعالى قسمت الصلاة بيني وبين عبدي نصفين ولعبدي ما سأل فإذا قال العبد { الحمد لله رب العالمين } قال الله تعالى حمدني عبدي وإذا قال { الرحمن الرحيم } قال الله تعالى أثنى علي عبدي وإذا قال { مالك يوم الدين } قال مجدني عبدي، وقال مرة فوض إلي عبدي فإذا قال { إياك نعبد وإياك نستعين } قال هذا بيني وبين عبدي ولعبدي ما سأل فإذا قال { اهدنا الصراط المستقيم صراط الذين أنعمت عليهم غير المغضوب عليهم ولا الضالين } قال هذا لعبدي ولعبدي ما سأل',
      d: L('Dieu a dit : J’ai partagé la prière en deux moitiés entre moi et mon serviteur, et mon serviteur aura ce qu’il demande. Quand il dit « Louange à Dieu, Seigneur des mondes », Dieu dit : Mon serviteur m’a loué. Quand il dit « Le Tout-clément, le Miséricordieux », Dieu dit : Mon serviteur a fait mon éloge. Quand il dit « Maître du jour de la rétribution », il dit : Mon serviteur m’a glorifié (une autre fois : s’en est remis à moi). Quand il dit « C’est toi que nous adorons, c’est toi que nous appelons à l’aide », il dit : Ceci est entre moi et mon serviteur, et mon serviteur aura ce qu’il demande. Quand il dit « Guide-nous… ni les égarés », il dit : Ceci est pour mon serviteur, et mon serviteur aura ce qu’il demande.',
        'God said: I have divided the prayer into two halves between Me and My servant, and My servant shall have what he asks. When he says “Praise belongs to God, Lord of the worlds”, God says: My servant has praised Me. When he says “The Compassionate, the Merciful”, God says: My servant has extolled Me. When he says “Master of the day of recompense”, He says: My servant has glorified Me (another time: has entrusted himself to Me). When he says “You alone we worship and You alone we ask for help”, He says: This is between Me and My servant, and My servant shall have what he asks. When he says “Guide us… nor those astray”, He says: This is for My servant, and My servant shall have what he asks.') },
    { v: [2], r: L('al-Bukhârî, Sahîh, n° 4474 (4204 sur Wikisource)', 'al-Bukhari, Sahih, no. 4474 (4204 on Wikisource)'), p: L('d’après Abû Sa‘îd ibn al-Mu‘allâ', 'from Abu Saʿid ibn al-Muʿalla'), t: L('La plus grande sourate', 'The greatest surah'), a: 'لأعلمنك سورة هي أعظم السور في القرآن، قبل أن تخرج من المسجد. ثم أخذ بيدي، فلما أراد أن يخرج، قلت له: ألم تقل: لأعلمنك سورة هي أعظم سورة في القرآن. قال: {الحمد لله رب العالمين}: هي السبع المثاني، والقرآن العظيم الذي أوتيته',
      d: L('« Je vais t’apprendre la plus grande sourate du Coran avant que tu sortes de la mosquée. » Puis il me prit la main. Quand il voulut sortir, je lui dis : « N’as-tu pas dit : je vais t’apprendre la plus grande sourate du Coran ? » Il dit : « “Louange à Dieu, Seigneur des mondes” : ce sont les sept répétés, et le Coran immense qui m’a été donné. »', '“I will teach you the greatest surah of the Quran before you leave the mosque.” Then he took my hand. When he was about to leave, I said to him: “Did you not say: I will teach you the greatest surah of the Quran?” He said: “‘Praise belongs to God, Lord of the worlds’: these are the seven oft-repeated, and the mighty Quran that was given to me.”') },
    { v: [7], r: L('al-Bukhârî, Sahîh, n° 4475 (4205 sur Wikisource)', 'al-Bukhari, Sahih, no. 4475 (4205 on Wikisource)'), p: L('d’après Abû Hurayra', 'from Abu Hurayra'), t: L('Dire « amen »', 'Saying “amen”'), a: 'إذا قال الإمام: {غير المغضوب عليهم ولا الضالين}. فقالوا آمين، فمن وافق قوله قول الملائكة غفر له ما تقدم من ذنبه',
      d: L('Quand l’imam dit « … non de ceux qui subissent la colère, ni des égarés » et qu’ils disent « amen », celui dont la parole coïncide avec celle des anges voit pardonnées ses fautes passées.', 'When the imam says “… not of those under anger, nor of those astray” and they say “amen”, whoever’s word coincides with that of the angels has his past sins forgiven.') },
    { v: [1, 2, 3, 4, 5, 6, 7], r: L('Muslim, Sahîh, n° 394', 'Muslim, Sahih, no. 394'), p: L('d’après ‘Ubâda ibn al-Sâmit', 'from ʿUbada ibn al-Samit'), t: L('Pas de prière sans la Fâtiha', 'No prayer without the Fatiha'), a: 'لا صلاة لمن لم يقرأ بفاتحة الكتاب', d: L('Pas de prière pour celui qui ne récite pas l’Ouverture du Livre.', 'There is no prayer for one who does not recite the Opening of the Book.') }];

  // ---------------------------------------------------------------- manuscrits. Musées : images libres (CC0). Bibliothèques : leur propre site, dans la visionneuse
  const met = (id, cote, img, t, d, l) => ({ t, d, l, cote, i: 'https://images.metmuseum.org/CRDImages/is/web-large/' + img + '.jpg', u: 'https://www.metmuseum.org/art/collection/search/' + id, m: 'The Metropolitan Museum of Art, New York' });
  const cma = (n, t, d, l) => ({ t, d, l, cote: n, i: `https://openaccess-cdn.clevelandart.org/${n}/${n}_web.jpg`, u: 'https://clevelandart.org/art/' + n, m: 'Cleveland Museum of Art' });
  const F = L('Feuillet de Coran', 'Folio from a Quran');
  const MSS = [
    met(453579, '2021.94.3', 'sf-L-1998-60-2', F, L('2e moitié du VIIIe siècle', 'second half of the 8th century'), L('probablement Syrie', 'probably Syria')),
    met(454661, '2004.87', 'DP234018', L('« Coran de Tachkent »', '“Tashkent Quran”'), L('fin VIIIe – début IXe siècle', 'late 8th – early 9th century'), L('Syrie ou Afrique du Nord', 'Syria or North Africa')),
    met(452935, '1979.201', 'sf1979-201r', F, L('fin VIIIe – début IXe siècle', 'late 8th – early 9th century'), L('terres centrales de l’islam', 'central Islamic lands')),
    cma('1933.493', F, L('IXe siècle', '9th century'), L('probablement Égypte', 'probably Egypt')),
    cma('1993.39.1.a', F, L('IXe siècle', '9th century'), L('Afrique du Nord', 'North Africa')),
    cma('1933.494.a', L('Feuillet : sourates 38 et 39', 'Folio: surahs 38 and 39'), L('IXe – Xe siècle', '9th – 10th century'), L('Irak ou Iran', 'Iraq or Iran')),
    met(454662, '2004.88', 'DP167100', L('« Coran bleu »', '“Blue Quran”'), L('2e moitié IXe – milieu Xe siècle', 'second half 9th – mid-10th century'), L('Tunisie', 'Tunisia')),
    met(448369, '30.45', 'DT11509', F, L('fin IXe – début Xe siècle', 'late 9th – early 10th century'), L('probablement Syrie', 'probably Syria')),
    met(453977, '40.164.4a', 'DP164655', L('« Coran sulayhide »', '“Sulayhid Quran”'), L('1026 et 1064-1066', '1026 and 1064–1066'), L('Le Caire et Yémen', 'Cairo and Yemen')),
    met(449213, '37.111.2', 'sf37-111-2r', F, L('daté de 1092', 'dated 1092'), L('Iran ou Afghanistan', 'Iran or Afghanistan'))];
  const CU = 'Cambridge University Library';
  const BIB = [
    { t: 'Arabe 328', d: L('VIIe siècle', '7th century'), l: L('Parmi les plus anciens Corans connus', 'Among the oldest known Qurans'), m: 'Bibliothèque nationale de France, Gallica', u: 'https://gallica.bnf.fr/ark:/12148/btv1b8415207g', nav: true },
    { t: 'MS Add.1125', d: L('probablement VIIIe siècle', 'probably 8th century'), l: L('Deux feuillets, sourate 8, versets 10 à 72', 'Two folios, surah 8, verses 10 to 72'), m: CU, u: 'https://cudl.lib.cam.ac.uk/view/MS-ADD-01125/1' },
    { t: 'MS Or.1287', d: L('palimpseste Mingana-Lewis', 'Mingana-Lewis palimpsest'), l: L('Homélies chrétiennes copiées par-dessus des feuillets de Coran effacés', 'Christian homilies copied over erased Quran folios'), m: CU, u: 'https://cudl.lib.cam.ac.uk/view/MS-OR-01287/1' },
    { t: 'MS Add.1111', d: L('IXe – Xe siècle', '9th – 10th century'), l: L('Sourate 1 et début de la sourate 2', 'Surah 1 and the start of surah 2'), m: CU, u: 'https://cudl.lib.cam.ac.uk/view/MS-ADD-01111/1' },
    { t: 'Vat.ar.1605', d: '', l: L('Feuillets de plusieurs Corans anciens', 'Folios from several early Qurans'), m: 'Biblioteca Apostolica Vaticana', u: 'https://digi.vatlib.it/view/MSS_Vat.ar.1605' }];

  // ---------------------------------------------------------------- œuvres et auteurs : auteur, mort, titre, sujet, original, traduction
  const WA = 'Wikisource (ar)', NON = L('pas encore trouvée', 'not found yet');
  const AUT = [
    [L('Coran et lectures', 'Quran and readings'), [
      ['Ibn Kathîr', 1373, 'Tafsîr', L('Commentaire de tout le Coran', 'Commentary on the whole Quran'), WA, NON], ['al-Qurtubî', 1273, 'al-Jâmi‘ li-ahkâm al-Qur’ân', L('Commentaire, avec les lectures et le droit', 'Commentary, with readings and law'), WA, NON], ['Ibn al-Jazarî', 1429, 'al-Nashr fî al-qirâ’ât al-‘ashr', L('Les dix lectures canoniques', 'The ten canonical readings'), WA, NON]]],
    [L('Hadith', 'Hadith'), [
      ['al-Bukhârî', 870, 'al-Sahîh', L('Recueil sunnite', 'Sunni collection'), WA, L('Houdas et Marçais, en images seulement', 'Houdas and Marçais (French), images only')], ['Muslim', 875, 'al-Sahîh', L('Recueil sunnite', 'Sunni collection'), WA, NON], ['al-Kulaynî', 941, 'al-Kâfî', L('Recueil chiite', 'Shia collection'), WA, NON]]],
    [L('Théologie', 'Theology'), [
      [L('al-Ach‘arî', 'al-Ash‘arî'), 936, 'Maqâlât al-islâmiyyîn', L('Les opinions des écoles', 'The opinions of the schools'), WA, NON], ['al-Tahâwî', 933, 'al-‘Aqîda', L('Credo sunnite', 'Sunni creed'), WA, NON], ['al-Ghazâlî', 1111, 'Tahâfut al-falâsifa', L('L’Incohérence des philosophes', 'The Incoherence of the Philosophers'), WA, NON]]],
    [L('Philosophie', 'Philosophy'), [
      ['Ibn Tufayl', 1185, 'Hayy ibn Yaqzân', L('Un homme seul sur une île découvre la vérité', 'A man alone on an island discovers the truth'), WA, NON], [L('Ibn Ruchd (Averroès)', 'Ibn Rushd (Averroes)'), 1198, 'Fasl al-maqâl', L('Accord de la religion et de la philosophie', 'The harmony of religion and philosophy'), WA, NON]]],
    [L('Histoire, voyages, contes', 'History, travel, tales'), [
      ['Ibn Khaldûn', 1406, 'al-Muqaddima', L('Introduction à l’histoire', 'Introduction to history'), NON, L('Slane, Wikisource', 'Slane (French), Wikisource')], ['Ibn Battûta', 1369, 'Rihla', L('Les voyages', 'The travels'), WA, L('Defrémery et Sanguinetti, Wikisource', 'Defrémery and Sanguinetti (French), Wikisource')], [L('Anonyme', 'Anonymous'), '', 'Alf layla wa-layla', L('Les Mille et Une Nuits', 'The Thousand and One Nights'), NON, L('Galland ; Mardrus, Wikisource', 'Galland; Mardrus (French), Wikisource')]]]];

  // ================================================================ affichage
  // ---------------------------------------------------------------- les 114 sourates : nom arabe, prononciation, français, anglais. Textes dans data/coran.json, lus au premier besoin
  const NOMS = [
    ['الفاتحة', 'al-Fâtiha', 'l’Ouverture', 'the Opening'], ['البقرة', 'al-Baqara', 'la Vache', 'the Cow'], ['آل عمران', 'Âl ‘Imrân', 'la Famille d’Imran', 'the Family of Imran'], ['النساء', 'an-Nisâ’', 'les Femmes', 'the Women'],
    ['المائدة', 'al-Mâ’ida', 'la Table servie', 'the Table'], ['الأنعام', 'al-An‘âm', 'les Troupeaux', 'the Cattle'], ['الأعراف', 'al-A‘râf', 'les Hauteurs', 'the Heights'], ['الأنفال', 'al-Anfâl', 'le Butin', 'the Spoils'],
    ['التوبة', 'at-Tawba', 'le Repentir', 'Repentance'], ['يونس', 'Yûnus', 'Jonas', 'Jonah'], ['هود', 'Hûd', 'Houd', 'Hud'], ['يوسف', 'Yûsuf', 'Joseph', 'Joseph'],
    ['الرعد', 'ar-Ra‘d', 'le Tonnerre', 'the Thunder'], ['إبراهيم', 'Ibrâhîm', 'Abraham', 'Abraham'], ['الحجر', 'al-Hijr', 'al-Hijr', 'al-Hijr'], ['النحل', 'an-Nahl', 'les Abeilles', 'the Bees'],
    ['الإسراء', 'al-Isrâ’', 'le Voyage nocturne', 'the Night Journey'], ['الكهف', 'al-Kahf', 'la Caverne', 'the Cave'], ['مريم', 'Maryam', 'Marie', 'Mary'], ['طه', 'Tâ-Hâ', 'Ta-Ha', 'Ta-Ha'],
    ['الأنبياء', 'al-Anbiyâ’', 'les Prophètes', 'the Prophets'], ['الحج', 'al-Hajj', 'le Pèlerinage', 'the Pilgrimage'], ['المؤمنون', 'al-Mu’minûn', 'les Croyants', 'the Believers'], ['النور', 'an-Nûr', 'la Lumière', 'the Light'],
    ['الفرقان', 'al-Furqân', 'le Discernement', 'the Criterion'], ['الشعراء', 'ash-Shu‘arâ’', 'les Poètes', 'the Poets'], ['النمل', 'an-Naml', 'les Fourmis', 'the Ants'], ['القصص', 'al-Qasas', 'le Récit', 'the Story'],
    ['العنكبوت', 'al-‘Ankabût', 'l’Araignée', 'the Spider'], ['الروم', 'ar-Rûm', 'les Grecs', 'the Greeks'], ['لقمان', 'Luqmân', 'Luqman', 'Luqman'], ['السجدة', 'as-Sajda', 'la Prosternation', 'the Prostration'],
    ['الأحزاب', 'al-Ahzâb', 'les Coalisés', 'the Confederates'], ['سبإ', 'Saba’', 'Saba', 'Sheba'], ['فاطر', 'Fâtir', 'le Créateur', 'the Originator'], ['يس', 'Yâ-Sîn', 'Ya-Sin', 'Ya-Sin'],
    ['الصافات', 'as-Sâffât', 'les Rangs', 'the Ranks'], ['ص', 'Sâd', 'Sad', 'Sad'], ['الزمر', 'az-Zumar', 'les Groupes', 'the Companies'], ['غافر', 'Ghâfir', 'Celui qui pardonne', 'the Forgiver'],
    ['فصلت', 'Fussilat', 'les Versets détaillés', 'the Verses Made Plain'], ['الشورى', 'ash-Shûrâ', 'la Consultation', 'Consultation'], ['الزخرف', 'az-Zukhruf', 'les Ornements d’or', 'the Gold Ornaments'], ['الدخان', 'ad-Dukhân', 'la Fumée', 'the Smoke'],
    ['الجاثية', 'al-Jâthiya', 'l’Agenouillée', 'the Kneeling'], ['الأحقاف', 'al-Ahqâf', 'les Dunes', 'the Dunes'], ['محمد', 'Muhammad', 'Muhammad', 'Muhammad'], ['الفتح', 'al-Fath', 'la Victoire', 'the Victory'],
    ['الحجرات', 'al-Hujurât', 'les Appartements', 'the Apartments'], ['ق', 'Qâf', 'Qaf', 'Qaf'], ['الذاريات', 'adh-Dhâriyât', 'les Vents qui dispersent', 'the Scattering Winds'], ['الطور', 'at-Tûr', 'le Mont', 'the Mount'],
    ['النجم', 'an-Najm', 'l’Étoile', 'the Star'], ['القمر', 'al-Qamar', 'la Lune', 'the Moon'], ['الرحمن', 'ar-Rahmân', 'le Tout-clément', 'the Compassionate'], ['الواقعة', 'al-Wâqi‘a', 'l’Événement', 'the Event'],
    ['الحديد', 'al-Hadîd', 'le Fer', 'Iron'], ['المجادلة', 'al-Mujâdila', 'la Plaideuse', 'the Disputer'], ['الحشر', 'al-Hashr', 'l’Exode', 'the Exile'], ['الممتحنة', 'al-Mumtahana', 'l’Éprouvée', 'the Woman Tested'],
    ['الصف', 'as-Saff', 'le Rang', 'the Row'], ['الجمعة', 'al-Jumu‘a', 'le Vendredi', 'Friday'], ['المنافقون', 'al-Munâfiqûn', 'les Hypocrites', 'the Hypocrites'], ['التغابن', 'at-Taghâbun', 'la Duperie mutuelle', 'Mutual Loss'],
    ['الطلاق', 'at-Talâq', 'le Divorce', 'Divorce'], ['التحريم', 'at-Tahrîm', 'l’Interdiction', 'the Prohibition'], ['الملك', 'al-Mulk', 'la Royauté', 'the Kingdom'], ['القلم', 'al-Qalam', 'la Plume', 'the Pen'],
    ['الحاقة', 'al-Hâqqa', 'l’Inévitable', 'the Inevitable'], ['المعارج', 'al-Ma‘ârij', 'les Degrés', 'the Ascents'], ['نوح', 'Nûh', 'Noé', 'Noah'], ['الجن', 'al-Jinn', 'les Djinns', 'the Jinn'],
    ['المزمل', 'al-Muzzammil', 'l’Enveloppé', 'the Enfolded'], ['المدثر', 'al-Muddaththir', 'le Revêtu d’un manteau', 'the Cloaked One'], ['القيامة', 'al-Qiyâma', 'la Résurrection', 'the Resurrection'], ['الإنسان', 'al-Insân', 'l’Homme', 'Man'],
    ['المرسلات', 'al-Mursalât', 'les Envoyés', 'Those Sent Forth'], ['النبإ', 'an-Naba’', 'la Nouvelle', 'the Tidings'], ['النازعات', 'an-Nâzi‘ât', 'Ceux qui arrachent', 'Those Who Pull Out'], ['عبس', '‘Abasa', 'Il a froncé le sourcil', 'He Frowned'],
    ['التكوير', 'at-Takwîr', 'l’Obscurcissement', 'the Folding Up'], ['الانفطار', 'al-Infitâr', 'le Ciel qui se fend', 'the Cleaving'], ['المطففين', 'al-Mutaffifîn', 'les Fraudeurs', 'the Defrauders'], ['الانشقاق', 'al-Inshiqâq', 'la Déchirure', 'the Splitting'],
    ['البروج', 'al-Burûj', 'les Constellations', 'the Constellations'], ['الطارق', 'at-Târiq', 'l’Astre nocturne', 'the Night-Comer'], ['الأعلى', 'al-A‘lâ', 'le Très-Haut', 'the Most High'], ['الغاشية', 'al-Ghâshiya', 'l’Enveloppante', 'the Overwhelming'],
    ['الفجر', 'al-Fajr', 'l’Aube', 'the Dawn'], ['البلد', 'al-Balad', 'la Cité', 'the City'], ['الشمس', 'ash-Shams', 'le Soleil', 'the Sun'], ['الليل', 'al-Layl', 'la Nuit', 'the Night'],
    ['الضحى', 'ad-Duhâ', 'la Matinée', 'the Morning'], ['الشرح', 'ash-Sharh', 'l’Ouverture du cœur', 'the Opening of the Heart'], ['التين', 'at-Tîn', 'le Figuier', 'the Fig'], ['العلق', 'al-‘Alaq', 'le Caillot de sang', 'the Clot'],
    ['القدر', 'al-Qadr', 'la Destinée', 'Destiny'], ['البينة', 'al-Bayyina', 'la Preuve', 'the Clear Proof'], ['الزلزلة', 'az-Zalzala', 'le Tremblement de terre', 'the Earthquake'], ['العاديات', 'al-‘Âdiyât', 'les Coursiers', 'the Chargers'],
    ['القارعة', 'al-Qâri‘a', 'le Coup', 'the Blow'], ['التكاثر', 'at-Takâthur', 'la Course aux richesses', 'Rivalry in Wealth'], ['العصر', 'al-‘Asr', 'le Temps', 'Time'], ['الهمزة', 'al-Humaza', 'le Diffamateur', 'the Backbiter'],
    ['الفيل', 'al-Fîl', 'l’Éléphant', 'the Elephant'], ['قريش', 'Quraysh', 'Quraych', 'Quraysh'], ['الماعون', 'al-Mâ‘ûn', 'l’Ustensile', 'Small Kindnesses'], ['الكوثر', 'al-Kawthar', 'l’Abondance', 'Abundance'],
    ['الكافرون', 'al-Kâfirûn', 'les Infidèles', 'the Unbelievers'], ['النصر', 'an-Nasr', 'le Secours', 'the Help'], ['المسد', 'al-Masad', 'la Corde', 'the Palm Fibre'], ['الإخلاص', 'al-Ikhlâs', 'la Foi pure', 'Sincerity'],
    ['الفلق', 'al-Falaq', 'l’Aube naissante', 'Daybreak'], ['الناس', 'an-Nâs', 'les Hommes', 'Mankind'],
  ];
  const N = [7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135, 112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85, 54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13, 14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42, 29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6];
  let C = null;
  const charge = async () => { if (!C) { const r = await fetch('data/coran.json'); if (!r.ok) throw new Error('coran.json'); const d = await r.json(), tr = EN ? d.en : d.fr; tr[0] = TR; C = { bas: d.bas, ar: d.ar, tr }; } return C; };
  const attente = (s, suite) => { s.innerHTML = `<p class="muted" role="status">${L('Chargement du Coran…', 'Loading the Quran…')}</p>`; charge().then(suite, () => { s.innerHTML = note(L('Le texte du Coran n’a pas pu être lu. Réinstalle le programme.', 'The Quran text could not be read. Reinstall the program.')); }); };
  const nom = i => EN ? NOMS[i][3] : NOMS[i][2];
  // une référence valable, sinon null : « 2:255 », « 2 » (début de la sourate)
  const ref = x => { const m = /^(?:(?:le |the )?(?:coran|quran|qur’an|qur'an|sourate|surah?)\s*)?(\d{1,3})(?:\s*[:,.]\s*(\d{1,3}))?$/i.exec(String(x).trim()), a = m && +m[1], b = m && (m[2] === undefined ? 1 : +m[2]); return m && a >= 1 && a <= 114 && b >= 1 && b <= N[a - 1] ? [a, b] : null; };
  const TANZIL = `<a href="https://tanzil.net" target="_blank" rel="noopener">Tanzil Project</a> (Uthmani 1.1, CC BY 3.0)`;

  const debut = ref(localStorage.getItem('ta-mushaf-ref')) || [1, 4];      // dernier verset ouvert
  let mode = 'inter', [sou, sel] = debut, mot = null, onglet = 'ap', vise = false;
  const signe = n => `<button class="co-n" data-v="${n}" aria-label="${L('Verset', 'Verse')} ${n}">${n}</button>`;
  const source = s => s ? `<small>${esc(lat(s))}</small>` : '';
  const lecture = ([f, sens, qui, s]) => `<li>${f ? ar(f) : ''}<span><b>${esc(lat(sens))}</b>${qui ? ' · ' + esc(lat(qui)) : ''}${source(s)}</span></li>`;
  const auto = `<small>${L('Traduction automatique, à relire.', 'Automatic translation, to be reviewed.')}</small>`;
  const hadith = (h, lien) => `<article class="co-had"><h4>${esc(h.t)}</h4><p class="muted">${esc(h.r)}, ${esc(h.p)}</p>${ar(h.a, 'bloc')}<p>${esc(h.d)}</p>${auto}${lien ? `<p class="co-liens">${L('Coran', 'Quran')} ${h.v.map(n => `<button class="ghost" data-aller="${n}">1:${n}</button>`).join('')}</p>` : ''}</article>`;

  const apparat = i => AP[i].map(([m, c, n, rem]) => `<div class="co-ap"><h4>${ar(m)}</h4><h5>${L('Canonique (les dix lecteurs)', 'Canonical (the ten readers)')}</h5><ul>${c.map(lecture).join('')}</ul>${n.length ? `<h5 class="non">${L('Non canonique', 'Non-canonical')}</h5><ul>${n.map(lecture).join('')}</ul>` : ''}${rem ? `<p class="muted">${rem}</p>` : ''}</div>`).join('');
  const DIX = `<table><thead><tr><th>${L('Lecteur', 'Reader')}</th><th>${L('Ville', 'City')}</th><th>1:4</th><th>1:6</th><th>1:7</th></tr></thead><tbody>${LECTEURS.map(([n, v, a, b, c]) => `<tr><td>${lat(n)}</td><td>${v}</td><td>${ar(a)}</td><td>${lat(b)}</td><td>${lat(c)}</td></tr>`).join('')}</tbody></table>`;
  const SRC_AP = `<small>${L('Lectures canoniques d’après QuranGallery/qiraat (CC BY 4.0, brouillon), résumées et traduites. Non canoniques d’après les livres cités.', 'Canonical readings from QuranGallery/qiraat (CC BY 4.0, draft), summarised and translated. Non-canonical readings from the books cited.')}</small>`;
  const retiens = () => { try { localStorage.setItem('ta-mushaf-ref', `${sou}:${sel}`); } catch (e) { /* rien */ } };
  // v : « 2:255 », ou un simple numéro de verset pour la sourate 1
  const aller = (v, o = 'ap', m = null) => { const r = ref(String(v).includes(':') ? v : '1:' + v); if (!r) return; [sou, sel] = r; onglet = o; mot = m; vise = true; retiens(); window.TA.showView('mu-lire'); };
  const liens = (s, o) => $$('[data-aller]', s).forEach(b => b.onclick = () => aller(b.dataset.aller, b.dataset.m ? 'mot' : o, b.dataset.m ? [+b.dataset.aller, +b.dataset.m] : null));

  const volets = {
    mot() {
      if (!mot) return `<p class="muted">${L('Clique sur un mot arabe.', 'Click an Arabic word.')}</p>`;
      const w = V[sel - 1][mot[1]], r = w[4], autres = r ? V.flatMap((v, i) => v.filter(x => x[4] === r).map(x => [i + 1, x[0]])) : [];
      return `<div class="co-mot">${ar(w[0])}<i>${w[1]}</i></div><dl class="wp-dl"><dt>${L('Sens ici', 'Meaning here')}</dt><dd>${esc(L(w[2], w[3]))}</dd><dt>${L('Forme', 'Form')}</dt><dd>${esc(L(w[5], w[6]))}</dd>${r ? `<dt>${L('Racine', 'Root')}</dt><dd>${ar([...r].join(' '))}</dd><dt>${L('Dictionnaire', 'Dictionary')}</dt><dd>${esc(DICO[r])}</dd><dt>${L('Dans la sourate', 'In the surah')}</dt><dd>${autres.map(([n, f]) => `1:${n} ${ar(f)}`).join(' · ')}</dd>` : ''}</dl>`;
    },
    ap: () => apparat(sel - 1),
    com: () => { const [a, t, q] = COM[sel - 1]; return `<p class="muted">${esc(lat(q))}</p>${ar(a, 'bloc')}<p>${esc(t)}</p>${auto}<small>${esc(IK(sel))}. ${L('Texte arabe :', 'Arabic text:')} Wikisource, CC BY-SA.</small>`; },
    had: () => HAD.filter(h => h.v.includes(sel)).map(h => hadith(h)).join('') + `<small>${L('Texte arabe et numéros :', 'Arabic text and numbers:')} Wikisource, CC BY-SA.</small>` };

  const choix = () => `<select id="co-sourate" aria-label="${L('Choisir une sourate', 'Choose a surah')}">${NOMS.map((x, i) => `<option value="${i + 1}"${i + 1 === sou ? ' selected' : ''}>${i + 1}. ${esc(nom(i))} (${esc(lat(x[1]))})</option>`).join('')}</select>`;
  const tete = (modes, m) => `<header class="co-tete"><div>${ar('سورة ' + NOMS[sou - 1][0], 'titre')}${choix()}</div><div class="seg" id="co-modes">${modes.map(([k, t]) => `<button data-k="${k}" class="${k === m ? 'on' : ''}">${t}</button>`).join('')}</div></header>`;
  const suite = () => `<p class="co-suite">${sou > 1 ? `<button class="ghost" data-sou="${sou - 1}">${icon('arrow-left', 16)} ${sou - 1}. ${esc(nom(sou - 2))}</button>` : '<span></span>'}${sou < 114 ? `<button class="ghost" data-sou="${sou + 1}">${sou + 1}. ${esc(nom(sou))} ${icon('arrow-right', 16)}</button>` : ''}</p>`;
  function commun(s) {
    const va = n => { [sou, sel] = [n, 1]; mot = null; onglet = 'ap'; vise = true; retiens(); coran(s); };
    s.querySelector('#co-sourate').onchange = e => { va(+e.target.value); s.querySelector('#co-sourate')?.focus(); };
    $$('[data-sou]', s).forEach(b => b.onclick = () => va(+b.dataset.sou));
    if (vise) { vise = false; setTimeout(() => { const v = s.querySelector('.co-v.on'); if (v) sel === 1 ? window.scrollTo(0, 0) : v.scrollIntoView({ block: 'center' }); }); }
  }
  function sourate(s) {
    if (!C) return attente(s, () => { if (sou > 1) sourate(s); });
    const m = mode === 'inter' ? 'par' : mode, i = sou - 1, MODES = [['par', L('Parallèle', 'Parallel')], ['ar', L('Arabe', 'Arabic')], ['tr', L('Traduction', 'Translation')]];
    s.innerHTML = `${tete(MODES, m)}<div class="co-texte m-${m}">${C.bas[i] && m !== 'tr' ? `<p class="co-bas">${ar(C.bas[i])}</p>` : ''}${C.ar[i].map((x, j) => `<div class="co-v${sel === j + 1 ? ' on' : ''}" data-v="${j + 1}">${signe(j + 1)}${m !== 'tr' ? `<div class="co-ar plein" dir="rtl">${ar(x)}</div>` : ''}${m !== 'ar' ? `<p class="co-tr">${C.tr[i][j] ? esc(C.tr[i][j]) : `<span class="muted">${L('Pas de ligne à part dans le livre du traducteur.', 'No separate line in the translator’s book.')}</span>`}</p>` : ''}</div>`).join('')}</div>${suite()}
      <p class="muted">${L('Texte arabe :', 'Arabic text:')} ${TANZIL}. ${TRN}. ${L('Ce livre compte les versets autrement : ils ont été remis en face de l’arabe par calcul, puis vérifiés en partie.', 'That book numbers the verses differently: they were matched to the Arabic by computation, then partly checked.')}</p>
      ${note(L('Le mot à mot, les variantes, le commentaire et les hadiths sont prêts pour la sourate 1 seulement.', 'The word-for-word, variants, commentary and hadiths are ready for surah 1 only.'))}`;
    $$('#co-modes button', s).forEach(b => b.onclick = () => { mode = b.dataset.k; vise = true; sourate(s); });
    $$('.co-v', s).forEach(d => d.onclick = () => { s.querySelector('.co-v.on')?.classList.remove('on'); d.classList.add('on'); sel = +d.dataset.v; retiens(); });
    commun(s);
  }
  function coran(s) {
    if (sou > 1) return sourate(s);
    const MODES = [['inter', L('Interlinéaire', 'Interlinear')], ['par', L('Parallèle', 'Parallel')], ['ar', L('Arabe', 'Arabic')], ['tr', L('Traduction', 'Translation')]];
    const ONG = [['mot', L('Mot', 'Word')], ['ap', L('Apparat', 'Apparatus')], ['com', L('Commentaire', 'Commentary')], ['had', 'Hadiths']];
    const mots = (v, i) => v.map((w, j) => `<button class="co-w${sel === i + 1 && mot && mot[1] === j ? ' sel' : ''}" data-v="${i + 1}" data-m="${j}">${ar(w[0])}${mode === 'inter' ? `<i dir="ltr">${w[1]}</i><em dir="ltr">${esc(L(w[2], w[3]))}</em>` : ''}</button>`).join(' ');
    s.innerHTML = `${tete(MODES, mode)}
      <div class="co-page"><div><div class="co-texte m-${mode}">${V.map((v, i) => `<div class="co-v${sel === i + 1 ? ' on' : ''}" data-v="${i + 1}">${signe(i + 1)}${mode !== 'tr' ? `<div class="co-ar" dir="rtl">${mots(v, i)}</div>` : ''}${mode === 'par' || mode === 'tr' || mode === 'inter' ? `<p class="co-tr">${esc(TR[i])}</p>` : ''}</div>`).join('')}</div>
        <p class="muted">${L('Texte arabe : lecture de Hafs d’après ‘Âsim.', 'Arabic text: reading of Hafs from ʿAsim.')} ${TRN}. ${L('Mot à mot et fiches rédigés pour le programme, à relire.', 'Word-for-word and notes written for the program, to be reviewed.')}</p>
        <details class="co-dix"><summary>${L('Les dix lecteurs, côte à côte', 'The ten readers side by side')}</summary>${DIX}</details>
        ${suite()}</div>
      <aside class="co-volet"><div class="co-ref">${L('Coran', 'Quran')} 1:${sel}</div><div class="seg small vp-tabs" id="co-ong">${ONG.map(([k, t]) => `<button data-k="${k}" class="${k === onglet ? 'on' : ''}">${t}</button>`).join('')}</div><div id="co-corps">${volets[onglet]()}${onglet === 'ap' ? SRC_AP : ''}</div></aside></div>`;
    const refait = () => coran(s);
    $$('#co-modes button', s).forEach(b => b.onclick = () => { mode = b.dataset.k; refait(); });
    $$('#co-ong button', s).forEach(b => b.onclick = () => { onglet = b.dataset.k; refait(); });
    $$('.co-w', s).forEach(b => b.onclick = e => { e.stopPropagation(); sel = +b.dataset.v; mot = [sel, +b.dataset.m]; onglet = 'mot'; refait(); });
    $$('.co-v', s).forEach(d => d.onclick = () => { if (sel !== +d.dataset.v) mot = null; sel = +d.dataset.v; if (onglet === 'mot') onglet = 'ap'; retiens(); refait(); });
    commun(s);
  }

  function hadiths(s) {
    s.innerHTML = `<p class="muted">${L('Chaque hadith est relié aux versets qu’il éclaire.', 'Each hadith is linked to the verses it sheds light on.')}</p><div class="co-hads">${HAD.map(h => hadith(h, true)).join('')}</div>${note(L('Quatre hadiths sur la sourate 1, pour commencer. Les recueils complets (al-Bukhârî, Muslim, Abû Dâwûd, et al-Kâfî côté chiite) ne sont pas encore installés. Texte arabe et numéros : Wikisource, CC BY-SA.', 'Four hadiths on surah 1, to begin with. The full collections (al-Bukhari, Muslim, Abu Dawud, and al-Kafi on the Shia side) are not installed yet. Arabic text and numbers: Wikisource, CC BY-SA.'))}`;
    liens(s, 'had');
  }

  function manuscrits(s) {
    s.innerHTML = `<h3>${L('Feuillets à voir ici', 'Folios to view here')}</h3><p class="muted">${L('Images libres de droits de deux musées. Connexion Internet requise.', 'Free images from two museums. Internet connection required.')}</p><div class="im-grille">${MSS.map((m, i) => `<button class="im-carte" data-i="${i}"><span class="im-img"><img src="${m.i}" alt="" loading="lazy"></span><b>${esc(m.t)}</b><span>${m.d}</span><small>${m.l}<br>${m.m}</small></button>`).join('')}</div>
      <h3>${L('Manuscrits complets, sur le site de leur bibliothèque', 'Whole manuscripts, on their library’s site')}</h3><p class="muted">${L('Le site de la bibliothèque s’ouvre ; les images restent à elle.', 'The library’s site opens; the images remain its own.')}</p><div class="im-liste">${BIB.map((m, i) => `<button class="im-ligne" data-b="${i}"><b>${m.t}</b><span>${[m.d, m.l].filter(Boolean).join(' · ')}</span><small>${m.m}${m.nav ? L(' · s’ouvre dans le navigateur', ' · opens in the browser') + ' ↗' : ''}</small></button>`).join('')}</div><div id="im-grand"></div>`;
    $$('img', s).forEach(x => x.onerror = () => { x.parentNode.textContent = L('Image indisponible hors connexion', 'Image not available offline'); });
    $$('[data-b]', s).forEach(b => b.onclick = () => { const m = BIB[+b.dataset.b]; m.nav ? window.open(m.u, '_blank') : window.MsViewer.open(m.u, { titre: `${m.t} — ${m.m}` }); });
    $$('[data-i]', s).forEach(b => b.onclick = () => {
      const m = MSS[+b.dataset.i], g = s.querySelector('#im-grand'), ferme = () => { g.innerHTML = ''; b.focus(); };
      g.innerHTML = `<div class="im-plein" role="dialog" aria-label="${esc(m.t)}"><div class="mv-bar"><b>${esc(m.t)}</b><span class="muted">${m.d} · ${m.l}</span><a class="ghost" href="${m.u}" target="_blank" rel="noopener">${L('Fiche du musée', 'Museum record')} ↗</a><button id="im-x">${L('Fermer', 'Close')}</button></div><img src="${m.i}" alt="${esc(m.t)}"><p class="muted">${m.m}, ${m.cote}. ${L('Domaine public', 'Public domain')} (CC0).</p></div>`;
      g.querySelector('#im-x').onclick = ferme; g.querySelector('#im-x').focus(); g.onkeydown = e => { if (e.key === 'Escape') ferme(); };
    });
  }

  function auteurs(s) {
    s.innerHTML = note(L('Ces textes ne sont pas encore dans le programme. Voici les premiers retenus, avec l’endroit où l’original et la traduction sont libres.', 'These texts are not in the program yet. Here are the first ones chosen, with where the original and the translation are free.')) + AUT.map(([g, l]) => `<h3>${g}</h3><div class="ia-grille">${l.map(([a, m, t, d, o, tr]) => `<article><b>${esc(lat(a))}</b>${m ? `<span class="muted"> ${L('m.', 'd.')} ${m}</span>` : ''}<i>${esc(lat(t))}</i><p>${d}</p><small>${L('Arabe :', 'Arabic:')} ${o === NON ? L('pas encore trouvé', NON) : o}<br>${L('Traduction :', 'Translation:')} ${tr}</small></article>`).join('')}</div>`).join('');
  }

  function variantes(s) {
    s.innerHTML = `<p class="muted">${L('Sourate 1, verset par verset : ce que lisent les dix lecteurs canoniques, puis les lectures non canoniques.', 'Surah 1, verse by verse: what the ten canonical readers read, then the non-canonical readings.')}</p>
      <div class="va-grille">${AP.map((x, i) => `<article class="co-had"><h3><button class="linkish" data-aller="${i + 1}">${L('Coran', 'Quran')} 1:${i + 1}</button></h3>${apparat(i)}</article>`).join('')}</div>
      <h3>${L('Les dix lecteurs, côte à côte', 'The ten readers side by side')}</h3><div class="co-dix">${DIX}</div>${SRC_AP}`;
    liens(s, 'ap');
  }

  // ---------------------------------------------------------------- recherche et lexique
  const MOTS = V.flatMap((v, i) => v.map((w, j) => ({ w, v: i + 1, m: j })));
  const puce = ({ w, v, m }) => `<button class="lx-mot" data-aller="${v}" data-m="${m}">${ar(w[0])}<i>${w[1]}</i><small>1:${v}</small></button>`;
  // sans voyelles, accents ni signes : « رحمن » trouve « الرَّحْمَٰنِ », « rahman » trouve « raḥmāni »
  // le Coran s'écrit souvent avec un petit alif au-dessus : « العالمين » doit trouver « ٱلْعَٰلَمِينَ », « الصلاة » « ٱلصَّلَوٰةَ »
  const plein = s => s.replace(/[وى]\u0670/g, 'ا').replace(/\u0670/g, 'ا');
  const nu = s => s.normalize('NFD').replace(/[\u0300-\u036f\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/g, '').replace(/ٱ/g, 'ا').replace(/œ/gi, 'oe').replace(/[’‘ʿʾ'-]/g, '').toLowerCase().trim();
  let demande = '';
  let index = null;      // versets sans voyelles ni accents, faits une fois
  function recherche(s) {
    if (!C) return attente(s, () => recherche(s));
    index = index || C.ar.flatMap((v, i) => v.map((x, j) => ({ r: `${i + 1}:${j + 1}`, a: x, t: C.tr[i][j], n: [nu(x), nu(plein(x)), nu(C.tr[i][j])] })));
    const q = nu(demande), m = q ? MOTS.filter(x => [x.w[0], x.w[1], L(x.w[2], x.w[3]), x.w[4]].some(t => nu(t).includes(q))) : [], t = q ? index.filter(x => x.n.some(y => y.includes(q))) : [], MAX = 100;
    s.innerHTML = `<form class="hero-go" autocomplete="off">${icon('search', 18)}<input value="${esc(demande)}" placeholder="${L('Un mot arabe (رحمن) ou français (sentier)', 'An Arabic word (رحمن) or an English one (path)')}" aria-label="${L('Chercher dans le Coran', 'Search the Quran')}" spellcheck="false"><button class="primary">${L('Chercher', 'Search')}</button></form>
      ${q ? `<p class="muted" role="status">${t.length ? L(`${t.length} verset${t.length > 1 ? 's' : ''}`, `${t.length} verse${t.length > 1 ? 's' : ''}`) + (t.length > MAX ? L(`, les ${MAX} premiers ici`, `, the first ${MAX} here`) : '') : m.length ? '' : L('Rien trouvé dans le Coran.', 'Nothing found in the Quran.')}</p>
      ${m.length ? `<h3>${L('Mots de la sourate 1', 'Words of surah 1')}</h3><div class="lx-mots">${m.map(puce).join('')}</div>` : ''}${t.length ? `<h3>${L('Versets', 'Verses')}</h3><div class="m-par co-trouve">${t.slice(0, MAX).map(x => `<div class="co-v"><button class="linkish co-r" data-aller="${x.r}">${x.r}</button><div class="co-ar plein" dir="rtl">${ar(x.a)}</div><p class="co-tr">${esc(x.t)}</p></div>`).join('')}</div>` : ''}` : ''}
      <p class="muted">${L('La recherche porte sur les 114 sourates. Texte arabe :', 'The search covers all 114 surahs. Arabic text:')} ${TANZIL}. ${TRN}.</p>`;
    s.querySelector('form').onsubmit = e => { e.preventDefault(); demande = s.querySelector('input').value; recherche(s); s.querySelector('input').focus(); };
    liens(s, 'ap');
  }
  function lexique(s) {
    const r = Object.keys(DICO).sort((a, b) => a.localeCompare(b, 'ar'));
    s.innerHTML = `<p class="muted">${L(`Les ${r.length} racines de la sourate 1. Clique sur un mot pour l’ouvrir dans le texte.`, `The ${r.length} roots of surah 1. Click a word to open it in the text.`)}</p>
      <div class="ia-grille">${r.map(k => `<article>${ar([...k].join(' '), 'bloc')}<p>${esc(DICO[k])}</p><div class="lx-mots">${MOTS.filter(x => x.w[4] === k).map(puce).join('')}</div></article>`).join('')}</div>
      <small>${L('Fiches rédigées pour le programme, à relire.', 'Notes written for the program, to be reviewed.')}</small>`;
    liens(s, 'ap');
  }

  window.MUSHAF = { pages: { 'mu-lire': coran, 'mu-var': variantes, 'mu-mss': manuscrits, 'mu-rech': recherche, 'mu-aut': auteurs, 'mu-hadith': hadiths, 'mu-lex': lexique }, aller, ref, ou: () => `${sou}:${sel}`, cherche: q => { demande = q; } };
  window.MUSHAF_TEST = { NOMS, N, charge, nu, plein, V, TR, DICO, AP, COM, HAD, MSS, BIB };   // lu par les essais
})();
