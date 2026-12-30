import re,unicodedata,functools
def na(s): return ''.join(c for c in unicodedata.normalize('NFD',s.lower().replace('œ','oe').replace('æ','ae')) if not unicodedata.combining(c))
GR=dict(zip('αβγδεζηθικλμνξοπρσςτυφχψωϲ',['a','b','g','d','e','z','e','t','i','c','l','m','n','x','o','p','r','s','s','t','i','f','c','ps','o','s']))
@functools.lru_cache(None)
def cle(w):
    """clé commune aux noms propres et aux mots parents (grec, latin, français, anglais)"""
    s=na(w)
    if re.search('[α-ω]',s):
        s=s.replace('γγ','νγ').replace('γκ','νκ').replace('γχ','νχ').replace('αι','ε').replace('οι','ε').replace('ου','u').replace('ει','ι');s=''.join(GR.get(c,c) for c in s)
    else: s=s.replace('ae','e').replace('oe','e').replace('ph','f').replace('th','t').replace('ch','c').replace('qu','c').replace('ou','u').replace('k','c').replace('y','i').replace('j','i').replace('v','u').replace('w','u')
    s=re.sub('[^a-z]','',s);s=re.sub(r'(.)\1',r'\1',s)
    return s[:5] if len(s)>=4 else ''
VE=set('the and of to in that he was it his for with as be is him they not had by which were from but them on this have you at are all or their who we an when so i she her my your me our us if no what there one any been will would than then its should these those upon into may can did do has out such more him other own himself some nor'.split())
VF=set('le la les de des du et a à un une que qui il ils elle en dans pour par ne pas plus se ce cette ces son sa ses leur leurs on nous vous je tu me te lui y ou où mais si est sont était étaient fut été être avoir avait avaient eut ont sur avec au aux comme tout tous toute toutes même sans quand dont cela celui ceux celle c d l s n qu j m t deux fait bien rien encore après avant'.split());VF={na(x) for x in VF}
@functools.lru_cache(None)
def sE(w):
    s=re.sub('[^a-z]','',na(w))
    if len(s)<3 or s in VE: return ''
    s=re.sub(r'(ings?|eth|est|edly|ed|ies|es|s|ly)$','',s) if len(s)>4 else s
    return s[:6]
@functools.lru_cache(None)
def sF(w):
    s=re.sub('[^a-z]','',na(w))
    if len(s)<3 or s in VF: return ''
    s=re.sub(r'(aient|ait|ais|ant|ees|ee|er|ez|es|e|s|x|erent|ent)$','',s) if len(s)>5 else s
    return s[:6]
MOT=re.compile(r"[^\W\d_]+")
