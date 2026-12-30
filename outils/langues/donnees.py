import json,re,sqlite3,os,sys
A=sys.argv[1] if len(sys.argv)>1 else 'app/'; O=A+'lang/en/data/'; here=os.path.dirname(os.path.abspath(__file__))+'/'
rd=lambda f:json.load(open(A+'data/'+f,encoding='utf8'))
def wr(f,o): os.makedirs(os.path.dirname(O+f),exist_ok=True); json.dump(o,open(O+f,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
kv=lambda f:dict(l.split('=',1) for l in open(here+f,encoding='utf8').read().splitlines() if l)
P=kv('lieux.txt'); B=kv('base.txt'); S=kv('sources.txt'); W=kv('conciles.txt'); miss=set()
Q={'lieu probable':'probable place','tradition':'tradition','tradition ionienne':'Ionian tradition','attribution traditionnelle':'traditional attribution'}
def pl(x):
    if not x: return x
    if x in P: return P[x]
    m=re.match(r'(.*) \((.*)\)$',x)
    if m and m[2] in Q: return pl(m[1])+' ('+Q[m[2]]+')'
    if re.search('[À-ÿ]',x): miss.add(x)
    return x
aut={}
for l in open(here+'aut.txt',encoding='utf8').read().splitlines(): k,v=l.split(' ',1); n,_,w=v.partition('|'); aut[k]=(n,'' if w=='-' else w or n)  # - : aucune page Wikipédia
G=rd('geo/authors.json')
for k,a in G.items():
    if k not in aut: miss.add('AUT '+k+a['fr']); continue
    a['fr']=aut[k][0]
    a['wiki']=aut[k][1]
    for f in('place','region'):
        if a.get(f): a[f]=pl(a[f])
wr('geo/authors.json',G)
C=rd('geo/councils.json')
for c in C: c['wiki']=W[str(c['id'])]; c['place']=pl(c['place']); c['region']=pl(c['region']); c['docs']=[B.get(d) or miss.add(d) or d for d in c['docs']]
wr('geo/councils.json',C)
M=rd('geo/basemap.json')
for c in M['cities']: c[0]=pl(c[0])
M['rivers']={pl(k):v for k,v in M['rivers'].items()}
wr('geo/basemap.json',M)
R={'I':1,'II':2,'III':3,'IV':4,'V':5,'VI':6,'VII':7,'VIII':8,'IX':9}
nth=lambda n:str(n)+{1:'st',2:'nd',3:'rd'}.get(n,'th')
I=rd('mss/index.json')
for m in I.values():
    if m.get('date'): m['date']=re.sub(r'([IVX]+)(?:er|e)(?= s\.|–)',lambda x:nth(R[x[1]]),m['date']).replace(' s.',' c.').replace('date inconnue','date unknown')
    for p in m.get('places') or []:
        o=(p['inst'],p['city']); p['inst'],p['city'],p['country']=pl(p['inst']),pl(p['city']),pl(p['country']); m['loc']=m['loc'].replace(o[0]+', '+o[1],p['inst']+', '+p['city'])
    if m.get('loc'): m['loc']=pl(m['loc']) if m['loc'] in P else m['loc'].replace(' et ',' and ') if 'P. Oxy' in m['loc'] else m['loc']
wr('mss/index.json',I)
AB={40:'Mt',41:'Mk',42:'Lk',43:'Jn',44:'Acts',45:'Rom',46:'1 Cor',47:'2 Cor',48:'Gal',49:'Eph',50:'Phil',51:'Col',52:'1 Thess',53:'2 Thess',54:'1 Tim',55:'2 Tim',56:'Titus',57:'Phlm',58:'Heb',59:'Jas',60:'1 Pet',61:'2 Pet',62:'1 Jn',63:'2 Jn',64:'3 Jn',65:'Jude',66:'Rev'}
K=rd('books.json')
for b in K: b['alt']=[b['ab'],b['fr']]; b['ab']=AB[b['n']]; b['fr']=b['en']
wr('books.json',K)
x=sqlite3.connect(f'file:{A}data/councils.sqlite?mode=ro',uri=True); D=dict(B)
for i,s,l in x.execute('select id,source,license from works'):
    D[s]=S[str(i)]
    D[l]=l.replace('EN : ','EN: ').replace(' ; FR : ','; FR: ').replace('traduction automatique','machine translation').replace(", d'après le latin",', from the Latin').replace("d'après",'after').replace(', adaptée par FCC',', adapted by FCC').replace('traduit du grec','translated from the Greek').replace('traduit du latin','translated from the Latin').replace('texte révisé par Ember','text revised by Ember').replace('(texte grec du domaine public)','(Greek text in the public domain)')
for q in('select name from authors','select title from works','select label from cats','select distinct note from wmeta where note is not null'):
    for r in x.execute(q):
        if r[0] not in D: miss.add('DB '+r[0])
def lit(q): return [r for f in('library','library_corpus') for r in sqlite3.connect(f'file:{A}data/{f}.sqlite?mode=ro',uri=True).execute(q)]
titres=set(lit('select title,author_id from works'))
for i,n in lit('select id,name from authors'):
    # « Alexander » est un auteur et aussi un titre de Plutarque : le titre reste
    if str(i) in aut and n not in D and not any(t==n and a!=i for t,a in titres): D[n]=aut[str(i)][0]
D.update(json.load(open(here+'notes.json',encoding='utf8')))
wr('base.json',D)
print('manquants',sorted(miss)); print(len(D),'entrées de base ;',sorted({m['date'] for m in I.values() if m.get('date')})[-14:])
