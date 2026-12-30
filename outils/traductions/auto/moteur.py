import sys,json,sqlite3,zlib,subprocess,os,collections,pickle,re,functools
sys.path.insert(0,'/home/codex/nt/public/traductions/auto');sys.path.insert(0,'/home/codex/nt/public/traductions')
from mots import *
from commun import cum_clean
W='/tmp/al/';PA='/home/codex/nt/app/data/';PU='/home/codex/nt/public/app/data/';ICI='/home/codex/nt/public/traductions/auto/'
E,F=json.load(open(W+'ids.json'));NE=len(E)+1;NF=len(F)+1
FE=collections.defaultdict(list);SE=collections.defaultdict(list)
for l in open(W+'fr.t'):
    a,b,p=l.split()
    if float(p)>.07 and len(FE[int(a)])<3: FE[int(a)].append((int(b),float(p)))
for l in open(W+'src.t'):
    a,b,p=l.split()
    if float(p)>.07 and len(SE[int(a)])<4: SE[int(a)].append((int(b),float(p)))
if os.path.exists(W+'fr2.t'):
    G=collections.defaultdict(list)
    for l in open(W+'fr2.t'):
        a,b,p=l.split()
        if float(p)>.07 and len(G[int(a)])<3: G[int(a)].append((int(b),float(p)))
    FE.update(G)
KD={}
def ek(k): return NE+NF+KD.setdefault(k,len(KD)+1)
db=sqlite3.connect(':memory:')
for a,f in(('m',PA+'library.sqlite'),('c',PA+'library_corpus.sqlite'),('x',PU+'councils.sqlite')): db.execute(f"attach '{f}' as {a}")
LEM={i:(l,en or '',fr or '') for i,l,en,fr in db.execute('select id,lemma,en,fr from m.lemmas')}
PM={a:(r,e,f) for a,r,e,f in db.execute('select passage_id,ref,en,fr from x.pmap')};PT={(a,l):t for a,l,t in db.execute('select passage_id,lang,tr_id from x.ptr')}
WORKS={w['id']:w for w in json.load(open('/tmp/src/works.json'))}
@functools.lru_cache(None)
def flem(i):
    o={}
    l,en,fr=LEM.get(i,('','',''))
    for e,p in SE.get(i,()): o[e]=max(o.get(e,0),min(1,p+.25))
    if len(o)<2:
        for w in MOT.findall(en)[:4]:
            s=sE(w)
            if s in E: o[E[s]]=max(o.get(E[s],0),.5)
    for w in MOT.findall(fr)[:3]:
        s=sF(w)
        if s in F: o[NE+F[s]]=.6
    k=cle(l)
    if k: o[ek(k)]=.9 if l[:1].isupper() else .5
    return o
@functools.lru_cache(200000)
def fmot(w,lang,cap):
    o={}
    if lang=='en':
        s=sE(w)
        if s in E: o[E[s]]=1.
    elif lang=='fr':
        s=sF(w)
        if s in F:
            for e,p in FE.get(F[s],()): o[e]=min(1,p+.25)
            o[NE+F[s]]=.6
    k=cle(w)
    if k: o[ek(k)]=.9 if cap else .5
    return o
def passages(wid,uen=True):
    """[(id passage, réf)], mots [(n° passage, traits)]"""
    b='c' if wid>=10000 else 'm';ps=[];mots=[];cur=None;deb=0;gr=[]
    rows=db.execute(f'select id,ref,tr_en,data from {b}.passages where work_id=? order by ord',(wid,)).fetchall()
    for q,(pid,ref,en,data) in enumerate(rows):
        r,e,_=PM.get(pid,(ref,en,None));e=e or PT.get((pid,'en'));ps.append((pid,r))
        if e!=cur: gr.append((cur,deb,len(mots)));cur=e;deb=len(mots)
        for x in json.loads(zlib.decompress(data)):
            if x[2]=='u': continue
            t=dict(flem(x[1])) if x[1] else {}
            if x[0][:1].isupper() or not x[1]:
                k=cle(x[0]);
                if k: t[ek(k)]=.9 if x[0][:1].isupper() else .5
            mots.append((q,t))
    gr.append((cur,deb,len(mots)))
    if uen:
        for e,a,z in gr:
            if not e or z<=a: continue
            r=None
            for bb in'mxc':
                r=db.execute(f'select text from {bb}.tr where id=?',(e,)).fetchone()
                if r: break
            if not r: continue
            ws=MOT.findall(r[0]);n=len(ws)
            for i,w in enumerate(ws):
                f=fmot(w,'en',w[:1].isupper())
                if f:
                    t=mots[a+int(i*(z-a)/n)][1]
                    for k,v in f.items(): t[k]=max(t.get(k,0),v)
    return ps,mots
ABR=re.compile(r"(?:\b(?:M|C|L|Q|P|T|Cn|Sp|Ti|Mr|Mrs|St|Dr|No|vol|ch|liv|cf|etc|i\.e|v)|\b[A-Z])\.$")
def phrases(t):
    r=[];cur=''
    for x in re.split(r'(?<=[.;:?!…”"»])\s+',t):
        cur=(cur+' '+x).strip()
        if ABR.search(cur) or len(cur)<25: continue
        while len(cur)>420:                       # phrases très longues : on coupe à une virgule
            m=[y.end() for y in re.finditer(r',\s',cur[:320]) if y.end()>120]
            if not m: break
            r.append(cur[:m[-1]].strip());cur=cur[m[-1]:]
        r.append(cur);cur=''
    if cur: r.append(cur)
    return r
def job(wids,phr,lang,R,nom,uen=True,cache=None):
    """phr: liste de phrases ; rend [chaînes]"""
    f=open(W+nom+'.job','w');SRC={}
    lig=[]
    for w in wids:
        if cache is not None and w in cache: ps,z=cache[w];SRC[w]=(ps,);lig.append(zlib.decompress(z).decode());continue
        ps,m=passages(w,uen);SRC[w]=(ps,);l=[f'{w} {len(ps)} {len(m)}']
        for q,t in m: l.append(f"{q} {len(t)} "+' '.join(f'{k}:{v:.2f}' for k,v in t.items()))
        l='\n'.join(l);lig.append(l)
        if cache is not None: cache[w]=(ps,zlib.compress(l.encode(),1))
    lig.append(str(len(phr)))
    for s in phr:
        ws=MOT.findall(s);ft=[x for x in (fmot(w,lang,w[:1].isupper() and i>0) for i,w in enumerate(ws)) if x];lig.append(f'{max(1,len(ws))} {len(ft)}')
        for t in ft: lig.append(f"{len(t)} "+' '.join(f'{k}:{v:.2f}' for k,v in t.items()))
    f.write(f'{len(wids)} {NE+NF+len(KD)+5} {R}\n'+'\n'.join(lig)+'\n');f.close()
    subprocess.run([ICI+'aligne',W+nom+'.job',W+nom+'.out'],check=True);os.remove(W+nom+'.job')
    ch=[]
    for l in open(W+nom+'.out'):
        if l[0]=='C': x=l.split()[1:];ch.append(dict(w=int(x[0]),a=int(x[1]),b=int(x[2]),p0=int(x[3]),p1=int(x[4]),g=float(x[5]),r=float(x[6]),q=float(x[7]),h=float(x[8]),asg=[],s=[]))
        else: p,s=l.split();ch[-1]['asg'].append(int(p));ch[-1]['s'].append(float(s))
    return ch,{w:x[0] for w,x in SRC.items()}
