"""Relie aux textes originaux les traductions anglaises déjà présentes dans la partie « Pères »"""
import re, html
from commun import *
T={}
def add(s,p=None):
    for x in s.split():
        a,b=x.split(':');T[int(a)]=[(int(y.split('#')[0]),int(y.split('#')[1]) if '#' in y else None) for y in b.split(',')]
add('''10003:55 10004:22 10005:46 10006:38 10007:39 10008:34 10009:35 10010:41 10011:42 10012:43 10013:44 10014:45 10015:54 10016:23 10017:24 10018:33 10019:58
10023:154 10025:193 10026:142 10034:140 10035:149 10037:189 10038:146 10040:158 10041:147 10046:184 10047:164 10049:177 10050:178 10052:195 10053:167 10054:165 10056:153 10060:181 10061:144#0 10062:169 10063:152 10064:171 10065:163 10067:170 10068:173 10069:144#1 10070:179 10071:151 10072:161 10073:185 10075:182 10027:160
1738:1133 1739:1134 1740:1132 1741:1104 1742:1107 1743:1127 1744:1105 1745:1106 1746:1125 1747:1103 1748:1109 1749:1119 1750:1126 1751:1118 1752:1110 1753:1112 1754:1113 1755:1111 1756:1115 1757:1116 1758:1117 1759:1120 1760:1108 1761:1128 1762:1114 1763:1121 1764:1129 1765:1130 1766:1122 1767:1124
10534:517 10537:518 10536:513 10543:514 10544:516 10545:515 10535:512 10089:715,716,717 10090:719 10091:718
10176:845 10177:835 10179:833 10180:836 10181:844 10182:837,838,839,840,841,842,843
1333:919 1336:929 1337:945 10097:406 10098:410 10099:403 10100:412 10101:407 10102:404 10103:408 10104:409 10105:402 10106:411 10108:401 10109:413 10110:405
10770:424 10871:208 10872:214 10149:495#1 10567:130 10570:123#0 10571:123#1 10572:123#2 10569:123#3 10768:1174 10585:611 10588:1081 10704:527
1042:281 1043:284,285,286 1046:283 1047:295 10020:73 10403:780 10404:782 10405:774 1396:625 10022:104,105,106,107,108,109,110
10226:1086 10227:1084 10228:1082 10229:1083 10230:1085 1717:700 10191:915 10589:990 1291:1179,1180,1181 1203:137 1204:138 1300:1101 1416:873''')
ORD={w:i+1 for i,w in enumerate('first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth'.split())}
ORD.update({w:i+1 for i,w in enumerate('one two three four five six seven eight nine ten eleven twelve'.split())})
def num(x):
    x=x.strip().strip('.').lower()
    return int(x) if x.isdigit() else ORD.get(x) or roman(x)
N=r'(\d+|[IVXLCivxlc]+)'
def decoupe(parts):
    """parts: [(titre, html)] → [(livre, chapitre, paragraphe, texte)]"""
    out=[]
    for pi,(ti,h) in enumerate(parts):
        m=re.match(r'^(?:book|discourse|dialogue|letter|epistle|homily|part|the doubtful letters?)[\s_]*0*'+N+r'\b',ti.strip(),re.I) or re.match(r'^letter_0*(\d+)',ti,re.I) or re.search(r'\bBook '+N+r'$',ti) or re.match(r'^(\d+)\. ',ti)
        bk=num(m[1]) if m else None;ch=pa=None
        h=re.sub(r'<section[^>]*>.*?</section>','',h,flags=re.S);h=re.sub(r'<sup\b[^>]*>.*?</sup>','',h,flags=re.S|re.I);h=re.sub(r'<span id="fn.*?</span>','',h,flags=re.S)
        h=re.sub(r'<h1[^>]*>.*?</h1>','',h,count=1,flags=re.S)
        h=re.sub(r'<(h[1-6])[^>]*>(.*?)</\1>',lambda m:'\0\x01'+re.sub(r'<[^>]+>',' ',m[2])+'\0',h,flags=re.S)
        h=re.sub(r'</?(?:p|div|blockquote|article|center|ul|ol|li|table|tr|hr)\b[^>]*>|(?:<br\s*/?>\s*){2,}','\0',h)
        inner=None;hb=0
        for x in h.split('\0'):
            H=x.startswith('\x01');y=re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>','',re.sub(r'<br\s*/?>',' ',x.lstrip('\x01'))))).strip()
            if not y: continue
            if H or len(y)<140 and re.match(r'^(chap(ter|\.)?|letter|question)\s',y,re.I):
                m=re.match(r'^(?:the )?book\s+(?:the )?(\w+)',y,re.I) or re.match(r'^(?:the )?(\w+) book\b',y,re.I)
                if m and num(m[1]): inner=num(m[1]);ch=pa=None;continue
                m=re.match(r'^(?:chapters?|chap\.?|letter|question|epistle|sermon|homily|canon|§+)\s*'+N+r'\b(?:[-–](\d+)\b)?',y,re.I) or re.match(r'^§?\s*'+N+r'\s*[\.\)\-—]',y) or re.match(r'^(\d+)$',y)
                v=re.match(r'^(\d+):(\d+)',y)
                if v: ch=int(v[1]);pa=int(v[2]);continue
                if m and num(m[1]): ch=num(m[1]);pa=None
                elif re.match(r'^\(\d+\.\)',y): pass
                elif re.match(r'^(preface|prologue|introduct|proem|argument)',y,re.I): ch=-2;pa=None
                z=re.search(r'\((\d+)\.\)',y)
                if z: pa=int(z[1])
                continue
            m=re.match(r'^(?:epitome of )?book ([ivxl]+)\.?$',y,re.I)
            if m: inner=num(m[1]);ch=pa=None;continue
            m=re.match(r'^CHAP\. (\d+)\.--\s*',y)
            if m: ch=int(m[1]);pa=None;y=y[m.end():]
            # numéros de paragraphe en tête (ou au fil du texte entre parenthèses)
            for z in re.split(r'(?=(?<![\w.])[\(\[]§?\d{1,3}\.?[\)\]]\.?\s)',y):
                z=z.strip()
                if not z: continue
                m=re.match(r'^[\[\(]?§?'+N+r'[\.\)\]]+\.?\s*',z)
                if m and num(m[1]) and len(m[1])<8: pa=num(m[1]);z=z[m.end():]
                if z: out.append((inner if inner is not None and bk is None else bk,ch,pa,z))
    return out
