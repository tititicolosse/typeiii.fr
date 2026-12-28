/* Lueur du pied de page. Écrit pour TYPE III, sans bibliothèque. S'arrête hors écran et si l'appareil demande moins de mouvement. */
(() => {
  const c = document.querySelector('.horizon canvas'); if (!c) return;
  const repli = document.querySelector('.horizon .repli');
  const gl = c.getContext('webgl', { antialias: false, alpha: false }); if (!gl) { c.remove(); return; }
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision highp float;uniform vec2 R;uniform float T,Y;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float f(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+7.1;a*=.5;}return v;}
void main(){
  vec2 q=vec2(gl_FragCoord.x-.5*R.x,R.y-gl_FragCoord.y)/R.x;
  float ry=1.2;                       // rayon de l'horizon, en largeurs d'écran
  float d=ry-length(q-vec2(0.,Y+ry)); // > 0 : dans l'ombre
  float s=q.x;
  float e=-d;
  float gaz=f(vec2(s*5.-T*.05,e*16.+T*.012));
  float fil=f(vec2(s*22.-T*.11,e*70.));
  float cote=.38+.62*smoothstep(.62,-.42,s); // plus vif du côté qui s'approche
  float bord=exp(-abs(e)*620.)*1.5*cote;
  float halo=e>0.?exp(-e*34.)*(.35+.75*gaz)*cote:0.;
  float voile=e>0.?exp(-e*8.5)*gaz*gaz*.5*cote:0.;
  float stries=e>0.?exp(-e*60.)*pow(fil,3.)*1.6*cote:0.;
  float fin=smoothstep(.56,.3,abs(s));
  vec3 col=vec3(1.,.93,.8)*bord+vec3(1.,.52,.2)*(halo+stries)+vec3(.9,.27,.08)*voile;
  col*=mix(.25,1.,fin)*smoothstep(0.,.2,1.-gl_FragCoord.y/R.y);
  col=1.-exp(-col*1.35);
  col+=(h(gl_FragCoord.xy+fract(T))-.5)/200.;
  gl_FragColor=vec4(max(col,0.),1.);
}`));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { c.remove(); return; }
  gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = k => gl.getUniformLocation(p, k), R = u('R'), T = u('T'), Y = u('Y');
  const calme = matchMedia('(prefers-reduced-motion:reduce)'); let vu = false, r = 0, der = 0;
  const trace = t => {
    const k = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(c.clientWidth * k), hh = Math.round(c.clientHeight * k);
    if (c.width !== w || c.height !== hh) { c.width = w; c.height = hh; }
    gl.viewport(0, 0, w, hh); gl.uniform2f(R, w, hh); gl.uniform1f(T, t / 1000);
    gl.uniform1f(Y, .26 * c.clientHeight / c.clientWidth); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const boucle = t => { r = 0; if (t - der > 32) { trace(t); der = t; } if (vu && !calme.matches) r = requestAnimationFrame(boucle); };
  const go = () => { if (!r) r = requestAnimationFrame(boucle); };
  new IntersectionObserver(x => { vu = x[0].isIntersecting; if (vu) go(); }).observe(c);
  addEventListener('resize', () => { der = 0; go(); }); calme.addEventListener('change', go);
  c.addEventListener('webglcontextlost', () => { repli.hidden = false; c.remove(); }); trace(9000);
  repli.hidden = true;
})();
