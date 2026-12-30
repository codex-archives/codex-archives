"""Ajoute à councils_neuf.sqlite les traductions trouvées et mises en face automatiquement (auto/). usage: appliquer2.py EN.pkl FR.pkl"""
import sys, json, sqlite3, pickle, os, re
P='/home/codex/nt/public/'; A=P+'app/data/'; out=P+'traductions/councils_neuf.sqlite'
W={w['id']:w for w in json.load(open(P+'traductions/works.json'))}
notes=json.load(open(P+'i18n/notes.json',encoding='utf8'))
x=sqlite3.connect(out); x.execute("ATTACH '%slibrary.sqlite' AS m"%A); x.execute("ATTACH '%slibrary_corpus.sqlite' AS c"%A)
if 'fr' not in [r[1] for r in x.execute('pragma table_info(wsup)')]: x.execute('ALTER TABLE wsup ADD COLUMN fr INT DEFAULT 0')
tid=x.execute('select max(id) from main.tr').fetchone()[0]+500000
NOMS=[('Leconte de Lisle|LECONITE','Leconte de Lisle'),('COUSIN|TOME (ONZ|HUIT|SEPT)','Victor Cousin'),('TOME SECOND','Fr. Dehèque'),('MIRMONT','H. de La Ville de Mirmont'),('CHAUSSARD','P. Chaussard'),('LEMAISTRE','Félix Lemaistre'),('LAFAYE','Georges Lafaye'),('HOEFER','Ferdinand Hoefer'),('HALÉVY','Léon Halévy'),('GIGUET','P. Giguet'),('NISA|ISA RI','sous la direction de D. Nisard'),('LIEZ','Liez, Dubois, Verger et Corpet'),('SS.{1,4}N.{1,4}AU|Pessonn','Émile Pessonneaux'),('HUMBERT','Louis Humbert'),('BLANCHET','Blanchet'),('DUPATY','Cabaret-Dupaty'),('CLAVIER','É. Clavier'),('FAUSTIN','Faustin Colin'),('LITTR','É. Littré'),('^(PAR )?RICARD','D. Ricard'),('SOCIÉTÉ DE PROF','une société de professeurs'),('N. A. DUBOIS','N. A. Dubois'),('TARDIEU','Amédée Tardieu'),('BÉTOLAUD','Victor Bétolaud'),('membre de l','un membre de l’Université'),('BARBIER','Charles Barbier'),('CHOTARD','Henry Chotard'),('VALATOUR','M. A. Valatour'),('COURDAVEAUX','V. Courdaveaux'),('CHARPENTIER','J.-P. Charpentier'),('BUCHON','J.-A.-C. Buchon'),('BURNOUF','J.-L. Burnouf'),('SALLUSTE|HORACE ART|^ΤΟΜΕ',''),('Toulet','R. Tourlet'),('Anonymus','anonyme'),('Lewis Evans','Lewis Evans'),('Banks J','J. Banks, J. M. Chapman'),('Gantillon','P. J. F. Gantillon'),('Banks','J. Banks'),('Aubrey Stewart George','Aubrey Stewart, George Long'),('Shuckburg$','Evelyn Shirley Shuckburgh')]
def propre(q):
    q=' '.join(q.split())
    for a,b in NOMS:
        if re.search(a,q,re.I): return b
    return q.strip(' .,')
SRC=lambda s: s['src']+(', CC BY-SA 4.0' if s['src']=='Open Greek and Latin' else '')
IA=json.load(open(P+'traductions/resultats/credits.json',encoding='utf8')) if os.path.exists(P+'traductions/resultats/credits.json') else {}
ANCIEN=re.compile(r"^Cayo|^Lucio|^Aulo|^Quinto|Soranos|Moschion|Frontinus|Vegetius|Possidius|Cassius Dio|Aeschines|Hypsicles|Terentius|Lucretius|College|^\d|Library|Museum|Press|Statesman|Marmontel|^Anon",re.I)
sys.path.insert(0,P+'traductions/auto'); import corrige; COR={}
def net(t,s,lang):
    """texte lu par OCR : fautes évidentes corrigées"""
    if lang not in COR: COR[lang]=corrige.Cor(lang)
    return COR[lang].texte(t)
def cia(s,lang):
    x=IA.get(s['f']) or dict(t=s.get('titre',''),an=s['an'],qui=[])
    q=[z.replace('sous la direction de','under the direction of').replace('abbé ','Abbé ').replace('comte de','Count of') if lang=='en' else z for z in [re.sub(r'^M\.? (?=Nisard)|\bedt\b ?','',y).strip() for y in x['qui'] if not ANCIEN.search(y)][:2]]
    t=re.sub(r'\s*\[(microform|electronic)[^\]]*\]','',x['t']); t=re.split(r' [:;/] |, (?=trad|suivi|publi|avec|with|tr\.)|: (?=trad|pub|avec|with)',t)[0].strip(' .,;:'); t=re.sub(r'(?i)[ ,]+(nouvellement )?tradu(ite?|ction|zione).*','',t).strip(' ,.(') or t; t=t[:70].rsplit(' ',1)[0]+'…' if len(t)>72 else t
    g=('« '+t+' »') if lang=='fr' else '“'+t+'”'
    return ', '.join(z for z in (g,', '.join(q),x['an'],'Internet Archive') if z)
