// Fabrique lang/en/ : copie du code avec les textes anglais de en.json. Usage : node traduire.mjs <dossier app>
import fs from 'fs'; import path from 'path'; import {fileURLToPath} from 'url'; import {walk,html,opt} from './unites.mjs';
const here=path.dirname(fileURLToPath(import.meta.url)),A=(process.argv[2]||'app').replace(/\/?$/,'/'),O=A+'lang/en/';
const T=JSON.parse(fs.readFileSync(path.join(here,'en.json'),'utf8')),used=new Set(),miss=new Map();
const IGN=/^(SELECT|UNION|DROP|CREATE|(EN|LA) ·|· EN|[a-z]{1,4} [a-z]{1,4} [a-z]{1,4} )|^\S{3,5}$|Bailly 2020, ©/;
// une traduction ne contient que du texte : ni balise, ni code, ni caractère invisible (elle est recopiée dans le programme)
for(const [k,v] of Object.entries(T)){const c=(s,x)=>s.split(x).length;const ph=s=>[...s.matchAll(/⟦\d+⟧/g)].map(m=>m[0]);
  const no=typeof v!=='string'?'pas du texte':['<','>','`','${','\\','"'].find(x=>c(v,x)>c(k,x))||(/[\u0000-\u0009\u000b-\u001f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/.test(v)?'caractère invisible':'')||(/&(?!amp;|lt;|gt;|nbsp;)[#\w]+;/.test(v)?'entité HTML':'')||(/javascript:/i.test(v)?'javascript:':'')||(ph(v).some(x=>!ph(k).includes(x))?'repère inconnu':'');
  if(no){console.error('TRADUCTION REFUSÉE ('+no+') :',k.slice(0,80));process.exit(1)}}
const FR=/[À-ÿœ]|(^|[\s(])(le|la|les|de|du|des|un|une|et|en|pour|dans|sur|par|ton|tes|est)(?=[\s,.)]|$)/i;
// mots courts, propres à un fichier
const LOC={
 'js/greek.js':{nom:'noun',verbe:'verb',adjectif:'adjective',adverbe:'adverb',conjonction:'conjunction',particule:'particle',nominatif:'nominative',datif:'dative',accusatif:'accusative',vocatif:'vocative',singulier:'singular',pluriel:'plural',masculin:'masculine',neutre:'neuter',imparfait:'imperfect',futur:'future',aoriste:'aorist',parfait:'perfect','plus-que-parfait':'pluperfect',actif:'active',moyen:'middle',passif:'passive',indicatif:'indicative',subjonctif:'subjunctive',optatif:'optative',infinitif:'infinitive',participe:'participle',comparatif:'comparative',superlatif:'superlative',lieu:'place',titre:'title',crase:'crasis',interrogatif:'interrogative',attique:'Attic',' second':' second',espace:'space',pronom:'pronoun',ponctuation:'punctuation','moyen-passif':'middle-passive',locatif:'locative',duel:'dual',commun:'common',auxiliaire:'auxiliary',autre:'other',ablatif:'ablative',imperfectif:'imperfective',perfectif:'perfective',supin:'supine',subordonnant:'subordinator',possessif:'possessive','masc./neutre':'masc./neut.'},
 'js/library-ui.js':{grec:'Greek',anglaise:'English',grecque:'Greek',latine:'Latin'},
 'js/fathers.js':{grec:'Greek'},
 'js/explore.js':{Papyrus:'Papyrus'},
 'js/think-data.js':{assis:'sitting',debout:'standing',interroge:'asks questions',galope:'gallops'},
 'js/shell.js':{introuvable:'not found'},
 'js/canon.js':{liste:'list',concile:'council',manuscrit:'manuscript'},
 'js/app.js':{formes:'forms'},'core.js':{interdit:'forbidden',introuvable:'not found',erreur:'error','adresse invalide':'invalid address'},
};
// verbes écrits sur les flèches des schémas
const LIEN={participe:'participates in',informe:'informs',est:'is',unit:'unites',engendre:'begets',spire:'breathes forth',radicalise:'radicalizes',rayonnent:'radiate',communiquent:'communicate',puis:'then',enfante:'gives birth to',sauve:'saves',contemple:'contemplates',ordonne:'orders',compose:'composes',enveloppe:'envelops',confie:'entrusts',forment:'form',composent:'make up',corporel:'corporeal',incorporel:'incorporeal',sensible:'sensitive',insensible:'insensitive',raisonnable:'rational',irrationnel:'irrational',individus:'individuals',contraires:'contraries',subcontraires:'subcontraries',contradictoires:'contradictories',subalternes:'subalterns',retient:'holds back',combat:'fights',dirige:'directs',meut:'moves',contre:'against',vers:'toward',tension:'tension',procession:'procession'};
const SKIP={'js/langue-ui.js':['Français'],'js/notes.js':['Général'],'js/notegraph.js':['Général']};
// retouches propres à l'anglais : [fichier, avant, après, nombre]
const nth="const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');";
const ROM="function roman(n) { return n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'); }";
const OT={GEN:'Gen',EXO:'Ex',LEV:'Lev',NUM:'Num',DEU:'Deut',JOS:'Josh',JDG:'Judg',RUT:'Ruth','1SA':'1 Sam','2SA':'2 Sam','1KI':'1 Kgs','2KI':'2 Kgs','1CH':'1 Chr','2CH':'2 Chr',EZR:'Ezra',NEH:'Neh',EST:'Esth',JOB:'Job',PSA:'Ps',PRO:'Prov',ECC:'Eccl',SNG:'Song',ISA:'Isa',JER:'Jer',LAM:'Lam',EZK:'Ezek',DAN:'Dan',HOS:'Hos',JOL:'Joel',AMO:'Amos',OBA:'Obad',JON:'Jonah',MIC:'Mic',NAM:'Nah',HAB:'Hab',ZEP:'Zeph',HAG:'Hag',ZEC:'Zech',MAL:'Mal'};
const AB={Mc:'Mk',Lc:'Lk',Ac:'Acts',Rm:'Rom','1 Co':'1 Cor','2 Co':'2 Cor',Ga:'Gal',Ep:'Eph',Ph:'Phil','1 Th':'1 Thess','2 Th':'2 Thess','1 Tm':'1 Tim','2 Tm':'2 Tim',Tt:'Titus',Phm:'Phlm','Hé':'Heb',Jc:'Jas','1 P':'1 Pet','2 P':'2 Pet',Jud:'Jude',Ap:'Rev',Sg:'Wis'};
const FIX=[
 ['index.html','<html lang="fr">','<html lang="en">',1],['index.html','>FR</button>','>EN</button>',1],
 ['index.html','<button data-gl="fr" class="on">','<button data-gl="fr">',2],['index.html','<button data-gl="en">','<button data-gl="en" class="on">',2],
 ['index.html','<button data-trl="fr" class="on">','<button data-trl="fr">',1],['index.html','<button data-trl="en">','<button data-trl="en" class="on">',1],
 ['js/app.js',/const OT_FR = \{[^}]*\};/,'const OT_FR = '+JSON.stringify(OT)+';',1],
 ['js/app.js',"trc: 'LSG', mode: 'inter', gl: 'fr'","trc: 'BSB', mode: 'inter', gl: 'en'",1],
 ['js/app.js',/const centLabel = c => .*/,nth+" const centLabel = c => { const r = Math.round(c); return r >= 1 && r <= 16 ? nth(r) : '?'; };",1],
 ['js/app.js',"const r = d.match(/^([IVX]+)e/); if (r) { const r2 = d.match(/[-–]([IVX]+)e/); return r2 ? (ROMAN[r[1]] + ROMAN[r2[1]]) / 2 : ROMAN[r[1]]; }","const r = d.match(/^(\\d+)(?:st|nd|rd|th)/); if (r) { const r2 = d.match(/[-–](\\d+)(?:st|nd|rd|th)/); return r2 ? (+r[1] + +r2[1]) / 2 : +r[1]; }",1],
 ['js/app.js',"!/s\\.$/.test(m.date)","!/c\\.$|unknown/.test(m.date)",1],
 ['js/app.js',"fr: t, en: (h[c][v].en || [])[i] || ''","fr: (h[c][v].en || [])[i] || t, en: t",1],
 ['js/app.js',"${esc(w.fr || '—')}${w.en ? ` <span class=\"muted\">(${esc(w.en)})</span>` : ''}","${esc(w.en || '—')}${w.fr ? ` <span class=\"muted\">(${esc(w.fr)})</span>` : ''}",1],
 ['js/canon.js',"const r = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9 }; const m = d.match(/^([IVX]+)e/); if (m) return (r[m[1]] - 1) * 100 + 50;","const m = d.match(/^(\\d+)(?:st|nd|rd|th)/); if (m) return (+m[1] - 1) * 100 + 50;",1],
 ['js/app.js',"trOpts, 'LSG'","trOpts, 'BSB'",1],
 // le dictionnaire grec-anglais passe devant le grec-français
 ['js/app.js','<button data-d="bailly" class="on">Bailly</button><button data-d="lsj">LSJ</button>','<button data-d="lsj" class="on">LSJ</button><button data-d="bailly">Bailly</button>',1],['js/app.js',"showDict('bailly');","showDict('lsj');",1],
 ['js/app.js',"<b>${esc(li[0] || '—')}</b> · <span class=\"muted\">${esc(li[1] || '')}</span>","<b>${esc(li[1] || '—')}</b> · <span class=\"muted\">${esc(li[0] || '')}</span>",1],
 ['js/app.js',/(<dt>Meaning \(French.*\n)(.*<dt>Meaning \(English.*\n)/,'$2$1',1],
 ['js/app.js',/(<div><h3>Bailly 2020 .*?<\/div>)(<div><h3>LSJ .*?<\/div>)(<\/div>`;)/,'$2$1$3',1],
 ['js/library-ui.js',"[['bailly', 'Bailly'], ['lsj', 'LSJ']]","[['lsj', 'LSJ'], ['bailly', 'Bailly']]",1],['js/library-ui.js',/\[(\['bailly', 'Bailly 2020[^\]]*\]), (\['lsj'[^\]]*\])\]/,'[$2, $1]',1],
 ['js/library-ui.js',/(\s*<dt>Gloss FR.*)(\n\s*<dt>Gloss EN.*)/,'$2$1',1],
 ['js/canon.js','const BOOKS = [','const AB = k => ('+JSON.stringify(AB)+')[k] || k;\nconst BOOKS = [',1],
 ['js/canon.js','.map(b => b[0]);\n  info(','.map(b => AB(b[0]));\n  info(',1],['js/canon.js','<span>${esc(k)}</span>','<span>${esc(AB(k))}</span>',1],['js/canon.js','— ${esc(k)}:','— ${esc(AB(k))}:',1],['js/canon.js','>${esc(b[0])}</button>','>${esc(AB(b[0]))}</button>',1],
 ['js/explore.js',/function roman\(n\) \{.*/,ROM,1],['js/fathers.js',/function roman\(n\) \{.*/,ROM,1],['js/library-ui.js',/function roman\(n\) \{.*/,ROM,1],
 ['js/explore.js',/fr: `\$\{\/Latran\/.*?\$\{c\.place\} \(\$\{c\.year\}\)`/,'fr: `Council of ${c.place} (${c.year})`',1],
 ['js/explore.js',"c.ecum + 'ᵉ'","roman(c.ecum)",1],['js/explore.js',/(?<=wikiBlock\(box, .*, )'fr'(?=\);)/g,"'en'",4],['js/explore.js',"' av.'","' BC'",1],['js/explore.js',"'Persecution under Decius', 'Persecution under Decius'","'Persecution under Decius', 'Decian persecution'",1],
 ['js/greek.js',"  const TYPES = {","  "+nth+"\n  const TYPES = {",1],['js/greek.js',/(rest\[0\]|per|v|p\.per) \+ 'e pers\.'/g,"nth(+$1) + ' pers.'",4],['js/greek.js',"p.per + 'e personne'","nth(+p.per) + ' person'",1],
 ['js/library-ui.js',"gl: 'fr', trl: 'fr'","gl: 'en', trl: 'en'",1],['js/library-ui.js',"${esc(r.fr || r.en || '')}","${esc(r.en || r.fr || '')}",1],["js/library-ui.js","<b>${esc(lem.fr || '—')}</b> · <span class=\"muted\">${esc(lem.en || '')}</span>","<b>${esc(lem.en || '—')}</b> · <span class=\"muted\">${esc(lem.fr || '')}</span>",1],
 ['js/shell.js',"libTrl: 'fr', libGl: 'fr'","libTrl: 'en', libGl: 'en'",1],['js/shell.js',"ntTr: 'LSG', ntGl: 'fr', firstLang: 'fr'","ntTr: 'BSB', ntGl: 'en', firstLang: 'en'",1],['js/shell.js','id=\\"p-lang\\">','id=\\"p-lang\\">',0],
 ['js/shell.js','id="p-lang">French<','id="p-lang">English<',1],
 ['js/news.js',/  \['Biblical archaeology \(FR\).*\n/,'',1],
 ['js/private.js',/'Début'/g,"'Start'",4],
 ['js/notes.js',"const N = {","const fl = f => f === 'Général' ? 'General' : f;\nconst N = {",1],['js/notes.js',"N.folders.map(f => [f, f])","N.folders.map(f => [f, fl(f)])",1],['js/notes.js',"<option${f === n.folder ? ' selected' : ''}>${esc(f)}</option>","<option value=\"${esc(f)}\"${f === n.folder ? ' selected' : ''}>${esc(fl(f))}</option>",1],
 ['js/notes.js',/esc\(n\.folder \|\| '[^']*'\)/g,"esc(fl(n.folder || 'Général'))",1],
];
const cb=f=>(u,i)=>{
  if(/^(cle|mem|imp)$/.test(i.ctx))return null; const loc=LOC[f]&&LOC[f][u];
  if(/^(cmp|call:)/.test(i.ctx)&&!(loc&&i.ctx==='cmp'))return null;
  if(SKIP[f]&&SKIP[f].includes(u))return null;
  if(loc)return loc; if(i.ctx==='lien'&&/think-data/.test(f)){if(LIEN[u])return LIEN[u];if(!T[u]&&!/\d/.test(u))console.log('LIEN sans traduction',u)} if(Object.hasOwn(T,u)){used.add(u);return T[u]}
  if(FR.test(u)&&u.length>2&&!IGN.test(u))miss.set(f+' '+u,1); return null};
opt.punct=true;
fs.rmSync(O+'js',{recursive:true,force:true});fs.mkdirSync(O+'js',{recursive:true});
const files=['index.html',...fs.readdirSync(A+'js').filter(f=>!/^(icons|libtr|splash|mushaf[\w-]*)\.js$/.test(f)).map(f=>'js/'+f),'library.js','updater.js','safeget.js','garde.js','controle.js','core.js','prep.js','bailly.js'];
let bad=0;
for(const f of files){
  let s=fs.readFileSync(A+f,'utf8');s=f.endsWith('.html')?html(s,cb(f)):walk(s,cb(f));
  s=s.replaceAll("'fr-FR'","'en-US'");
  for(const [g,a,b,n] of FIX){if(g!==f||!n)continue;const c=typeof a==='string'?s.split(a).length-1:(s.match(a.global?a:new RegExp(a.source,a.flags+'g'))||[]).length;if(c!==n){console.log('RETOUCHE',f,c,'≠',n,String(a).slice(0,90));bad++}s=typeof a==='string'?s.split(a).join(b):s.replace(a,b)}
  fs.writeFileSync(O+f,s)}
const un=Object.keys(T).filter(k=>!used.has(k));if(un.length)console.log('traductions inutilisées :',un.length,un.slice(0,12));
if(miss.size){console.log('SANS TRADUCTION :',miss.size);console.log([...miss.keys()].slice(0,80).join('\n'))}
console.log(files.length,'fichiers,',used.size,'textes');process.exitCode=bad?1:0;
