// Motor de "lámpara de papel": hojas planas paralelas con perspectiva exacta, luz que atraviesa el papel,
// canto iluminado, sombra blanda de cada hoja sobre las de atrás, foco selectivo y halo. WebGL2, sin estado entre cuadros.
import { mulberry, clamp } from '/core/lib.js';
export const W = 1920, H = 1080, F = 2400;      // a z=0 con cámara a 20: 120 px por unidad (16×9 unidades)
const GX = 20, GY = 12;                          // malla: la luz se evalúa por vértice (es suave) y se interpola
const VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 p;
uniform vec4 uBox; uniform vec4 uPos; uniform vec3 uSc; uniform vec4 uCam; uniform float uRoll;
uniform vec3 uAmb; uniform vec4 uBackP; uniform vec3 uBackC; uniform float uTr;
uniform int uN; uniform vec4 uLP[10]; uniform vec4 uLC[10];
out vec2 vUv; out vec2 vW; out vec3 vL; out vec3 vK;
void main(){
  vUv=p; vec2 q=(p*uBox.xy-uBox.zw)*uSc.xy; float c=cos(uSc.z),s=sin(uSc.z);
  q=vec2(c*q.x-s*q.y,s*q.x+c*q.y)+uPos.xy; vW=q;
  float k=${F.toFixed(1)}/(uCam.z-uPos.z); vec2 r=(q-uCam.xy)*k;
  float a=cos(uRoll),b=sin(uRoll); r=vec2(a*r.x-b*r.y,b*r.x+a*r.y);
  gl_Position=vec4(r.x/${(W / 2).toFixed(1)},-r.y/${(H / 2).toFixed(1)},0.,1.);
  vec3 l=uAmb; vec2 d=q-uBackP.xy; l+=uBackC*uTr*exp(-dot(d,d)/(2.*uBackP.w*uBackP.w));
  vec3 kx=vec3(0.);
  for(int i=0;i<uN;i++){ vec2 e=q-uLP[i].xy; float dz=uLP[i].z-uPos.z; float D=dot(e,e)+dz*dz*.55; float r2=uLC[i].w*uLC[i].w;
    float f=1./(1.+D/r2); f*=f; float w=dz>=-.02?1.:uTr*1.15; l+=uLP[i].w*uLC[i].rgb*f*w; kx+=uLP[i].w*uLC[i].rgb*f; }
  vL=l; vK=kx+uAmb*.8+uBackC*.12;
}`;
const FS = `#version 300 es
precision highp float;
in vec2 vUv; in vec2 vW; in vec3 vL; in vec3 vK; out vec4 o;
uniform sampler2D uT,uT2,uG; uniform vec4 uBlur; /* radio uv xy, lod, activo */ uniform vec3 uEmis; uniform vec4 uTint; uniform float uA,uRim; uniform vec2 uRimUv; uniform float uShadow; uniform vec4 uRev;
vec4 S(vec2 u){ return uBlur.w<.5?texture(uT,u):mix(texture(uT,u),texture(uT2,u),uBlur.z); }
void main(){
  vec4 s=S(vUv); if(uRev.z>.5) s*=1.-smoothstep(uRev.x,uRev.y,vUv.x); if(s.a<.004) discard;
  if(uShadow>.0){ o=vec4(0.,0.,0.,s.a*uShadow*uA); return; }
  vec3 al=s.rgb/s.a; al*=al; al*=uTint.rgb;
  vec2 g=texture(uG,vW*.21).rg; float fib=texture(uG,vW*.83).b;
  vec3 c=al*vL*(.72+.36*g.r+.30*(fib-.5)); c*=.8+.4*g.g;
  if(uRim>.0&&uBlur.w<.5){ float up=S(vUv-uRimUv).a, dn=S(vUv+uRimUv*1.6).a; float e=clamp(s.a-up,0.,1.), b=clamp(s.a-dn,0.,1.);
    c+=e*uRim*(al*.7+.10)*vK*2.2; c*=1.-.45*b; }
  c+=al*uEmis*(.72+.45*g.g+.2*(fib-.5));
  o=vec4(c*s.a,s.a)*uA;
}`;
const FA = `#version 300 es
precision highp float;
in vec2 vUv; in vec2 vW; in vec3 vL; in vec3 vK; out vec4 o; uniform vec3 uC; uniform float uKind,uTm;
void main(){ vec2 p=vUv*2.-1.; float d=length(p),a=0.;
  if(uKind<.5){ a=max(0.,1.-d); a=a*a*(.35+.65*a); a+=.9*exp(-d*d*42.)*step(d,1.); }
  else if(uKind<1.5){ float y=(1.-vUv.y); float sw=sin(uTm*5.3+y*4.)*.10*y+sin(uTm*11.7+y*7.)*.05*y; float w=.62*pow(clamp(y*3.2,0.,1.),.55)*pow(clamp(1.-y,0.,1.),.8); float x=abs(p.x+sw); a=smoothstep(w,w*.35,x)*smoothstep(0.,.06,y)*(.55+.9*smoothstep(.95,.1,y)); a*=1.-.45*smoothstep(.2,.0,y); }
  else if(uKind<2.5){ float r=d+.0001; a=.030/(r*r+.012)*.09*smoothstep(1.,.2,d); float cx=exp(-abs(p.x)*170.)*smoothstep(1.,.0,abs(p.y)),cy=exp(-abs(p.y)*170.)*smoothstep(.62,.0,abs(p.x)); vec2 q=mat2(.7071,-.7071,.7071,.7071)*p; float dx=exp(-abs(q.x)*190.)*smoothstep(.34,0.,abs(q.y))+exp(-abs(q.y)*190.)*smoothstep(.34,0.,abs(q.x)); a+=cx*.9+cy*.8+dx*.45; a+=exp(-d*d*900.)*3.; }
  else { float y=vUv.y; float w=mix(.10,.95,y); a=smoothstep(w,w*.15,abs(p.x))*(1.-y)*(1.-y)*smoothstep(0.,.05,y); }
  o=vec4(uC*a,0.); }`;
const SV = `#version 300 es
precision highp float;
uniform vec4 uCam; uniform float uTm,uZ,uDen,uSize,uSeed,uWind,uFall,uBl; out float vA; out float vS;
float h(float n){return fract(sin(n*12.9898+uSeed*78.233)*43758.5453);}
void main(){ float i=float(gl_VertexID); float z=uZ+(h(i)-.5)*2.; float k=${F.toFixed(1)}/(uCam.z-z); float sp=uFall*(.65+.7*h(i+.3));
  float Wd=${W}./k*1.15,Hd=${H}./k*1.15; float x=h(i+.1)*Wd+uTm*uWind*(.7+.6*h(i+.7))+sin(uTm*(.5+h(i+.5))+i)*.22; float y=h(i+.2)*Hd+uTm*sp;
  x=mod(x-uCam.x,Wd)-Wd*.5; y=mod(y-uCam.y,Hd)-Hd*.5; vec2 r=vec2(x,y)*k; gl_Position=vec4(r.x/${W / 2}.,-r.y/${H / 2}.,0.,1.);
  float s=uSize*(.5+.9*h(i+.9)*h(i+.4))*k; vS=uBl; gl_PointSize=s*(1.+uBl)+1.; vA=1./(1.+uBl*uBl*1.4); }`;
const SF = `#version 300 es
precision highp float; in float vA,vS; out vec4 o; uniform vec3 uC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,vS>.8?.55:.35,d)*vA; o=vec4(uC*a,a*.9);} `;
const QV = `#version 300 es
in vec2 p; out vec2 u; void main(){u=p; gl_Position=vec4(p*2.-1.,0.,1.);}`;
const DOWN = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D a; uniform vec2 px; uniform float th; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 d=vec2(i&1,i>>1)*2.-1.; c+=min(texture(a,u+d*px).rgb,vec3(14.)); } c*=.25; float l=max(c.r,max(c.g,c.b)); c*=th>0.?smoothstep(th*.5,th*1.8,l):1.; o=vec4(c,1.);} `;
const BLUR = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D a; uniform vec2 px; void main(){ vec3 c=texture(a,u).rgb*.2270; c+=(texture(a,u+px*1.3846).rgb+texture(a,u-px*1.3846).rgb)*.3162; c+=(texture(a,u+px*3.2308).rgb+texture(a,u-px*3.2308).rgb)*.0703; o=vec4(c,1.);} `;
const GAUSS = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D a; uniform vec2 px; uniform float lod; void main(){ vec4 c=vec4(0.); float w=0.; for(int i=-6;i<=6;i++){ float k=exp(-float(i*i)/9.); c+=textureLod(a,u+px*float(i),lod)*k; w+=k; } o=c/w; }`;
const COMP = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D a,b,b0,b1,b2; uniform float mx,expo,vig,seed,bl; uniform vec3 lift,gain;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453);}
void main(){ vec3 c=texture(a,u).rgb; if(mx>0.) c=mix(c,texture(b,u).rgb,mx);
  c+=bl*(texture(b0,u).rgb*.30+texture(b1,u).rgb*.30+texture(b2,u).rgb*.34);
  vec2 q=(u-.5)*vec2(1.,.82); c*=1.-vig*smoothstep(.18,.72,dot(q,q)*2.2); c*=expo; c=c*gain+lift*(1.-min(c,1.));
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); c+=(h(u*vec2(1920.,1080.))-.5)/200.; o=vec4(c,1.);} `;

export function hex(c) { const n = parseInt(c.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
export const lin = (c, k = 1) => hex(c).map(v => v * v * k);

export class Engine {
  constructor(cv) {
    const g = this.g = cv.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    g.getExtension('EXT_color_buffer_float'); g.getExtension('OES_texture_float_linear'); this.an = g.getExtension('EXT_texture_filter_anisotropic');
    this.sh = this.prog(VS, FS); this.ad = this.prog(VS, FA); this.sn = this.prog(SV, SF); this.pd = this.prog(QV, DOWN); this.pb = this.prog(QV, BLUR); this.pc = this.prog(QV, COMP); this.pg = this.prog(QV, GAUSS); this.fb = g.createFramebuffer();
    const v = []; for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const a = [i / GX, j / GY], b = [(i + 1) / GX, j / GY], c = [i / GX, (j + 1) / GY], d = [(i + 1) / GX, (j + 1) / GY]; v.push(...a, ...b, ...c, ...b, ...d, ...c); }
    this.nv = v.length / 2; this.vao = g.createVertexArray(); g.bindVertexArray(this.vao); const bf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, bf); g.bufferData(g.ARRAY_BUFFER, new Float32Array(v), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.q = g.createVertexArray(); g.bindVertexArray(this.q); const b2 = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b2); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.e0 = g.createVertexArray();
    this.A = this.rt(W, H); this.B = this.rt(W, H); this.bl = [[480, 270], [240, 135], [120, 68]].map(([w, h]) => [this.rt(w, h), this.rt(w, h)]);
    this.grain = this.mkGrain(); this.mem = 0;
  }
  prog(v, f) { const g = this.g, p = g.createProgram(); for (const [k, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const o = g.createShader(k); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); g.attachShader(p, o); } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p)); const u = {}; const n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = g.getUniformLocation(p, a); } return { p, u }; }
  rt(w, h) { const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, w, h, 0, g.RGBA, g.HALF_FLOAT, null); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); return { t, f, w, h }; }
  mkGrain() { // r: nube grande, g: moteado de pulpa, b: fibra; se repite sin costura
    const n = 512, r = mulberry(11), d = new Uint8Array(n * n * 4), oct = (seed, cells, elong = 1) => { const q = mulberry(seed), a = new Float32Array(cells * cells * elong).map(() => q()); const cy = cells * elong; return (x, y) => { const X = x / n * cells, Y = y / n * cy, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), G = (a_, b_) => a[(b_ % cy) * cells + a_ % cells]; return (G(i, j) * (1 - s) + G(i + 1, j) * s) * (1 - t) + (G(i, j + 1) * (1 - s) + G(i + 1, j + 1) * s) * t; }; };
    const o1 = oct(1, 4), o2 = oct(2, 9), o3 = oct(3, 24), o4 = oct(4, 70), f1 = oct(5, 40, 4), f2 = oct(6, 128);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; d[i] = 255 * (o1(x, y) * .5 + o2(x, y) * .32 + o3(x, y) * .18); d[i + 1] = 255 * (o2(x, y) * .35 + o3(x, y) * .35 + o4(x, y) * .3); d[i + 2] = 255 * clamp(f1(x, y) * .4 + f2(x, y) * .3 + r() * .3); d[i + 3] = 255; }
    const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, n, n, 0, g.RGBA, g.UNSIGNED_BYTE, d); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); return t;
  }
  // hoja: w×h unidades, ancla (ax,ay) desde la esquina superior izquierda; se dibuja en unidades, y hacia abajo
  tex(w, h, ax, ay, draw, ppu = 130) {
    const c = document.createElement('canvas'); c.width = Math.max(4, Math.round(w * ppu)); c.height = Math.max(4, Math.round(h * ppu)); const x = c.getContext('2d', { willReadFrequently: true });
    x.scale(c.width / w, c.height / h); x.translate(ax, ay); x.lineJoin = x.lineCap = 'round'; draw(x);
    const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.generateMipmap(g.TEXTURE_2D);
    for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
    c.width = c.height = 1; return { t, w, h, ax, ay, ppu, own: this };
  }
  // versión desenfocada (gaussiana) de una hoja, en escalones de media octava, a baja resolución
  lev(t, n) { t.bl ??= {}; if (t.bl[n]) return t.bl[n]; const g = this.g, r = .006 * 2 ** (n / 2), ppu = Math.min(t.ppu, 2.6 / r), w = Math.max(4, Math.round(t.w * ppu)), h = Math.max(4, Math.round(t.h * ppu)); const mk = () => { const x = g.createTexture(); g.bindTexture(g.TEXTURE_2D, x); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, w, h); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); return x; }; const a = mk(), b = mk(), st = r * ppu * .36;
    g.disable(g.BLEND); g.useProgram(this.pg.p); g.bindVertexArray(this.q); g.viewport(0, 0, w, h); g.bindFramebuffer(g.FRAMEBUFFER, this.fb); const go = (src, dst, x, y, lod) => { g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, dst, 0); g.bindTexture(g.TEXTURE_2D, src); g.uniform2f(this.pg.u.px, x, y); g.uniform1f(this.pg.u.lod, lod); g.drawArrays(g.TRIANGLES, 0, 6); }; go(t.t, a, st / w, 0, Math.max(0, Math.log2(t.ppu / ppu))); go(a, b, 0, st / h, 0); g.deleteTexture(a); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, null, 0); return t.bl[n] = b; }
  free(o) { if (o && o.t && o.own) { this.g.deleteTexture(o.t); for (const k in o.bl || {}) this.g.deleteTexture(o.bl[k]); } else if (o && typeof o === 'object' && !(o instanceof Engine) && !(o instanceof WebGLTexture)) for (const k in o) if (k !== 'own') this.free(o[k]); }
  begin(cam, env) { this.cam = { x: 0, y: 0, z: 20, roll: 0, focus: 0, ap: .012, ...cam }; this.env = { amb: [.1, .1, .1], back: [0, 0, 6], backC: [0, 0, 0], shadow: .5, shOff: [.05, .13], ...env }; this.items = []; this.lights = []; this.tm = 0; }
  sheet(t, x, y, z, o = {}) { this.items.push({ k: 0, t, x, y, z, ...o }); }
  light(x, y, z, col, r, i = 1) { this.lights.push([x, y, z, i, ...col, r]); }
  glow(x, y, z, r, col, o = {}) { this.items.push({ k: 1, x, y, z, w: r * 2, h: (o.h || r * 2), col, kind: 0, ...o }); }
  flame(x, y, z, s, i = 1, ph = 0) { if (i <= .01) return; this.items.push({ k: 1, x, y: y - s * .5, z, w: s * .62, h: s * (.9 + .1 * i), col: [3.4 * i, 1.75 * i, .55 * i], kind: 1, ph }); this.glow(x, y - s * .4, z + .001, s * 2.6, [.55 * i, .27 * i, .08 * i]); }
  star(x, y, z, r, col) { this.items.push({ k: 1, x, y, z, w: r * 2, h: r * 2, col, kind: 2 }); }
  snow(z, n, o = {}) { this.items.push({ k: 2, z, n, size: .05, seed: z, wind: .25, fall: .7, col: [.5, .55, .7], ...o }); }
  blurPx(z) { const c = this.cam; return Math.abs(z - c.focus) * c.ap * F / Math.max(1, c.z - z); }
  flush(rt, tm) {
    for (const o of this.items) if (!o.k && this.cam.z - o.z > 1 && (o.a ?? 1) > .003) { const sy = Math.abs(o.sy ?? o.s ?? 1); if (!sy) continue; const k = F / (this.cam.z - o.z), bp = this.blurPx(o.z) + (o.blur || 0), need = px => { const q = Math.log2(px / k / sy / .006) * 2; if (px >= .8 && q >= 0) { const n = Math.floor(q); this.lev(o.t, n); this.lev(o.t, n + 1); } }; need(bp); if ((o.shadow ?? 1) * this.env.shadow > .01) need(Math.max(bp, .085 * (o.shD ?? 1) * k)); }
    const g = this.g, c = this.cam, e = this.env; g.bindFramebuffer(g.FRAMEBUFFER, rt.f); g.viewport(0, 0, W, H); g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND);
    const it = this.items.map((o, i) => (o.i = i, o)).sort((a, b) => a.z - b.z || a.i - b.i); let cur = null;
    const LP = new Float32Array(40), LC = new Float32Array(40); this.lights.slice(0, 10).forEach((l, i) => { LP.set([l[0], l[1], l[2], l[3]], i * 4); LC.set([l[4], l[5], l[6], l[7]], i * 4); });
    const use = p => { if (cur === p) return; cur = p; g.useProgram(p.p); if (p !== this.sn) { g.bindVertexArray(this.vao); g.uniform4f(p.u.uCam, c.x, c.y, c.z, 0); g.uniform1f(p.u.uRoll, c.roll); if (p.u.uN) { g.uniform1i(p.u.uN, Math.min(10, this.lights.length)); g.uniform4fv(p.u.uLP, LP); g.uniform4fv(p.u.uLC, LC); g.uniform4f(p.u.uBackP, e.back[0], e.back[1], 0, e.back[2]); g.uniform3fv(p.u.uBackC, e.backC); } } if (p === this.sh) { g.uniform1i(p.u.uT, 0); g.uniform1i(p.u.uT2, 2); g.uniform1i(p.u.uG, 1); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.grain); g.activeTexture(g.TEXTURE0); } };
    for (const o of it) {
      const k = F / (c.z - o.z); if (c.z - o.z < 1) continue;
      if (o.k === 2) { use(this.sn); const u = cur.u; g.bindVertexArray(this.e0); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.uniform4f(u.uCam, c.x, c.y, c.z, 0); g.uniform1f(u.uTm, tm); g.uniform1f(u.uZ, o.z); g.uniform1f(u.uSize, o.size); g.uniform1f(u.uSeed, o.seed); g.uniform1f(u.uWind, o.wind); g.uniform1f(u.uFall, o.fall); g.uniform1f(u.uBl, Math.min(3, this.blurPx(o.z) / (o.size * k))); g.uniform3fv(u.uC, o.col); g.drawArrays(g.POINTS, 0, o.n); cur = null; continue; }
      if (o.k === 1) { use(this.ad); const u = cur.u; g.blendFunc(g.ONE, g.ONE); g.uniform4f(u.uBox, o.w, o.h, o.w / 2, o.h / 2); g.uniform4f(u.uPos, o.x, o.y, o.z, 0); g.uniform3f(u.uSc, 1, 1, o.rot || 0); g.uniform3fv(u.uC, o.col); g.uniform1f(u.uKind, o.kind); g.uniform1f(u.uTm, tm + (o.ph || 0)); g.drawArrays(g.TRIANGLES, 0, this.nv); continue; }
      const t = o.t, sx = o.sx ?? o.s ?? 1, sy = o.sy ?? Math.abs(o.s ?? 1), a = o.a ?? 1; if (a <= .003 || sx === 0 || sy === 0) continue;
      { // fuera de cuadro
        const R = Math.hypot(Math.max(t.ax, t.w - t.ax) * Math.abs(sx), Math.max(t.ay, t.h - t.ay) * sy) + .6; if (Math.abs(o.x - c.x) - R > W / 2 / k || Math.abs(o.y - c.y) - R > H / 2 / k) continue; }
      use(this.sh); const u = cur.u; g.bindTexture(g.TEXTURE_2D, t.t); g.uniform4f(u.uBox, t.w, t.h, t.ax, t.ay); g.uniform3f(u.uSc, sx, sy, o.rot || 0);
      g.uniform4f(u.uRev, o.rev ? o.rev[0] : 0, o.rev ? o.rev[1] : 1, o.rev ? 1 : 0, 0);
      const setBlur = px => { const q = Math.log2(px / k / Math.abs(sy) / .006) * 2; if (px < .8 || q < 0) { g.uniform4f(u.uBlur, 0, 0, 0, 0); g.bindTexture(g.TEXTURE_2D, t.t); } else { const n = Math.floor(q); g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, t.bl[n + 1]); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t.bl[n]); g.uniform4f(u.uBlur, 0, 0, q - n, 1); } };
      const bp = this.blurPx(o.z) + (o.blur || 0); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.uniform1f(u.uA, a);
      const ss = (o.shadow ?? 1) * e.shadow; if (ss > .01) { const m = o.shD ?? 1; g.uniform1f(u.uShadow, ss); g.uniform4f(u.uPos, o.x + e.shOff[0] * m, o.y + e.shOff[1] * m, o.z, 0); setBlur(Math.max(bp, .085 * m * k)); g.drawArrays(g.TRIANGLES, 0, this.nv); }
      g.uniform1f(u.uShadow, 0); g.uniform4f(u.uPos, o.x, o.y, o.z, 0); setBlur(bp); const am = o.amb ?? 1; g.uniform3f(u.uAmb, e.amb[0] * am, e.amb[1] * am, e.amb[2] * am); g.uniform1f(u.uTr, o.tr ?? .3); g.uniform3fv(u.uEmis, o.em || [0, 0, 0]); g.uniform4f(u.uTint, ...(o.tint || [1, 1, 1]), 1); g.uniform1f(u.uRim, o.rim ?? 1); g.uniform2f(u.uRimUv, 0, (o.rimW || .022) / t.h / sy); g.drawArrays(g.TRIANGLES, 0, this.nv);
    }
    g.disable(g.BLEND);
  }
  post(o) { const g = this.g; g.bindVertexArray(this.q); const go = (p, rt, tex, f) => { g.useProgram(p.p); g.bindFramebuffer(g.FRAMEBUFFER, rt ? rt.f : null); g.viewport(0, 0, rt ? rt.w : W, rt ? rt.h : H); tex.forEach((t, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t.t); }); f(p.u); g.drawArrays(g.TRIANGLES, 0, 6); g.activeTexture(g.TEXTURE0); };
    let src = this.A, mx = o.mix || 0; // el halo se calcula de la escena dominante mezclada (se suma por peso)
    const bloomFrom = (s, w0, first) => { let prev = s; this.bl.forEach(([p, q], i) => { if (!first) { g.enable(g.BLEND); g.blendFunc(g.CONSTANT_ALPHA, g.ONE_MINUS_CONSTANT_ALPHA); g.blendColor(0, 0, 0, w0); } go(this.pd, p, [prev], u => { g.uniform2f(u.px, 1 / prev.w * (i ? .5 : 1), 1 / prev.h * (i ? .5 : 1)); g.uniform1f(u.th, i ? 0 : .55); }); g.disable(g.BLEND); prev = p; }); };
    bloomFrom(this.A, 1, true); if (mx > 0) { const [p] = this.bl[0]; g.enable(g.BLEND); g.blendFunc(g.CONSTANT_ALPHA, g.ONE_MINUS_CONSTANT_ALPHA); g.blendColor(0, 0, 0, mx); go(this.pd, p, [this.B], u => { g.uniform2f(u.px, 1 / W, 1 / H); g.uniform1f(u.th, .55); }); g.disable(g.BLEND); for (let i = 1; i < 3; i++) go(this.pd, this.bl[i][0], [this.bl[i - 1][0]], u => { g.uniform2f(u.px, .5 / this.bl[i - 1][0].w, .5 / this.bl[i - 1][0].h); g.uniform1f(u.th, 0); }); }
    this.bl.forEach(([p, q]) => { for (let n = 0; n < 2; n++) { go(this.pb, q, [p], u => g.uniform2f(u.px, (1 + n) / p.w, 0)); go(this.pb, p, [q], u => g.uniform2f(u.px, 0, (1 + n) / p.h)); } });
    go(this.pc, null, [this.A, this.B, ...this.bl.map(b => b[0])], u => { ['a', 'b', 'b0', 'b1', 'b2'].forEach((n, i) => g.uniform1i(u[n], i)); g.uniform1f(u.mx, mx); g.uniform1f(u.expo, o.expo ?? 1); g.uniform1f(u.vig, o.vig ?? .55); g.uniform1f(u.bl, o.bloom ?? 1); g.uniform1f(u.seed, (o.seed || 0) % 97); g.uniform3fv(u.lift, o.lift || [.0015, .002, .004]); g.uniform3fv(u.gain, o.gain || [1, 1, 1]); });
  }
}
