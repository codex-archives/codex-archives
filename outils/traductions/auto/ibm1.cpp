// IBM modèle 1 : lit des paires "a a a|b b b" (entiers), écrit "a b p" (p>=seuil, 8 meilleurs)
#include <bits/stdc++.h>
using namespace std;
int main(int c,char**v){ifstream f(v[1]);int it=atoi(v[3]);string L;vector<pair<vector<int>,vector<int>>>P;int A=0,B=0;
while(getline(f,L)){size_t k=L.find('|');vector<int>a{0},b;stringstream s(L.substr(0,k)),t(L.substr(k+1));int x;while(s>>x&&a.size()<90)a.push_back(x),A=max(A,x);while(t>>x&&b.size()<90)b.push_back(x),B=max(B,x);if(a.size()>1&&b.size())P.push_back({a,b});}
vector<unordered_map<int,float>>T(A+1),C;auto pr=[&](int a,int b,int i){if(!i)return 1.f;auto q=T[a].find(b);return q==T[a].end()?1e-7f:q->second;};
for(int i=0;i<it;i++){C.assign(A+1,{});for(auto&p:P)for(int b:p.second){float z=0;for(int a:p.first)z+=pr(a,b,i);for(int a:p.first){float q=pr(a,b,i)/z;if(q>1e-3)C[a][b]+=q;}}
for(int a=0;a<=A;a++){float s=0;for(auto&q:C[a])s+=q.second;T[a].clear();for(auto&q:C[a])if(q.second/s>1e-3)T[a][q.first]=q.second/(s+(a?.6f:0));}fprintf(stderr,"it %d\n",i);}
FILE*o=fopen(v[2],"w");for(int a=1;a<=A;a++){vector<pair<float,int>>r;for(auto&q:T[a])if(q.second>.02)r.push_back({q.second,q.first});sort(r.rbegin(),r.rend());for(size_t i=0;i<r.size()&&i<8;i++)fprintf(o,"%d %d %.4f\n",a,r[i].second,r[i].first);}}
