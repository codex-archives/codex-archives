"""Choisit, pour chaque œuvre, la meilleure traduction trouvée et la range par passage. usage: assemble.py fr|en sortie.pkl a.pkl b.pkl…"""
import sys,pickle,json,collections,re,os,functools
W={w['id']:w for w in json.load(open('/tmp/src/works.json'))}
EXCLU={'strabo_4_1890.xml','herodotus_8_1802.xml','herodotus_9_1802.xml','herodotus_7_1802.xml','arrian_1802(2).xml','arrian_1802(1).xml'}
if os.path.exists('/tmp/ia/exclus.json'): EXCLU|=set(json.load(open('/tmp/ia/exclus.json')))     # études, volumes sous droits
LANGUE=None
REJ=set(map(tuple,json.load(open('/tmp/ia/rejets.json')))) if os.path.exists('/tmp/ia/rejets.json') else set()     # (langue, œuvre, volume) refusés par l'audit complet
def nom(c): f=c['src']['f'];return os.path.basename(f if isinstance(f,str) else f[0])
import sqlite3,zlib
DB={b:sqlite3.connect(f'file:/home/codex/nt/app/data/{f}.sqlite?mode=ro',uri=True) for b,f in(('m','library'),('c','library_corpus'))}
@functools.lru_cache(None)
def nmots(w,pid):
    r=DB['c' if w>=10000 else 'm'].execute('select data from passages where id=?',(pid,)).fetchone()
    return sum(x[2]!='u' for x in json.loads(zlib.decompress(r[0]))) if r else 0
def nomme(s,a,_c={}):
    """le volume porte-t-il le nom de l'auteur ? sinon ce peut être une étude qui le cite"""
    if not _c:
        import warnings;sys.path.insert(0,'/home/codex/nt/public/traductions/auto');import importlib
        t=open('/home/codex/nt/public/traductions/auto/lance_ia.py').read();i=t.index('NOMS={');d={};exec(t[i:t.index('\n',i)],d);_c['x']=[(re.compile(r'\b(?:'+k+r')',re.I),v.split('|')) for k,v in d['NOMS'].items()]     # NOMME
    t=s.get('titre','')+' '+s.get('qui','');return any(a in v and rx.search(t) for rx,v in _c['x'])