def credit(src,lang):
    a=[];b=[]
    for s,_ in sorted(src,key=lambda z:-z[1])[:3]:
        if s.get('ia'): a.append(cia(s,'fr')); b.append(cia(s,'en')); continue
        q=propre(s['qui']); an=s['an']
        t=(f'{q} ({an})' if q and an else q or (f'({an})' if an else ''))
        if s['src'].startswith('Pères'): fa='celle de la partie Pères'+(', automatique' if 'IA' in s['src'] else ''); ea='the one in the Fathers section'+(', machine translation' if 'IA' in s['src'] else '')
        else: fa=(t+', ' if t else '')+SRC(s); ea=((t+', ' if t else '')+SRC(s)).replace('anonyme','anonymous').replace('Projet Gutenberg','Project Gutenberg').replace('sous la direction de','under the direction of').replace('une société de professeurs','a group of teachers').replace('un membre de l’Université','a member of the University').replace('domaine public (texte lu par OCR)','public domain (text read by OCR)').replace('domaine public','public domain')
        a.append(fa); b.append(ea)
    return ' ; '.join(dict.fromkeys(a)),'; '.join(dict.fromkeys(b))
st={}
for lang,f in(('en',sys.argv[1]),('fr',sys.argv[2])):
    R={}
    for g_ in f.split(','): R.update(pickle.load(open(g_,'rb')))
    col='en' if lang=='en' else 'fr'; n=0; mots=0
    for wid,r in R.items():
        b='c' if wid>=10000 else 'm'; old=x.execute('select en,note,fr from wsup where work_id=?',(wid,)).fetchone()
        if lang=='en' and old and old[0]: continue
        oc=any(z.get('ia') or 'OCR' in z['src'] for z,_ in r['src']); at={pid:(net(t,None,lang) if oc else t) for pid,_,t,_ in r['fin']}; cur=None; o=0
        ps=x.execute(f'select p.id,p.ref,p.tr_en,p.tr_fr,q.ref,q.en,q.fr from {b}.passages p left join main.pmap q on q.passage_id=p.id where p.work_id=? order by p.ord',(wid,)).fetchall()
        fins={z for _,z in r['fins']}
        for i,(pid,ref,e0,f0,qr,qe,qf) in enumerate(ps):
            if pid in at: tid+=1; o+=1; x.execute('INSERT INTO main.tr VALUES(?,?,?,?,?,?)',(tid,wid,lang,qr or ref,o,at[pid])); cur=tid
            e=qe if qr is not None else e0; g=qf if qr is not None else f0
            if cur:
                if lang=='en': e=cur
                else: g=cur
                x.execute('INSERT OR REPLACE INTO main.pmap VALUES(?,?,?,?)',(pid,qr or ref,e,g))
            if i in fins: cur=None                      # fin d'une partie traduite
        c1,c2=credit(r['src'],lang); inc=r['cov']<.9; ia=any(z.get('ia') for z,_ in r['src']); lu=' ; texte lu par OCR' if ia else ''; lue='; text read by OCR' if ia else ''
        a=('Traduction anglaise : ' if lang=='en' else 'Traduction française : ')+c1+(' ; incomplète' if inc else '')+lu+('' if r.get('verset') else ' ; mise en face automatique')
        z=('English translation: ' if lang=='en' else 'French translation: ')+c2+('; incomplete' if inc else '')+lue+('' if r.get('verset') else '; aligned automatically')
        base=old[1] if old else (x.execute(f"select note from {'main' if b=='m' else 'c'}.wmeta where work_id=?",(wid,)).fetchone() or [None])[0]
        if base and base.startswith('Traduction anglaise à lire') and lang=='en': base=None
        nt=(base+' · ' if base else '')+a
        if base: notes[nt]=notes.get(base,base.replace('Traduction anglaise :','English translation:').replace('Traduction française :','French translation:'))+' · '+z
        else: notes[nt]=z
        x.execute('INSERT OR REPLACE INTO wsup(work_id,en,note,fr) VALUES(?,?,?,?)',(wid,1 if lang=='en' else (old[0] if old else 0),nt,1 if lang=='fr' else (old[2] if old else 0)))
        n+=1; mots+=W[wid]['n']*r['cov']
    print(lang,n,'œuvres','%.2f M mots'%(mots/1e6))
used={r[0] for r in x.execute('select note from wsup')}; notes={k:v for k,v in notes.items() if k in used}
x.commit(); x.execute('DETACH m'); x.execute('DETACH c'); x.execute('VACUUM'); x.close(); json.dump(notes,open(P+'i18n/notes.json','w',encoding='utf8'),ensure_ascii=False,indent=0); print(os.path.getsize(out)>>20,'Mo',len(notes),'notes')
