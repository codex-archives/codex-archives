// Juge : compare l'accord d'une suite de phrases avec le texte dans le bon ordre et en ordre inverse. usage: juge entrée sortie
#include <bits/stdc++.h>
using namespace std;typedef pair<int,float> FP;
int main(int c,char**v){FILE*f=fopen(v[1],"r"),*o=fopen(v[2],"w");int id;
 while(fscanf(f,"%d",&id)==1){int ns,nt;float r;fscanf(f,"%d %d %f",&ns,&nt,&r);auto rd=[&](vector<FP>&x){int n;fscanf(f,"%d",&n);x.resize(n);for(auto&y:x)fscanf(f,"%d:%f",&y.first,&y.second);};
  vector<vector<FP>>S(ns);for(auto&x:S)rd(x);vector<int>tl(nt);vector<vector<vector<FP>>>T(nt);for(int i=0;i<nt;i++){int m;fscanf(f,"%d %d",&tl[i],&m);T[i].resize(m);for(auto&x:T[i])rd(x);}
  const int B=6;int n=max(1,ns/B);unordered_map<int,vector<pair<int,float>>>P;for(int i=0;i<ns;i++)for(auto&x:S[i])P[x.first].push_back({i,x.second});
  double res[2];for(int inv=0;inv<2;inv++){vector<float>D(n,0),E(n),sim(n);double L=0;
   for(int i=0;i<nt;i++){int ti=inv?nt-1-i:i;int span=max(8,(int)(tl[ti]*r*1.3));fill(sim.begin(),sim.end(),0);float tot=3;
    for(auto&tk:T[ti]){float mx=0;static vector<float>loc;loc.assign(n,0);for(auto&x:tk){auto it=P.find(x.first);if(it==P.end())continue;mx=max(mx,x.second);for(auto&q:it->second){float g=x.second*q.second;int j1=min(n-1,q.first/B),j0=max(0,(q.first-span+1+B-1)/B);for(int j=j0;j<=j1;j++)loc[j]=max(loc[j],g);}}tot+=mx;for(int j=0;j<n;j++)sim[j]+=loc[j];}
    float z=1/sqrtf(tot),ex=tl[ti]*r/B;                       // avancée attendue, en cases
    // programmation dynamique : avance libre mais pénalisée hors de la pente
    int W=max(12,(int)(ex*5));for(int j=0;j<n;j++){float b=-1e30;if(i==0)b=0;else for(int d=0;d<=W&&d<=j;d++){float u=D[j-d]-.06f*fabsf(d-ex);if(u>b)b=u;}E[j]=b+sim[j]*z;}swap(D,E);}
   res[inv]=*max_element(D.begin(),D.end())/nt;}
  fprintf(o,"%d %.4f %.4f\n",id,res[0],res[1]);}
 fclose(o);}
