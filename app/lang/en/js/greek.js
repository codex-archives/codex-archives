/* Outils pour le grec : normalisation, translittération, morphologie, clavier. */
'use strict';
const Greek = (() => {
  const COMB = /[̀-ͯ]/g;

  /** minuscules, sans accents ni esprits, sigma unique, lettres seules */
  function bare(s) {
    return (s || '').normalize('NFD').replace(COMB, '').toLowerCase()
      .replace(/[ςϲ]/g, 'σ').replace(/[^\p{L}\p{N}]/gu, '');
  }
  /** minuscules en gardant les accents (recherche exacte) */
  function exact(s) {
    return (s || '').normalize('NFC').toLowerCase().replace(/[ςϲ]/g, 'σ').replace(/[^\p{L}\p{M}\p{N}]/gu, '');
  }
  /** pour les textes français / anglais */
  function plain(s) {
    return (s || '').normalize('NFD').replace(COMB, '').toLowerCase().replace(/[’']/g, "'");
  }
  const isGreek = s => /[Ͱ-Ͽἀ-῿]/.test(s || '');

  // ------------------------------------------------------------ translittération (style SBL)
  const MAP = { α:'a', β:'b', γ:'g', δ:'d', ε:'e', ζ:'z', η:'ē', θ:'th', ι:'i', κ:'k', λ:'l', μ:'m', ν:'n',
    ξ:'x', ο:'o', π:'p', ρ:'r', σ:'s', ς:'s', ϲ:'s', τ:'t', υ:'y', φ:'ph', χ:'ch', ψ:'ps', ω:'ō' };
  function translit(word) {
    const d = (word || '').normalize('NFD');
    const chars = []; // {c, rough, upper, iotaSub, diaer}
    for (const ch of d) {
      if (/[̀-ͯ]/.test(ch)) {
        const last = chars[chars.length - 1];
        if (!last) continue;
        if (ch === '̔') last.rough = true;
        else if (ch === 'ͅ') last.isub = true;
        else if (ch === '̈') last.diaer = true;
        continue;
      }
      const low = ch.toLowerCase();
      chars.push({ c: low, upper: low !== ch, rough: false });
    }
    let out = ''; let roughPending = false;
    for (let i = 0; i < chars.length; i++) {
      const a = chars[i], b = chars[i + 1];
      let t;
      if (a.c === 'γ' && b && 'γκξχ'.includes(b.c)) t = 'n';
      else if (b && !b.diaer && 'αεηο'.includes(a.c) && b.c === 'υ') {
        t = { α: 'au', ε: 'eu', η: 'ēu', ο: 'ou' }[a.c]; if (b.rough) roughPending = true; i++;
      } else if (b && !b.diaer && a.c === 'υ' && b.c === 'ι') { t = 'ui'; if (b.rough) roughPending = true; i++; }
      else if (a.c === 'ρ' && a.rough) t = 'rh';
      else t = MAP[a.c] !== undefined ? MAP[a.c] : a.c;
      if (a.c === 'υ' && t === 'y' && i > 0 && false) t = 'u';
      if ((a.rough || roughPending) && a.c !== 'ρ') { t = 'h' + t; roughPending = false; }
      if (a.upper) t = t.charAt(0).toUpperCase() + t.slice(1);
      out += t;
    }
    return out;
  }

  // ------------------------------------------------------------ morphologie (codes Robinson) en français
  const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  const TYPES = { N: 'noun', V: 'verb', A: 'adjective', T: 'article', P: 'personal pronoun', R: 'relative pronoun',
    C: 'reciprocal pronoun', D: 'demonstrative pronoun', K: 'correlative pronoun', I: 'interrogative pronoun',
    X: 'indefinite pronoun', Q: 'correlative or interrogative pronoun', F: 'reflexive pronoun', S: 'possessive adjective' };
  const WORDS = { ADV: 'adverb', CONJ: 'conjunction', COND: 'conditional conjunction', PRT: 'particle',
    PREP: 'preposition', INJ: 'interjection', ARAM: 'Aramaic word', HEB: 'Hebrew word', 'N-PRI': 'indeclinable proper noun',
    'A-NUI': 'indeclinable numeral', 'N-LI': 'indeclinable letter', 'N-OI': 'indeclinable noun' };
  const CASE = { N: 'nominative', G: 'genitive', D: 'dative', A: 'accusative', V: 'vocative' };
  const NUM = { S: 'singular', P: 'plural' };
  const GEN = { M: 'masculine', F: 'feminine', N: 'neuter' };
  const TENSE = { P: 'present', I: 'imperfect', F: 'future', A: 'aorist', R: 'perfect', L: 'pluperfect', X: '' };
  const VOICE = { A: 'active', M: 'middle', P: 'passive', E: 'middle or passive', D: 'middle (deponent)', O: 'passive (deponent)', N: 'middle or passive (deponent)', Q: 'passive', X: '' };
  const MOOD = { I: 'indicative', S: 'subjunctive', O: 'optative', M: 'imperative', N: 'infinitive', P: 'participle', R: 'imperative participle' };
  const SUFF = { C: 'comparative', S: 'superlative', P: 'proper noun', L: 'place', T: 'title', K: 'crasis', I: 'interrogative', N: 'negative', ATT: 'Attic', ABB: 'abbreviated', NUI: 'numeral' };
  function cng(s) {
    const out = [];
    for (const ch of s) {
      if (CASE[ch] && !out.some(x => Object.values(CASE).includes(x))) out.push(CASE[ch]);
      else if (NUM[ch] && !out.some(x => Object.values(NUM).includes(x))) out.push(NUM[ch]);
      else if (GEN[ch]) out.push(GEN[ch]);
    }
    return out;
  }
  function morphFr(code) {
    if (!code) return '';
    if (WORDS[code]) return WORDS[code];
    const parts = code.split('-');
    const head = parts[0];
    if (WORDS[head] && parts.length > 1) return WORDS[head] + ' (' + parts.slice(1).map(p => SUFF[p] || p).join(', ') + ')';
    if (WORDS[head]) return WORDS[head];
    if (head === 'V') {
      let tvm = parts[1] || ''; let second = '';
      if (/^2/.test(tvm)) { second = ' second'; tvm = tvm.slice(1); }
      const [t, v, m] = tvm;
      const bits = [((TENSE[t] || t) + second).trim(), VOICE[v] || v, MOOD[m] || m].filter(Boolean);
      const rest = parts[2] || '';
      if (/^[123]/.test(rest)) bits.push(nth(+rest[0]) + ' pers.', NUM[rest[1]] || '');
      else if (rest) bits.push(...cng(rest));
      parts.slice(3).forEach(p => SUFF[p] && bits.push(SUFF[p]));
      return 'verb: ' + bits.filter(Boolean).join(', ');
    }
    const type = TYPES[head] || head;
    let rest = parts[1] || '';
    const bits = [];
    if (/^[123]/.test(rest)) { bits.push(nth(+rest[0]) + ' pers.'); rest = rest.slice(1); }
    bits.push(...cng(rest));
    parts.slice(2).forEach(p => bits.push(SUFF[p] || p));
    return type + (bits.length ? ': ' + bits.join(', ') : '');
  }

  // ------------------------------------------------------------ nomina sacra : équivalence approchée
  function nsMatch(abbr, full) {
    if (!abbr || !full) return false;
    if (abbr[0] !== full[0] || abbr[abbr.length - 1] !== full[full.length - 1]) return false;
    let j = 0;
    for (const c of full) if (c === abbr[j]) j++;
    return j === abbr.length;
  }

  // ------------------------------------------------------------ clavier polytonique
  const DIAC = {
    smooth: '̓', rough: '̔', acute: '́', grave: '̀', circ: '͂', isub: 'ͅ', diaer: '̈'
  };
  function addDiacritic(text, name) {
    if (!text) return text;
    const chars = [...text.normalize('NFD')];
    // retrouver la dernière lettre de base
    let i = chars.length - 1;
    while (i >= 0 && /[̀-ͯ]/.test(chars[i])) i--;
    if (i < 0) return text;
    const mark = DIAC[name];
    const marks = chars.slice(i + 1);
    const idx = marks.indexOf(mark);
    if (idx >= 0) marks.splice(idx, 1); // bascule
    else {
      // un seul accent tonique, un seul esprit
      const tone = ['́', '̀', '͂'], breath = ['̓', '̔'];
      const group = tone.includes(mark) ? tone : breath.includes(mark) ? breath : [];
      for (let k = marks.length - 1; k >= 0; k--) if (group.includes(marks[k])) marks.splice(k, 1);
      marks.push(mark);
    }
    // ordre canonique : esprit/tréma, accent, iota souscrit
    const order = m => ({ '̈': 0, '̓': 1, '̔': 1, '́': 2, '̀': 2, '͂': 2, 'ͅ': 3 }[m] ?? 4);
    marks.sort((a, b) => order(a) - order(b));
    return (chars.slice(0, i + 1).join('') + marks.join('')).normalize('NFC');
  }
  const LETTERS = 'ς ε ρ τ υ θ ι ο π | α σ δ φ γ η ξ κ λ | ζ χ ψ ω β ν μ';
  function buildKeyboard(container, getInput) {
    container.innerHTML = '';
    const rows = LETTERS.split(' | ').map(r => r.split(' '));
    const mk = (label, title, fn, cls) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.title = title || '';
      if (cls) b.className = cls;
      b.addEventListener('mousedown', e => e.preventDefault());
      b.addEventListener('click', () => { const inp = getInput(); if (!inp) return; fn(inp); inp.dispatchEvent(new Event('input')); inp.focus(); });
      return b;
    };
    const insert = (inp, s) => {
      const a = inp.selectionStart ?? inp.value.length, z = inp.selectionEnd ?? inp.value.length;
      inp.value = inp.value.slice(0, a) + s + inp.value.slice(z);
      inp.selectionStart = inp.selectionEnd = a + s.length;
    };
    const diac = (inp, name) => {
      const a = inp.selectionStart ?? inp.value.length;
      const before = inp.value.slice(0, a), after = inp.value.slice(a);
      const nb = addDiacritic(before, name);
      inp.value = nb + after; inp.selectionStart = inp.selectionEnd = nb.length;
    };
    const lettersBox = document.createElement('div'); lettersBox.className = 'kbd-letters';
    rows.forEach(r => {
      const row = document.createElement('div'); row.className = 'kbd-row';
      r.forEach(l => row.appendChild(mk(l, '', inp => insert(inp, l))));
      lettersBox.appendChild(row);
    });
    const shiftRow = document.createElement('div'); shiftRow.className = 'kbd-row';
    let upper = false;
    const shift = mk('⇧ Shift', 'Capitals', () => {
      upper = !upper; shift.classList.toggle('on', upper);
      lettersBox.querySelectorAll('button').forEach(b => {
        if (b.textContent === 'ς' || b.textContent === 'Σ' && false) return;
        b.textContent = upper ? b.textContent.toUpperCase() : b.textContent.toLowerCase();
      });
    }, 'wide');
    shiftRow.appendChild(shift);
    shiftRow.appendChild(mk('space', '', inp => insert(inp, ' '), 'wide'));
    shiftRow.appendChild(mk('⌫', 'Erase', inp => {
      const a = inp.selectionStart ?? inp.value.length;
      const chars = [...inp.value.slice(0, a)]; chars.pop();
      const nb = chars.join(''); inp.value = nb + inp.value.slice(a); inp.selectionStart = inp.selectionEnd = nb.length;
    }, 'wide'));
    lettersBox.appendChild(shiftRow);
    const diacBox = document.createElement('div'); diacBox.className = 'kbd-diac';
    [['᾿', 'smooth', 'Smooth breathing'], ['῾', 'rough', 'Rough breathing'], ['´', 'acute', 'Acute accent'], ['`', 'grave', 'Grave accent'],
     ['῀', 'circ', 'Circumflex'], ['ͺ', 'isub', 'Iota subscript'], ['¨', 'diaer', 'Diaeresis']].forEach(([l, n, t]) =>
      diacBox.appendChild(mk(l, t + ' (added to the previous letter)', inp => diac(inp, n), 'diac')));
    const help = document.createElement('div'); help.className = 'kbd-help';
    help.textContent = 'Type the letter, then click the breathing or accent: it is added to the previous letter.';
    container.append(lettersBox, diacBox, help);
  }

  // ------------------------------------------------------------ étiquettes AGDT (GLAUx) en français
  const A_POS = { n: 'noun', v: 'verb', t: 'participle', a: 'adjective', d: 'adverb', l: 'article', g: 'particle', b: 'particle', c: 'conjunction',
    r: 'preposition', p: 'pronoun', m: 'numeral', i: 'interjection', e: 'exclamation', x: 'irregular', u: 'punctuation' };
  const A_TENSE = { p: 'present', i: 'imperfect', r: 'perfect', l: 'pluperfect', t: 'future perfect', f: 'future', a: 'aorist' };
  const A_MOOD = { i: 'indicative', s: 'subjunctive', o: 'optative', n: 'infinitive', m: 'imperative', p: 'participle' };
  const A_VOICE = { a: 'active', p: 'passive', m: 'middle', e: 'middle-passive' };
  const A_CASE = { n: 'nominative', g: 'genitive', d: 'dative', a: 'accusative', v: 'vocative', l: 'locative' };
  const A_NUM = { s: 'singular', p: 'plural', d: 'dual' };
  const A_GEN = { m: 'masculine', f: 'feminine', n: 'neuter', c: 'common' };
  function agdtFr(t) {
    if (!t || t.length < 9) return '';
    const [pos, per, num, ten, moo, voi, gen, cas, deg] = t;
    const bits = [];
    if (per !== '-') bits.push(nth(+per) + ' pers.');
    if (A_TENSE[ten]) bits.push(A_TENSE[ten]); if (A_VOICE[voi]) bits.push(A_VOICE[voi]); if (A_MOOD[moo]) bits.push(A_MOOD[moo]);
    if (A_CASE[cas]) bits.push(A_CASE[cas]); if (A_NUM[num]) bits.push(A_NUM[num]); if (A_GEN[gen]) bits.push(A_GEN[gen]);
    if (deg === 'c') bits.push('comparative'); if (deg === 's') bits.push('superlative');
    return (A_POS[pos] || pos) + (bits.length ? ': ' + bits.join(', ') : '');
  }
  function agdtShort(t) {
    if (!t || t.length < 9 || t === 'u') return '';
    const [pos, per, num, ten, moo, voi, gen, cas] = t;
    const P = { n: 'N', v: 'V', t: 'V', a: 'A', d: 'ADV', l: 'T', g: 'PRT', b: 'PRT', c: 'CONJ', r: 'PREP', p: 'P', m: 'NUM', i: 'INJ', e: 'INJ', x: 'X' }[pos] || pos.toUpperCase();
    if (pos === 'v' || pos === 't') {
      const tvm = (ten + voi + moo).toUpperCase().replace(/-/g, '');
      if (moo === 'p') return `V-${tvm}-${(cas + num + gen).toUpperCase().replace(/-/g, '')}`;
      if (moo === 'n') return `V-${tvm}`;
      return `V-${tvm}-${per}${num.toUpperCase()}`.replace(/-$/, '');
    }
    const cng = (cas + num + gen).toUpperCase().replace(/-/g, '');
    return cng ? `${P}-${per !== '-' ? per : ''}${cng}` : P;
  }
  // ------------------------------------------------------------ traits UD (LASLA) en français
  const UD_POS = { NOUN: 'noun', PROPN: 'proper noun', VERB: 'verb', AUX: 'auxiliary', ADJ: 'adjective', ADV: 'adverb', ADP: 'preposition',
    CCONJ: 'conjunction', SCONJ: 'subordinating conjunction', PRON: 'pronoun', DET: 'determiner', NUM: 'numeral', PART: 'particle', INTJ: 'interjection', X: 'other' };
  const UD_V = { Nom: 'nominative', Gen: 'genitive', Dat: 'dative', Acc: 'accusative', Abl: 'ablative', Voc: 'vocative', Loc: 'locative',
    Sing: 'singular', Plur: 'plural', Masc: 'masculine', Fem: 'feminine', Neut: 'neuter', Pres: 'present', Past: 'past', Fut: 'future',
    Imp: 'imperfective', Perf: 'perfective', Pqp: 'pluperfect', Ind: 'indicative', Sub: 'subjunctive', Imper: 'imperative',
    Act: 'active', Pass: 'passive', Fin: '', Inf: 'infinitive', Part: 'participle', Ger: 'gerund', Gdv: 'verbal adjective', Sup: 'supine',
    Cmp: 'comparative', Abs: 'absolute superlative', Pos: '' };
  function udFr(t) {
    if (!t || t === 'u') return '';
    const [pos, feats = ''] = t.split('|', 2).length === 2 ? [t.slice(0, t.indexOf('|')), t.slice(t.indexOf('|') + 1)] : [t, ''];
    const bits = [];
    feats.split('|').forEach(f => {
      const [k, v] = f.split('=');
      if (k === 'Person') bits.push(nth(+v) + ' pers.');
      else if (['Case', 'Number', 'Gender', 'Tense', 'Mood', 'Voice', 'VerbForm', 'Degree'].includes(k) && UD_V[v]) bits.push(UD_V[v]);
    });
    return (UD_POS[pos] || pos) + (bits.length ? ': ' + bits.join(', ') : '');
  }
  function udShort(t) {
    if (!t || t === 'u') return '';
    const pos = t.split('|')[0];
    const f = Object.fromEntries(t.split('|').slice(1).map(x => x.split('=')));
    const ab = { Nom: 'noun', Gen: 'gen', Dat: 'dat', Acc: 'acc', Abl: 'abl', Voc: 'voc', Sing: 'sg', Plur: 'pl', Masc: 'm', Fem: 'f', Neut: 'n',
      Pres: 'pres', Past: 'past', Fut: 'fut', Pqp: 'pqp', Ind: 'ind', Sub: 'subj', Imper: 'impv', Act: 'act', Pass: 'pass', Inf: 'inf', Part: 'part', Ger: 'ger', Gdv: 'adj.v', Sup: 'supine' };
    const parts = [f.Person ? f.Person + 'p' : '', ab[f.Tense] || '', ab[f.Mood] || ab[f.VerbForm] || '', ab[f.Voice] || '', ab[f.Case] || '', ab[f.Number] || '', ab[f.Gender] || ''].filter(Boolean);
    return [pos === 'PROPN' ? 'NPR' : pos, ...parts].join('.');
  }

  // ------------------------------------------------------------ prononciations (érasmienne, koinè restituée, moderne)
  // lecture « à la française » ; l'accent tonique est marqué d'un accent aigu en koinè et en grec moderne
  const VOW = 'αεηιουω';
  function units(word) {
    const d = (word || '').normalize('NFD'); const ch = [];
    for (const c of d) {
      if (/[̀-ͯ]/.test(c)) { const l = ch[ch.length - 1]; if (!l) continue;
        if (c === '̔') l.rough = true; else if (c === 'ͅ') l.isub = true; else if (c === '̈') l.diaer = true;
        else if ('́̀͂'.includes(c)) l.acc = true; continue; }
      const low = c.toLowerCase(); if (!/\p{L}/u.test(low)) continue;
      ch.push({ c: low === 'ς' || low === 'ϲ' ? 'σ' : low, rough: false, acc: false });
    }
    const out = [];
    for (let i = 0; i < ch.length; i++) {
      const a = ch[i], b = ch[i + 1];
      if (b && !b.diaer && ((/[αεοη]/.test(a.c) && b.c === 'υ') || (/[αεου]/.test(a.c) && b.c === 'ι'))) {
        out.push({ g: a.c + b.c, rough: a.rough || b.rough, acc: a.acc || b.acc, isub: false }); i++;
      } else out.push({ g: a.c, rough: a.rough, acc: a.acc, isub: a.isub });
    }
    return out;
  }
  const FRONT = /^(ε|η|ι|υ|ει|οι|αι|υι)/;
  const VOIC = /^(β|γ|δ|ζ|λ|μ|ν|ρ|α|ε|η|ι|ο|υ|ω)/;
  function pron(word, sys) {
    if (!sys || sys === 'sbl') return translit(word);
    const U = units(word); let out = '';
    for (let i = 0; i < U.length; i++) {
      const u = U[i], n = U[i + 1] ? U[i + 1].g : '', p = U[i - 1] ? U[i - 1].g : '';
      let t;
      const er = sys === 'erasme', ko = sys === 'koine', mo = sys === 'moderne';
      switch (u.g) {
        case 'α': t = 'a'; break; case 'ε': t = 'é'; break; case 'ο': t = 'o'; break; case 'ι': t = 'i'; break;
        case 'η': t = mo ? 'i' : 'è'; break;
        case 'ω': t = er ? 'ô' : 'o'; break;
        case 'υ': t = mo ? 'i' : 'u'; break;
        case 'ει': t = er ? 'ei' : 'i'; break;
        case 'οι': t = er ? 'oï' : ko ? 'u' : 'i'; break;
        case 'αι': t = er ? 'aï' : 'è'; break;
        case 'υι': t = er ? 'ui' : 'i'; break;
        case 'ου': t = 'ou'; break;
        case 'αυ': case 'ευ': case 'ηυ': {
          const base = u.g === 'αυ' ? 'a' : u.g === 'ευ' ? 'é' : (mo ? 'i' : 'è');
          t = er ? base + (u.g === 'αυ' ? 'ou' : 'u') : base + (n && VOIC.test(n) ? 'v' : 'f'); break; }
        case 'β': t = er ? 'b' : 'v'; break;
        case 'γ': t = 'γκξχ'.includes(n[0] || '') ? 'n' : er ? 'g' : FRONT.test(n) ? 'y' : 'gh'; break;
        case 'δ': t = er ? 'd' : 'dh'; break;
        case 'ζ': t = er ? 'dz' : 'z'; break;
        case 'θ': t = 'th'; break; case 'κ': t = 'k'; break; case 'λ': t = 'l'; break; case 'μ': t = 'm'; break;
        case 'ν': t = 'n'; break; case 'ξ': t = 'ks'; break;
        case 'π': t = 'p'; break; case 'ρ': t = 'r'; break;
        case 'σ': t = n && /^[βγδμ]/.test(n) && !er ? 'z' : 's'; break;
        case 'τ': t = 't'; break; case 'φ': t = er ? 'ph' : 'f'; break;
        case 'χ': t = 'kh'; break; case 'ψ': t = 'ps'; break;
        default: t = u.g;
      }
      if (mo && u.g === 'π' && p === 'μ') t = i === 1 ? 'b' : 'b';
      if (mo && u.g === 'τ' && p === 'ν') t = 'd';
      if (mo && u.g === 'κ' && p === 'γ') t = 'g';
      if (er && u.rough) t = 'h' + t;
      if (u.isub && er) t += 'i';
      if (u.acc && !er) t = t.replace(/[aeéèiouô]/, m => ({ a: 'á', e: 'é', é: 'é', è: 'è', i: 'í', o: 'ó', u: 'ú', ô: 'ó' }[m]));
      out += t;
    }
    if (sys === 'moderne') out = out.replace(/^mb/, 'b').replace(/^nd/, 'd');
    return out.replace(/ss/g, 's');
  }
  /** clé phonétique : rapproche les graphies latines possibles (« theos », « théos », « thèos »…) */
  function phonKey(s) {
    return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/ph/g, 'f').replace(/ch|kh|x(?=[aeiou])/g, 'K').replace(/ks|x/g, 'X').replace(/th/g, 'T').replace(/ps/g, 'P')
      .replace(/dh/g, 'd').replace(/gh/g, 'g').replace(/c/g, 'k').replace(/y/g, 'i').replace(/w/g, 'o')
      .replace(/[^a-zA-Z]/g, '').replace(/(.)\1+/g, '$1').replace(/^h/, '');
  }
  const PHON_SYS = { sbl: 'Scholarly transliteration', erasme: 'Erasmian (academic)', koine: 'Reconstructed Koine (1st c.)', moderne: 'Modern Greek' };

  // ------------------------------------------------------------ morphologie latine (PROIEL)
  const L_POS = { 'A-': 'adjective', 'Df': 'adverb', 'S-': 'article', 'Ma': 'numeral', 'Mo': 'ordinal', 'Nb': 'noun', 'Ne': 'proper noun', 'C-': 'conjunction', 'G-': 'subordinator',
    'Pd': 'demonstrative', 'Px': 'indefinite pronoun', 'Pi': 'interrogative pronoun', 'Pp': 'personal pronoun', 'Pk': 'reflexive pronoun', 'Pr': 'relative pronoun', 'Ps': 'possessive', 'Pt': 'reflexive possessive', 'Pc': 'reciprocal pronoun',
    'R-': 'preposition', 'V-': 'verb', 'I-': 'interjection', 'Du': 'interrogative adverb', 'Dq': 'relative adverb', 'F-': 'foreign word', 'N-': 'particle', 'X-': '?' };
  const L_SHORT = { 'A-': 'ADJ', 'Df': 'ADV', 'Ma': 'NUM', 'Mo': 'NUM', 'Nb': 'N', 'Ne': 'NPR', 'C-': 'CONJ', 'G-': 'CONJ', 'Pd': 'DEM', 'Px': 'PRON', 'Pi': 'INT', 'Pp': 'PRON', 'Pk': 'PRON', 'Pr': 'REL', 'Ps': 'POSS', 'Pt': 'POSS', 'Pc': 'PRON', 'R-': 'PREP', 'V-': 'V', 'I-': 'INTJ', 'Du': 'ADV', 'Dq': 'ADV', 'F-': 'FRGN' };
  const L_T = { p: 'present', i: 'imperfect', r: 'perfect', l: 'pluperfect', t: 'future perfect', f: 'future' };
  const L_M = { i: 'indicative', s: 'subjunctive', m: 'imperative', n: 'infinitive', p: 'participle', d: 'gerund', g: 'verbal adjective', u: 'supine' };
  const L_V = { a: 'active', p: 'passive' };
  const L_C = { n: 'nominative', g: 'genitive', d: 'dative', a: 'accusative', v: 'vocative', b: 'ablative', l: 'locative' };
  const L_G = { m: 'masculine', f: 'feminine', n: 'neuter', p: 'masc./fem.', o: 'masc./neut.', r: 'fem./neut.', q: 'all genders' };
  const L_N = { s: 'singular', p: 'plural' };
  function latParse(code) {
    const [pos, m = ''] = (code || '').split(':'); const g = k => m[k] && m[k] !== '-' ? m[k] : '';
    return { pos, per: g(0), num: g(1), tense: g(2), mood: g(3), voice: g(4), gen: g(5), cas: g(6) };
  }
  function latMorphFr(code) {
    if (!code) return '';
    const p = latParse(code);
    const bits = [p.per ? nth(+p.per) + ' person' : '', L_T[p.tense], L_M[p.mood], L_V[p.voice], L_C[p.cas], L_N[p.num], L_G[p.gen]].filter(Boolean);
    return (L_POS[p.pos] || p.pos) + (bits.length ? ': ' + bits.join(', ') : '');
  }
  function latMorphShort(code) {
    if (!code) return '';
    const p = latParse(code);
    const T = { p: 'P', i: 'I', r: 'R', l: 'L', t: 'T', f: 'F' }, M = { i: 'I', s: 'S', m: 'M', n: 'N', p: 'P', d: 'D', g: 'G', u: 'U' };
    if (p.pos === 'V-') return 'V-' + (T[p.tense] || '') + (p.voice || '').toUpperCase() + (M[p.mood] || '') + (p.per ? '-' + p.per + (p.num || '').toUpperCase() : (p.cas ? '-' + (p.cas + p.num + p.gen).toUpperCase() : ''));
    const base = L_SHORT[p.pos] || p.pos;
    return p.cas ? base + '-' + (p.cas + p.num + p.gen).toUpperCase() : base;
  }
  return { bare, exact, plain, isGreek, translit, morphFr, nsMatch, addDiacritic, buildKeyboard, agdtFr, agdtShort, udFr, udShort, pron, phonKey, PHON_SYS, latMorphFr, latMorphShort };
})();
