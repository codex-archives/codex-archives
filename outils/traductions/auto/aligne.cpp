// Met en face un texte traduit (phrases) et des textes sources (mots groupés en passages), par vocabulaire commun et progression monotone.
// usage: aligne job sortie
#include <bits/stdc++.h>
using namespace std; typedef pair<int,float> FP;
struct Wk{int id,np,w0,w1,p0;};
int main(int c,char**v){
 FILE*f=fopen(v[1],"r");int nw,nf;float R;if(fscanf(f,"%d %d %f",&nw,&nf,&R)!=3)return 1;
 vector<Wk>K;vector<int>wp,pw;vector<vector<FP>>S; // mots source
 auto feats=[&](vector<FP>&o){int n;fscanf(f,"%d",&n);o.resize(n);for(auto&x:o)fscanf(f,"%d:%f",&x.first,&x.second);};
 for(int k=0;k<nw;k++){Wk w;int n;fscanf(f,"%d %d %d",&w.id,&w.np,&n);w.w0=S.size();w.p0=pw.size();int last=-1;for(int i=0;i<n;i++){int p;fscanf(f,"%d",&p);while(last<p){last++;pw.push_back(S.size());}wp.push_back(w.p0+p);S.emplace_back();feats(S.back());}while(last<w.np-1){last++;pw.push_back(S.size());}w.w1=S.size();K.push_back(w);}
 int nt;fscanf(f,"%d",&nt);vector<int>tl(nt);vector<vector<vector<FP>>>T(nt);
 for(int i=0;i<nt;i++){int m;fscanf(f,"%d %d",&tl[i],&m);T[i].resize(m);for(auto&x:T[i])feats(x);}
 fclose(f);int N=S.size();pw.push_back(N);
 vector<vector<pair<int,float>>>post(nf+1);for(int i=0;i<N;i++)for(auto&x:S[i])post[x.first].push_back({i,x.second});
 vector<float>idf(nf+1);for(int i=0;i<=nf;i++)idf[i]=post[i].size()?max(0.f,logf((float)N/post[i].size())-2.f):0;
 // --- ancres
 const int B=25;int nb=N/B+2;struct Win{int a,b,len,t0;};vector<Win>Wn;int cum=0;vector<int>tc(nt+1);for(int i=0;i<nt;i++)tc[i+1]=tc[i]+tl[i];
 for(int i=0;i<nt;){int a=i,l=0;while(i<nt&&l<70){l+=tl[i];i++;}Wn.push_back({a,i,l,tc[a]});}
 struct Nd{int w,s,k;float g;};vector<Nd>Nds;vector<vector<int>>byw(Wn.size());vector<float>sc(nb);vector<int>touch;vector<int>seen(nb,-1);int stamp=0;
 int cap=max(400,min(N/80,3500));double noise=0;long nn=0;
 // deux tours : le premier mesure le score moyen de chaque endroit du texte (certains passages ressemblent à tout), le second le retranche
 vector<float>moy(nb);const int pas=Wn.size()>300?4:1;int nm=0;
 for(int tour=0;tour<2;tour++)for(size_t w=0;w<Wn.size();w+=tour?1:pas){touch.clear();float tot=0;set<int>dj;for(int i=Wn[w].a;i<Wn[w].b;i++)for(auto&tk:T[i])for(auto&x:tk){if(!post[x.first].size()||(int)post[x.first].size()>cap||!dj.insert(x.first).second)continue;stamp++;tot+=idf[x.first]*x.second;for(auto&q:post[x.first]){int b=q.first/B;if(seen[b]==stamp)continue;seen[b]=stamp;if(sc[b]==0)touch.push_back(b);sc[b]+=idf[x.first]*x.second*q.second+1e-6f;}}
  if(!tour){nm++;float z=1/sqrtf(tot+20);for(int b:touch){moy[b]+=sc[b]*z;}for(int b:touch)sc[b]=0;continue;}
  float zz=sqrtf(tot+20)/max(1,nm);auto M=[&](int b){return b<nb?moy[b]:0.f;};
  vector<pair<float,int>>r;for(int b:touch){float g=sc[b]+(b+1<nb?sc[b+1]:0)+(.5f*(b+2<nb?sc[b+2]:0))-3.5f*zz*(M(b)+M(b+1)+.5f*M(b+2));r.push_back({g,b});}size_t m=min<size_t>(6,r.size());partial_sort(r.begin(),r.begin()+m,r.end(),greater<>());
  if(r.size()>20){nth_element(r.begin()+m,r.begin()+r.size()/2,r.end(),greater<>());}
  for(size_t z=0;z<m;z++){int s=r[z].second*B;s=min(s,N-1);int k=0;while(k+1<nw&&K[k+1].w0<=s)k++;byw[w].push_back(Nds.size());Nds.push_back({(int)w,s,k,r[z].first/sqrtf(tot+20)});}
  for(int b:touch)sc[b]=0;}
 // chaînes
 vector<char>usedW(Wn.size());vector<pair<int,int>>usedS;struct Ch{vector<int>n;float g;};vector<Ch>C;
 {vector<float>g;for(auto&n:Nds)g.push_back(n.g);if(g.empty()){fopen(v[2],"w");return 0;}nth_element(g.begin(),g.begin()+g.size()/2,g.end());noise=g[g.size()/2];}
 vector<char>mort(Nds.size());
 for(int rep=0;rep<900;rep++){vector<float>D(Nds.size());vector<int>pr(Nds.size(),-1);int best=-1;
  for(size_t i=0;i<Nds.size();i++){auto&n=Nds[i];if(usedW[n.w]||mort[i]){D[i]=-1e9;continue;}bool bad=0;for(auto&u:usedS)if(n.s>=u.first&&n.s<u.second){bad=1;break;}if(bad){D[i]=-1e9;continue;}
   float own=n.g-noise;D[i]=own;for(int w=n.w-1;w>=0&&w>n.w-40;w--){if(usedW[w])break;for(int j:byw[w]){auto&m=Nds[j];if(D[j]<-1e8||m.k!=n.k||m.s>n.s)continue;float dt=(Wn[n.w].t0-Wn[w].t0)*R,ds=n.s-m.s;float pen=.012f*noise*max(0.f,fabsf(ds-dt)-25)/ (1+.01f*dt)+.1f*noise*(n.w-w-1);float q=D[j]+own-pen;if(q>D[i]){D[i]=q;pr[i]=j;}}}
   if(best<0||D[i]>D[best])best=i;}
  if(best<0||D[best]<noise*2.5)break;Ch ch;ch.g=D[best];for(int i=best;i>=0;i=pr[i])ch.n.push_back(i);reverse(ch.n.begin(),ch.n.end());
  // chaîne qui piétine sur le même passage : fausse piste, on l'écarte et on recommence
  {bool st=0;size_t L=ch.n.size();for(size_t i=0;i<L&&!st;i++){size_t j=i;while(j<L&&Wn[Nds[ch.n[j]].w].t0-Wn[Nds[ch.n[i]].w].t0<900)j++;if(j>=L)break;float dt=(Wn[Nds[ch.n[j]].w].t0-Wn[Nds[ch.n[i]].w].t0)*R,ds=Nds[ch.n[j]].s-Nds[ch.n[i]].s;if(ds<.3f*dt){int s0=Nds[ch.n[i]].s,s1=Nds[ch.n[j]].s,w0=Nds[ch.n[i]].w,w1=Nds[ch.n[j]].w;for(size_t q=0;q<Nds.size();q++)if(Nds[q].w>=w0&&Nds[q].w<=w1&&Nds[q].s>=s0&&Nds[q].s<=s1)mort[q]=1;st=1;}}
   if(st)continue;}
  int a=Nds[ch.n[0]].w,b=Nds[ch.n.back()].w;for(int w=a;w<=b;w++)usedW[w]=1;usedS.push_back({Nds[ch.n[0]].s,Nds[ch.n.back()].s+1});if(ch.n.size()>=3)C.push_back(ch);}
 // fusion de chaînes voisines d'une même œuvre
 sort(C.begin(),C.end(),[&](const Ch&a,const Ch&b){return Nds[a.n[0]].w<Nds[b.n[0]].w;});
 vector<Ch>M;for(auto&ch:C){if(M.size()){auto&p=M.back();auto&x=Nds[p.n.back()],&y=Nds[ch.n[0]];float dt=(Wn[y.w].t0-Wn[x.w].t0)*R,ds=y.s-x.s;if(x.k==y.k&&ds>=0&&fabsf(ds-dt)<.5f*max(dt,ds)+300&&dt<6000){p.n.insert(p.n.end(),ch.n.begin(),ch.n.end());p.g+=ch.g;continue;}}M.push_back(ch);}
 FILE*o=fopen(v[2],"w");
 for(auto&ch:M){auto&x=Nds[ch.n[0]],&y=Nds[ch.n.back()];int k=x.k;
  int ta=Wn[x.w].a,tb=Wn[y.w].b,sa=x.s,sb=min(K[k].w1,y.s+(int)(Wn[y.w].len*R));
  // prolongement prudent aux deux bouts (4 fenêtres au plus)
  int lib=0;for(int w=x.w-1;w>=0&&lib<4&&!usedW[w]&&sa>K[k].w0;w--,lib++){ta=Wn[w].a;sa=max(K[k].w0,(int)(sa-Wn[w].len*R));}
  lib=0;for(size_t w=y.w+1;w<Wn.size()&&lib<4&&!usedW[w]&&sb<K[k].w1;w++,lib++){tb=Wn[w].b;sb=min(K[k].w1,(int)(sb+Wn[w].len*R));}
  float r=(float)(sb-sa)/max(1,tc[tb]-tc[ta]);r=min(max(r,R*.5f),R*1.8f);
  // blocs entre ancres
  vector<pair<int,int>>cut;cut.push_back({ta,sa});int lt=ta;for(size_t z=2;z+2<ch.n.size();z++){auto&n=Nds[ch.n[z]];if(Wn[n.w].a-lt>1200&&n.g>noise*1.3){auto&p=Nds[ch.n[z-1]],&q=Nds[ch.n[z+1]];float e1=fabsf((n.s-p.s)-(Wn[n.w].t0-Wn[p.w].t0)*r),e2=fabsf((q.s-n.s)-(Wn[q.w].t0-Wn[n.w].t0)*r);if(e1<60&&e2<60){cut.push_back({Wn[n.w].a,n.s});lt=Wn[n.w].a;}}}cut.push_back({tb,sb});
  vector<int>asg(tb-ta,-1);vector<float>qs(tb-ta);double real=0,rnd=0;
  for(size_t z=0;z+1<cut.size();z++){int t0=cut[z].first,t1=cut[z+1].first;int p0=wp[min(N-1,cut[z].second)],p1=wp[max(cut[z].second,min(N-1,cut[z+1].second-1))]+1;int m=t1-t0,n=p1-p0;if(m<=0||n<=0)continue;
   if((double)m*n>3e8){n=min<double>(n,3e8/m);}
   vector<float>sim((size_t)m*n),D((size_t)m*n);vector<int>bk((size_t)m*n);
   for(int i=0;i<m;i++){int ti=t0+i;int span=max(6,(int)(tl[ti]*r));float*si=&sim[(size_t)i*n];float tot=3;
    for(auto&tk:T[ti]){int e=-1;float mx=0;vector<pair<int,float>>oc;for(auto&x:tk){mx=max(mx,idf[x.first]*x.second);auto&P=post[x.first];auto it=lower_bound(P.begin(),P.end(),make_pair(pw[p0],-1.f));for(;it!=P.end()&&it->first<pw[p1]+span;++it)oc.push_back({it->first,idf[x.first]*x.second*it->second});}
     tot+=mx;sort(oc.begin(),oc.end());for(auto&q:oc){int pq=min(wp[q.first],p1-1);int j1=pq-p0;int j0=lower_bound(pw.begin()+p0,pw.begin()+p1,q.first-span+1)-pw.begin()-p0;j0=min(j0,j1);j0=max(j0,e+1);for(int j=j0;j<=j1&&j<n;j++)si[j]+=q.second;e=max(e,j1);}}
    for(int j=0;j<n;j++)si[j]/=sqrtf(tot);}
   const float al=.035f;for(int i=0;i<m;i++){float ex=i?tl[t0+i-1]*r:0;float*d=&D[(size_t)i*n];int*b=&bk[(size_t)i*n];
    if(!i){for(int j=0;j<n;j++){d[j]=sim[j]-al*(pw[p0+j]-pw[p0]);b[j]=-1;}continue;}
    float*pd=&D[(size_t)(i-1)*n];// j' avec P_j-P_j' >= ex : coût al*(P_j-P_j'-ex)/2 ; sinon al*(ex-(P_j-P_j'))
    float m1=-1e30;int a1=-1;int q=0;static vector<int>dq;dq.clear();size_t h=0;for(int j=0;j<n;j++){float P=pw[p0+j];float lim=P-ex;
     dq.push_back(j);{while(dq.size()-h>1){int x1=dq[dq.size()-2];if(pd[x1]-al*pw[p0+x1]<=pd[j]-al*P){dq[dq.size()-2]=dq.back();dq.pop_back();}else break;}}
     while(q<=j&&pw[p0+q]<=lim){float u=pd[q]+al*pw[p0+q];if(u>=m1){m1=u;a1=q;}q++;}
     while(h<dq.size()&&dq[h]<q)h++;
     float best=-1e30;int bi=-1;if(a1>=0){best=m1-al*(P-ex);bi=a1;}if(h<dq.size()){int x1=dq[h];/* plus grand score, P_j' > lim */float u=pd[x1]-al*pw[p0+x1]-al*(ex-P);if(u>best){best=u;bi=x1;}}
     d[j]=best+sim[(size_t)i*n+j];b[j]=bi;}}
   int j=0;float bs=-1e30;for(int q=0;q<n;q++){float u=D[(size_t)(m-1)*n+q]-al*max(0.f,(pw[p1]-pw[p0+q])-tl[t1-1]*r);if(u>bs)bs=u,j=q;}
   for(int i=m-1;i>=0;i--){asg[t0-ta+i]=p0+j;qs[t0-ta+i]=sim[(size_t)i*n+j];real+=sim[(size_t)i*n+j];rnd+=sim[(size_t)i*n+(j+n/3+7)%n];if(i)j=max(0,bk[(size_t)i*n+j]);}}
  fprintf(o,"C %d %d %d %d %d %.3f %.3f %.3f %.3f\n",K[k].id,ta,tb,asg[0]-K[k].p0,asg.back()-K[k].p0,ch.g/noise/ch.n.size(),r,real/(tb-ta),rnd/(tb-ta));
  for(int i=0;i<tb-ta;i++)fprintf(o,"%d %.2f\n",asg[i]-K[k].p0,qs[i]);}
 fclose(o);return 0;}
