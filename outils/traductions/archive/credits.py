"""Titre, traducteur et année de chaque volume d'Internet Archive retenu."""
import json,re,sys,pickle,urllib.request,time,os
sys.path.insert(0,'/home/codex/nt/public/traductions/auto')
t=open('/home/codex/nt/public/traductions/auto/lance_ia.py').read();i=t.index('NOMS={');d={};exec(t[i:t.index('\n',i)],d)
RX=[re.compile(r'\b(?:'+k+r')',re.I) for k in d['NOMS']]
F='/tmp/ia/credits.json';C=json.load(open(F)) if os.path.exists(F) else {}
used=set()
for p in sys.argv[1:]:
    for r in pickle.load(open(p,'rb')).values(): used|={s['f'] for s,_ in r['src'] if s.get('ia')}
S=lambda x:x if isinstance(x,list) else [x] if x else []
def nom(c):
    c=re.sub(r'\b(n|nr|no) ?\d+.*','',c);c=re.sub(r',? ?\(?(b\. |d\. |ca\.? |fl\.? |approximately |active )?\d{3,4}\??-?(ca\.? )?(\d{0,4})\??\)?.*','',c);c=re.sub(r'\b(tr|trad|ed|éd|editor|translator|joint)\b\.?.*|\[.*?\]|\(.*?\)|v\d+-v?\d+','',c).strip(' ,.;:')
    if c.count(',')>=1: a,b=c.split(',')[:2];c=(b.strip()+' '+a.strip()).strip()
    return c
for i in sorted(used-set(C)):
    for k in range(4):
        try: m=json.load(urllib.request.urlopen('https://archive.org/metadata/%s/metadata'%i,timeout=60))['result'];break
        except Exception as e: m={};time.sleep(3)
    cr=[x.strip() for c in S(m.get('creator')) for x in re.split(r';| , ',c)]
    tr=[nom(c) for c in cr if c and not any(r.search(c) for r in RX) and not re.search(r'univ|librar|biblio|google|institut|societ|société|imprim|didot|garnier|various|anonym',c,re.I)]
    C[i]=dict(t=' '.join(map(str,S(m.get('title'))))[:140],an=str(m.get('date') or m.get('year') or '')[:4],qui=[x for x in dict.fromkeys(tr) if len(x)>3][:3],lic=str(m.get('possible-copyright-status') or m.get('licenseurl') or m.get('rights') or ''),lang=m.get('language'),brut=cr);time.sleep(.25)
json.dump(C,open(F,'w'),ensure_ascii=False,indent=0);print(len(C))
