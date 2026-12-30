import sys,pickle,os;sys.path.insert(0,'/home/codex/nt/public/traductions/auto')
import assemble
f=sys.argv[1];d=pickle.load(open(f,'rb'));d=d[0] if isinstance(d,tuple) else d;n=len(d);d=[c for c in d if assemble.garde(c)]
import collections
g=collections.defaultdict(lambda:collections.defaultdict(list))
for c in d: g[c['w']][assemble.nom(c)].append(c)
d=[]
for w,V in g.items():
    r=lambda v:-(min(1,sum(c['p1']-c['p0']+1 for c in V[v])/V[v][0]['np'])*4+(V[v][0]['src'].get('qual',.8)-.7)*9)
    for v in sorted(V,key=r)[:6]+[v for v in V if sum(c['p1']-c['p0'] for c in V[v])<.7*V[v][0]['np']][:25]: 
        for c in V[v]:
            if not c.get('pris'): c['pris']=1;d.append(c)
o='/tmp/ia/k_'+os.path.basename(f);pickle.dump(d,open(o,'wb'));print(f,n,'→',len(d),os.path.getsize(o)>>20,'Mo')
