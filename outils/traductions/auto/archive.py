"""Lecture des volumes numérisés d'Internet Archive (texte OCR) : ne garde que la traduction dans la langue voulue."""
import re,gzip,json,unicodedata,sys,collections
sys.path.insert(0,'/home/codex/nt/public/traductions/auto')
from mots import MOT
FR=set("le la les l d un une des du de et que qui il ne pas dans pour par ce cette ces son sa ses leur leurs est sont était étaient avait avaient fut au aux avec sur vous je nous se s n en ou plus si tu mais comme on tout tous qu ils elle a y lui où sans même être fait donc c j m être cela dont quand aussi bien deux homme hommes dieu point rien encore ainsi ont entre car".split())
EN=set("the and of to in that he was it his for with as be is him them not by which from but they on this have you at are all or i my who were had their so if her when we will would there no shall been one".split())
LA=set("et in est non ad ut cum qui quae quod quam sed si ex de esse enim nec per atque aut ab hoc sunt etiam a ne quid quidem tamen nam se eius ejus autem ac vel ita sic quoque nihil iam jam ipse omnia sit fuit quo haec eo te me tibi mihi neque ergo quia pro sine apud inter ante post eum id illa ille".split())
AUT={'fr':(FR,LA|EN),'en':(EN,LA|FR)}
GR=re.compile('[Ͱ-Ͽἀ-῿]')
TITRE=re.compile(r"^\W*(LIVRE|CHAPITRE|CHAP|TRAIT[ÉE]|DISCOURS|LETTRE|[ÉE]P[IÎ]TRE|SERMON|ACTE|SC[ÈE]NE|BOOK|CHAPTER|LETTER|ACT|SCENE|SECTION|PSAUME)\b.{0,70}$",re.I)
def score(ws,lang):
    g,b=AUT[lang];return sum(w in g and w not in b for w in ws)+.5*sum(w in g and w in b for w in ws),sum(w in b and w not in g for w in ws)
def lignes(path):
    raw=gzip.open(path).read().decode('utf8','replace').replace('\r','')
    return raw.split('\n')
def majus(l):
    a=[c for c in l if c.isalpha()];return len(a)>2 and sum(c.isupper() for c in a)>.6*len(a)
def volume(path,lang='fr'):
    L=lignes(path);ent=collections.Counter()
    for l in L:
        k=re.sub(r'[\W\d]+','',l).lower()
        if 3<len(k)<60: ent[k]+=1
    P=[];cur=[]
    for l in L+['']:
        if l.strip(): cur.append(re.sub(r'\s+',' ',l).strip())
        elif cur: P.append(cur);cur=[]
    out=[]
    for p in P:
        q=[]
        for i,l in enumerate(p):
            k=re.sub(r'[\W\d]+','',l).lower()
            if len(l)<75 and (ent[k]>4 or majus(l) or re.fullmatch(r'[\W\d]*[IVXLC]*[\W\d]*',l)): continue     # titres courants, numéros de page
            q.append(l)
        if not q: continue
        # langue ligne par ligne, lissée sur trois lignes de chaque côté
        S=[]
        for l in q:
            if len(GR.findall(l))>.2*len(l): S.append((0,3));continue
            S.append(score([w.lower() for w in MOT.findall(l)],lang))
        g=[]
        for i,l in enumerate(q):
            a=sum(x[0] for x in S[max(0,i-3):i+4]);b=sum(x[1] for x in S[max(0,i-3):i+4])
            if a>1.6*b+(.5 if len(q)>1 else 0) and not(S[i][1]>=3 and S[i][1]>2*S[i][0]): g.append(l)
        if not g or len(g)<.5*len(q) and len(g)<3: continue
        t=''
        for l in g: t=(t[:-1]+l) if t.endswith(('-','¬')) and l[:1].islower() else (t+' '+l if t else l)
        ws=[w.lower() for w in MOT.findall(t)]
        if len(ws)<4 or TITRE.match(t): continue
        if re.match(r'^\W?\(\s?[\dIl*a-z]{1,3}\s?\)|^[*†‡■]|^\d{1,3} [^,;]{0,60}\b(Ps|Matth|Jean|Rom|Cor|Luc|Gen|Isa|Exod|Id|Ibid|Voy|Cf)\b',t) and len(t)<700: continue
        if len(ws)>9 and score(ws,lang)[0]/len(ws)<.2: continue
        if len(re.findall(r'\d',t))>.12*len(t) or len(re.findall(r'\b(?:ch|liv|tom|pag|p|v|ed|édit|cod|mss|ms|cf|voy|Voyez|ibid|col|no|t)\. ?[\dIVXLC]+',t))>=2+len(ws)/40: continue
        t=re.sub(r'\s([,.;:!?])',r'\1',t);t=re.sub(r'([!?;:])',r' \1',t) if lang=='fr' else t
        t=re.sub(r'\s+',' ',t).strip(' ■•^|~')
        if out and out[-1].endswith(('-','¬')) and t[:1].islower(): out[-1]=out[-1][:-1]+t
        else: out.append(t)
    return out
def qualite(bl,dico):
    """part de mots connus : mesure la qualité de la lecture"""
    n=k=0
    for t in bl[::max(1,len(bl)//400)]:
        for w in MOT.findall(t):
            if len(w)>3 and w[0].islower(): n+=1;k+=dico(w)
    return k/max(1,n)
