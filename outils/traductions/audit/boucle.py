"""audit complet : rejette les volumes dont le texte ne colle pas, réassemble avec l'édition suivante, recommence"""
import sys,pickle,json,collections,subprocess,os
l,f=sys.argv[1:3];K=sys.argv[3:];A='/home/codex/nt/public/traductions/auto/'
W={w['id']:w for w in json.load(open('/tmp/src/works.json'))};J='/tmp/ia/rejets.json'
for tour in range(5):
    subprocess.run(['python3',A+'assemble.py',l,f]+K,stdout=open('/tmp/ia/as_'+l+'.txt','w'),check=True);print(open('/tmp/ia/as_'+l+'.txt').readline().strip(),flush=True)
    subprocess.run(['python3','/tmp/ia/audit.py',l,f,'/tmp/ia/aud_'+l+'.pkl'],stdout=subprocess.DEVNULL,check=True)
    B=pickle.load(open(f,'rb'));G=collections.defaultdict(list)
    for c in pickle.load(open('/tmp/ia/aud_'+l+'.pkl','rb')): G[c['w']].append(c)
    R=[];
    for w,cs in G.items():
        x=sum(c['j0'] for c in cs)/max(.05,sum(c['j1'] for c in cs));g=len(cs);j=sum(c['j0'] for c in cs)/g
        if x<(1.5 if g<=3 else 1.38) or j<.4:
            s=max(B[w]['src'],key=lambda z:z[1])[0];v=s['f'] if isinstance(s['f'],str) and s.get('ia') else None
            R.append((l,w,os.path.basename(str(s['f'])) if v is None else v,round(x,2),g))
    print('tour',tour,'refusés',len(R),[(W[r[1]]['a'][:10],W[r[1]]['t'][:12],r[2][:18],r[3]) for r in R][:70],flush=True)
    if not R: break
    o=json.load(open(J)) if os.path.exists(J) else [];o+=[r[:3] for r in R];json.dump(o,open(J,'w'))
