"""Vérifie chaque chaîne trouvée : rend c['j0'] (bon ordre) et c['j1'] (ordre inverse, témoin)."""
import sys,pickle,os,collections,math;sys.path.insert(0,'/home/codex/nt/public/traductions/auto')
from moteur import *
def juge(chaines,lang,nom='juge',nseg=4,taille=60):
    par=collections.defaultdict(list)
    for i,c in enumerate(chaines): par[c['w']].append(i)
    R=collections.defaultdict(list);f=open(W+nom+'.in','w');k=0;ref=[]
    def fin():
        nonlocal f,k,ref
        f.close();subprocess.run([ICI+'juge',W+nom+'.in',W+nom+'.res'],check=True)
        for l in open(W+nom+'.res'): a,x,y=l.split();R[ref[int(a)]].append((float(x),float(y)))
        f=open(W+nom+'.in','w');k=0;ref=[]
    for w,L in par.items():
        ps,m=passages(w,lang=='en' and False);N=len(m);deb={}
        for q,(p,t) in enumerate(m): deb.setdefault(p,q)
        d=[]
        nx=N
        dd=[0]*(len(ps)+1);dd[len(ps)]=N
        for p in range(len(ps)-1,-1,-1): nx=deb.get(p,nx);dd[p]=nx
        df=collections.Counter(x for _,t in m for x in t);idf={x:max(0,math.log(max(N,3000)/n)-1.5) for x,n in df.items()}
        for i in L:
            c=chaines[i];n=len(c['txt'])
            if n<=taille*1.4: S=[(0,n)]
            else:
                g=min(nseg,n//taille);pas=(n-taille)/max(1,g-1) if g>1 else 0;S=[(int(z*pas),int(z*pas)+taille) for z in range(g)]
            for a,b in S:
                s0=dd[c['asg'][a]];s1=dd[min(len(ps),c['asg'][b-1]+1)];ws=[MOT.findall(x) for x in c['txt'][a:b]];nm=sum(map(len,ws));lg=nm*c['r']
                if s1-s0>2.2*lg+60 and c['np']>0:         # passages très longs : fenêtre centrée d'après la position dans la chaîne
                    pa=[q for q in range(n) if c['asg'][q]==c['asg'][a]];za=(a-pa[0])/max(1,len(pa));l0=dd[c['asg'][a]+1]-s0;x0=s0+int(za*l0);s0=max(s0,int(x0-.35*lg-40));s1=min(s1,int(s0+1.9*lg+100))
                seg=m[s0:s1]
                if len(seg)<12: continue
                f.write(f"{k} {len(seg)} {b-a} {min(1.2,max(.35,len(seg)/max(1,nm))):.3f}\n")
                for _,t in seg: f.write(f"{len(t)} "+' '.join(f'{x}:{v:.2f}' for x,v in t.items())+'\n')
                for x in ws:
                    ft=[]
                    for q,z in enumerate(x):
                        o={y:v*idf[y] for y,v in fmot(z,lang,z[:1].isupper() and q>0).items() if idf.get(y,0)>0}
                        if o: ft.append(o)
                    f.write(f'{max(1,len(x))} {len(ft)}\n')
                    for o in ft: f.write(f"{len(o)} "+' '.join(f'{y}:{v:.2f}' for y,v in o.items())+'\n')
                ref.append(i);k+=1
        if k>1500: fin()
    fin()
    for i,c in enumerate(chaines):
        r=R.get(i,[]);c['seg']=r;c['j0']=sum(x for x,_ in r)/max(1,len(r));c['j1']=sum(y for _,y in r)/max(1,len(r))
    return chaines
if __name__=='__main__':
    for f in sys.argv[2:]:
        d=pickle.load(open(f,'rb'));d=d[0] if isinstance(d,tuple) else d;juge(d,sys.argv[1],'juge%d'%os.getpid());pickle.dump(d,open(f,'wb'));print(f,len(d),flush=True)
