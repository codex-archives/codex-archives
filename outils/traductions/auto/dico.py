import sys,json,glob,sqlite3,zlib,subprocess,os,collections
sys.path.insert(0,os.path.dirname(__file__) or '.')
from mots import *
W='/tmp/al/';os.makedirs(W,exist_ok=True);PA='/home/codex/nt/app/data/';PU='/home/codex/nt/public/app/data/'
E={};F={}
def idx(D,k): return D.setdefault(k,len(D)+1)
en=lambda t:[idx(E,s) for s in map(sE,MOT.findall(t)) if s]
fr=lambda t:[idx(F,s) for s in map(sF,MOT.findall(t)) if s]
o=open(W+'fr.txt','w');n=0
rd=lambda p:json.load(open(p,encoding='utf8'))
for v,e in(('LSG','KJV'),('MAR','KJV'),('SYN','WEB'),('CRA','WEB'),('DBY','ASV'),('STA','WEB'),('OLT','ASV')):
    for p in glob.glob(PA+f'tr/{v}/*.json'):
        q=p.replace('/'+v+'/','/'+e+'/')
        if not os.path.exists(q): continue
        a,b=rd(p),rd(q)
        for c in a:
            for x,t in a[c].items():
                u=b.get(c,{}).get(x)
                if u and isinstance(u,str) and isinstance(t,str): o.write(' '.join(map(str,fr(t)))+'|'+' '.join(map(str,en(u)))+'\n');n+=1
w=rd(PA+'ntx/ot_web.json')
for v in('CRA','DBY','MAR','SYN'):
    for k,t in rd(PA+f'ntx/otfr/{v}.json').items():
        if k in w: o.write(' '.join(map(str,fr(t)))+'|'+' '.join(map(str,en(w[k])))+'\n');n+=1
# français déjà relié (Thucydide, conciles) avec l'anglais
d=sqlite3.connect(':memory:')
for a,f in(('m',PA+'library.sqlite'),('c',PA+'library_corpus.sqlite'),('x',PU+'councils.sqlite')): d.execute(f"attach '{f}' as {a}")
o.close();print('fr-en',n,flush=True)
tx={}
for b in'mxc':
    for i,t in d.execute(f"select id,text from {b}.tr where lang='en'"): tx[i]=t
pm={a:e for a,e in d.execute('select passage_id,en from x.pmap')};pt={a:e for a,e in d.execute("select passage_id,tr_id from x.ptr where lang='en'")}
o=open(W+'src.txt','w');n=0;cur=None;bag=[]
def out():
    global n
    if cur in tx and 1<len(bag)<140: o.write(' '.join(map(str,bag))+'|'+' '.join(map(str,en(tx[cur])))+'\n');n+=1
for b in'mc':
    for pid,wid,e,data in d.execute(f'select id,work_id,tr_en,data from {b}.passages order by work_id,ord'):
        t=pm.get(pid,e) or pt.get(pid)
        if t!=cur: out();cur=t;bag=[]
        if t: bag+=[x[1] for x in json.loads(zlib.decompress(data)) if x[2]!='u' and x[1]]
out();o.close();print('src-en',n,flush=True)
json.dump([E,F],open(W+'ids.json','w'))