GREC=re.compile('[Ͱ-Ͽἀ-῿]')
NOTES=re.compile(r"\b([Cc]f|MSS?|codd?|[Ii]bid|loc|op|edd|Hom|Hdt|[Vv]oy|viz|sc|lib|vol|ch|chap|liv)\. ?|\b[Vv]oyez\b|\bpp?\. ?\d|\bCompare\b|§ ?\d|\b(note|footnote|manuscrits?|manuscripts?|variante|édit(ion|eur)s?|editors?|the reading|leçon)\b|\b1[678]\d\d\b")
NOTES2=re.compile(r"^\W*(Voir|Voyez|Voy\.|Cf\.?|See|Compare|Note|C'est-à-dire)\b|\b(plus (haut|bas),? (ch|liv|p|§)|manuscrits?|éditeurs?|commentateurs?|traducteurs?|traduction|variantes?|texte grec|dans le grec|le texte|manuscripts?|editors?|translators?|commentators?|MSS?\.?|Bekker|Littré|Casaubon|Schweigh\w+|Reiske|Dacier|Amyot|Ricard)\b")
def propre(c):
    """retire les bouts et les paquets de phrases étrangers au texte (notes, titres, tables)"""
    s=c['s'];n=len(s);m=sum(s)/max(1,n);ids=c['asg'];keep=[True]*n
    da=dz=None
    if n>=12 and LANGUE:
        import bords
        b,x,y=bords.cote(c,LANGUE,False)
        if x>=.85 and (b<=2 or x>=1.25*y): da=b
        b,x,y=bords.cote(c,LANGUE,True)
        if x>=.85 and (b<=2 or x>=1.25*y): dz=n-1-b
        if da is not None and dz is not None and dz-da<.4*n: da=dz=None
    li=lambda i,k: sum(s[max(0,i-k):i+k+1])/len(s[max(0,i-k):i+k+1])
    a=0
    while a<n-1 and (li(a,2)<.35*m or s[a]<.2*m) and a<60: keep[a]=False;a+=1
    z=n-1
    while z>a and (li(z,2)<.35*m or s[z]<.2*m) and n-z<60: keep[z]=False;z-=1
    if da is not None:
        a=da
        for q in range(n): 
            if q<da: keep[q]=False
            elif q<da+6: keep[q]=True
    if dz is not None:
        z=dz
        for q in range(n):
            if q>dz: keep[q]=False
            elif q>dz-6: keep[q]=True
    # introduction ou notes finales qui parlent du même sujet : début (fin) où l'accord reste faible dans l'ensemble
    if n>25:
        pid={ids[q]:c['ids'][q][0] for q in range(n)};nw={k:nmots(c['w'],v) for k,v in pid.items()};par=collections.Counter()
        for q in range(n): par[ids[q]]+=len(c['txt'][q])
        r=sorted(par[k]/nw[k] for k in par if nw[k]>=8);med0=min(11,max(6.5,r[len(r)//2])) if r else 8.5;attendu=sum(nw.values())*med0
        for ordre in(range(a,min(z,a+150)),range(z,max(a,z-150),-1)):
            if (da if ordre.step>0 else dz) is not None: continue
            cum=0;mi=0;ou=None
            for q in ordre:
                cum+=s[q]-.6*m
                if cum<mi: mi=cum;ou=q
            if ou is not None and mi<-1.8*m:
                reste=sum(len(c['txt'][q]) for q in range(a,z+1) if keep[q])-sum(len(c['txt'][q]) for q in ordre if (q<=ou if ordre.step>0 else q>=ou) and keep[q])
                if reste<.9*attendu: continue           # on couperait dans la vraie traduction
                for q in ordre:
                    keep[q]=False
                    if q==ou: break
        while a<z and not keep[a]: a+=1
        while z>a and not keep[z]: z-=1
    # début et fin de chaîne : le texte en trop (préface, note finale) déborde du premier ou du dernier passage
    if z-a>12:
        cpm=9
        for k,ordre in((ids[a],range(a,z+1)),(ids[z],range(z,a-1,-1))):
            if (da if ordre.step>0 else dz) is not None: continue
            g=[]
            for q in ordre:
                if ids[q]!=k: break
                g.append(q)
            tot=sum(len(c['txt'][q]) for q in g if keep[q]);att=nmots(c['w'],c['ids'][g[0]][0])*(med0 if n>25 else cpm)
            for q in g[:-1]:
                l=len(c['txt'][q])
                if not keep[q]: continue
                if tot>1.12*att+50 and tot-l>=.85*att and (s[q]<.75*m or tot>1.3*att+60): keep[q]=False;tot-=l
                else: break
    r=c['r'];i=a
    while i<=z:
        if s[i]<.45*m:
            j=i
            while j<=z and s[j]<.45*m: j+=1
            if j-i>=5 and ids[j-1]-ids[i]<=1 and sum(len(c['txt'][q]) for q in range(i,j))>700:
                for q in range(i,j): keep[q]=False
            i=j
        else: i+=1
    J=re.compile(r'\be-?books?\b|gutenberg|google|num[ée]ris|transcriber|proofread|typographical|\[pg|https?:|^see (also )?(notes?\b|c\.|p\.|pp\.|vol\.|ch\.)|^(cf|ibid)\.',re.I)
    for q in range(n):
        if J.search(c['txt'][q]) or sum(h.isalpha() or h==' ' for h in c['txt'][q])<.72*len(c['txt'][q]): keep[q]=False
    if c['src'].get('ia') or 'OCR' in c['src']['src']:
        # notes de bas de page mêlées au texte par la lecture optique
        for q in range(n):
            t=c['txt'][q]
            if keep[q] and s[q]<.55*m and (NOTES.search(t) or len(GREC.findall(t))>3) or keep[q] and s[q]<.85*m and NOTES2.search(t): keep[q]=False
        g=collections.defaultdict(list)
        for q in range(n):
            if keep[q]: g[ids[q]].append(q)
        tl={k:sum(len(c['txt'][q]) for q in L) for k,L in g.items()};nm={k:nmots(c['w'],c['ids'][L[0]][0]) for k,L in g.items()}
        r=sorted(tl[k]/nm[k] for k in g if nm[k]>=8);med=min(12,max(6,r[len(r)//2])) if r else 8.5
        for k,L in g.items():
            att=nm[k]*med
            if tl[k]<=1.5*att+160: continue
            for q in sorted(L,key=lambda q:s[q]):
                if s[q]>.6*m or tl[k]<=1.15*att+80: break
                keep[q]=False;tl[k]-=len(c['txt'][q])
    return [(c['ids'][q][0],ids[q],c['ids'][q][1],c['txt'][q],s[q]) for q in range(n) if keep[q]]
def garde(c):
    """la chaîne vaut-elle mieux que le hasard ?"""
    w=W[c['w']]                         # commentaires antiques : ils citent le texte commenté, ce n'est pas leur traduction
    if c['src'].get('ia') and (w['a'] in('Michael of Ephesus','Aspasius','John Zonaras','Alexander (fragments)','Simplicius','John Philoponus','Themistius','Asclepius','Eustratius','Ammonius') or re.match(r'In (Hippocratis|Aristotelis|Platonis)|Commentari|Scholia|Catena',w['t'])): return False
    if w['t'].startswith('Παροιμίαι') and w['a']=='Plutarch': return False
    if nom(c) in EXCLU or c['b']-c['a']<8: return False
    if 'j0' in c:                       # juge indépendant (juge.py) : accord dans le bon ordre / en ordre inverse
        r=c['j0']/max(.01,c['j1']);ns=len(c['seg']);span=(c['p1']-c['p0']+1)/c['np']
        if not c['src'].get('ia'): return r>1.3 or ns<2 and r>1.2
        if W[c['w']]['a']=='Septuagint' and 'septante' not in c['src']['titre']: return False
        if not .3<=c['r']<1.3: return False
        if nomme(c['src'],W[c['w']]['a']): return r>=(1.28 if ns>=3 and span>=.2 else 1.4 if ns>=2 else 1.5)
        return r>=(1.6 if ns>=3 else 1.8) and c['j0']>.45
    if c['np']>1 and c['h']>0 and c['p1']-c['p0']>(20 if not c['src'].get('ia') else 3):      # pas mieux que le hasard
        gros=W[c['w']]['n']/c['np']>=60
        entier=c['p1']-c['p0']>=.9*c['np'] and c['src'].get('ia') and .42<c['r']<1.1 and c['q']>1.15*c['h'] and nomme(c['src'],W[c['w']]['a'])      # œuvre entière d'un seul tenant, dans un volume de son auteur
        if entier: pass
        elif c['q']<(1.35 if gros else 2.2)*c['h'] or c['src'].get('ia') and gros and c['q']<1 and c['q']<2*c['h']: return False
    if not .3<c['r']<1.25: return False
    if W[c['w']]['a']=='Septuagint' and c['src'].get('ia') and 'septante' not in c['src']['titre']: return False

    return True
def main(lang,out,pk):
    global LANGUE;LANGUE=lang
    C=collections.defaultdict(lambda:collections.defaultdict(list))
    for ip,p in enumerate(pk):
        d=pickle.load(open(p,'rb'));d=d[0] if isinstance(d,tuple) else d
        d=[c for c in d if garde(c) and (lang,c['w'],nom(c)) not in REJ]
        for c in d:
            c['ip']=ip;C[c['w']][nom(c)].append(c)
    # un volume passé deux fois : on garde, pour chaque œuvre, le passage qui a le mieux marché
    for V in C.values():
        for v,cs in V.items():
            t=collections.Counter()
            for c in cs: t[c['ip']]+=(c['b']-c['a'])*c['q']
            b=t.most_common(1)[0][0];V[v]=[c for c in cs if c['ip']==b]
    RES={}
    for w,V in C.items():
        np=W[w]['np'];cand=[]
        for v,cs in V.items():
            P=set()
            for c in cs: P.update(range(c['p0'],c['p1']+1))
            q=sum(c['q']*(c['b']-c['a']) for c in cs)/sum(c['b']-c['a'] for c in cs);nph=sum(c['b']-c['a'] for c in cs)
            car=sum(len(t) for c in cs for t in c['txt']);cand.append((min(len(P)/np,car/(W[w]['n']*7)),q,nph,v,P))
        cmax=max(x[0] for x in cand);qm=max(x[1] for x in cand)
        an=lambda v:int((re.findall(r'1[5-9]\d\d',str(V[v][0]['src']['an'])) or [1800])[0])
        ql=lambda v:V[v][0]['src'].get('qual',.8)
        cand.sort(key=lambda x:-(min(1,x[0]/cmax*1.04)*4+x[1]/qm+(an(x[3])-1750)/400+(ql(x[3])-.7)*9))
        used=set();blocs=[];srcs=[]
        for cov,q,nph,v,P in cand:
            new=P-used
            if used and (len(new)<.04*np or len(new)<.6*len(P)and cov<.25): continue
            if cov<.12 and nph<150: continue
            k=0
            for c in sorted(V[v],key=lambda c:-(c['b']-c['a'])):
                if c['b']-c['a']<20 and np>12 and len(range(c['p0'],c['p1']+1))<.3*np: continue
                L=[x for x in propre(c) if x[1] not in used]
                if len(L)>5: blocs.append((L,c));k+=len(L)
            if k: srcs.append((V[v][0]['src'],k))
            for L,_ in blocs: used.update(range(min(x[1] for x in L),max(x[1] for x in L)+1))
        g={};refs={}
        for L,c in sorted(blocs,key=lambda b:b[0][0][1]):
            for pid,k,ref,t,s in L: g.setdefault(k,[]).append(t);refs[k]=(pid,ref)
        if not g: continue
        cov0=len(used)/np;nph=sum(len(x) for x in g.values());car=sum(len(t) for x in g.values() for t in x)
        cov=min(cov0,car/(W[w]['n']*6.6));cpm=car/max(1,W[w]['n']*cov0)
        if cov<(.25 if any(x.get('ia') for x,_ in srcs) else .12) or cov<.3 and nph<500 or cpm>17 and W[w]['n']>12 or cpm<1.5: continue
        if cov<.7 and all(x.get('ia') and not nomme(x,W[w]['a']) for x,_ in srcs):
            # volume qui ne nomme pas l'auteur : accepté seulement si une longue suite continue du texte y est traduite
            if max(c['p1']-c['p0'] for _,c in blocs)<.3*np: continue
        RES[w]=dict(fin=[(*refs[k],' '.join(g[k]),k) for k in sorted(g)],cov=cov,src=srcs,cpm=cpm,fins=sorted((min(x[1] for x in L),max(x[1] for x in L)) for L,_ in blocs))
    pickle.dump(RES,open(out,'wb'));return RES
if __name__=='__main__':
    R=main(sys.argv[1],sys.argv[2],sys.argv[3:]);print(len(R),'œuvres ; complètes',sum(r['cov']>.93 for r in R.values()),'; mots %.2fM'%(sum(W[w]['n']*r['cov'] for w,r in R.items())/1e6))
    x=[(round(r['cpm'],1),W[w]['a'][:12],W[w]['t'][:20],round(r['cov'],2),[os.path.basename(s['f'] if isinstance(s['f'],str) else s['f'][0])[:16] for s,_ in r['src']]) for w,r in R.items()];x.sort();print(x[:12]);print(x[-12:])
