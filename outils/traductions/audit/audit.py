import sys,pickle,collections,json;sys.path.insert(0,'/home/codex/nt/public/traductions/auto')
from juge import *
lang,f,o=sys.argv[1:4];T=45
R=pickle.load(open(f,'rb'));C=[]
for w,r in R.items():
    P=[(p,k) for _,_,t,k in r['fin'] for p in phrases(t)]
    np=WORKS[w]['np'] or 1
    n=len(P);g=max(1,round(n/T))
    for i in range(g):
        a,b=i*n//g,(i+1)*n//g
        if b-a<1: continue
        C.append(dict(w=w,txt=[x[0] for x in P[a:b]],asg=[x[1] for x in P[a:b]],np=np,r=.8,a=a,b=b,i=i,g=g))
print(len(R),'œuvres',len(C),'morceaux',flush=True)
juge(C,lang,'audit'+lang,nseg=1,taille=T*2)
pickle.dump([{k:c[k] for k in('w','i','g','a','b','j0','j1','seg')}|dict(p0=c['asg'][0],p1=c['asg'][-1],deb=c['txt'][0][:150]) for c in C],open(o,'wb'))
