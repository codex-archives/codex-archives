import json,sys,os,gzip,urllib.request,urllib.parse,time
from concurrent.futures import ThreadPoolExecutor
L=json.load(open(sys.argv[1]));bad=[]
def g(i):
    f='/tmp/ia/t/'+i+'.gz'
    if os.path.exists(f): return 0
    u='https://archive.org/download/%s/%s_djvu.txt'%(i,urllib.parse.quote(i))
    for k in range(4):
        try:
            d=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'CodexArchives/1.0 (lecteur libre de textes antiques)'}),timeout=90).read()
            open(f+'.p','wb').write(gzip.compress(d,3));os.rename(f+'.p',f);return len(d)
        except urllib.error.HTTPError as e:
            if e.code in(403,404,401): bad.append(i);return 0
            time.sleep(10*(k+1))
        except Exception as e: time.sleep(5*(k+1))
    bad.append(i);return 0
t=time.time();n=s=0
with ThreadPoolExecutor(6) as ex:
    for r in ex.map(g,list(L)):
        n+=1;s+=r
        if n%50==0: print(n,len(L),s>>20,'Mo',int(time.time()-t),'s bad',len(bad),flush=True)
json.dump(bad,open(sys.argv[1]+'.bad','w'));print('FINI',n,len(bad))
