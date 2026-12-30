"""Traductions anglaises de Perseus / First1KGreek (CC BY-SA 4.0) → unités (clé, texte)"""
import re, json
from lxml import etree
from commun import *
DROP={'note','bibl','head','del','figure','castList','teiHeader','fw'}
KEEP={'book','chapter','section','letter','poem','fragment','verse','aphorism','number','type','subsection','bekker_page'}
SKIPW={10027,10535,1561,1586}     # traités ailleurs ou écartés (droits, numérotation)
def loc(e): return etree.QName(e).localname if isinstance(e.tag,str) else ''
def load(p):
    t=open(p,'rb').read()
    b=etree.fromstring(t,etree.XMLParser(recover=True,huge_tree=True,resolve_entities=False,load_dtd=False,no_network=True))
    return next(x for x in b.iter() if loc(x)=='body')
def units(body,mode):
    """mode: 'line' (vers), 'div' (divisions), 'mil:<unité>' (jalons), '+' = divisions puis jalons"""
    out=[];cur=[];path=[];st={'k':None,'mil':None}
    def flush():
        t=re.sub(r'\s+',' ',''.join(cur)).strip();cur.clear()
        if t and st['k'] is not None: out.append((st['k'],t))
        elif t and out: out.append((out[-1][0],t))
        elif t: out.append((None,t))
    mil=mode[4:].rstrip('~').split(',') if mode.startswith('mil:') else []
    def go(e,sp=[None]):
        n=loc(e)
        if n in DROP or not n: 
            return
        push=False
        if n.startswith('div') and mode!='line':
            nn=e.get('n') or '';sub=e.get('subtype') or e.get('type')
            if mode!='seq' and sub in KEEP and nn and not nn.startswith('urn:') and not(mode=='divl' and sub not in('poem','book')) and not(sub=='section' and mil):
                if roman(nn): nn=str(roman(nn))
                flush();path.append(nn.replace('_','.'));push=True
                if '~' not in mode: st['k']=key('.'.join(path)) if mode!='bekker' else key(path[-1])
            elif mode=='seq' and n=='div2' or mode=='seq' and n=='div1': flush();st['n']=st.get('n',0)+(n=='div2');st['k']=(st['n'],)
        if n=='milestone':
            if mode=='line' and e.get('unit')=='card' and e.get('n'): flush();st['k']=key(e.get('n'))
            elif e.get('unit') in mil and e.get('n') and re.match(r'^\d+[a-e]?$',e.get('n')):
                flush();st['k']=key('.'.join([p for p in path]+[e.get('n')])) if '~' not in mode else key(e.get('n').strip())
            cur.append(' ')
        if n=='l' and mode in('line','divl') and e.get('n') and re.match(r'^\d+',e.get('n')) and int(re.match(r'^\d+',e.get('n'))[0])>0:
            k=key('.'.join(path+[re.match(r'^\d+',e.get('n'))[0]]))
            if k!=st['k']: 
                keep=''
                m=re.search(r'\x01[^\x01]*\x02\s*$',''.join(cur))
                if m: s=''.join(cur);cur[:]=[s[:m.start()]];keep=m[0]
                flush();cur.append(keep);st['k']=k
        if n=='speaker':
            cur.append(' \x01'+re.sub(r'\s+',' ',''.join(e.itertext())).strip().rstrip('.')+' — \x02');return
        if n in('l','lb','p','pb','sp','item'): cur.append(' ')
        if e.text: cur.append(e.text)
        for c in e:
            go(c)
            if c.tail: cur.append(c.tail)
        if n in('l','p','sp'): cur.append(' ')
        if push:
            flush();path.pop()
            if path and '~' not in mode: st['k']=key('.'.join(path))
    go(body);flush()
    clean=lambda t: re.sub(r'\s+',' ',t.replace('\x01','').replace('\x02','')).strip()
    f=next((k for k,_ in out if k),None)
    return [(k or f,clean(t)) for k,t in out if clean(t)]

def bare(s):
    import unicodedata
    return re.sub(r'[^a-zα-ω]','',''.join(c for c in unicodedata.normalize('NFD',s.lower()) if not unicodedata.combining(c)).replace('ς','σ'))
