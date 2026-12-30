// Découpe les textes affichés du programme en unités traduisibles, et les remplace.
import {parse} from 'acorn'; import {fullAncestor} from 'acorn-walk';
const O='⟦',F='⟧';
export const opt={punct:false};
/* ponctuation française restée autour des valeurs : « x » et les espaces devant : ; ? ! % */
const punct=u=>u.replace(/«[\s\u00a0]*/g,'“').replace(/[\s\u00a0]*»/g,'”').replace(/[ \u00a0]+(?=[:;?!%](?:\s|$|[⟦<]))/g,'');
export const ATTR=/\b(title|placeholder|aria-label|alt|data-tip|data-title|label|data-label)="([^"]*)"/g;
const word=/\p{L}{2}/u, PH=/⟦\d+⟧/g;
const strip=u=>u.replace(PH,'');
/* renumérote les ⟦n⟧ à partir de 1 dans l'unité */
export function norm(u){const m=[];const s=u.replace(/⟦(\d+)⟧/g,(_,n)=>{if(!m.includes(n))m.push(n);return O+(m.indexOf(n)+1)+F});return{s,m}}
const back=(t,m)=>t.replace(/⟦(\d+)⟧/g,(_,n)=>O+m[n-1]+F);
/* applique f à chaque morceau de texte d'un fragment (HTML ou non) */
export function segment(txt,f,html){
  const one=u=>{const a=u.match(/^\s*/)[0],b=u.slice(a.length).match(/\s*$/)[0],c=u.slice(a.length,u.length-b.length);if(!word.test(strip(c)))return opt.punct?punct(u):u;const {s,m}=norm(c);const r=f(s);return r==null?u:(opt.punct&&/^[:;?!]/.test(r)?'':a)+back(r,m)+b};
  if(!html)return one(txt);
  return txt.split(/(<!--[\s\S]*?-->|<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<\/?[a-zA-Z](?:"[^"]*"|'[^']*'|[^>"'])*>)/).map((p,i)=>{
    if(i%2===0)return one(p);
    if(/^<(!--|style|script)/.test(p))return p;
    return p.replace(ATTR,(_,k,v)=>`${k}="${one(v)}"`)}).join('');
}
const isHtml=s=>/<\/?[a-zA-Z][^>]*>|<[a-z]+ /.test(s);
export function walk(src,cb,seen){ // cb(unité, info) -> traduction | null ; renvoie la source traduite
  let ast;try{ast=parse(src,{ecmaVersion:'latest',sourceType:'module'})}catch{ast=parse(src,{ecmaVersion:'latest',sourceType:'script',allowReturnOutsideFunction:true})}
  const rep=[];
  fullAncestor(ast,(n,_,anc)=>{
    const p=anc[anc.length-2];
    if(n.type==='Literal'&&typeof n.value==='string'){
      let ctx='';
      if(p.type==='Property'&&p.key===n&&!p.computed)ctx='cle';
      else if(p.type==='BinaryExpression'&&/^[!=]=/.test(p.operator)||p.type==='SwitchCase')ctx='cmp';
      else if(p.type==='MemberExpression')ctx='mem'; else if(p.type==='ImportDeclaration'||p.type==='ExpressionStatement')ctx='imp';
      else if(p.type==='ArrayExpression'&&p.elements.length===3&&p.elements[2]===n&&p.elements.every(e=>e&&e.type==='Literal'&&typeof e.value==='string'))ctx='lien';
      else if(p.type==='CallExpression'){const c=p.callee,nm=c.type==='MemberExpression'?c.property.name:c.name;if(/^(querySelector(All)?|\$\$?|getElementById|addEventListener|add|remove|toggle|contains|has|get|includes|startsWith|endsWith|indexOf|split|closest|matches|getItem|setItem|removeItem|setAttribute|require|pick|handle|on|once|invoke|getContext|fetch|setProperty|dispatchEvent|icon|ico)$/.test(nm))ctx='call:'+nm}
      const h=isHtml(n.value);const v=segment(n.value,u=>cb(u,{ctx,s:n.start}),h);
      if(v!==n.value)rep.push({s:n.start,e:n.end,k:'L',v,q:src[n.start]});
    }
    if(n.type==='TemplateLiteral'&&p.type!=='TaggedTemplateExpression'){
      let t='';n.quasis.forEach((q,i)=>{t+=q.value.raw;if(i<n.expressions.length)t+=O+i+F});
      const v=segment(t,u=>cb(u,{ctx:'tpl',s:n.start}),isHtml(t));
      if(v!==t)rep.push({s:n.start,e:n.end,k:'T',v,ex:n.expressions.map(e=>[e.start,e.end])});
    }
  });
  const R=(a,b)=>{ // source [a,b) avec remplacements
    let out='',i=a;const top=rep.filter(r=>r.s>=a&&r.e<=b).sort((x,y)=>x.s-y.s||y.e-x.e);
    for(const r of top){if(r.s<i)continue;out+=src.slice(i,r.s);
      if(r.k==='L')out+=r.q==='"'?JSON.stringify(r.v):"'"+r.v.replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/\n/g,'\\n').replace(/\r/g,'\\r').replace(/\t/g,'\\t')+"'";
      else{r.done=true;out+='`'+r.v.replace(/⟦(\d+)⟧/g,(_,n)=>'${'+Rin(r.ex[n][0],r.ex[n][1])+'}')+'`'}
      i=r.e}
    return out+src.slice(i,b)};
  const Rin=(a,b)=>R(a,b);
  // les expressions imbriquées sont retraduites récursivement ; un gabarit ne doit pas se contenir lui-même
  return R(0,src.length);
}
export const html=(src,cb)=>segment(src,u=>cb(u,{ctx:'html'}),true);
