/*
  TYPE III : trou noir de l'accueil.
  Rendu en deux temps : (1) la scène, en lumière étendue (HDR) ; (2) halo, reflet d'objectif, tonalité et grain.
  Physique : rayons courbés par la gravité (Schwarzschild), disque de Novikov-Thorne, décalage de couleur dû à
  la vitesse et à la gravité (facteur g) ; couleurs réglées ensuite vers la palette incandescente.
  Ciel : carte Gaia DR2 (ESA/Gaia/DPAC, CC BY-SA 3.0 IGO), déformée par la gravité.
  Repli : sans WebGL2, le dégradé CSS de .hero reste visible.
*/
(() => {
  const cv = document.getElementById('bh');
  if (!cv) return;
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: false });
  if (!gl) return;
  const flottant = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  gl.getExtension('OES_texture_float_linear');

  const VS = `#version 300 es
in vec2 p;out vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;

  const SCENE = `#version 300 es
precision highp float;
in vec2 uv;out vec4 o;
uniform vec2 R;uniform float T;uniform float C;uniform sampler2D S;uniform float CIEL;uniform float DIRECT;uniform float SANSDISQUE;uniform float DOP;
uniform float SPIN;uniform float KP;uniform float KR;uniform float RH;uniform float RIN;uniform float VC;uniform float CHAUD;uniform float RESP;uniform float FLASH;uniform float POUSS;uniform sampler2D ET;uniform float VE;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h3(vec3 p){return h(p.xy+p.z*17.31);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+vec2(1.7,9.2);a*=.5;}return v;}
vec3 incand(float t){
  t=clamp(t,0.,1.35);
  vec3 c=mix(vec3(.2,.015,0.),vec3(.66,.08,.01),smoothstep(0.,.25,t));
  c=mix(c,vec3(1.,.3,.04),smoothstep(.22,.5,t));
  c=mix(c,vec3(1.,.52,.13),smoothstep(.48,.78,t));
  c=mix(c,vec3(1.,.76,.44),smoothstep(.78,1.08,t));
  return mix(c,vec3(1.,.92,.8),smoothstep(1.08,1.35,t));
}
// Profil de température de Novikov-Thorne (Schwarzschild), en unités M ; normalisé à son maximum (r = 49/6 M).
float tnt(float rm){return pow(max(0.,(1.-sqrt(6./rm))/(rm*rm*rm)),.25)/.1273;}
// Avec rotation, le bord intérieur (ISCO) se rapproche : le profil est recalé sur ce bord.
float tk(float rm){return tnt(rm+6.-2.*RIN);}
const float ROUT=11.;
#ifdef FILM
// Matière façon film (24/12) : fibres fines de gaz, périodiques en angle pour ne laisser aucune couture.
float np(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float x0=mod(i.x,P),x1=mod(i.x+1.,P);return mix(mix(h(vec2(x0,i.y)),h(vec2(x1,i.y)),f.x),mix(h(vec2(x0,i.y+1.)),h(vec2(x1,i.y+1.)),f.x),f.y);}
float fbp(vec2 p,float P){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*np(p,P);p=p*2.+vec2(0.,5.3);P*=2.;a*=.5;}return v;}
float fin(float a,float r){vec2 q=vec2(cos(a),sin(a))*r;float w=fbm(q*.9+4.);float k=a/6.2831853;return .3*fbm(q*1.5+w*1.6)+.4*fbp(vec2(k*18.,r*2.6+w*1.5),18.)+.3*fbp(vec2(k*54.,r*7.+w*3.),54.);}
#endif
vec4 disque(vec3 p,float lz){
  float r=length(p.xz);
  if(r>ROUT)return vec4(0.);
  if(r<RIN)return vec4(0.);
  float rm=2.*r;
  // Vitesse angulaire et facteur g d'une orbite circulaire de Kerr (SPIN = 0 : Schwarzschild).
  float om=1./(pow(rm,1.5)+SPIN);
  float ut=(pow(rm,1.5)+SPIN)/(pow(rm,.75)*sqrt(max(pow(rm,1.5)-3.*sqrt(rm)+2.*SPIN,1e-4)));
  // Facteur g : rapport des énergies observée et émise (vitesse orbitale + gravité). lz : moment cinétique du photon, unités M.
  float g=1./(ut*(1.-om*lz));
  // Texture du disque entraînée par la rotation. La rotation différentielle l'enroulerait en fines stries au fil des minutes :
  // deux couches décalées d'une demi-période se relaient en fondu, l'enroulement ne dépasse jamais 40 s.
  float P=40.,t1=mod(T,P),t2=mod(T+P*.5,P),wv=abs(1.-2.*fract(T/P));
  float a1=atan(p.z,p.x)-t1*.35/pow(r,1.5),a2=atan(p.z,p.x)-t2*.35/pow(r,1.5);
  float f1=fbm(vec2(cos(a1),sin(a1))*r*.32+vec2(3.1,0.)),f2=fbm(vec2(cos(a2),sin(a2))*r*.32+vec2(7.9,2.));
#ifdef FILM
  float ff=mix(fin(a1,r),fin(a2,r),wv);
  float var=mix(1.,.45+1.1*mix(f1,f2,wv),.45)*mix(1.,smoothstep(.12,.72,ff)*1.55,.5);
#else
  float var=mix(1.,.45+1.1*mix(f1,f2,wv),.3);
#endif
  float tn=tk(rm);
  float bord=(1.-smoothstep(ROUT*.55,ROUT,r))*smoothstep(RIN,RIN+.08,r);
  // Point chaud : un amas de gaz plus chaud en orbite près du bord intérieur (comme les sursauts observés autour de Sgr A*).
  float ph=-T*.16,r0=RIN+1.15;
  float pc=CHAUD*exp(-dot(p.xz-r0*vec2(cos(ph),sin(ph)),p.xz-r0*vec2(cos(ph),sin(ph)))/.45);
  // Respiration : la luminosité du disque varie lentement, de quelques pour cent (oscillations quasi périodiques).
  float rs=1.+RESP*(.06*sin(T*.21)+.035*sin(T*.53+1.7));
  tn*=1.+.25*pc;
  float tob=g*tn;
  float I=pow(g,DOP)*pow(tn,4.)*var*bord*rs*(1.+1.1*pc);
#ifdef FILM
  // Creux en braise rouge plutôt que bruns, disque opaque au premier plan.
  vec3 col=incand(min(.16+.9*tob*mix(.55,1.,clamp(var,0.,1.25)),1.17))*I*1.08;
  return vec4(col,1.-exp(-(I*7.+1.6*bord*tn*tn)));
#else
  vec3 col=incand(.18+.9*tob)*I*1.15;
  return vec4(col,clamp(I*2.2,0.,1.));
#endif
}
// Couleur d'une étoile selon son indice de couleur B-V (bleutée à orangée).
vec3 teinte(float c){
  if(c<0.)return mix(vec3(.72,.82,1.),vec3(.93,.95,1.),smoothstep(-.4,0.,c));
  if(c<.6)return mix(vec3(.95,.96,1.),vec3(1.,.95,.86),c/.6);
  return mix(vec3(1.,.9,.75),vec3(1.,.72,.48),smoothstep(.6,1.8,c));
}
// Vraies étoiles (catalogue HYG, magnitude 7,5 et plus brillantes) rangées par cases sur les six faces d'un cube, 4 par case.
vec3 vraies(vec3 d,float sg,float kf){
  vec3 ad=abs(d);vec2 fu;int fa;
  if(ad.x>ad.y&&ad.x>ad.z){fu=d.yz/ad.x;fa=d.x>0.?0:1;}else if(ad.y>ad.z){fu=d.xz/ad.y;fa=d.y>0.?2:3;}else{fu=d.xy/ad.z;fa=d.z>0.?4:5;}
  ivec2 cc=clamp(ivec2(floor((fu*.5+.5)*64.)),ivec2(0),ivec2(63));
  int base=((fa*64+cc.y)*64+cc.x)*4;
  vec3 e=vec3(0.);
  for(int k=0;k<4;k++){
    int id=base+k;vec4 t=texelFetch(ET,ivec2(id%512,id/512),0);
    if(t.w<.5)break;
    float mb=floor((t.w-1.)/256.),cb=t.w-1.-mb*256.;
    float m=mb/20.-2.,ci=cb/80.-.5;
    vec3 dd=d-t.xyz;
    e+=teinte(ci)*min(pow(10.,-.3*(m-4.)),10.)*exp(-dot(dd,dd)/(2.*sg*sg))*kf;
  }
  return e;
}
vec3 ciel(vec3 d,float mag,float sg,float kf){
  // Orientation du ciel : la Voie lactée traverse en diagonale derrière le trou noir.
  const float ca=.906,sa=.423;
  vec3 e=vec3(ca*d.x-sa*d.y,sa*d.x+ca*d.y,d.z);
  float lon=atan(e.x,e.z)+1.15,lat=asin(clamp(e.y,-1.,1.))-.12;
  vec2 st=vec2(.5-lon/6.2831853,.5-lat/3.1415927);
  vec3 c=vec3(0.);
#ifdef FILM
  // Niveau de détail calculé sur la direction : sans cela, la couture de la carte dessine un filet en pointillés autour de l'anneau.
  vec3 cg=textureLod(S,st,max(0.,log2(max(length(dFdx(d)),length(dFdy(d)))*float(textureSize(S,0).x)/6.2831853))).rgb;
#else
  vec3 cg=texture(S,st).rgb;
#endif
  if(CIEL>.5){vec3 t=max(cg-.07,0.)/.93;c=pow(t,vec3(1.9))*vec3(1.,.84,.7)*.75;}
  vec3 e1=vec3(0.);
  for(int k=0;k<2;k++){
    float sc=k==0?170.:430.;
    vec3 ad=abs(d);vec2 fu;float fa;
    if(ad.x>ad.y&&ad.x>ad.z){fu=d.yz/ad.x;fa=sign(d.x);}else if(ad.y>ad.z){fu=d.xz/ad.y;fa=2.*sign(d.y);}else{fu=d.xy/ad.z;fa=3.*sign(d.z);}
    vec2 g2=fu*sc*.5;vec3 ce=vec3(floor(g2),fa);vec2 fr=fract(g2)-.5;
    float hk=h3(ce+float(k)*31.),m=pow(h3(ce+3.7),k==0?7.:3.);
    float et=step(k==0?.93:.9,hk)*smoothstep(k==0?.13:.11,0.,length(fr))*(k==0?(.5+6.*m)*(1.-VE):.25+.7*m);
    e1+=et*mix(vec3(1.,.76,.55),vec3(.86,.9,1.),h3(ce+9.1));
  }
  if(VE>.5)e1+=vraies(d,sg,kf);
  // Effet de lentille sur les étoiles : une étoile grossie par la gravité brille davantage (flash quand elle frôle le trou).
  e1*=mix(1.,clamp(pow(mag,.6),1.,5.),FLASH);
  return c+e1;
}
// Poussière qui tombe : grains fins devant la caméra, éclairés par le disque, qui spiralent vers le trou.
// Hachage sans motif répété (l'ancien faisait apparaître des cercles en pointillés).
float hp(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 poussiere(vec2 u){
  vec3 acc=vec3(0.);
  float rr=length(u),an=atan(u.y,u.x);
  for(int k=0;k<3;k++){
    float fk=float(k);
    float N=38.+fk*26.,M=7.+fk*5.,sp=.018+fk*.012;
    vec2 g=vec2((an+T*(.012+fk*.006))/6.2831853*N,log(rr+.02)*M+T*sp*M);
    vec2 ce=floor(g),fr=fract(g)-.5;
    float hk=hp(ce+fk*17.3);
    if(hk<.93)continue;
    vec2 off=vec2(hp(ce+3.1),hp(ce+7.7))-.5;
    vec2 dd=(fr-off*.6)*vec2(rr*6.2831853/N,(rr+.02)/M);
    float taille=(.0011+.0016*fk*fk)*(.6+.8*hp(ce+11.));
    float lum=smoothstep(taille,taille*.2,length(dd))*(.5+.5*hp(ce+5.))*(k==2?.3:.8);
    lum*=smoothstep(.12,.45,rr)*(1.-smoothstep(1.1,1.9,rr));
    acc+=lum*incand(.55+.25*hp(ce+2.));
  }
  return acc*.75;
}
void main(){
  vec2 c=vec2(.5*R.x,R.y*(1.-C));
  float uu=R.x<R.y?R.x/1.05:min(R.x/1.55,R.y);
  vec2 u=(gl_FragCoord.xy-c)/uu;
  float yaw=T*.006*VC,el=.1+.012*sin(T*.05);
  vec3 ro=vec3(sin(yaw)*cos(el),sin(el),-cos(yaw)*cos(el))*18.;
  vec3 f=normalize(-ro),rt=normalize(cross(vec3(0.,1.,0.),f)),up=cross(f,rt);
  vec3 v=normalize(f*1.75+u.x*rt+u.y*up);
  vec3 v0=v;
  vec3 p=ro;vec3 hv=cross(p,v);float h2=dot(hv,hv);
  float lz=-2.*hv.y;
  // Rotation (approximation calibrée) : l'attraction près du trou dépend du sens du rayon par rapport au spin,
  // réglée pour que les bords de l'ombre tombent sur ceux d'un trou de Kerr (KP : sens du spin, KR : sens contraire).
  float sg=-hv.y/max(sqrt(h2),1e-5);
  float kk=mix(KR,KP,.5+.5*sg);
  vec3 col=vec3(0.);float A=0.,brume=0.;bool chute=false;
#ifdef FILM
  const int NP=340;const float PAS=.052,PMIN=.014,PMAX=1.4,OPA=.995;
#else
  const int NP=230;const float PAS=.075,PMIN=.018,PMAX=1.8,OPA=.985;
#endif
  for(int i=0;i<NP;i++){
    float r=length(p);
    if(r<RH){chute=true;break;}
    float dt=clamp(PAS*r,PMIN,PMAX);
    vec3 pp=p;
    float K=mix(kk,1.5,smoothstep(2.2,6.,r));
    v+=-K*h2*p/pow(r,5.)*dt;
    p+=v*dt;
    if(SANSDISQUE<.5&&pp.y*p.y<0.){vec3 q=mix(pp,p,pp.y/(pp.y-p.y));vec4 d=disque(q,lz);col+=d.rgb*(1.-A);A+=d.a*(1.-A);if(A>OPA)break;}
    float rr=length(p.xz);
    if(SANSDISQUE<.5&&rr>RIN&&rr<ROUT)brume+=dt*exp(-abs(p.y)/(.25+.06*rr))*pow(tk(2.*rr),4.)*(1.-A);
    // Loin du trou et en train de s'éloigner : la déviation restante est négligeable.
    if(r>60.||(r>28.&&dot(p,v)>0.))break;
  }
#ifdef FILM
  col+=incand(.5)*brume*.2*(chute?mix(.3,1.,smoothstep(0.,.9,A)):1.);
#else
  col+=incand(.5)*brume*.2*(chute?.3:1.);
#endif
  vec3 dfin=normalize(v);
  // Grossissement local par la gravité : rapport des angles solides avant et après la déviation.
  float mag=length(cross(dFdx(v0),dFdy(v0)))/max(length(cross(dFdx(dfin),dFdy(dfin))),1e-12);
  // Taille d'une étoile : au moins un pixel une fois la déviation appliquée, sinon les étoiles étirées en arcs sont en pointillés.
  float s0=.8/(uu*1.75),fp=max(length(dFdx(dfin)),length(dFdy(dfin))),sgf=max(s0,.7*fp);
  if(!chute)col+=(1.-A)*ciel(dfin,mag,sgf,.9*(s0/sgf)*(s0/sgf));
  if(POUSS>0.)col+=poussiere(u)*POUSS;
  if(DIRECT>.5){float l=dot(col,vec3(.299,.587,.114));col*=(l/(1.+l))/max(l,1e-4)*1.12;col=pow(clamp(col,0.,1.),vec3(1.04));}
  o=vec4(col,1.);
}`;

  // Réduction : première passe avec seuil doux, puis flou à 5 points (méthode « dual Kawase »).
  const BAS = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D S;uniform vec2 px;uniform float SEUIL;
vec3 lit(vec2 q){return texture(S,q).rgb;}
void main(){
  vec3 c=lit(uv)*4.+lit(uv+vec2(-px.x,-px.y))+lit(uv+vec2(px.x,-px.y))+lit(uv+vec2(-px.x,px.y))+lit(uv+px);
  c/=8.;
  if(SEUIL>0.){float l=max(c.r,max(c.g,c.b));float k=clamp(l-SEUIL+.5,0.,1.);k=k*k*.5;c*=max(k,l-SEUIL)/max(l,1e-4);}
  o=vec4(c,1.);
}`;
  const HAUT = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D S;uniform sampler2D B;uniform vec2 px;
void main(){
  vec3 c=texture(S,uv+vec2(-2.*px.x,0.)).rgb+texture(S,uv+vec2(2.*px.x,0.)).rgb+texture(S,uv+vec2(0.,-2.*px.y)).rgb+texture(S,uv+vec2(0.,2.*px.y)).rgb;
  c+=2.*(texture(S,uv+vec2(-px.x,px.y)).rgb+texture(S,uv+px).rgb+texture(S,uv+vec2(px.x,-px.y)).rgb+texture(S,uv-px).rgb);
  o=vec4(c/12.+texture(B,uv).rgb,1.);
}`;
  // Reflet d'objectif anamorphique : flou horizontal très large.
  const TRAIT = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D S;uniform vec2 px;uniform float PAS;
void main(){
  vec3 c=vec3(0.);float w=0.;
  for(int i=-12;i<=12;i++){float k=exp(-float(i*i)/60.);c+=texture(S,uv+vec2(float(i)*PAS*px.x,0.)).rgb*k;w+=k;}
  o=vec4(c/w,1.);
}`;
  const FINAL = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D S;uniform sampler2D B;uniform sampler2D L;uniform vec2 R;uniform float T;uniform float BL;uniform float RF;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
  vec3 col=texture(S,uv).rgb+texture(B,uv).rgb*BL+texture(L,uv).rgb*vec3(1.,.62,.32)*RF;
  vec2 q=(uv-.5)*vec2(R.x/R.y,1.);
  col*=1.-.38*smoothstep(.45,1.15,length(q*vec2(.62,.9)));
  float l=dot(col,vec3(.299,.587,.114));
  col*=(l/(1.+l))/max(l,1e-4)*1.12;
#ifdef FILM
  // Blanc crème contenu dans les hautes lumières, jamais jaune citron.
  float ex=max(0.,max(col.r,col.g)-1.);col+=ex*vec3(0.,0.,.42);col.g=min(col.g,.93);
#endif
  col=pow(clamp(col,0.,1.),vec3(1.04));
  col+=(h(gl_FragCoord.xy+fract(T)*61.)-.5)*.035;
  o=vec4(col,1.);
}`;

  const shader = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const programme = fs => {
    const p = gl.createProgram();
    gl.attachShader(p, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  };
  // Matière façon film (publiée le 24/12, accord de Thibault ; options.film = 0 rend l'ancien aspect) : disque plus détaillé et opaque, couleurs et lentille plus fines.
  let P, film = !!((window.TYPEIII_OPTIONS || {}).film ?? 1);
  const monte = () => { const f = s => film ? s.replace('#version 300 es', '#version 300 es\n#define FILM') : s; return { scene: programme(f(SCENE)), bas: programme(BAS), haut: programme(HAUT), trait: programme(TRAIT), final: programme(f(FINAL)) }; };
  window.TYPEIII_FILM = on => { if (film !== !!on) { film = !!on; P = monte(); } };
  try { P = monte(); }
  catch (e) { console.warn('TYPE III : rendu indisponible', e); return; }

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  // Ciel Gaia, chargé après le premier affichage.
  const ciel = gl.createTexture(); let cielPret = 0;
  gl.bindTexture(gl.TEXTURE_2D, ciel);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
  const img = new Image();
  img.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, ciel);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    cielPret = 1;
  };
  if (!(window.TYPEIII_OPTIONS || {}).sansCiel) img.src = cv.dataset.ciel || 'assets/ciel-gaia.webp';

  // Vraies étoiles : liste compacte (8 octets par étoile), rangée dans une texture de 64 × 64 cases par face de cube, 4 étoiles par case.
  const etoiles = gl.createTexture(); let etoilesPretes = 0;
  gl.bindTexture(gl.TEXTURE_2D, etoiles);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 1, 1, 0, gl.RGBA, gl.FLOAT, new Float32Array(4));
  // Les aperçus ne servent pas de fichier binaire : ils passent la même liste en base64 (fichier .txt).
  const lisEtoiles = u => fetch(u).then(r => u.endsWith('.txt') ? r.text().then(t => Uint8Array.from(atob(t.trim()), c => c.charCodeAt(0)).buffer) : r.arrayBuffer());
  const chargeEtoiles = () => lisEtoiles(cv.dataset.etoiles || 'assets/etoiles.bin').then(b => {
    const v = new DataView(b), n = b.byteLength / 8, G = 64, K = 4, T = new Float32Array(512 * 192 * 4), lum = new Float32Array(512 * 192);
    for (let i = 0; i < n; i++) {
      const x = v.getInt16(i * 8, true) / 32767, y = v.getInt16(i * 8 + 2, true) / 32767, z = v.getInt16(i * 8 + 4, true) / 32767;
      const mb = v.getUint8(i * 8 + 6), cb = v.getUint8(i * 8 + 7), w = mb * 256 + cb + 1, eclat = -mb;
      const axes = [[x, y, z, 0], [-x, y, z, 1], [y, x, z, 2], [-y, x, z, 3], [z, x, y, 4], [-z, x, y, 5]];
      for (const [a, p, q, fa] of axes) {
        if (a < 0.3) continue;
        const u0 = p / a, u1 = q / a, mg = 0.15 * 2 / G;
        const x0 = Math.max(0, Math.floor(((u0 - mg) * .5 + .5) * G)), x1 = Math.min(G - 1, Math.floor(((u0 + mg) * .5 + .5) * G));
        const y0 = Math.max(0, Math.floor(((u1 - mg) * .5 + .5) * G)), y1 = Math.min(G - 1, Math.floor(((u1 + mg) * .5 + .5) * G));
        for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
          const base = ((fa * G + cy) * G + cx) * K;
          let s = -1;
          for (let k = 0; k < K; k++) if (lum[base + k] === 0) { s = k; break; }
          if (s < 0) { let f = 0; for (let k = 1; k < K; k++) if (lum[base + k] < lum[base + f]) f = k; if (lum[base + f] < eclat + 300) s = f; }
          if (s < 0) continue;
          lum[base + s] = eclat + 300; T.set([x, y, z, w], (base + s) * 4);
        }
      }
    }
    // Les cases sont lues dans l'ordre : on tasse les étoiles en tête de case.
    for (let c = 0; c < 6 * G * G; c++) { const L = []; for (let k = 0; k < K; k++) if (T[(c * K + k) * 4 + 3] > 0) L.push(T.slice((c * K + k) * 4, (c * K + k) * 4 + 4)); for (let k = 0; k < K; k++) T.set(k < L.length ? L[k] : [0, 0, 0, 0], (c * K + k) * 4); }
    gl.bindTexture(gl.TEXTURE_2D, etoiles);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 512, 192, 0, gl.RGBA, gl.FLOAT, T);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    etoilesPretes = 1;
  }).catch(() => {});
  if ((window.TYPEIII_OPTIONS || {}).vraiesEtoiles ?? 1) chargeEtoiles();
  window.TYPEIII_ETOILES = () => etoilesPretes || chargeEtoiles();

  const cible = (w, h) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h };
  };
  let cibles = null;
  const libere = () => { if (cibles) for (const c of cibles.tout) { gl.deleteTexture(c.t); gl.deleteFramebuffer(c.f); } cibles = null; };

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  // Finesse du rendu : pleine définition de l'écran sur ordinateur (un pixel calculé par pixel affiché, demande du 16/12),
  // 0,65 sur téléphone ; la qualité baisse d'elle-même si l'appareil ne suit pas.
  const base = () => innerWidth < 700 ? 0.65 * dpr : 1.0 * dpr;
  let q = (window.TYPEIII_OPTIONS || {}).q || base() * ((window.TYPEIII_OPTIONS || {}).nettete || 1);
  const taille = () => {
    cv.width = Math.max(2, Math.round(cv.clientWidth * q));
    cv.height = Math.max(2, Math.round(cv.clientHeight * q));
    libere();
    if (!flottant) return;
    const W = cv.width, H = cv.height, niv = [];
    let w = W, h = H;
    for (let i = 0; i < 6; i++) { w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); niv.push(cible(w, h)); }
    const haut = niv.slice(0, 5).map(n => cible(n.w, n.h));
    const scene = cible(W, H);
    const t1 = cible(niv[1].w, niv[1].h), t2 = cible(niv[1].w, niv[1].h);
    cibles = { scene, niv, haut, t1, t2, tout: [scene, ...niv, ...haut, t1, t2] };
  };

  // Réglages publiés le 16/12 (accord de Thibault) : ciel qui tourne trois fois plus vite, point chaud, respiration, rotation douce (spin 0,5),
  // flashs d'étoiles, poussière, logo éclairé, vraies étoiles du catalogue HYG.
  const options = window.TYPEIII_OPTIONS || {};
  // Grandeurs de Kerr pour un spin a (en unités de M) ; longueurs renvoyées en rayons de Schwarzschild.
  const kerr = a => {
    a = Math.min(Math.max(a || 0, 0), 0.98);
    const bP = -a + 6 * Math.cos(Math.acos(-a) / 3), bR = a + 6 * Math.cos(Math.acos(a) / 3);
    const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a)), z2 = Math.sqrt(3 * a * a + z1 * z1);
    const isco = 3 + z2 - Math.sqrt((3 - z1) * (3 + z1 + 2 * z2));
    return { a, KP: bP / 2 / Math.sqrt(3), KR: bR / 2 / Math.sqrt(3), RH: 0.5 * (1 + Math.sqrt(1 - a * a)), RIN: isco / 2 };
  };
  window.TYPEIII_KERR = kerr;

  const passe = (prog, dest, w, h) => { gl.useProgram(prog.p); gl.bindFramebuffer(gl.FRAMEBUFFER, dest ? dest.f : null); gl.viewport(0, 0, w, h); };
  const tex = (prog, nom, unite, t) => { gl.activeTexture(gl.TEXTURE0 + unite); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(prog.u[nom], unite); };

  const dessine = t => {
    const W = cv.width, H = cv.height, s = P.scene;
    passe(s, cibles ? cibles.scene : null, W, H);
    gl.uniform2f(s.u.R, W, H); gl.uniform1f(s.u.T, t); gl.uniform1f(s.u.C, cv.clientWidth < 700 ? 0.33 : 0.4);
    gl.uniform1f(s.u.CIEL, cielPret); gl.uniform1f(s.u.DIRECT, cibles ? 0 : 1);
    gl.uniform1f(s.u.SANSDISQUE, options.sansDisque ? 1 : 0); gl.uniform1f(s.u.DOP, options.doppler ?? (film ? 3.1 : 4));
    const k = kerr(options.spin ?? 0.5);
    gl.uniform1f(s.u.SPIN, k.a); gl.uniform1f(s.u.KP, k.KP); gl.uniform1f(s.u.KR, k.KR); gl.uniform1f(s.u.RH, k.RH); gl.uniform1f(s.u.RIN, k.RIN);
    gl.uniform1f(s.u.VC, options.vitesseCiel ?? 3); gl.uniform1f(s.u.CHAUD, options.pointChaud ?? 1); gl.uniform1f(s.u.RESP, options.respiration ?? 1);
    gl.uniform1f(s.u.FLASH, options.flash ?? 1); gl.uniform1f(s.u.POUSS, options.poussiere ?? 1);
    tex(s, 'S', 0, ciel); tex(s, 'ET', 1, etoiles);
    gl.uniform1f(s.u.VE, etoilesPretes && (options.vraiesEtoiles ?? 1) ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!cibles) return;
    const { scene, niv, haut, t1, t2 } = cibles;
    let src = scene;
    niv.forEach((d, i) => {
      passe(P.bas, d, d.w, d.h); tex(P.bas, 'S', 0, src.t);
      gl.uniform2f(P.bas.u.px, 1 / src.w, 1 / src.h); gl.uniform1f(P.bas.u.SEUIL, i === 0 ? 1.1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3); src = d;
    });
    let acc = niv[5];
    for (let i = 4; i >= 0; i--) {
      const d = haut[i];
      passe(P.haut, d, d.w, d.h); tex(P.haut, 'S', 0, acc.t); tex(P.haut, 'B', 1, niv[i].t);
      gl.uniform2f(P.haut.u.px, 1 / acc.w, 1 / acc.h); gl.drawArrays(gl.TRIANGLES, 0, 3); acc = d;
    }
    passe(P.trait, t1, t1.w, t1.h); tex(P.trait, 'S', 0, niv[1].t); gl.uniform2f(P.trait.u.px, 1 / t1.w, 1 / t1.h); gl.uniform1f(P.trait.u.PAS, 2); gl.drawArrays(gl.TRIANGLES, 0, 3);
    passe(P.trait, t2, t2.w, t2.h); tex(P.trait, 'S', 0, t1.t); gl.uniform2f(P.trait.u.px, 1 / t2.w, 1 / t2.h); gl.uniform1f(P.trait.u.PAS, 7); gl.drawArrays(gl.TRIANGLES, 0, 3);
    const fz = P.final;
    passe(fz, null, W, H); tex(fz, 'S', 0, scene.t); tex(fz, 'B', 1, acc.t); tex(fz, 'L', 2, t2.t);
    gl.uniform2f(fz.u.R, W, H); gl.uniform1f(fz.u.T, t); gl.uniform1f(fz.u.BL, options.halo ?? (film ? 0.2 : 0.22)); gl.uniform1f(fz.u.RF, options.reflet ?? (film ? 0.32 : 0.4)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  window.TYPEIII_NETTETE = m => { q = base() * m; taille(); };
  if (options.capture) window.TYPEIII_CAPTURE = t => { dessine(t); return cv.toDataURL('image/png'); };
  // Mesure de la durée de calcul d'une image (mode capture seulement) : la lecture d'un pixel attend la fin du calcul.
  if (options.capture) window.TYPEIII_BENCH = (n, qq) => {
    if (qq) { q = qq; taille(); }
    const px = new Uint8Array(4); dessine(1); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const t0 = performance.now();
    for (let i = 0; i < n; i++) { dessine(2 + i * .016); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
    return { ms: +((performance.now() - t0) / n).toFixed(2), rendu: cv.width + 'x' + cv.height };
  };
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = true, dernier = 0, lent = 0;
  const mesures = window.TYPEIII_MESURES = [];
  // Logo éclairé par le disque : le reflet suit le point chaud (calcul identique à la caméra du rendu).
  const wm = document.querySelector('.wm');
  const eclaireLogo = t => {
    if (!wm) return;
    const k = kerr(options.spin ?? 0.5), vc = options.vitesseCiel ?? 3;
    const yaw = t * .006 * vc, el = .1 + .012 * Math.sin(t * .05);
    const ro = [Math.sin(yaw) * Math.cos(el) * 18, Math.sin(el) * 18, -Math.cos(yaw) * Math.cos(el) * 18];
    const f = ro.map(x => -x / 18), n = Math.hypot(f[2], f[0]), rt = [f[2] / n, 0, -f[0] / n];
    const ph = -t * .16, r0 = k.RIN + 1.15, p = [r0 * Math.cos(ph), 0, r0 * Math.sin(ph)];
    const w = p.map((x, i) => x - ro[i]), wf = w[0] * f[0] + w[1] * f[1] + w[2] * f[2];
    const ux = 1.75 * (w[0] * rt[0] + w[2] * rt[2]) / wf;
    const W = cv.clientWidth, H = cv.clientHeight, uu = W < H ? W / 1.05 : Math.min(W / 1.55, H);
    const x = W / 2 + ux * uu, r = wm.getBoundingClientRect(), c = cv.getBoundingClientRect();
    const vit = [-Math.sin(ph), 0, Math.cos(ph)].map(z => z * -1), wl = Math.hypot(...w);
    const appr = -(vit[0] * w[0] + vit[2] * w[2]) / wl;
    wm.style.setProperty('--wm-x', ((c.left + x - r.left) / r.width * 100).toFixed(1) + '%');
    wm.style.setProperty('--wm-a', (.35 + .6 * Math.max(0, appr)).toFixed(3));
  };
  window.TYPEIII_ECLAIRE = eclaireLogo;
  const boucle = now => {
    if (visible && !document.hidden) {
      dessine(now / 1000);
      if (options.logo ?? 1) eclaireLogo(now / 1000);
      if (dernier) { const d = now - dernier; mesures.push(d); if (mesures.length > 600) mesures.shift(); lent = lent * .9 + d * .1; if (mesures.length > 40 && lent > 22 && q > 0.45) { q *= 0.85; lent = 16; mesures.length = 0; taille(); } }
      dernier = now;
    } else dernier = 0;
    requestAnimationFrame(boucle);
  };
  new ResizeObserver(() => { taille(); if (calme) dessine(8); }).observe(cv);
  new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(cv);
  taille();
  if (calme) { dessine(8); img.addEventListener('load', () => dessine(8)); } else requestAnimationFrame(boucle);
})();
