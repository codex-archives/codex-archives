import pickle,gzip,re,json,sys
L=json.load(open('en.json'));L.update(json.load(open('tout_fr.json')))
u={}
for f in('FRf.pkl','ENf.pkl'):
    for w,r in pickle.load(open(f,'rb')).items():
        for s,_ in r['src']:
            if s.get('ia'): u.setdefault(s['f'],f[:2])
ok=0
for i,l in sorted(u.items()):
    t=gzip.open(f't/{i}.gz').read().decode('utf8','replace');h=t[:9000]+'\n§§\n'+t[-2500:]
    h=re.sub(r'(?i)digitized by.*|.*internet archive.*|.*funding from.*|.*archive\.org.*','',h)
    y=[(m[0],h[max(0,m.start()-45):m.end()+25].replace('\n',' ')) for m in re.finditer(r'\b(?:19[3-9]\d|20[0-2]\d)\b',h)]
    c=[h[max(0,m.start()-30):m.end()+60].replace('\n',' ') for m in re.finditer(r'(?i)copyright|©|all rights reserved|ISBN|tous droits',h) if 'google' not in h[max(0,m.start()-200):m.end()+200].lower()]
    if y or c: print('■',l,i,L[i]['y'],L[i]['t'][:40],'|',[x[1] for x in y[:2]],'|',c[:2])
    else: ok+=1
print(ok,len(u))
