import sys,json,time,re;sys.path.insert(0,'/tmp')
from ia import q
import unicodedata
n=lambda s:unicodedata.normalize('NFD',s.lower().replace('œ','oe').replace('æ','ae')).encode('ascii','ignore').decode()
S=lambda x:' ; '.join(map(str,x)) if isinstance(x,list) else str(x or '')
A=['galen','augustine','"diodorus siculus"','dionysius AND halicarnassus','aristotle','"works of aristotle"','zonaras','aristides','comnena','epiphanius','"hilary of poitiers" OR "saint hilary"','hippocrates OR hippocratic','ptolemy AND (tetrabiblos OR almagest OR geography OR quadripartite)','aelian','"paulinus of nola"','theophrastus','dioscorides','origen','archimedes','"hero of alexandria" OR "heron of alexandria"','porphyry','seneca AND (elder OR rhetor OR suasoriae OR controversiae)','"valerius maximus"','columella','"silius italicus"','euclid','iamblichus','aesop','zosimus','proclus','herodian OR herodianus','soranus','theodoret','eusebius','hermes OR hermetica OR hermetic','philostratus','boethius','"valerius flaccus"','strabo','nicomachus','clement AND rome','septuagint','arrian','salvian','plutarch','cyranides OR kiranides','sibylline','florus','philodemus','priscillian','agatharchides','rufinus','eutropius','ennodius','alciphron','manetho','prudentius','musonius','phalaris','egeria OR etheria OR silvia OR "palestine pilgrims"','commodian','apicius','heraclitus','methodius','"aeneas tacticus" OR onasander OR asclepiodotus','callimachus OR lycophron','hyperides','isaeus','antiphon','isocrates','lysias','ausonius','simplicius','olympiodorus','philoponus','"alexander of aphrodisias"','themistius','libanius','synesius','"ante-nicene"','"nicene and post-nicene"','"oxford library of the fathers" OR "library of fathers"','"translations of christian literature"','"apocryphal new testament" OR apocrypha','orosius','sulpicius','"victor of vita"','physiognomy OR physiognomonica','cato AND varro','"apollonius of perga"','"greek anthology"','"minor latin poets"','geoponica','hephaestion','"john of damascus" OR barlaam','quintilian','"greek mathematical"','"greek astronomy" OR aristarchus','diophantus','frontinus OR vegetius','avesta','lucian','julian AND emperor','claudian','aretaeus','celsus','athenaeus','gellius','"dio chrysostom"','nemesius','"apostolic constitutions"','cyprian','ambrose','jerome','"gregory thaumaturgus"','cassian','"dialexeis" OR "pythagorean"','"syntipas" OR sindibad','"zenobius" OR proverbs AND greek','"bohn"','"loeb classical library"']
OK=re.compile(r"\b(translat\w*|works?|english|treatise\w*|on the|letters?|orations?|speeches|library|history|histories|life|lives|select|books?|oracles|fables|essays?|epistles?|tr\b|with an english|on)\b")
BAD=re.compile(r"\b(latine|graece|juvenile|for children|school|dissertation|bibliography|catalogue|lexicon|index|concordance|sunday|commentary on the bible|novel|magazine|journal of|proceedings|shakespeare)\b")
D={}
for s in A:
    for champ in('title','creator'):
        if champ=='creator' and s.startswith('"') and len(s)>30: continue
        r=q(f'{champ}:({s}) AND language:(english OR eng) AND mediatype:texts AND date:[1790-01-01 TO 1930-12-31]',500);a=0
        for d in r['docs']:
            t=n(S(d.get('title')));c=n(S(d.get('creator')))
            if BAD.search(t) or champ=='title' and not OK.search(t): continue
            i=d['identifier']
            if i not in D: D[i]=dict(k=s,ch=champ,t=t[:80],y=str(d.get('year')),v=S(d.get('volume')),c=c[:60]);a+=1
        print(s[:30],champ,r['numFound'],a,flush=True);time.sleep(.4)
json.dump(D,open('/tmp/ia/en0.json','w'),ensure_ascii=False);print(len(D))
