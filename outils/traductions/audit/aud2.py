import pickle,json,collections,sys,bisect
W={w['id']:w for w in json.load(open('/tmp/src/works.json'))}
for l,f in(('en','ENf'),('fr','FRf')):
    A=pickle.load(open(f'aud_{l}.pkl','rb'));B=pickle.load(open(f+'.pkl','rb'));G=collections.defaultdict(list)
    for c in A: G[c['w']].append(c)
    rat=lambda c:c['j0']/max(.05,c['j1']) if c['seg'] else None
    X=sorted(r for c in A if (r:=rat(c)) is not None);print(l,'morceaux',len(A),'non jugés',sum(not c['seg'] for c in A),{t:bisect.bisect(X,t) for t in(.9,1,1.1,1.2,1.3,1.4,1.5,1.7,2)})
    L=[]
    for w,cs in G.items():
        rs=[rat(c) for c in cs if c['seg']]
        if not rs: L.append((0,w));continue
        L.append((sum(c['j0'] for c in cs)/max(.05,sum(c['j1'] for c in cs)),w))
    L.sort();print('œuvres sous 1.6 :',sum(x<1.6 for x,_ in L))
    for x,w in L:
        if x<1.5: r=B[w];print('  %.2f'%x,'j0 %.2f'%(sum(c['j0'] for c in G[w])/len(G[w])),len(G[w]),W[w]['a'][:14],'|',W[w]['t'][:20],W[w]['n'],round(r['cov'],2),[str(s['f'])[-22:] for s,_ in r['src']][:1],'|',r['fin'][0][2][:75])
