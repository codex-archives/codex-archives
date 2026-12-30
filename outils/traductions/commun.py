import re, bisect, sqlite3, json, zlib
A='/home/codex/nt/public/app/data/'
def cum_clean(ref):
    t=ref.split('.');n=len(t)
    for d in range(2,6):
        if d*(d+1)//2==n:
            segs,i=[],0
            for k in range(1,d+1): segs.append(t[i:i+k]);i+=k
            return '.'.join(segs[-1]) if all(segs[k][:k]==segs[k-1] for k in range(1,d)) else None
    return ref if n==1 else None
PRE={'pr':-3,'prol':-3,'prologus':-3,'praef':-2,'pref':-2,'preface':-2,'praefatio':-2,'intro':-2,'toc':-4,'epilogus':10**6,'def':0,'post':1,'cn':2,'prop':3}
def seg(s):
    s=s.strip().lower();s='praef' if re.match(r'^praef\d+$',s) else s
    if s in PRE: return (PRE[s],'')
    m=re.match(r'^(\d+)(.*)$',s)
    return (int(m[1]),re.sub(r'[^a-zα-ω]','',m[2])) if m else (10**7,s)
def key(ref): return tuple(seg(s) for s in re.split(r'[._]',ref) if s!='')
def roman(s):
    v={'i':1,'v':5,'x':10,'l':50,'c':100,'d':500};n=0;s=s.lower()
    if not s or any(c not in v for c in s): return None
    for a,b in zip(s,s[1:]+' '): n+= -v[a] if b!=' ' and v[a]<v[b] else v[a]
    return n
class Lib:
    def __init__(s,councils):
        s.d=sqlite3.connect(':memory:')
        for n,f in(('m',A+'library.sqlite'),('c',A+'library_corpus.sqlite'),('x',councils)): s.d.execute(f"attach '{f}' as {n}")
        s.pm=dict((a,b) for a,b in s.d.execute('select passage_id,ref from x.pmap'))
        s.urn={}
    def passages(s,wid):
        b='c' if wid>=10000 else 'm'
        r=s.d.execute(f'select id,ref,length(data) from {b}.passages where work_id=? order by ord',(wid,)).fetchall()
        refs=[s.pm.get(i,x) for i,x,_ in r]
        if any('.' in x for x in refs) and all(cum_clean(x) for x in refs): refs=[cum_clean(x) for x in refs]
        return [i for i,_,_ in r],refs,[l for *_,l in r]
def place(units,pk,size,line=False,seuil=2600):
    """units: [(clé, texte)] ; pk: clés des passages. Rend {index: [texte...]} et le nombre de caractères perdus"""
    first={};pre={}
    for i,k in enumerate(pk):
        first.setdefault(k,i)
        for n in range(1,len(k)): pre.setdefault(k[:n],i)
    srt=sorted((k,i) for i,k in enumerate(pk));sk=[k for k,_ in srt]
    out={};lost=0;exact=0
    for k,t in units:
        i=first.get(k)
        if i is None:
            i=pre.get(k);n=len(k)
            if i is not None and len(pk[i])>n and pk[i][n][0]<0 and any(len(q)>n and q[:n]==k and q[n][0]<0 for q,_ in units):
                while i+1<len(pk) and pk[i][:n]==k and len(pk[i])>n and pk[i][n][0]<0: i+=1
        if i is not None: exact+=1
        else:
            for n in range(len(k)-1,0,-1):
                if k[:n] in first and k[:n] not in pre: i=first[k[:n]];exact+=1;break
        if i is None:
            j=bisect.bisect_right(sk,k)-1
            if j>=0 and (len(k)==1 or sk[j][0]==k[0]): i=srt[j][1]
            elif len(k)>1: i=pre.get(k[:1],first.get(k[:1]))
            elif pk: i=0
        if i is None: lost+=len(t);continue
        out.setdefault(i,[]).append(t)
    return out,lost,exact
def pieces(t,n):
    s=re.split(r'(?<=[.;:?!”"’])\s+(?=[A-Z“"‘\'(\[])',t);tot=len(t);r=[];cur='';want=tot/n
    for x in s:
        cur=(cur+' '+x).strip()
        if len(cur)>=want: r.append(cur);cur=''
    if cur: r.append(cur)
    return r
def finish(groups,pk,size,seuil=2600,span=8):
    """étale les très longs blocs sur les passages qu'ils couvrent. Rend [(index, texte)], part approximative"""
    idx=sorted(groups);res=[];appr=0;tot=0
    for a,i in enumerate(idx):
        end=idx[a+1] if a+1<len(idx) else len(pk)
        if len(pk[i])>1:
            j=i
            while j<end and pk[j][0]==pk[i][0]: j+=1
            end=j
        t=' '.join(groups[i]) if len(groups[i])<2 else '\n'.join(groups[i]);tot+=len(t)
        t2=re.sub(r'\s+',' ',t).strip()
        if len(t2)>seuil and end-i>=span:
            p=pieces(t2,min(-(-len(t2)//900),(end-i)//3 or 1));L=sum(len(x) for x in p);S=[0]
            for q in range(i,end): S.append(S[-1]+size[q])
            acc=0;g={}
            for x in p:
                q=i+max(0,bisect.bisect_right(S,acc/L*S[-1])-1);g[min(q,end-1)]=(g.get(min(q,end-1),'')+' '+x).strip();acc+=len(x)
            res+=sorted(g.items());appr+=len(t2)
        else: res.append((i,t2))
    return res,appr/max(tot,1)
