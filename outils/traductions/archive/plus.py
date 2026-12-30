import sys,json,time,re;sys.path.insert(0,'/tmp');sys.path.insert(0,'/tmp/ia')
from ia import q
SP='T=coll'+'ections'
exec(open('/tmp/ia/filtre.py').read().split(SP)[0])
exec([l for l in open('/tmp/ia/strict.py') if l.startswith('BAD=')][0])
Q={'Augustine of Hippo':['creator:("augustin, saint" OR "augustine, saint" OR "augustine of hippo" OR "saint augustin")','title:("saint augustin") AND title:(oeuvres OR traduites OR traduits OR lettres OR sermons OR soliloques OR confessions OR cite)'],
'Eusebius of Caesarea':['title:(eusebe) AND title:(cesaree OR preparation OR constantin OR ecclesiastique)'],
'Origenes':['title:(origene) AND title:(celse OR contre OR homelies)','creator:(origene OR origen)'],
'Philo Judaeus':['title:(philon) AND title:(ecrits OR contemplative OR commentaire OR oeuvres OR allegorique)','creator:(philon OR "philo, of alexandria")'],
'Ambrose, Saint, Bishop of Milan':['title:("saint ambroise" OR "s. ambroise") AND title:(oeuvres OR traduit OR traduits OR traduites OR offices OR devoirs OR virginite OR lettres)'],
'Cyprian, Saint, Bishop of Carthage':['title:("saint cyprien" OR "s. cyprien")'],
'Lactantius':['title:(lactance)','creator:(lactance OR lactantius OR lactance)'],
'Theodoretus|Sozomenus|Socrates Scholasticus|Evagrius, Scholasticus|Philostorgius':['title:("histoire de l\'eglise") AND (creator:(cousin) OR title:(cousin))','title:(theodoret OR sozomene OR evagre OR philostorge)'],
'Anna Comnena|Agathias Scholasticus|Joannes Zonaras|Zosimus':['title:("histoire de constantinople")','title:(zosime OR zonare OR xiphilin OR agathias OR comnene)'],
'Clemens Romanus et Clementina|Ignatius|Hermas':['title:("peres apostoliques")','title:("temps apostoliques")','title:(hermas OR "saint ignace") AND title:(pasteur OR epitres OR lettres)'],
'Clemens Alexandrinus':['title:("clement d\'alexandrie")'],'Justin Martyr|Athenagoras|Theophilus':['title:("saint justin" OR "justin martyr" OR athenagore)'],
'Basil, Saint, Bishop of Caesarea|Gregory of Nazianzus':['title:("saint basile" OR "gregoire de nazianze")'],
'Hilary, Saint, Bishop of Poitiers':['title:("saint hilaire") AND title:(trinite OR oeuvres OR traduit)'],'Athanasius':['title:(athanase) AND title:(saint OR arien OR vie)'],
'Irenaeus, Saint, Bishop of Lyon':['title:(irenee) AND title:(heresies OR contre OR saint)'],'Jean Cassien':['title:(cassien) AND title:(conferences OR institutions)'],
'*peres':['title:("peres de l\'eglise") AND title:(traduits OR bibliotheque OR choisie OR oeuvres OR chefs)','creator:(genoude)','creator:(guillon) AND title:(bibliotheque)','title:("textes et documents")'],
'*nisard':['creator:(nisard) AND title:(oeuvres OR completes OR collection)','title:("avec la traduction en francais")','title:("publiees sous la direction de m. nisard")'],
'*panck':['title:("bibliotheque latine")','title:("traduction nouvelle") AND title:(panckoucke OR latin OR latins)','creator:(panckoucke)'],
'*byz':['title:("histoire romaine") AND title:(traduite OR traduit)'],
'*tactique|Aeneas|Onasander':['title:("poliorcetique" OR "ecrivains militaires" OR "bibliotheque historique et militaire")'],
'*geo':['title:("geographes grecs" OR "petits geographes" OR periple) AND language:(french OR fre)'],
'*alch':['title:("alchimistes grecs")'],'*math':['title:(diophante OR archimede OR euclide OR heron OR "almageste" OR "composition mathematique")'],
'Euripidem':['creator:("theon de smyrne" OR "theon, of smyrna") OR title:("theon de smyrne")'],
'*rhet':['title:(libanius OR themistius OR "aelius aristide" OR synesius OR synesios)']}
M={}
for k,L in Q.items():
    for s in L:
        r=q(s+' AND mediatype:texts AND date:[1600-01-01 TO 1912-12-31]',800)
        a=0
        for d in r['docs']:
            t=n(S(d.get('title')));l=n(S(d.get('language')))
            if not FR.search(t) and 'fr' not in l or ETU.search(t) or MOD.search(n(S(d.get('creator')))) or BAD.search(t) or re.search(r'\b(of|the|del|della|opere|works|werke|und)\b',t): continue
            M[d['identifier']]=dict(k=k,t=t[:80],y=str(d.get('year')),v=S(d.get('volume')),c=n(S(d.get('creator')))[:40]);a+=1
        print(k[:16],s[:50],r['numFound'],a,flush=True);time.sleep(.5)
T=json.load(open('/tmp/ia/s.json'));A={}
for k,L in T.items():
    for t,y,v,c,i in L: A[i]=dict(k=k,t=t,y=y,v=v,c=c)
N={i:x for i,x in M.items() if i not in A};A.update(N);json.dump(A,open('/tmp/ia/liste.json','w'),ensure_ascii=False);print(len(A),len(N))
json.dump(N,open('/tmp/ia/n.json','w'))
