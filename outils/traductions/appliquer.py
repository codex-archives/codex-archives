"""Écrit dans councils.sqlite les traductions anglaises ajoutées (Perseus, First1KGreek, partie Pères). La base de départ n'est pas modifiée."""
import sys, os, json, shutil, sqlite3, statistics
P='/home/codex/nt/public/'; sys.path.insert(0,P+'traductions')
import perseus, peres
from commun import *
QUI={1575:'Nahum Tate',1582:'Michael Heseltine',1586:'John Bostock, H. T. Riley',1679:'Hugh G. Evelyn-White',1680:'Hugh G. Evelyn-White',1683:'Hugh G. Evelyn-White',10338:'Montague Rhodes James',10574:'Montague Rhodes James',10707:'Montague Rhodes James',1613:'William Adlington, Stephen Gaselee',1669:'Charles Duke Yonge'}
base=P+'traductions/councils_base.sqlite'; out=P+'traductions/councils_neuf.sqlite'
shutil.copy(base,out); L=Lib(base); rows=[]; notes={}
AP=(' ; à l’intérieur des chapitres, la mise en face est approximative',' ; within chapters the alignment is approximate')
for r in perseus.tout(L,json.load(open(P+'traductions/rec.json')),P+'traductions/sources/'):
    if r['lost']>60: print('perdu',r['id'],r['t'],r['lost'])
    q=(r['qui'] or QUI.get(r['id'],'')).replace('>',''); q or print('sans traducteur',r['id'],r['t'])
    q=f"{q} ({r['an']})" if r['an'] and q else q
    src=('First1KGreek' if r['src']!='Perseus' else 'Perseus')+', CC BY-SA 4.0'; a=r['ap']>.3; ab=r['cpm']<4
    fr=f"Traduction anglaise : {q+', ' if q else ''}{src}"+(' ; incomplète' if ab else '')+(AP[0] if a else ''); notes[fr]=f"English translation: {q+', ' if q else ''}{src}"+('; incomplete' if ab else '')+(AP[1] if a else '')
    rows.append((r['id'],r['fin'],fr))
liens={}
F=sqlite3.connect(A+'fathers.sqlite')
for wid,(s,sch,bk,U),refs,ids,size,pk,u,ti,ia,pt in peres.tout(L):
    qui=F.execute('select f.name from fathers f join works w on w.father_id=f.id where w.id=?',(peres.T[wid][0][0],)).fetchone()[0]
    if not peres.retenu(wid,s):
        fr=f"Traduction anglaise à lire dans Pères : {qui}, {ti[0]}"; notes[fr]=f"English translation in the Fathers section: {qui}, {ti[0]}"; liens[wid]=fr; continue
    k0=None; V=[]
    for k,t in U:
        if k is None: k=k0 or pk[0]
        k0=k; V.append((k,t))
    g,lost,ex=place(V,pk,size); fin,ap=finish(g,pk,size); assert lost<200,(wid,lost)
    part=s[4]<.7 and wid not in(10013,10176,10229,10872,10108)
    x='' if not ia else ' ; en partie automatique'; y='' if not ia else '; partly machine translation'
    fr=f"Traduction anglaise : celle de la partie Pères ({ti[0]})"+(' ; incomplète' if part else '')+x+(AP[0] if ap>.3 else ''); notes[fr]=f"English translation: the one in the Fathers section ({ti[0]})"+('; incomplete' if part else '')+y+(AP[1] if ap>.3 else '')
    rows.append((wid,[(ids[q],refs[q],t) for q,t in fin],fr))
deja={}; # mise en face fine, à l'intérieur des longs chapitres, par le moteur automatique (auto/)
sys.path.insert(0,P+'traductions/auto'); import moteur
aff=0
for n,(wid,fin,note) in enumerate(rows):
    if AP[0] not in note: continue
    if wid not in moteur.WORKS: continue
    ph=[]; anc=[]
    for pid,ref,t in fin:
        for q in moteur.phrases(t): ph.append(q)
    ch,S=moteur.job([wid],ph,'en',.64,'affine',False); ch=[c for c in ch if c['b']-c['a']>8]
    cov=sum(c['b']-c['a'] for c in ch)
    if not ch or cov<.85*len(ph) or sum(c['q']*(c['b']-c['a']) for c in ch)<2.2*sum(c['h']*(c['b']-c['a']) for c in ch): print('reste approximatif',wid,cov,len(ph)); continue
    pos=[None]*len(ph)
    for c in ch:
        for i,k in enumerate(c['asg']): pos[c['a']+i]=k
    last=min(c['p0'] for c in ch); g={}
    for i,q in enumerate(ph):                      # aucune phrase perdue : celles qui restent hors chaîne suivent la précédente
        if pos[i] is not None: last=pos[i]
        g.setdefault(last,[]).append(q)
    ps=S[wid]; rs=L.passages(wid)[1]; fr2=note.replace(AP[0],''); notes[fr2]=notes[note].replace(AP[1],''); rows[n]=(wid,[(ps[k][0],rs[k],' '.join(g[k])) for k in sorted(g)],fr2); aff+=1
print('mises en face affinées',aff)
x=sqlite3.connect(out); x.execute("ATTACH '%slibrary.sqlite' AS m"%A); x.execute("ATTACH '%slibrary_corpus.sqlite' AS c"%A)
x.execute('CREATE TABLE wsup(work_id INTEGER PRIMARY KEY, en INT, note TEXT)')
tid=x.execute('select max(id) from main.tr').fetchone()[0]+500000; nm=0
for wid,fin,note in rows:
    b='c' if wid>=10000 else 'm'; at={pid:t for pid,_,t in fin}; cur=None; cr=None
    ps=x.execute(f'select p.id,p.ref,p.tr_fr,q.ref,q.fr,q.en,p.tr_en from {b}.passages p left join main.pmap q on q.passage_id=p.id where p.work_id=? order by p.ord',(wid,)).fetchall(); refs=dict(zip([p[0] for p in ps],L.passages(wid)[1])); o=0
    if wid in(582,586,588): platon=lambda r:(lambda a:a[1]+'.'+a[0][len(a[0].rstrip('abcde'))//2:])(r.split('.')); refs={k:platon(v) for k,v in refs.items()}      # « 327327a.1 » devient « 1.327a »
    for pid,ref,f0,qr,qf,qe,e0 in ps:
        if wid in(582,586,588): ref=refs[pid]; qr=None if qr is None else ref
        if qe or e0: deja[wid]=deja.get(wid,0)+1
        if pid in at:
            tid+=1; x.execute('INSERT INTO main.tr VALUES(?,?,?,?,?,?)',(tid,wid,'en',refs[pid],o,at[pid])); o+=1; cur=tid; cr=refs[pid]
        elif cur and len(refs[pid].split('.'))>1 and refs[pid].split('.')[0]!=cr.split('.')[0]: cur=None
        if cur: x.execute('INSERT OR REPLACE INTO main.pmap VALUES(?,?,?,?)',(pid,qr or ref,cur,qf if qr else f0)); nm+=1
    x.execute('INSERT INTO wsup VALUES(?,1,?)',(wid,note))
for wid,fr in liens.items(): x.execute('INSERT INTO wsup VALUES(?,0,?)',(wid,fr))
x.commit(); x.execute('DETACH m'); x.execute('DETACH c'); x.execute('VACUUM'); x.close()
json.dump(notes,open(P+'i18n/notes.json','w',encoding='utf8'),ensure_ascii=False,indent=0)
print('avaient déjà un lien',deja); print('œuvres',len(rows),'liens',len(liens),'passages',nm,'Mo',os.path.getsize(out)>>20)
