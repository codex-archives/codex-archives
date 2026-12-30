import re,os,html
from lxml import etree
from mots import MOT
def loc(e): return etree.QName(e).localname if isinstance(e.tag,str) else ''
STOP={'fr':set('le la les de des du et un une que qui il dans pour par ne pas ce son sa ses est au aux avec sur vous je nous se en ou plus si tu'.split()),'en':set('the and of to in that he was it his for with as be is him they not by which from but them on this have you at are all or i my'.split())}
def bonne(t,lang):
    w=[x.lower() for x in MOT.findall(t)]
    return None if len(w)<6 else sum(x in STOP[lang] for x in w)/len(w)>.17
NOTE=re.compile(r'^\W*(NOTES?|FOOTNOTES?|REMARQUES|COMMENTAIRE|COMMENTARY|TABLE|INDEX|SOMMAIRE|SUMMARY|ARGUMENT|NOTICE|INTRODUCTION|PR[ÉE]FACE|AVERTISSEMENT|AVANT-PROPOS|ERRATA|ADDITIONS|PERSONNAGES|VARIANTES|ANALYSE|ANALYSIS|CONTENTS|APPENDI)\b',re.I)
DROP={'note','bibl','figure','ref','fw','teiHeader','table'}
def tei(path):
    r=etree.parse(path,etree.XMLParser(recover=True,huge_tree=True)).getroot()
    if r is None: return []
    b=next((x for x in r.iter() if loc(x)=='body'),r);out=[]
    def txt(e):
        n=loc(e)
        if n in DROP or not n: return ''
        s=e.text or ''
        for c in e: s+=(' ' if loc(c) in('lb','l','pb','p','sp') else '')+txt(c)+(c.tail or '')
        return s
    def go(e,skip):
        n=loc(e)
        if n in DROP or not n: return
        if n.startswith('div'):
            h=next((c for c in e if loc(c)=='head'),None);ht=re.sub(r'\s+',' ',txt(h)).strip() if h is not None else ''
            if e.get('type') in('commentary','bibliography'): return
            if NOTE.match(ht): skip=True
            elif ht: skip=False
        if n in('p','l','sp','lg','quote','ab','item'):
            if n in('sp','lg','quote') and any(loc(c) in('p','l','lg','sp') for c in e):
                sp=next((txt(c) for c in e if loc(c)=='speaker'),'');k=len(out)
                for c in e:
                    if loc(c)!='speaker': go(c,skip)
                if sp and len(out)>k: out[k]=re.sub(r'\s+',' ',sp).strip(' .:')+' — '+out[k]
                return
            t=re.sub(r'\s+',' ',txt(e)).strip()
            if t and not skip: out.append(t)
            return
        if n=='head': return
        for c in e: go(c,skip)
    go(b,False);return out
def gut(path):
    raw=open(path,'rb').read()
    try: t=raw.decode('utf8')
    except UnicodeDecodeError: t=raw.decode('cp1252','replace')
    t=t.replace('\r','')
    m=re.search(r'\*\*\*\s*START OF.*?\*\*\*',t,re.S|re.I) or re.search(r'\*END\*?\s*THE SMALL PRINT.*?\n',t);t=t[m.end():] if m else t
    m=re.search(r'\*\*\*\s*END OF|End of (the )?Project Gutenberg|\nEnd of (this )?Project',t,re.I);t=t[:m.start()] if m else t
    out=[];skip=False
    for p in re.split(r'\n\s*\n',t):
        l=[x.strip() for x in p.split('\n') if x.strip()]
        if not l: continue
        x=' '.join(l)
        if len(x)<90 and NOTE.match(x): skip=True;continue
        if len(x)<90 and (x.isupper() or re.match(r'^(CHAPTER|BOOK|LIVRE|CHANT|CHAPITRE|ACT|SCENE|LETTER|EPISTLE)\b',x,re.I)): skip=False;continue
        if skip and len(x)<90: continue
        if re.match(r'^\[?(Footnote|Note|Illustration|Sidenote)|^\[\d+\]|^\[[A-Z]\]|^\*? ?\d{1,3}[\])] ',x): continue
        out.append(x)
    return out
def nettoie(t):
    t=re.sub(r'\(\?\?\)','',t);t=re.sub(r'\[(Footnote|Illustration|Sidenote)[^\]]*\]','',t);t=re.sub(r'(\w)[-­¬]\s+([a-zà-ÿ])',r'\1\2',t)
    t=re.sub(r'\s*[\(\[]\s*(\d{1,4}|[a-z])\s*[\)\]]|(?<=[a-zà-ÿ,.;!?»”"])\d{1,3}(?=[\s,.;:!?)]|$)','',t);t=re.sub(r'\s*[*†‡]+','',t);t=re.sub(r'(?<!\w)_([^_]{1,300})_(?!\w)',r'\1',t).replace('_','')
    return re.sub(r'\s+',' ',t).strip()
def flux(bl,lang,phrases):
    ph=[]
    for t in bl:
        t=nettoie(t)
        if not t or bonne(t,lang) is False: continue
        ph+=phrases(t)
    return ph
def pere(ids):
    import sqlite3,zlib
    d=sqlite3.connect('/home/codex/nt/public/app/data/fathers.sqlite');out=[]
    for w in ids.split(','):
        for (h,) in d.execute('select html from parts where work_id=? order by ord',(int(w),)):
            h=zlib.decompress(h).decode()
            h=re.sub(r'<section[^>]*>.*?</section>','',h,flags=re.S);h=re.sub(r'<sup\b[^>]*>.*?</sup>','',h,flags=re.S|re.I);h=re.sub(r'<span id="fn.*?</span>','',h,flags=re.S)
            h=re.sub(r'<(h[1-6])[^>]*>.*?</\1>','\0',h,flags=re.S)
            for x in re.split(r'\0|</?(?:p|div|blockquote|article|center|ul|ol|li|table|tr|hr)\b[^>]*>|(?:<br\s*/?>\s*){2,}',h):
                y=re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>','',re.sub(r'<br\s*/?>',' ',x)))).strip()
                y=re.sub(r'^\(?\[?\d{1,3}[.)\]]+\s*','',y)
                if y and not re.match(r'^[\[(]?(English translation|Translated|Translation|The English translation|This translation|Transcribed)\b.{0,60}\b(by|from|in)\b',y): out.append(y)
    return out
def lxx(f):
    import json
    return [u['text'] for u in json.load(open(f,encoding='utf8'))['units']]
def loeb(f):
    import json
    T=json.load(open(f,encoding='utf8'));k=f.replace('.json','.cut')
    if os.path.exists(k): T=T[max(0,json.load(open(k))):]        # introduction du volume retirée
    T=[t for t in T if t];s=''
    for t in T: s=(s[:-1]+t) if s.endswith('-') and t[:1].islower() else (s+' '+t)
    s=re.sub(r'\s+',' ',s);out=[]
    # blocs d'environ 600 caractères, coupés en fin de phrase
    while s:
        m=re.search(r'[.;?!]["”’]?\s',s[600:]);k=600+m.end() if m else len(s);out.append(s[:k].strip());s=s[k:]
    return out
