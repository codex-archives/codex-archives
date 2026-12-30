import json,os,subprocess,glob,sys,re
d={**json.load(open('/tmp/gb/list.json')),**json.load(open('/tmp/gb/list2.json'))};by={x.split('_')[-1]:x for x in d}
AR='Aristotle and Corpus Aristotelicum'
EN={'59058':(AR,'Richard Cresswell',1897),'26095':(AR+'|Pseudo-Aristotle','Frederic G. Kenyon',1901),'2412':(AR,'E. M. Edghill',1928),'29247':('Cicero','C. D. Yonge',1875),'14988':('Cicero','C. D. Yonge',1877),'9776':('Cicero','E. Jones',1776),'54161':('Cicero','G. W. Featherstonhaugh',1829),'11080':('Cicero','C. D. Yonge',1852),'3794':('Seneca','Aubrey Stewart',1887),'64576':('Seneca','Aubrey Stewart',1889),'57999':('Seneca','Frank Justus Miller',1907),'60831':('Seneca|Plutarch','Francis Barham',1899),'54702':('Seneca','Elizabeth Twining Hall',''),
'18047,11607,10162,10883,10890,12061':('Cassius Dio','Herbert Baldwin Foster',1905),'50212':('Dionysius of Halicarnassus','W. Rhys Roberts',1910),'42930,42931,42932,42933':('Plotinus|Porphyry of Tyre','Kenneth Sylvan Guthrie',1918),'7825':('Archimedes','J. L. Heiberg, Lydia G. Robinson',1909),'58242':('Theophrastus','Charles E. Bennett, William A. Hammond',1902),'70850':('Claudius Ptolemy','J. M. Ashmand',1822),'63300':('Iamblichus|Pythagoras and Pythagoreans|Porphyry of Tyre','Thomas Taylor',1818),'72815':('Iamblichus|Porphyry of Tyre','Thomas Taylor',1821),
'48664':('Julian the Emperor','Wilmer Cave Wright',1913),'48768':('Julian the Emperor','Wilmer Cave Wright',1913),'72583':('Hippocrates and Hippocratic Corpus|Pseudo-Hippocrates','Francis Adams',1849),'46976':('Arrian','E. J. Chinnock',1884),'66388':('Arrian|Quintus Curtius Rufus|Diodorus Siculus|Plutarch','J. W. McCrindle',1896),'43383':('Galen','Arthur John Brock',1916),'26294':('Apuleius','H. E. Butler',1909),'8688,8689':('Aristophanes','anonyme (The Athenian Society)',1912),'8738':('Ovid','Isaac Butt',1833),'21920':('Ovid','anonyme',''),'50657':('Juvenal|Persius','Lewis Evans',1852),'14959':('Prudentius','R. Martin Pope',1905),'11339':('Aesop and Aesopic fables','V. S. Vernon Jones',1912),'21':('Aesop and Aesopic fables','George Fyler Townsend',1867),'658':('Quintus of Smyrna','Arthur S. Way',1913),'830':('Apollonius of Rhodes','R. C. Seaton',1912),'4775':('Theocritus|Bion of Smyrna|Moschus','Andrew Lang',1880),'15877':('Marcus Aurelius','George Long',1862),'749':('John of Damascus','G. R. Woodward, H. Mattingly',1914),'55406':('Heliodorus of Emesa|Longus|Achilles Tatius','Rowland Smith',1855),'12140':('Cato the Elder','Fairfax Harrison',1913),'2811':('Pliny the Younger','William Melmoth, F. C. T. Bosanquet',1900),'3234':('Pliny the Younger','John B. Firth',1900),'70561,70693':('Origen','Frederick Crombie',1869),'71937,73020':('Clement of Alexandria','William Wilson',1867),'36539':('Eusebius of Caesarea|Philo of Alexandria','Charles Lett Feltoe',1918),'75391':('Pythagoras and Pythagoreans|Philolaus of Croton|Proclus|Julian the Emperor|Firmicus Maternus','Thomas Taylor',1831),'62618,62858':('Plutarch|Pseudo-Plutarch|Philostratus','T. G. Tucker, A. O. Prickard',1913),'45858':('Lucian of Samosata|Pseudo-Lucian','Francis Hickes',1634),'47242':('Lucian of Samosata|Pseudo-Lucian','H. W. et F. G. Fowler',1905),'40341':('Augustine of Hippo','Henry Lee Hargrove',1904),'38640':('Euclid','Raymond Clare Archibald',1915),'20732':('Catullus','',''),'2378':('Greek Anthology|Callimachus|Asclepiades of Samos|Theocritus','J. W. Mackail',1890),'37696':('Porphyry of Tyre|Julian the Emperor|Origen','Thomas Taylor',1830),'12916':('Procopius','',''),'13977':('Apollonius of Rhodes','',''),'1180':('Arrian','H. G. Dakyns',1897),'2849':('Flavius Josephus','William Whiston',1737),'6920':('Marcus Aurelius','George Long',1862)}
FR={'14285':('Homer','Leconte de Lisle',1866),'14286':('Homer|Homeric Hymns|Batrachomyomachia','Leconte de Lisle',1868),'19075':('Aristophanes','Eugène Talbot',1897),'20664':('Aristophanes','Eugène Talbot',1897),'67320':('Augustine of Hippo',"Arnauld d'Andilly",1649),'55639':('Longus','Jacques Amyot, Paul-Louis Courier',1810),'26376':('Anacreon','',1835),'53321':('Petronius','Laurent Tailhade',1922),'70846':('Xenophon','Eugène Talbot',1859),'49004':('Heliodorus of Emesa','Jacques Amyot',1547),'65275':('Plato|Pseudo-Plato','Étienne Dolet',1544),'54161':None}
def get(i):
    p=f'/tmp/gb/t/{i}.txt'
    if os.path.exists(p): return p
    r=by.get(i)
    if not r: return None
    for br in('master','main'):
        for s in('-0','','-8'):
            c=subprocess.run(['curl','-sL','--max-time','60','-o',p,'-w','%{http_code}',f'https://raw.githubusercontent.com/GITenberg/{r}/{br}/{i}{s}.txt'],capture_output=True,text=True).stdout
            if c=='200' and os.path.getsize(p)>2000: return p
            if os.path.exists(p): os.remove(p)
    g=f'/tmp/gb/c{i}';subprocess.run(['git','clone','-q','--depth','1',f'https://github.com/GITenberg/{r}.git',g],timeout=200)
    fs=sorted(glob.glob(g+'/**/*.txt',recursive=True),key=os.path.getsize)
    if fs and os.path.getsize(fs[-1])>5000: os.rename(fs[-1],p);return p
    hs=sorted(glob.glob(g+'/**/*.htm*',recursive=True),key=os.path.getsize)
    if hs:
        t=open(hs[-1],encoding='utf8',errors='replace').read();t=re.sub(r'(?s)<(style|script|head).*?</\1>','',t);t=re.sub(r'(?i)</?(p|div|h\d|br|tr|li)[^>]*>','\n\n',t);import html;open(p,'w').write(html.unescape(re.sub(r'<[^>]+>','',t)));return p
    return None
for nom,T in(('gen',EN),('gfr',FR)):
    L=[]
    for k,v in T.items():
        if not v: continue
        fs=[get(i) for i in k.split(',')]
        if None in fs: print('ABSENT',k,[by.get(i) for i in k.split(',')],flush=True)
        fs=[x for x in fs if x]
        if fs: L.append(dict(f=fs,type='gut',auteurs=v[0].split('|'),qui=v[1],an=str(v[2]),src='Projet Gutenberg'))
    json.dump(L,open(f'/tmp/al/{nom}.json','w'));print(nom,len(L))