def par_grec(L,wid,ids,sections):
    """repère les débuts de sections du texte grec de Perseus dans nos passages"""
    b='c' if wid>=10000 else 'm';W=[];P=[]
    for q,i in enumerate(ids):
        for t in json.loads(zlib.decompress(L.d.execute(f'select data from {b}.passages where id=?',(i,)).fetchone()[0])):
            x=bare(t[0])
            if x: W.append(x);P.append(q)
    pos={};at=0
    for k,t in sections:
        w=[bare(x) for x in t.split()[:14]];w=[x for x in w if x][:8]
        best=(0,0)
        for a in range(at,len(W)-3):
            if W[a]!=w[0] and W[a+1:a+2]!=w[1:2]: continue
            n=sum(x==y for x,y in zip(W[a:a+8],w))
            if n>best[0]: best=(n,a)
            if n==len(w): break
        if best[0]>=min(5,len(w)-1): pos[k]=P[best[1]];at=best[1]
    return pos
def credit(p):
    t=open(p,encoding='utf8').read();h=t[:t.find('<body')]
    tr=[re.sub(r'<[^>]+>|\s+',' ',x).strip() for x in re.findall(r'<editor[^>]*role="translator"[^>]*>(.*?)</editor>',h,re.S)]
    d=re.findall(r'<date[^>]*>\s*(1[5-9]\d\d)',h[h.find('<sourceDesc'):h.find('</sourceDesc')])
    return ', '.join(dict.fromkeys(' '.join(x.split()) for x in tr)),(d[0] if d else '')
PREM={701}       # première version proposée (Smyth) plutôt que la dernière (Browning, en vers)
VERS={'Euripides','Sophocles','Aristophanes','Aeschylus'}
def tout(L,rec,racine='/tmp/src/'):
    for r in rec:
        i=r['id']
        if i in SKIPW-{1586}: continue
        p=racine+r['files'][0 if i in PREM else -1].replace(':','/',1);b=load(p)
        ids,refs,size=L.passages(i);mode='line' if r['a'] in VERS or r['a'].startswith('Homeric') or i==1575 else 'div'
        if i in(582,586,588): mode='mil:section~';refs=[(lambda a:a[0][len(a[0].rstrip('abcde'))//2:])(x.split('.')) for x in refs]
        if i==731: mode='mil:page~';refs=['1343a' if x=='1' else x for x in refs]
        if i==737: mode='bekker';refs=['1252a' if x=='1' else x for x in refs]
        if i in(1582,1669): mode='mil:section'
        if i==1453: refs=[x.split('.',1)[1] for x in refs];mode='divl'
        if i==1696: mode='seq'
        u=units(b,mode);pk=[key(x) for x in refs]
        if i in(414,420,421,422,936): u=[((k or (0,))[-1:],t) for k,t in u]
        if i==1696:
            seq=list(dict.fromkeys(k[:2] for k in pk));n=max(k[0] for k,_ in u);assert n==len(seq),(n,len(seq));u=[(seq[k[0]-1],t) for k,t in u]
        if i==1586:
            u=[];
            for d1 in b:
                if loc(d1)!='div1': continue
                bk=int(d1.get('n'));old=1
                for d2 in d1:
                    if loc(d2)!='div2': continue
                    hd=next((''.join(x for q in c.iter() if loc(q)!='note' for x in[q.text or '']+[(q.tail or '') if q is not c else '']) for c in d2 if loc(c)=='head'),'')
                    m=re.search(r'\((\d+)\.?\)',hd[:40]);old=int(m[1]) if m else old
                    tx=units(d2,'line');nn=d2.get('n')
                    for _,t in tx: u.append((((bk,''),(old,'')) if not(bk==1) else ((1,''),(-2,'')),t))
        if r['a']=='Plutarch':
            gp=sorted(__import__('glob').glob(p.rsplit('/',1)[0]+'/*grc*.xml'))
            s=units(load(gp[-1]),'div') if gp else [];pos=par_grec(L,i,ids,[(k,t) for k,t in s if k]);n0=len(u)
            sk=[k for k in dict.fromkeys(k for k,_ in u) if k in pos];print('   grec',i,len(pos),'/',len(set(k for k,_ in s)))
            u2=[];last=0
            for k,t in u: last=pos.get(k,last);u2.append((pk[last],t))
            u=u2 if len(sk)>=.6*len(set(k for k,_ in u)) else None
            if u is None: print('   écarté',i);continue
        u=[(k if k else pk[0],t) for k,t in u]
        g,lost,ex=place(u,pk,size);fin,ap=finish(g,pk,size);tot=sum(len(t) for _,t in u);tr,an=credit(p)
        dep=p.split('/')[3]
        yield dict(id=i,a=r['a'],t=r['t'],fin=[(ids[q],refs[q],t) for q,t in fin],ap=ap,lost=lost,ex=ex/max(1,len(u)),np=len(pk),cpm=tot/r['n'],qui=tr,an=an,src='First1KGreek' if 'First1K' in dep else 'Perseus')
