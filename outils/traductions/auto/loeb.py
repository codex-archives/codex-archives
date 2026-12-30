"""Reconnaissance de texte des pages anglaises d'un volume Loeb du domaine public. usage: loeb.py L139 …"""
import subprocess,sys,os,re,statistics as st,tempfile,json
os.environ['OMP_THREAD_LIMIT']='1';D='/tmp/loeb/'
EN=set('the and of to in that he was it his for with as be is him they not by which from but them on this have at are all or i my'.split())
def page(pdf,n,tmp):
    subprocess.run(['pdftoppm','-r','200','-gray','-f',str(n),'-l',str(n),pdf,tmp+'/p'],stderr=subprocess.DEVNULL)
    im=[x for x in os.listdir(tmp) if x.startswith('p')]
    if not im: return []
    f=tmp+'/'+im[0];o=subprocess.run(['tesseract',f,'-','-l','eng','--psm','4','tsv'],capture_output=True,text=True).stdout;os.remove(f)
    L={}
    for l in o.split('\n')[1:]:
        c=l.split('\t')
        if len(c)<12 or c[0]!='5' or not c[11].strip(): continue
        L.setdefault((int(c[2]),int(c[3]),int(c[4])),[]).append((int(c[7]),int(c[9]),float(c[10]),c[11]))
    r=[]
    for k,w in L.items():
        hs=sorted(x[1] for x in w);r.append((min(x[0] for x in w),hs[int(len(hs)*.7)],' '.join(x[3] for x in w)))
    return sorted(r)
def angl(L):
    w=[x.lower() for _,_,t in L for x in re.findall(r'[a-zA-Z]+',t)];return len(w)>30 and sum(x in EN for x in w)/len(w)>.27
def texte(L,med):
    out=[]
    for i,(y,h,t) in enumerate(L):
        if i==0 and (sum(c.isupper() for c in t)>.5*sum(c.isalpha() for c in t) or len(t)<45): continue
        if h<.86*med and i>len(L)*.45: 
            if re.match(r'^[\d\*†¹²³"“\'‘]|^[a-z] [A-Z]',t) or all(x[1]<.9*med for x in L[i:]): break
        if re.fullmatch(r'[\W\dA-Z]{1,6}',t): continue
        out.append(t)
    s=''
    for t in out: s=(s[:-1]+t) if s.endswith('-') and t[:1].islower() else (s+' '+t)
    return s.strip()
def vol(v):
    src='L'+v[1:] ;pdf=D+src+'.pdf'
    if os.path.exists(D+src+'.json'): return
    if not os.path.exists(pdf): open(pdf,'wb').write(subprocess.run(['git','-C','/tmp/src/loebolus-data','show','HEAD:'+src+'.pdf'],capture_output=True).stdout)
    n=int(re.search(r'Pages:\s+(\d+)',subprocess.run(['pdfinfo',pdf],capture_output=True,text=True).stdout)[1])
    with tempfile.TemporaryDirectory() as tmp:
        sc=[0,0]
        for k in range(12): p=n//3+k*7; sc[p%2]+=angl(page(pdf,p,tmp))
        par=int(sc[1]>sc[0]);P={}
        for p in range(1,n+1):
            if p%2==par: P[p]=page(pdf,p,tmp)
        med=st.median([h for L in P.values() for _,h,t in L if len(t)>30]);T=[]
        for p,L in P.items():
            if angl(L): T.append(texte(L,med))
            else:                                  # pages décalées : on essaie la page voisine
                L=page(pdf,p+1,tmp)
                if p+1<=n and angl(L): T.append(texte(L,med))
    json.dump(T,open(D+src+'.json','w'),ensure_ascii=False);os.remove(pdf);print(src,n,'pages',len(T),'anglaises',sc,flush=True)
if __name__=='__main__':
    for v in sys.argv[1:]:
        try: vol(v)
        except Exception as e: print('ERREUR',v,e,flush=True)
