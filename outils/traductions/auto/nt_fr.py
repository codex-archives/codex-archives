"""Nouveau Testament : traduction Louis Segond 1910 (domaine public), par versets"""
import json,pickle,sys
sys.path.insert(0,'/home/codex/nt/public/traductions/auto');from moteur import *
O=dict(zip([397,398,399,400,401,402,403,404,405,406,407,408,409,410,411,412,413,414,415,416,417,418,419,420,421,422,423],range(40,67)));R={}
for w,b in O.items():
    T=json.load(open(PA+f'tr/LSG/{b}.json',encoding='utf8'));fin=[]
    for k,(pid,ref) in enumerate(db.execute('select id,ref from m.passages where work_id=? order by ord',(w,)).fetchall()):
        r=(PM.get(pid) or (ref,))[0];x=(cum_clean(r) or r).split('.');c,v=(x if len(x)==2 else ('1',x[-1]));t=T.get(c,{}).get(v)
        if t: fin.append((pid,r,t,k))
    n=WORKS[w]['np'];print(w,WORKS[w]['t'],len(fin),'/',n);
    if len(fin)>.9*n: R[w]=dict(fin=fin,cov=1.,src=[(dict(qui='Louis Segond',an='1910',src='domaine public'),1)],cpm=8,fins=[(0,n-1)],verset=1)
pickle.dump(R,open('/tmp/al/NTFR.pkl','wb'));print(len(R))
