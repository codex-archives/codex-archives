"""Vrai début et vraie fin d'une traduction dans un volume : la phrase dont la suite colle le mieux aux premiers (derniers) mots du texte ancien."""
import sys,math,collections,functools;sys.path.insert(0,'/home/codex/nt/public/traductions/auto')
from moteur import *
@functools.lru_cache(6)
def src(w):
    ps,m=passages(w,False);deb={}
    for q,(p,t) in enumerate(m): deb.setdefault(p,q)
    N=len(m);nx=N;dd=[0]*(len(ps)+1);dd[len(ps)]=N
    for p in range(len(ps)-1,-1,-1): nx=deb.get(p,nx);dd[p]=nx
    df=collections.Counter(x for _,t in m for x in t)
    return m,dd,{x:max(0,math.log(max(N,3000)/n)-1.5) for x,n in df.items()}
def cote(c,lang,fin,LEN=9,DERN=70):
    """rend (indice de la vraie première phrase, score, score de l'actuelle)"""
    m,dd,idf=src(c['w']);n=len(c['txt']);H=420
    if fin: e=dd[min(len(dd)-1,c['asg'][-1]+1)];S=[t for _,t in m[max(0,e-H):e]][::-1];ph=c['txt'][::-1][:DERN+LEN+4]
    else: b=dd[c['asg'][0]];S=[t for _,t in m[b:b+H]];ph=c['txt'][:DERN+LEN+4]
    if len(S)<25 or len(ph)<4: return 0,0,0
    P=collections.defaultdict(list)
    for i,t in enumerate(S):
        for x,v in t.items(): P[x].append((i,v))
    F=[];L=[]
    for x in ph:
        ws=MOT.findall(x);L.append(max(1,len(ws)));T=[]
        for q,z in enumerate(ws):
            o={y:v*idf.get(y,0) for y,v in fmot(z,lang,z[:1].isupper() and q>0).items() if idf.get(y,0)>0}
            if o: T.append(o)
        F.append(T)
    r=min(1.1,max(.45,c['r']))
    def sc(q):
        pos=0;tot=0;po=0
        for i in range(q,min(len(ph),q+LEN)):
            l=L[i]*r;lo=pos-10-.12*pos;hi=pos+l+10+.12*pos;g=0;mx=2
            for o in F[i]:
                b=0
                for y,v in o.items():
                    for p,u in P.get(y,()):
                        if lo<=p<=hi: b=max(b,v*u)
                g+=b;mx+=max(o.values())
            tot+=g/math.sqrt(mx);po+=1;pos+=l
            if pos>len(S): break
        return tot/max(1,po)*min(1,po/min(LEN,4))
    A=[sc(q) for q in range(min(DERN,len(ph)-2))]
    b=max(range(len(A)),key=lambda q:A[q]);
    # à score presque égal, la phrase la plus proche du bord extérieur
    for q in range(b):
        if A[q]>=.93*A[b]: b=q;break
    return b,A[b],A[0]