def cles(u,sch,books):
    r=[];last=None
    for b,c,p,t in u:
        k=c if sch=='C' else p if sch=='P' else (c,p)
        q=((b or 1,''),) if books else ()
        if sch=='CP': k=None if c is None else ((c,''),) if p is None else ((c,''),(p,''))
        else: k=None if k is None else ((k,''),)
        kk=q+k if k else (q or None)
        r.append((kk,t))
    return r
def score(U,pk,books=0):
    n=max((len(k) for k in U),default=0);U={k for k in U if len(k)==n and k[-1][0]>0}
    if not U: return 0,0,0,0,0
    P={tuple((a,'') for a,_ in k[:n]) for k in pk if len(k)>=n and k[n-1][0]>0}
    i=len(U&P);f=2*i/max(1,len(U)+len(P))
    return f*(.4 if books and n<2 else 1),len(U),len(P),i/len(U),i/max(1,len(P))
def tout(L,f=A+'fathers.sqlite'):
    F=sqlite3.connect(f)
    for wid,src in T.items():
        ids,refs,size=L.passages(wid)
        refs=[x[5:] if x.startswith('main.') else x for x in refs]
        parts=[];titres=[];ia=0
        for n,(w,o) in enumerate(src):
            ti,a=F.execute('select title,ai from works where id=?',(w,)).fetchone();titres.append(ti);ia|=a or 0
            pp=[(x,zlib.decompress(y).decode()) for x,y in F.execute('select title,html from parts where work_id=? and (? is null or ord=?) order by ord',(w,o,o))]
            if o is not None: pp=[('',y) for _,y in pp]
            if wid==10089: dec={715:0,716:10,717:17}[w];pp=[('Book '+x.split('.')[0],y) for x,y in pp if x[0].isdigit()]
            if len(src)>1 and len(pp)==1: pp=[('Book %d'%(n+1),pp[0][1])]
            parts+=pp
        u=decoupe(parts)
        if wid in(10027,1717,10872): dedans={k[0][0] for k in (key(x) for x in refs)};u=[x for x in u if (x[0] if wid!=10027 else x[1]) in dedans]
        pk=[key(x) for x in refs]
        u=[x for x in u if not re.match(r'^[\[(]?(English translation|Translated|Translation|The English translation|This translation|Transcribed)\b.{0,60}\b(by|from|in)\b',x[3])]
        if wid==10108:
            tx=[' '.join(t[0] for t in json.loads(zlib.decompress(L.d.execute('select data from c.passages where id=?',(i,)).fetchone()[0]))).lower().replace('v','u') for i in ids];at=0;w=[]
            for b,c,p,t in u:
                st=t.split()[0].lower().replace('v','u')[:3];q=next((q for q in range(at,min(at+5,len(tx))) if st in ' '.join(tx[q].split()[:6])),None)
                if q is not None: at=q+1
                w.append((None,None,pk[max(0,at-1)][0][0] if at else None,t))
            u=w
        force={10872:('C',1),10229:('C',1),10176:('C',0),10013:('P',0),10027:('C',0),10089:('C',1),1043:('C',1)}.get(wid)
        best=None
        for books in(0,1):
            for sch in('C','P','CP'):
                if force and force!=(sch,books): continue
                U=cles(u,sch,books);s=score([k for k,_ in U if k],pk,books)
                if best is None or s[0]>best[0][0]+.004: best=(s,sch,books,U)
        best=(best[0],)+best[1:]
        yield wid,best,refs,ids,size,pk,u,titres,ia,[p[0] for p in parts]

ACCEPTE={10108,10089,1043,10872,10229,10176,10013,10027,10181}
def retenu(w,s): return s[0]>=.85 or w in ACCEPTE
