"""Corrige les fautes de lecture évidentes (OCR) : un mot inconnu devient un mot connu seulement si une confusion classique de lettres y mène sans ambiguïté."""
import re,json,collections,functools,sys,os
D='/tmp/al/'
CONF=[('n','u'),('u','n'),('c','e'),('e','c'),('l','i'),('i','l'),('i','t'),('t','i'),('l','t'),('t','l'),('h','b'),('b','h'),('o','c'),('c','o'),('o','e'),('e','o'),('s','a'),('a','s'),('r','t'),('t','r'),('f','t'),('v','y'),('y','v'),('g','q'),('q','g'),('é','ê'),('ê','é'),('è','é'),('é','è'),('e','é'),('é','e'),('e','è'),('à','a'),('â','a'),('a','â'),('o','ô'),('ô','o'),('û','u'),('u','û'),('ù','u'),('i','î'),('ï','i'),('c','ç'),('1','l'),('1','i'),('0','o'),('5','s'),('rn','m'),('m','rn'),('ii','u'),('ii','n'),('li','h'),('h','li'),('cl','d'),('d','cl'),('ni','m'),('m','ni'),('in','m'),('m','in'),('un','m'),('iu','m'),('nn','un'),('vv','w'),('ll','U'),('tt','u'),('il','u'),('fi','ñ'),('f','s'),('ſ','s'),('j','i'),('ti','n'),('d','é'),('oe','œ'),('es','œ'),('z','s'),('r','v'),('v','r'),('ri','n'),('n','ri'),('a','n'),('n','a'),('x','s'),('k','h'),('p','j')]
MOTS=re.compile(r"[A-Za-zÀ-ÿœŒ0-9]+")
class Cor:
    def __init__(s,lang):
        s.L=json.load(open(D+'lex_'+lang+'.json'));s.V=set(json.load(open(D+'mots_'+lang+'.json')));s.lang=lang;s.n=collections.Counter()
    @functools.lru_cache(300000)
    def mot(s,w):
        L=s.L;b=w.lower()
        if b in L or b in s.V and len(b)>3 or len(b)<2: return w
        if b.isdigit() or re.fullmatch('[IVXLCDM]+',w): return w
        tit=w[0].isupper()
        if tit and len(b)<5: return w
        if w.isupper(): return w
        C=collections.Counter()
        for x,y in CONF:
            k=b.find(x)
            while k>=0:
                z=b[:k]+y+b[k+len(x):]
                if z in L: C[z]=max(C[z],L[z])
                k=b.find(x,k+1)
        if not C: return w
        M=C.most_common(2)
        if len(b)<4 and M[0][1]<2000 or len(b)<5 and M[0][1]<200 or M[0][1]<8: return w
        if len(M)>1 and M[1][1]*6>M[0][1]: return w
        if tit and (M[0][1]<30 or len(b)<6): return w
        s.n[b,M[0][0]]+=1;z=M[0][0]
        return z[0].upper()+z[1:] if tit else z
    def texte(s,t):
        t=re.sub(r'(?<=[a-zà-ÿ])[\^°*«»•■](?=[a-zà-ÿ])','',t)
        return MOTS.sub(lambda m:s.mot(m[0]),t)
def lexique(lang):
    import glob,sqlite3;sys.path.insert(0,'/home/codex/nt/public/traductions/auto');import textes
    C=collections.Counter();W=re.compile(r"[A-Za-zÀ-ÿœŒ]+")
    d='/tmp/src/french_trans-dev/*.xml' if lang=='fr' else '/tmp/src/english_trans-dev/*.xml'
    F=[(textes.tei,f) for f in glob.glob(d)]
    for j in json.load(open(D+('gfr' if lang=='fr' else 'gen')+'.json')): F+=[(textes.gut,f) for f in j['f']]
    for g,f in F:
        try: b=g(f)
        except Exception: continue
        for t in b:
            if textes.bonne(t,lang) is False: continue
            for w in W.findall(t): C[w.lower() if not w[0].isupper() else (w.lower())]+=1
    for b in('library','library_corpus','councils'):
        db=sqlite3.connect(f'file:/home/codex/nt/public/app/data/{b}.sqlite?mode=ro',uri=True)
        for (t,) in db.execute('select text from tr where lang=?'+(' and id<100600000' if b=='councils' else ''),(lang,)):
            for w in W.findall(t): C[w.lower()]+=1
    L={w:n for w,n in C.items() if n>=(3 if len(w)>3 else 40) and (len(w)>1 or w in 'àayôoi')};json.dump(L,open(D+'lex_'+lang+'.json','w'));print(lang,len(L),sum(C.values()))
if __name__=='__main__': lexique('fr');lexique('en')
