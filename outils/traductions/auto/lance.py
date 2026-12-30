"""usage: lance.py fr|en liste.json sortie.pkl — liste: [{f, type, auteurs:[...], qui, an, src}]"""
import sys,pickle,json,time;sys.path.insert(0,'/home/codex/nt/public/traductions/auto')
from moteur import *
import textes
def traite(lang,L,sortie):
    RES=[]
    for x in L:
        t0=time.time()
        try:
            bl=[]
            for f in x['f'] if isinstance(x['f'],list) else [x['f']]: bl+=getattr(textes,x['type'])(f)
            ph=textes.flux(bl,lang,phrases)
        except Exception as e: print('ERREUR',x['f'],e,flush=True);continue
        W=[w['id'] for w in WORKS.values() if w['a'] in x['auteurs'] and not w[lang] and w['n']>40 and ('mots' not in x or re.search(x['mots'],w['t'],re.I)) and w['id'] not in x.get('sauf',[])]
        nom=os.path.basename(x['f'] if isinstance(x['f'],str) else x['f'][0])
        if not W or len(ph)<5: print('-- rien',nom,len(ph),len(W),flush=True);continue
        for k in range(0,len(ph),30000):
            P=ph[k:k+30000]
            try: ch,S=job(W,P,lang,.64 if lang=='en' else .62,'j%d'%os.getpid())
            except Exception as e: print('ECHEC',nom,e);continue
            print('##',nom,len(P),'phrases',len(W),'œuvres %.0fs'%(time.time()-t0),flush=True)
            for c in ch:
                w=WORKS[c['w']];np=len(S[c['w']]);c['txt']=P[c['a']:c['b']];c['src']=x;c['ids']=[S[c['w']][p] for p in c['asg']];c['np']=np
                if c['b']-c['a']>8: print('   ',c['w'],w['t'][:32],'phr',c['b']-c['a'],'pass',c['p0'],c['p1'],'/',np,'g %.2f r %.2f q %.2f h %.2f'%(c['g'],c['r'],c['q'],c['h']),flush=True)
                RES.append(c)
        pickle.dump(RES,open(sortie,'wb'))
if __name__=='__main__': traite(sys.argv[1],json.load(open(sys.argv[2])),sys.argv[3])
