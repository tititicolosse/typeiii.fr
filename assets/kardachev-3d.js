/*
  TYPE III : échelle de Kardachev en un seul plan continu, calculé en direct (WebGL2).
  Le défilement recule la caméra : la Terre (type I), puis le Soleil qui entre dans le champ (type II), puis la galaxie (type III).
  Matière : photos du domaine public déjà utilisées par le site (Apollo 17, SDO, Hubble M51), reprojetées en volume.
  Sans WebGL2, les photos de kardachev.js restent en place.
*/
(() => {
  const sec = document.getElementById('kardachev'), boite = sec && sec.querySelector('.kv-astres');
  if (!boite) return;
  const O = window.TYPEIII_KV || {};
  const cv = document.createElement('canvas');
  cv.className = 'kv-3d';
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!O.capture });
  if (!gl) return;
  const VS = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
  const FS = `#version 300 es
precision highp float;out vec4 o;
uniform vec2 R;uniform float T;uniform float U;uniform vec2 CE;uniform float LARGE;
uniform vec3 TE;uniform vec4 SO;uniform vec4 GA; // xy = centre, z = rayon (en unités U) ; SO.w = flou ; GA = avancée, exposition, flou
uniform sampler2D A;uniform sampler2D B;uniform sampler2D C;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){return vec2(h1(p),h1(p+17.7));}
float h3(vec3 p){uvec3 v=uvec3(ivec3(floor(p+.5))+32768);uint x=v.x*1597334673u^v.y*3812015801u^v.z*2798796415u;x=(x^(x>>15))*2246822519u;x^=x>>13;return float(x>>8)/16777215.;}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float f3(vec3 p){return .5*n3(p)+.25*n3(p*2.03+3.1)+.125*n3(p*4.1+7.7)+.0625*n3(p*8.3+1.3);}
vec3 lin(vec3 c){return c*c*(.305*c+.695);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}

/* Terre : photo d'Apollo 17 reprojetée sur la sphère, éclairée de côté, relief des nuages près du terminateur, atmosphère. */
vec3 terre(vec2 q,float r){
  float d=length(q),px=1./(r*U);vec3 L=normalize(vec3(.86,.2,.42));vec3 c=vec3(0.);
  if(d<1.+px){
    vec3 n=vec3(q,sqrt(max(0.,1.-min(d,1.)*min(d,1.))));
    vec3 m=n;float a=-.1+.2*sin(T*.003);m.xz=rot(a)*m.xz;m.xy=rot(-.32)*m.xy;if(m.z<0.)m.xy=normalize(m.xy);m.xy*=min(1.,.985/max(length(m.xy),1e-3));
    vec2 uv=vec2(TCX,TCY)+vec2(m.x,-m.y)*TR;float lod=max(0.,log2(TR*2.*float(textureSize(A,0).x)*px*.5));
    vec3 t=lin(textureLod(A,uv,lod).rgb);
    float e=2.2/1800.*exp2(lod);
    float gx=dot(textureLod(A,uv+vec2(e,0),lod).rgb-textureLod(A,uv-vec2(e,0),lod).rgb,vec3(.33)),gy=dot(textureLod(A,uv-vec2(0,e),lod).rgb-textureLod(A,uv+vec2(0,e),lod).rgb,vec3(.33));
    vec2 g=rot(.32)*vec2(gx,gy);
    float mu=dot(n,L),jour=smoothstep(-.09,.34,mu),ras=1.-smoothstep(.1,.75,mu);
    float relief=clamp(1.-dot(g,L.xy)*(1.2+3.2*ras),.25,1.9);
    float lum=dot(t,vec3(.3,.5,.2)),mer=smoothstep(.24,.05,lum)*smoothstep(-.035,-.004,t.b-t.r);
    float nu=smoothstep(.09,.6,lum);
    t=mix(vec3(lum),t,1.35);t=mix(t,vec3(.018,.05,.125)+t*.35,mer*smoothstep(.03,.10,lum)*.85);t=mix(t*vec3(.50,.80,1.45)+vec3(0.,.005,.026),t*vec3(.72,.77,.86),max(nu,1.-mer));t=pow(max(t,0.),vec3(1.12));
    c=max(t,0.)*relief*jour*(.10+max(mu,0.))*1.62*mix(vec3(1.25,.82,.62),vec3(1.),smoothstep(-.02,.38,mu));
    vec3 hv=normalize(L+vec3(0,0,1));c+=mer*pow(max(dot(n,hv),0.),42.)*vec3(.35,.55,.85)*.05*jour;
    float f=pow(1.-n.z,2.6);c=mix(c,vec3(.07,.24,.86)*(.35+.65*mu),clamp(f*.85,0.,.82)*jour);c+=vec3(.62,.86,1.15)*pow(1.-n.z,7.)*.9*jour*max(mu,0.);
    c+=vec3(.04,.14,.46)*pow(1.-n.z,1.2)*.30*jour;
    c*=smoothstep(1.+px,1.-px,d);
  }
  float ex=max(d-1.,0.),cote=smoothstep(-.25,.75,dot(q/max(d,1e-3),normalize(L.xy)));
  c+=vec3(.12,.36,1.)*cote*(exp(-ex*95.)*.55+exp(-ex*20.)*.035)*smoothstep(1.-2.*px,1.+2.*px,d);
  return c;
}

vec3 braise(float h){
  vec3 c=mix(vec3(.035,.006,.001),vec3(.27,.050,.010),smoothstep(0.,.25,h));
  c=mix(c,vec3(.76,.205,.045),smoothstep(.18,.5,h));c=mix(c,vec3(1.32,.56,.20),smoothstep(.45,.75,h));
  return mix(c,vec3(2.7,2.0,1.35),smoothstep(.72,1.25,h));
}
/* Boucles magnétiques d'une région active : arcs de cercle passant par deux pôles (coordonnées bipolaires). */
float boucles(vec3 n,vec3 ce,float ang,float a,float gr,float fin){
  vec3 e1=normalize(cross(vec3(0,1,0),ce)),e2=cross(ce,e1);if(dot(n,ce)<.2)return 0.;
  vec2 q=rot(ang)*vec2(dot(n,e1),dot(n,e2));q+=(vec2(f3(n*11.+gr),f3(n*11.+gr+5.))-.47)*a*1.5;
  vec2 A1=q-vec2(a,0.),B1=q+vec2(a,0.);float d1=length(A1),d2=length(B1);
  float si=atan(A1.x*B1.y-A1.y*B1.x,dot(A1,B1));
  float k=si*3.2+gr,so=log(d1/d2);float n1=n2(vec2(k*1.7,gr+T*.05)),nn=n2(vec2(k*5.,gr*2.+so*.35+T*.08)),tr=n2(vec2(k*2.3+9.,so*1.1+gr));
  float br=(pow(1.-abs(2.*n1-1.),5.)*1.05+pow(1.-abs(2.*nn-1.),4.)*.42*fin)*smoothstep(.22,.7,tr);
  float loin=max(d1,d2)/a;float env=exp(-pow(max(loin-1.2,0.)*.85,1.6));
  float pied=exp(-d1*d1/(a*a*.10))+exp(-d2*d2/(a*a*.10));
  return br*env*(.55+.7*exp(-loin*.35))+pied*.75+env*(.20+.25*f3(n*30.));
}
/* Soleil : photo SDO reprojetée et remuée lentement, mottes de plasma à toutes les échelles, boucles, bord incandescent fin. */
vec4 soleil(vec2 q,float r,float fl){
  float d=length(q),px=1./(r*U),bord=max(px,fl);vec3 c=vec3(0.);float al=0.;
  float ang=atan(q.y,q.x);
  if(d<1.+bord){
    float dd=min(d,.9995);vec3 n=vec3(q*(dd/max(d,1e-4)),sqrt(1.-dd*dd));
    vec3 w=vec3(f3(n*4.+vec3(0,0,T*.02)),f3(n*4.+vec3(9.2,T*.018,1.)),f3(n*4.+vec3(3.,4.,-T*.02)))-.47;
    vec3 b=n+w*.05;vec2 uv=vec2(SCX,SCY)+vec2(b.x,-b.y)*SR*.985;
    float lod=max(0.,log2(SR*2.*1800.*bord*.5))+fl*22.;
    float l=dot(textureLod(B,uv,lod+.4).rgb,vec3(.30,.62,.5));l=l/(1.+.45*max(l-.55,0.)*4.);
    float fin=clamp(1.-fl*14.,0.,1.);
    float gros=f3(n*3.1+w*2.+2.),moy=f3(n*17.+w*7.+vec3(T*.012)),pet=f3(n*46.+w*14.+vec3(0,T*.03,0));
    float mic=n3(n*150.+w*30.+T*.05)*fin;
    float mot=smoothstep(.40,.66,moy)*.55+smoothstep(.44,.68,pet)*.45;
    float he=.20+.62*(l-.36)+.36*(gros-.46)*1.5+.36*(mot-.32)+.11*(mic-.5)*fin;
    float grain=pow(clamp(pet*1.55-.12,0.,1.),6.)*smoothstep(.42,.6,moy)*fin;he+=grain*.95;
    float so=smoothstep(.40,.30,f3(n*7.+vec3(5.,1.,2.)+w*4.))*smoothstep(.55,.35,gros);he-=so*.20;
    float bo=boucles(n,normalize(vec3(.42,.12,.90)),.35,.125,1.3,fin)*1.25+boucles(n,normalize(vec3(.60,.22,.77)),-.5,.095,4.1,fin)*1.15
      +boucles(n,normalize(vec3(.02,-.10,1.)),.2,.105,7.7,fin)*1.1+boucles(n,normalize(vec3(.22,.20,.95)),1.2,.05,2.9,fin)*.6
      +boucles(n,normalize(vec3(-.80,-.24,.55)),1.1,.07,9.4,fin)*.75;
    he=he*(1.-.25*smoothstep(0.,.5,bo))+bo*.80;
    float lim=1.-n.z;he+=.17*pow(lim,1.6)+.30*pow(lim,7.);
    c=braise(max(he,0.));
    al=1.-smoothstep(1.-bord,1.+bord*.6,d);c*=al;
  }
  float e=max(d-1.,0.);
  if(d>1.-bord*2.&&d<1.6){
    vec2 cp=vec2(cos(ang),sin(ang));
    float moy=n2(cp*19.+vec2(T*.015,3.)),fn=n2(cp*58.+vec2(e*22.,-e*16.+T*.04)),tf=n2(cp*170.+vec2(e*46.,T*.06));
    // Touffes de flammes, seulement au bord des régions actives.
    float ta=exp(-pow((ang-.16)*9.,2.))+exp(-pow((ang-2.95)*7.,2.))*1.1+exp(-pow((ang+2.86)*10.,2.))*.7+exp(-pow((ang-1.02)*22.,2.))*.4+exp(-pow((ang+.17)*18.,2.))*.6;
    float haut=.0042+.007*moy*moy+.026*ta*(.15+fn*fn*1.3);
    float fr=exp(-e/haut)*(.55+.9*fn*mix(.6,1.,tf));
    float ext=smoothstep(1.-bord*2.,1.+bord,d);
    c+=(vec3(1.5,.62,.17)*fr*1.1+vec3(.95,.30,.06)*(exp(-e*26.)*.22+exp(-e*8.)*.035))*ext*smoothstep(.6,.3,e);
  }
  return vec4(c,al);
}

/* Galaxie : photo Hubble de M51 posée dans l'espace, en couches (épaisseur), bulbe en volume, étoiles à plusieurs hauteurs. */
vec3 plan(vec3 ro,vec3 rd,float y,float fl,out float r,out vec2 p){
  float t=(y-ro.y)/rd.y;p=vec2(9.);r=9.;if(t<0.)return vec3(0.);
  p=(ro+rd*t).xz;r=length(p);
  // Enroulement logarithmique : les bras de la photo se resserrent autour du coeur.
  vec2 k=rot(T*.00174533+1.15*log(max(r,.05)))*p*.355;vec2 uv=vec2(.392,.483)+vec2(k.x*.694,k.y);
  float pas=t/(U*1.75)*.355*1388./max(abs(rd.y),.25);
  vec3 c=lin(textureLod(C,uv,max(0.,log2(pas)-.2)+fl).rgb);
  vec3 v=lin(textureLod(C,uv,max(3.6,log2(pas)+2.)+fl).rgb);c=min(c,v*1.9+.012);
  return c*smoothstep(1.36,.84,r);
}
vec2 VUE;float APLAT;
float rond(vec2 e){float a=dot(e,VUE),b=dot(e,vec2(-VUE.y,VUE.x));return sqrt(b*b+a*a*APLAT*APLAT);}
float astre(vec2 p,float ech,float t,float seuil,float gros,out float te){
  vec2 g=p*ech,i=floor(g),f=fract(g)-.5;vec2 s=(h2(i)-.5)*.7;float k=h1(i+5.3);te=h1(i+9.1);
  float s0=max(gros,1.3*t*ech/(U*1.75));float d=rond(f-s);
  return step(seuil,k)*exp(-d*d/(s0*s0))*(gros*gros)/(s0*s0)*(.35+2.*pow(h1(i+2.7),5.));
}
vec3 galaxie(vec2 q){
  float a=GA.x,D=exp(mix(log(.42),log(4.35),a));
  vec3 cib=mix(vec3(-.50,0.,-.10),vec3(0.),smoothstep(0.,.8,a));
  float el=mix(.62,.44,a),az=mix(.55,.35,a);
  vec3 ro=cib+D*vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));
  vec3 f=normalize(cib-ro),rt=normalize(cross(vec3(0,1,0),f)),up=cross(f,rt);
  q=rot(mix(.80,.50,a))*q;vec3 rd=normalize(f*1.75+q.x*rt+q.y*up);
  if(rd.y>-.02)return vec3(0.);
  VUE=normalize(rd.xz);APLAT=abs(rd.y);
  vec3 c=vec3(0.);float r;vec2 p;float fl=GA.z,ep=.018;
  c+=plan(ro,rd,0.,fl,r,p)*.56;float r0=r;vec2 p0=p;
  c+=plan(ro,rd,ep*.6,fl+.7,r,p)*.18;c+=plan(ro,rd,-ep*.6,fl+.7,r,p)*.14;
  c+=plan(ro,rd,ep*1.6,fl+2.,r,p)*.12;
  float l=dot(c,vec3(.32,.42,.26));
  // Argent : couleurs de la photo adoucies, poussière brune gardée, coeur crème, bord bleuté.
  float lr=log(max(r0,.05));vec2 dr=rot(2.4*lr)*(p0/max(r0,1e-3));
  float strie=f3(vec3(p0*9.,1.))*.5+n3(vec3(dr*4.,r0*46.))*.5;
  c=mix(vec3(l),c,.55);c*=mix(vec3(.74,.90,1.16),vec3(1.0,.985,.97),smoothstep(.95,.25,r0));
  c=mix(c,c*vec3(1.02,1.05,.84),smoothstep(.02,.12,max(c.r-c.g,0.)*3.)*smoothstep(.6,.9,r0));c=pow(max(c,0.),vec3(1.62))*11.5*(.50+1.0*strie);
  float poussiere=smoothstep(.52,.66,f3(vec3(rot(1.15*lr)*p0*vec2(7.,7.),4.)))*smoothstep(1.1,.7,r0)*smoothstep(.10,.3,r0);
  c*=mix(vec3(1.),vec3(.52,.43,.36),poussiere);
  c*=mix(mix(.34,1.,smoothstep(.12,.75,r0)),1.,smoothstep(.6,1.,a));
  // Lueur extérieure très faible.
  c+=vec3(.10,.15,.24)*.05*exp(-r0*r0*.9);
  // Bulbe et disque interne : ellipsoïdes intégrés le long du rayon.
  vec3 s=vec3(1.,2.4,1.),oo=ro*s,dd=rd*s;float dl=length(dd);dd/=dl;float bb=dot(oo,dd),b2=dot(oo,oo)-bb*bb;
  c+=vec3(1.03,1.,.96)*mix(.16,1.,smoothstep(.6,1.,a))*(.55*exp(-b2/.007)+.36*exp(-b2/.030)+.10*exp(-b2/.12));
  float te,dt=length(ro+rd*(-ro.y/rd.y)-ro);
  float bras=smoothstep(.02,.10,l)*smoothstep(1.5,.9,r0)*smoothstep(.18,.6,r0);
  float e1=astre(p0,46.,dt,.70,.055,te);c+=e1*bras*mix(vec3(.75,.9,1.25),vec3(1.35,.86,.58),step(.66,te))*2.2;
  float e2=astre(p0+3.3,130.,dt,.62,.07,te);c+=e2*bras*mix(vec3(.8,.92,1.15),vec3(1.2,.92,.74),te)*.8;
  // Amas et pouponnières d'étoiles sur le bord proche, avec halo.
  for(int i=0;i<3;i++){float y=ep*(1.+float(i)*2.2);float t=(y-ro.y)/rd.y;vec2 pp=(ro+rd*t).xz;float rp=length(pp);
    float e=astre(pp+float(i)*7.7,7.+float(i)*4.,t,.955,.018,te);vec3 co=mix(vec3(.62,.82,1.3),vec3(1.45,.80,.46),step(.5,te));
    c+=e*co*smoothstep(2.0,1.2,rp)*smoothstep(.45,.95,rp)*3.6;
    vec2 g=(pp+float(i)*7.7)*(7.+float(i)*4.),gi=floor(g),gf=fract(g)-.5;vec2 ss=(h2(gi)-.5)*.7;
    c+=step(.95,h1(gi+5.3))*exp(-pow(rond(gf-ss),2.)*900.)*co*.22*smoothstep(2.1,1.2,rp)*smoothstep(.45,.95,rp);}
  c=c/(1.+.42*c);
  return c*GA.y;
}
vec3 ton(vec3 x){x*=.86;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec2 q=(gl_FragCoord.xy-CE)/U;vec3 c=vec3(0.);
  if(GA.y>.002)c+=galaxie(q);
  if(TE.z>.0012){vec2 e=(q-TE.xy)/TE.z;if(dot(e,e)<4.)c+=terre(e,TE.z);}
  if(SO.z>.0015){vec2 e=(q-SO.xy)/SO.z;if(dot(e,e)<2.56){vec4 s=soleil(e,SO.z,SO.w);c=c*(1.-s.a)+s.rgb;}}
  c=ton(c);c=pow(c,vec3(1./2.2));
  c+=(h1(gl_FragCoord.xy+fract(T)*61.)-.5)*.016;
  o=vec4(c,1.);
}`.replace(/\bTCX\b/g, '@TCX').replace(/@TCX/g, '.5018');
  const K = { TCY: '.4793', TR: '.4597', SCX: '.5014', SCY: '.5130', SR: '.4003' };
  Object.assign(K, O.calibre || {});
  const src = FS.replace(/\b(TCY|TR|SCX|SCY|SR)\b/g, m => '(' + K[m] + ')');
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
  const pr = gl.createProgram(), fs = sh(gl.FRAGMENT_SHADER, src);
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, fs); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.error('Kardachev 3D', gl.getShaderInfoLog(fs)); return; }
  gl.useProgram(pr);
  const u = n => gl.getUniformLocation(pr, n), L = Object.fromEntries(['R', 'T', 'U', 'CE', 'LARGE', 'TE', 'SO', 'GA', 'A', 'B', 'C'].map(n => [n, u(n)]));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const photos = [...boite.querySelectorAll('.kv-a')];
  let pretes = 0;
  photos.forEach((im, i) => {
    const charge = () => {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(L['ABC'[i]], i);
      if (++pretes === 3) { boite.prepend(cv); sec.classList.add('kv-en3d'); taille(); relance(); }
    };
    im.loading = 'eager';
    im.decode().then(charge, () => {});
  });

  const borne = x => Math.min(Math.max(x, 0), 1), s = (a, b, x) => { const t = borne((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t, lmix = (a, b, t) => Math.exp(mix(Math.log(a), Math.log(b), t));
  // Images clés (temps, valeurs), relevées sur la chorégraphie voulue : recul lent, accélération, arrivée en douceur.
  const cles = (k, t) => { let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; const a = k[i], b = k[i + 1], f = s(a[0], b[0], t), g = mix(borne((t - a[0]) / (b[0] - a[0])), f, .5); return a.slice(1).map((v, j) => j === 0 ? lmix(v, b[j + 1], g) : mix(v, b[j + 1], g)); };
  const etat = p => {
    const t1 = borne((p - .05) / .40), t2 = borne((p - .55) / .38);
    const [rt, xt] = cles([[0, .41, 0], [.18, .385, 0], [.42, .085, -.02], [.62, .006, -.12], [1, .0006, -.2]], t1);
    // Le Soleil entre par la droite, énorme et flou, puis se met en place.
    const [rs1, bord] = cles([[.30, 3.6, 1.35], [.48, 1.9, .34], [.64, .86, -.12], [.82, .56, -.36], [1, .455, -.425]], Math.max(t1, .30));
    let so = [bord + rs1, 0, t1 < .30 ? 0 : rs1, Math.max(0, .05 * (1 - s(.36, .66, t1)))];
    if (t2 > 0) { const [r, x] = cles([[0, .455, .03], [.14, .425, .01], [.34, .055, -.22], [.5, .003, -.3], [1, .0005, -.31]], t2); so = [x, 0, r, 0]; }
    const ga = s(.36, .94, t2);
    return { te: [xt, 0, rt], so, ga: [ga, s(.33, .60, t2), 2.2 * (1 - s(.40, .70, t2))], actif: t1 < .5 ? 0 : t2 < .46 ? 1 : 2 };
  };

  let q = O.q || Math.min(devicePixelRatio || 1, 2) * (innerWidth < 700 ? .75 : 1);
  const qMax = q; let essais = 0;
  const taille = () => { cv.width = Math.max(2, Math.round(boite.clientWidth * q)); cv.height = Math.max(2, Math.round(boite.clientHeight * q)); };
  const dessine = (p, T) => {
    const W = cv.width, H = cv.height, large = boite.clientWidth >= 700, e = etat(p);
    const U = large ? Math.min(H, W / 1.45) : W * .77, cx = large ? .69 : .5, cy = large ? .5 : .215;
    gl.viewport(0, 0, W, H);
    gl.uniform2f(L.R, W, H); gl.uniform1f(L.T, T); gl.uniform1f(L.U, U); gl.uniform2f(L.CE, W * cx, H * cy);
    gl.uniform3f(L.TE, ...e.te); gl.uniform4f(L.SO, ...e.so); gl.uniform4f(L.GA, ...e.ga, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return e;
  };
  const lignes = [...sec.querySelectorAll('.kv-types li')], calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = false, tourne = false, lisse = -1, der = 0, lent = 12, n = 0;
  const vise = () => { const r = sec.getBoundingClientRect(), c = r.height - innerHeight; return c > 0 ? borne(-r.top / c) : 0; };
  const boucle = now => {
    if (!visible || document.hidden || O.capture || !sec.classList.contains('kv-en3d')) { tourne = false; der = 0; return; }
    const dt = der ? now - der : 16; der = now;
    const v = vise(); lisse = lisse < 0 || calme ? v : lisse + (v - lisse) * (1 - Math.exp(-dt / 110));
    const e = dessine(lisse, calme ? 20 : now / 1000 % 3600);
    lignes.forEach((l, i) => l.classList.toggle('actif', i === e.actif));
    // La définition baisse d'elle-même si l'appareil ne suit pas, et remonte (deux fois au plus) quand il est de nouveau à l'aise.
    lent = lent * .92 + Math.min(dt, 36) * .08; if (++n > 50 && lent > 22 && q > .6) { q *= .85; n = 0; lent = 14; taille(); }
    else if (n > 300 && lent < 18 && q < qMax && essais < 2) { q = qMax; essais++; n = 0; taille(); }
    requestAnimationFrame(boucle);
  };
  const relance = () => { if (!tourne && visible && pretes === 3) { tourne = true; requestAnimationFrame(boucle); } };
  new IntersectionObserver(l => { visible = l[0].isIntersecting; relance(); }, { rootMargin: '10% 0px' }).observe(sec);
  document.addEventListener('visibilitychange', relance);
  addEventListener('resize', () => { taille(); relance(); });
  cv.addEventListener('webglcontextlost', () => { sec.classList.remove('kv-en3d'); cv.remove(); });
  window.TYPEIII_KV3D = { bascule: on => { sec.classList.toggle('kv-en3d', on); relance(); }, etat, get q() { return q; } };
  if (O.capture) { window.TYPEIII_KV_IMAGE = (p, T, w, h) => { cv.width = w; cv.height = h; dessine(p, T); return cv.toDataURL('image/jpeg', .93); };
    window.TYPEIII_KV_BENCH = (p, k) => { const b = new Uint8Array(4); const t0 = performance.now(); for (let i = 0; i < k; i++) { dessine(p, i * .016); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); } return (performance.now() - t0) / k; }; window.TYPEIII_KV_PRET = () => pretes === 3; }
})();
