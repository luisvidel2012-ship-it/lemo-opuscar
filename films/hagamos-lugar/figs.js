// Figuras de papel articuladas. Altura total = 1, pies en y=0, y hacia abajo, miran a +x.
const TAU = Math.PI * 2;
export function smooth(x, pts, close = true) { // Catmull-Rom → Bézier
  const n = pts.length, P = i => close ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]; x.moveTo(...pts[0]);
  for (let i = 0; i < (close ? n : n - 1); i++) { const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), k = 1 / 6; x.bezierCurveTo(b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k, c[0] - (d[0] - b[0]) * k, c[1] - (d[1] - b[1]) * k, c[0], c[1]); }
  if (close) x.closePath();
}
const blob = (x, c, pts) => { x.fillStyle = c; x.beginPath(); smooth(x, pts); x.fill(); };
const line = (x, c, w, pts) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); smooth(x, pts, false); x.stroke(); };
// ranura calada (deja pasar la luz de atrás)
export const slit = (x, w, pts) => { x.save(); x.globalCompositeOperation = 'destination-out'; line(x, '#000', w, pts); x.restore(); };
const shade = (c, k) => { const n = parseInt(c.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))); return '#' + ((1 << 24) + (f(n >> 16) << 16) + (f(n >> 8 & 255) << 8) + f(n & 255)).toString(16).slice(1); };
export { shade, blob, line };

function face(x, sk, o) { // radio 1; perfil a la derecha
  const kid = o.kid, n = kid ? .82 : 1;
  x.fillStyle = sk; x.beginPath(); x.moveTo(-.52, .55); x.bezierCurveTo(-1.0, .2, -1.0, -.75, -.2, -.98); x.bezierCurveTo(.3, -1.08, .68, -.78, .70, -.36);
  x.bezierCurveTo(.70, -.22, .64, -.16, .67, -.06); x.bezierCurveTo(.76, .04, .92 * n, .12, .95 * n, .22); x.bezierCurveTo(.95 * n, .30, .80, .31, .74, .32);
  x.bezierCurveTo(.76, .38, .82, .42, .79, .47); x.bezierCurveTo(.74, .50, .72, .50, .74, .53); x.bezierCurveTo(.79, .58, .76, .64, .69, .66); x.bezierCurveTo(.68, .72, .74, .80, .68, .90);
  x.bezierCurveTo(.58, 1.04, .36, 1.02, .20, .94); x.lineTo(.16, 1.5); x.lineTo(-.50, 1.5); x.closePath(); x.fill();
  line(x, shade(sk, .45), .055, o.open ? [[.40, -.13], [.47, -.18], [.56, -.14]] : [[.36, -.10], [.45, -.04], [.55, -.08]]); // ojo sereno
  line(x, shade(sk, .5), .05, o.brow ? [[.34, -.32], [.46, -.38], [.60, -.30]] : [[.34, -.28], [.46, -.36], [.60, -.33]]);
  if (o.smile) line(x, shade(sk, .5), .04, [[.76, .50], [.66, .49], [.58, .42]]); else line(x, shade(sk, .5), .04, [[.75, .50], [.66, .50], [.60, .49]]);
  x.fillStyle = shade(sk, .8); x.beginPath(); x.ellipse(-.10, .06, .13, .19, -.15, 0, TAU); x.fill();
}
const HAIR = {
  corto(x, c) { blob(x, c, [[-.62, .52], [-.95, .1], [-.98, -.55], [-.5, -1.08], [.1, -1.18], [.6, -.98], [.74, -.6], [.5, -.58], [.2, -.62], [.02, -.3], [-.02, -.05], [-.22, -.02], [-.3, .3]]); },
  mono(x, c) { blob(x, c, [[-.45, .42], [-.9, .05], [-.96, -.55], [-.5, -1.06], [.15, -1.14], [.62, -.86], [.70, -.55], [.35, -.62], [.05, -.25], [-.05, .02], [-.28, .18]]); x.fillStyle = c; x.beginPath(); x.ellipse(-.98, -.52, .42, .38, .4, 0, TAU); x.fill(); line(x, shade(c, .6), .05, [[.45, -.78], [-.1, -.7], [-.62, -.5]]); line(x, shade(c, .6), .05, [[.2, -.6], [-.3, -.35], [-.7, -.25]]); line(x, shade(c, .6), .05, [[-1.2, -.6], [-.95, -.45], [-.75, -.6]]); },
  cola(x, c) { blob(x, c, [[-.45, .3], [-.9, 0], [-.96, -.55], [-.5, -1.08], [.15, -1.16], [.62, -.9], [.72, -.5], [.4, -.6], [.1, -.25], [-.1, .05]]); blob(x, c, [[-.85, -.7], [-1.35, -.5], [-1.5, .1], [-1.3, .9], [-1.15, .2], [-1.0, -.1], [-.8, -.3]]); },
  largo(x, c) { blob(x, c, [[-.2, .1], [-.05, -.2], [.1, -.45], [.45, -.62], [.74, -.5], [.6, -.95], [.1, -1.18], [-.55, -1.05], [-1.02, -.5], [-1.08, .3], [-1.15, 1.3], [-.7, 1.5], [-.3, 1.35], [-.35, .7]]); },
  rizos(x, c) { x.fillStyle = c; for (const [a, b, r] of [[-.75, -.1, .32], [-.85, -.5, .36], [-.6, -.9, .36], [-.15, -1.08, .36], [.3, -.98, .32], [.55, -.72, .24], [-.5, .25, .26], [-.3, -.5, .5]]) { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); } },
  calvo(x, c) { blob(x, c, [[-.5, .5], [-.92, .1], [-.98, -.35], [-.7, -.4], [-.35, -.15], [-.2, .1], [-.3, .35]]); },
};
const HAT = {
  kufiya(x, c, d) { blob(x, c, [[.72, -.62], [.55, -1.0], [0, -1.22], [-.65, -1.1], [-1.08, -.5], [-1.12, .4], [-1.3, 1.5], [-.7, 1.75], [-.2, 1.5], [-.18, .5], [-.02, 0], [.3, -.5]]); line(x, d, .17, [[.74, -.66], [.3, -.78], [-.4, -.74], [-1.04, -.5]]); line(x, shade(c, .6), .05, [[-.35, -.4], [-.55, .4], [-.6, 1.3]]); line(x, shade(c, .6), .05, [[-.7, -.3], [-.85, .5], [-.95, 1.3]]); },
  velo(x, c) { blob(x, c, [[.60, -.72], [.40, -1.12], [-.1, -1.28], [-.75, -1.08], [-1.14, -.4], [-1.2, .5], [-1.45, 1.6], [-.6, 1.9], [.25, 1.6], [.10, 1.15], [-.08, .7], [-.05, .1], [.18, -.4]]); line(x, shade(c, .62), .05, [[.3, -.85], [-.15, -.35], [-.3, .5], [-.2, 1.4]]); line(x, shade(c, .62), .05, [[-.2, -1.0], [-.65, -.3], [-.72, .6], [-.8, 1.5]]); },
  capucha(x, c) { blob(x, c, [[.66, -.55], [.62, -.98], [.2, -1.26], [-.45, -1.32], [-1.1, -1.0], [-1.25, -.2], [-1.05, .7], [-1.2, 1.7], [-.3, 1.9], [.35, 1.6], [.18, 1.1], [.0, .7], [.05, .1], [.3, -.35]]); line(x, shade(c, .6), .06, [[.45, -.85], [.0, -.5], [-.18, .1], [-.1, .8]]); },
  tricornio(x, c, d) { HAIR.cola(x, d); blob(x, c, [[-1.25, -.62], [-1.05, -1.02], [-.5, -1.05], [-.35, -1.45], [.25, -1.45], [.45, -1.05], [1.1, -1.05], [1.05, -.72], [.4, -.72], [-.5, -.62]]); line(x, shade(c, 1.8), .06, [[-1.15, -.7], [-.4, -.75], [.4, -.82], [1.0, -.82]]); },
  bonete(x, c, d) { blob(x, d, [[.2, .0], [.1, -.4], [.45, -.62], [.3, -.8], [-.4, -.6], [-.5, 0], [-.2, .3]]); blob(x, c, [[1.05, -.75], [.92, -1.12], [.3, -1.3], [-.5, -1.22], [-1.08, -.75], [-1.08, -.05], [-.7, .32], [-.3, .5], [-.12, .3], [.1, -.35], [.55, -.72]]); line(x, '#a5262a', .12, [[.35, -1.12], [-.1, -.7], [-.28, -.1], [-.05, .75], [.25, 1.0]]); },
  chistera(x, c) { HAIR.corto(x, '#2a1c16'); blob(x, c, [[-.75, -.72], [-.82, -1.9], [-.6, -2.1], [.35, -2.1], [.52, -1.9], [.48, -.78]]); blob(x, c, [[-1.15, -.55], [-1.1, -.76], [-.3, -.8], [.6, -.84], [1.12, -.84], [1.0, -.62], [.2, -.62], [-.5, -.52]]); line(x, '#a5262a', .14, [[-.76, -.98], [-.1, -.96], [.5, -1.0]]); },
  gorra(x, c) { HAIR.corto(x, '#2a1c16'); blob(x, c, [[-1.02, -.45], [-1.12, -.85], [-.7, -1.25], [0, -1.35], [.65, -1.12], [.82, -.72], [1.18, -.55], [1.1, -.42], [.6, -.52], [-.3, -.48]]); line(x, shade(c, .6), .06, [[.78, -.66], [0, -.68], [-1.0, -.55]]); },
  quepis(x, c, d) { HAIR.corto(x, '#2a1c16'); blob(x, c, [[-.98, -.42], [-1.0, -.95], [-.6, -1.32], [.3, -1.34], [.72, -1.05], [.72, -.6], [-.2, -.52]]); blob(x, shade(c, .5), [[.4, -.62], [.74, -.68], [1.12, -.42], [1.0, -.36], [.65, -.48]]); line(x, d, .1, [[.74, -.72], [0, -.70], [-.98, -.6]]); x.fillStyle = '#c99a4a'; x.beginPath(); x.arc(.45, -1.0, .09, 0, TAU); x.fill(); },
  pañuelo(x, c) { blob(x, c, [[.58, -.7], [.3, -1.12], [-.3, -1.2], [-.9, -.85], [-1.05, -.2], [-.85, .3], [-1.05, .75], [-.6, .6], [-.1, .95], [.15, 1.02], [-.02, .7], [-.05, .1], [.15, -.4]]); line(x, shade(c, .62), .05, [[.3, -.8], [-.3, -.4], [-.7, .2]]); },
  gorro(x, c, d) { HAIR.corto(x, d); blob(x, c, [[-1.0, -.35], [-1.05, -.85], [-.6, -1.35], [.1, -1.42], [.62, -1.05], [.76, -.5], [-.1, -.42]]); line(x, shade(c, 1.5), .16, [[.74, -.56], [-.1, -.50], [-1.0, -.42]]); x.fillStyle = shade(c, 1.5); x.beginPath(); x.arc(-.3, -1.5, .2, 0, TAU); x.fill(); },
  ala(x, c) { HAIR.corto(x, '#2a1c16'); blob(x, c, [[-.8, -.6], [-.75, -1.2], [-.3, -1.42], [.3, -1.38], [.58, -1.1], [.6, -.65]]); blob(x, c, [[-1.4, -.36], [-1.0, -.72], [0, -.78], [.9, -.72], [1.35, -.48], [.6, -.56], [-.5, -.5]]); },
};
const BEARD = (x, c, L = 1) => { blob(x, c, [[-.12, .15], [.05, .42], [.4, .4], [.66, .36], [.80, .40], [.72, .52], [.80, .66], [.78, 1.0], [.55, 1.05 + .45 * L], [.2, 1.0 + .3 * L], [-.05, .75], [-.2, .4]]); };

export function mkHead(E, o, ppu) { const r = o.r || .078; return E.tex(r * 5, r * 6, r * 2.6, r * 3.9, x => { x.scale(r, r); x.translate(.12, -1.05);
  if (o.hair && !o.hat && o.hair === 'largo') HAIR.largo(x, o.hc); face(x, o.sk, o); if (o.beard) BEARD(x, o.bc || o.hc, o.bl); if (o.hat) HAT[o.hat](x, o.hatc, o.hatd || o.hc || '#2a1c16'); else if (o.hair) HAIR[o.hair](x, o.hc);
  if (o.glasses) { x.strokeStyle = '#d0b080'; x.lineWidth = .05; x.beginPath(); x.arc(.52, -.08, .2, 0, TAU); x.moveTo(.32, -.08); x.lineTo(-.1, -.04); x.stroke(); }
  if (o.scarf) { blob(x, o.scarf, [[-.75, .78], [-.6, 1.35], [0, 1.6], [.55, 1.45], [.72, 1.02], [.3, 1.05], [-.2, .95]]); line(x, shade(o.scarf, .6), .05, [[-.6, 1.05], [0, 1.28], [.62, 1.2]]); }
}, ppu / 1 * 1); }

const BODY = {
  robe(x, o) { const c = o.c1; blob(x, c, [[-.028, -.87], [-.095, -.81], [-.118, -.66], [-.098, -.5], [-.125, -.25], [-.15, -.035], [-.02, -.02], [.13, -.035], [.105, -.25], [.088, -.5], [.108, -.68], [.085, -.80], [.035, -.86]]);
    if (o.c2) { blob(x, o.c2, [[-.06, -.86], [-.11, -.79], [-.128, -.6], [-.135, -.35], [-.155, -.12], [-.075, -.11], [-.05, -.4], [-.01, -.62], [.05, -.78], [.05, -.85]]); }
    if (o.belt) line(x, o.belt, .018, [[-.10, -.52], [0, -.50], [.09, -.525]]); slit(x, .006, [[.02, -.46], [.03, -.28], [.045, -.08]]); slit(x, .006, [[-.03, -.40], [-.035, -.25], [-.05, -.07]]); slit(x, .005, [[.065, -.40], [.08, -.24], [.095, -.09]]); },
  manto(x, o) { const c = o.c1; blob(x, c, [[-.03, -.87], [-.10, -.81], [-.15, -.62], [-.185, -.35], [-.215, -.03], [-.05, -.015], [.15, -.03], [.14, -.3], [.13, -.6], [.095, -.80], [.035, -.86]]); slit(x, .007, [[.055, -.78], [.05, -.5], [.06, -.06]]); slit(x, .006, [[-.05, -.7], [-.09, -.4], [-.12, -.07]]); slit(x, .006, [[0, -.6], [-.02, -.35], [-.03, -.07]]); if (o.hem) line(x, o.hem, .014, [[-.21, -.05], [-.05, -.035], [.145, -.05]]); },
  falda(x, o) { blob(x, o.c1, [[-.028, -.87], [-.085, -.81], [-.088, -.68], [-.060, -.56], [-.17, -.36], [-.235, -.035], [0, -.015], [.215, -.035], [.15, -.36], [.062, -.56], [.10, -.70], [.075, -.81], [.03, -.86]]); if (o.c2) blob(x, o.c2, [[-.03, -.87], [-.10, -.81], [-.135, -.66], [-.125, -.52], [-.03, -.56], [.05, -.60], [.115, -.58], [.105, -.74], [.07, -.82], [.03, -.86]]); if (o.apron) blob(x, o.apron, [[.06, -.56], [.15, -.36], [.20, -.09], [.06, -.075], [-.01, -.3], [0, -.56]]); for (const k of [-1, -.35, .4]) slit(x, .006, [[.03 * k, -.46], [.09 * k, -.28], [.15 * k, -.08]]); },
  abrigo(x, o) { blob(x, o.c1, [[-.03, -.87], [-.105, -.82], [-.122, -.66], [-.098, -.54], [-.14, -.32], [-.15, -.24], [0, -.225], [.135, -.24], [.12, -.35], [.092, -.54], [.115, -.68], [.092, -.81], [.035, -.865]]); if (o.belt) line(x, o.belt, .022, [[-.10, -.55], [0, -.535], [.094, -.55]]); slit(x, .006, [[.05, -.50], [.055, -.38], [.065, -.26]]); slit(x, .006, [[-.06, -.48], [-.075, -.36], [-.09, -.26]]); if (o.btn) { x.fillStyle = o.btn; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(.07, -.77 + i * .06, .008, 0, TAU); x.fill(); } } },
  saco(x, o) { blob(x, o.c1, [[-.03, -.87], [-.10, -.82], [-.115, -.66], [-.10, -.50], [-.108, -.44], [0, -.43], [.10, -.44], [.092, -.52], [.108, -.68], [.088, -.81], [.035, -.865]]); if (o.c2) line(x, o.c2, .012, [[-.105, -.47], [0, -.46], [.095, -.47]]); if (o.hood) blob(x, shade(o.c1, .8), [[-.02, -.89], [-.10, -.87], [-.135, -.79], [-.07, -.77], [.02, -.83]]); slit(x, .005, [[.06, -.80], [.07, -.62], [.066, -.46]]); },
};
BODY.rodillas = (x, o) => { blob(x, o.c1, [[-.028, -.87], [-.095, -.81], [-.115, -.66], [-.10, -.52], [-.17, -.38], [-.25, -.255], [-.05, -.245], [.17, -.255], [.19, -.33], [.13, -.44], [.092, -.54], [.108, -.68], [.085, -.80], [.035, -.86]]); if (o.c2) blob(x, o.c2, [[-.06, -.86], [-.11, -.79], [-.13, -.6], [-.17, -.42], [-.255, -.27], [-.12, -.265], [-.06, -.45], [-.01, -.62], [.05, -.78]]); slit(x, .006, [[.02, -.48], [.07, -.38], [.10, -.28]]); slit(x, .006, [[-.04, -.46], [-.05, -.36], [-.07, -.27]]); };
BODY.montada = (x, o) => { blob(x, o.c1, [[-.028, -.87], [-.095, -.81], [-.115, -.66], [-.115, -.50], [-.12, -.40], [-.02, -.36], [.05, -.30], [.06, -.10], [.15, -.085], [.205, -.12], [.20, -.36], [.17, -.46], [.09, -.53], [.108, -.68], [.085, -.80], [.035, -.86]]); if (o.c2) blob(x, o.c2, [[-.06, -.86], [-.11, -.79], [-.13, -.6], [-.135, -.42], [-.05, -.40], [-.03, -.55], [0, -.66], [.05, -.78]]); slit(x, .006, [[.04, -.44], [.12, -.36], [.13, -.15]]); };
const SHAWL = (x, c) => { blob(x, c, [[-.03, -.89], [-.10, -.84], [-.145, -.66], [-.15, -.52], [-.05, -.565], [.06, -.60], [.125, -.62], [.11, -.76], [.075, -.84], [.03, -.875]]); for (let i = 0; i < 9; i++) line(x, c, .006, [[-.145 + i * .031, -.545 - i * .009], [-.147 + i * .031, -.515 - i * .009]]); slit(x, .005, [[-.06, -.82], [-.09, -.68], [-.07, -.59]]); slit(x, .005, [[.02, -.82], [.03, -.7], [.04, -.62]]); };

// limbo: cápsula ahusada de (0,0) a (0,L)
const cap = (x, c, L, a, b) => { x.fillStyle = c; x.beginPath(); x.arc(0, 0, a, Math.PI, 0); x.lineTo(b, L); x.arc(0, L, b, 0, Math.PI); x.closePath(); x.fill(); };
export const UA = .165, FA = .150, TH = .235, SHN = .225;
export function mkRig(E, o, size = 4) { // size = altura prevista en unidades (fija la resolución)
  const ppu = 150 * size, R = { o, ppu }; const sl = o.sleeve || o.c1, sd = o.sleeveB || shade(sl, .62), wide = o.wide || 0;
  R.body = E.tex(.56, 1.0, .28, .95, x => { BODY[o.body](x, o); if (o.shawl) SHAWL(x, o.shawl); if (o.sash) line(x, o.sash, .03, [[-.09, -.80], [0, -.68], [.10, -.55]]); }, ppu);
  R.head = mkHead(E, o, ppu); const up = (c, k) => E.tex(.12, UA + .1, .06, .05, x => cap(x, c, UA, .042 * k, .032 * k), ppu);
  const fo = (c, sk) => E.tex(.16, FA + .16, .08, .05, x => { x.fillStyle = sk; x.beginPath(); x.ellipse(0, FA + .02, .017, .032, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(.014, FA + .016, .007, .021, -.5, 0, TAU); x.fill(); if (wide) blob(x, c, [[-.032, 0], [-.04 - wide, FA * .9], [0, FA * .97], [.03 + wide * .2, FA * .9], [.032, 0], [0, -.03]]); else cap(x, c, FA - .012, .033, .023); if (o.cuff) line(x, o.cuff, .012, [[-.022, FA - .012], [.022, FA - .012]]); }, ppu);
  const k = o.kid ? .85 : 1; R.ua = up(sl, k); R.ub = up(sd, k); R.fa = fo(sl, o.sk); R.fb = fo(sd, shade(o.sk, .75));
  const leg = o.leg || '#1d1a22'; R.legs = ['abrigo', 'saco'].includes(o.body); const boot = o.boot || '#120e12';
  if (R.legs) { const th = c => E.tex(.16, TH + .12, .08, .06, x => cap(x, c, TH, .058, .042), ppu), sh = c => E.tex(.24, SHN + .12, .08, .05, x => { cap(x, c, SHN - .01, .041, .03); blob(x, boot, [[-.034, SHN - .07], [-.036, SHN + .02], [.03, SHN + .024], [.1, SHN + .024], [.095, SHN - .004], [.04, SHN - .02], [.034, SHN - .07]]); }, ppu); R.ta = th(leg); R.tb = th(shade(leg, .7)); R.sa = sh(leg); R.sb = sh(shade(leg, .7)); }
  else if (!['rodillas', 'montada'].includes(o.body)) R.foot = E.tex(.16, .08, .05, .06, x => blob(x, boot, [[-.03, -.045], [-.034, 0], [.03, .004], [.09, .004], [.085, -.02], [.03, -.045]]), ppu);
  return R;
}
const ang = (dx, dy) => Math.atan2(-dx, dy);
// pose: {walk: fase, amp, lean, head, sink, f:[x,y] mano delantera, b:[x,y] mano trasera, bend}; devuelve posiciones de las manos en el mundo
export function drawRig(E, R, x, y, z, s, d = 1, p = {}) {
  const ph = p.walk ?? 0, amp = p.amp ?? 0, lean = (p.lean || 0) * d, bob = Math.abs(Math.sin(ph)) * .012 * amp - (p.sink || 0), o0 = { a: p.a ?? 1, tr: p.tr ?? .10, rimW: p.rimW ?? .02, tint: p.tint, amb: p.amb };
  const ty = y - bob * s, c = Math.cos(lean), n = Math.sin(lean); const W = (lx, ly) => { const X = lx * d * s, Y = ly * s; return [x + c * X - n * Y, ty + n * X + c * Y]; };
  const L = (a, b) => { const q = W(a, b); return q; };
  const put = (t, lx, ly, rot, dz, sh = .5) => { const q = W(lx, ly); E.sheet(t, q[0], q[1], z + dz, { ...o0, sx: d * s, sy: s, rot, shadow: sh * (p.sh ?? 1), shD: .55 }); };
  if (R.legs) { const leg = (f, T, S, dz) => { const a = Math.sin(f) * .42 * amp, kn = Math.max(0, Math.sin(f - 1.9)) * .75 * amp; const h = W(.0, -.475), A = -a * d + lean; E.sheet(T, h[0], h[1], z + dz, { ...o0, sx: d * s, sy: s, rot: A, shadow: 0 }); const k = [h[0] - Math.sin(A) * TH * s, h[1] + Math.cos(A) * TH * s]; E.sheet(S, k[0], k[1], z + dz + .001, { ...o0, sx: d * s, sy: s, rot: A + kn * d, shadow: 0 }); }; leg(ph + Math.PI, R.tb, R.sb, -.03); leg(ph, R.ta, R.sa, -.015); }
  else if (R.foot) for (const [f, dz] of [[ph + Math.PI, -.03], [ph, -.02]]) put(R.foot, -.01 + Math.sin(f) * .085 * amp + (dz < -.025 ? -.035 : .03), -Math.max(0, Math.cos(f)) * .022 * amp + bob, 0, dz, 0);
  put(R.body, 0, 0, lean + Math.sin(ph) * .012 * amp * d, 0, 1);
  put(R.head, -.004, -.852, lean + (p.head || 0) * d, .012, .5);
  const arm = (tgt, U, Fo, dz, sx) => { const S = W(sx, -.795), T = tgt ? W(tgt[0], tgt[1]) : W(sx + .02 + Math.sin(ph + (dz > 0 ? Math.PI : 0)) * .07 * amp, -.49); let dx = T[0] - S[0], dy = T[1] - S[1], D = Math.hypot(dx, dy) / s, m = UA + FA; if (D > m * .998) { dx *= m * .998 / D; dy *= m * .998 / D; D = m * .998; } D = Math.max(D, .05);
    const a0 = Math.acos(Math.max(-1, Math.min(1, (UA * UA + D * D - FA * FA) / (2 * UA * D)))), base = ang(dx, dy), A = base + a0 * d * (p.bend ?? 1); const K = [S[0] - Math.sin(A) * UA * s, S[1] + Math.cos(A) * UA * s], H = [S[0] + dx, S[1] + dy], B = ang(H[0] - K[0], H[1] - K[1]);
    E.sheet(Fo, K[0], K[1], z + dz + .002, { ...o0, sx: d * s, sy: s, rot: B, shadow: .4 * (p.sh ?? 1), shD: .4 }); E.sheet(U, S[0], S[1], z + dz + .003, { ...o0, sx: d * s, sy: s, rot: A, shadow: 0 }); return [H[0] - Math.sin(B) * .02 * s, H[1] + Math.cos(B) * .02 * s]; };
  const hb = p.b === null ? null : arm(p.b, R.ub, R.fb, -.012, .02), hf = p.f === null ? null : arm(p.f, R.ua, R.fa, .024, -.015);
  return { f: hf, b: hb, head: W(0, -.95) };
}
const SK = '#c08a62', SK2 = '#a8714c', SK3 = '#7d4f36', SK4 = '#d9a47c';
export const RED = '#b3272b';
export const CAST = {
  posadero: { body: 'robe', c1: '#3a3038', c2: '#2c242c', belt: '#5a4028', sk: SK3, hat: 'kufiya', hatc: '#4a3c36', hatd: '#241a18', beard: 1, bc: '#1a1212', brow: 1, wide: .02 },
  jose: { body: 'robe', c1: '#5a4a52', c2: '#3c3442', belt: '#8a6a44', sk: SK2, hat: 'kufiya', hatc: '#75614f', hatd: '#3a2a26', beard: 1, bc: '#2c1c18', wide: .03 },
  maria: { body: 'robe', c1: '#6b6f92', c2: '#3f4874', sk: SK, hat: 'velo', hatc: '#4a5587', wide: .03, sleeve: '#5a6190', smile: 1 },
  mariaR: { body: 'rodillas', c1: '#6b6f92', c2: '#3f4874', sk: SK, hat: 'velo', hatc: '#4a5587', wide: .03, sleeve: '#5a6190', smile: 1 },
  mariaM: { body: 'montada', c1: '#6b6f92', c2: '#3f4874', sk: SK, hat: 'velo', hatc: '#4a5587', wide: .02, sleeve: '#5a6190' },
  pastor: { body: 'robe', c1: '#6e5238', c2: '#4a3626', belt: '#2b2018', sk: SK3, hat: 'kufiya', hatc: '#8c7350', hatd: RED, beard: 1, bc: '#1c1212', bl: .4, wide: .03 },
  medieval: { body: 'manto', c1: '#3c4a44', sk: SK, hat: 'capucha', hatc: '#33403b', hem: RED, smile: 1 },
  ilustrado: { body: 'abrigo', c1: '#4a3a52', belt: null, btn: '#c99a4a', sk: SK4, hat: 'tricornio', hatc: '#2a2230', hatd: '#cfc6b6', cuff: RED, leg: '#8f8474', scarf: '#d8cdb8' },
  victoriana: { body: 'falda', c1: '#54403c', c2: '#3a2c30', sk: SK4, hat: 'bonete', hatc: '#6a4e44', hatd: '#3a2018', smile: 1 },
  panadera: { body: 'falda', c1: '#4f4250', apron: '#a89a88', sk: SK, hat: 'pañuelo', hatc: RED, sleeve: '#7a6a62', smile: 1 },
  viajero: { body: 'manto', c1: '#3b3540', sk: SK2, hat: 'ala', hatc: '#2c262e', beard: 1, bc: '#5a4a40', bl: .3, brow: 1 },
  nino: { body: 'manto', c1: '#4c5560', sk: SK4, hat: 'gorro', hatc: RED, hc: '#3a2418', r: .105, kid: 1, open: 1, smile: 1 },
  cantorA: { body: 'abrigo', c1: '#2f2a38', btn: '#c99a4a', sk: SK4, hat: 'chistera', hatc: '#221d28', scarf: RED, open: 1 },
  cantorB: { body: 'falda', c1: '#4a4660', c2: '#35304a', sk: SK, hat: 'bonete', hatc: '#5a5276', hatd: '#2a1c18' },
  cantorC: { body: 'abrigo', c1: '#5a4638', btn: '#c99a4a', sk: SK3, hat: 'gorra', hatc: '#40332c', scarf: '#8a7a62' },
  nina: { body: 'falda', c1: '#7a4a44', c2: RED, sk: SK2, hair: 'largo', hc: '#2a1814', r: .105, kid: 1, open: 1 },
  soldadoA: { body: 'abrigo', c1: '#5c5a42', belt: '#33281c', btn: '#b08a48', sk: SK4, hat: 'gorra', hatc: '#5a573e', leg: '#4a4836', scarf: RED, brow: 1 },
  soldadoB: { body: 'abrigo', c1: '#4e5862', belt: '#221c1a', btn: '#a8a8a0', sk: SK, hat: 'quepis', hatc: '#4c5660', hatd: '#8a3030', leg: '#3e464e', scarf: '#77808a', brow: 1 },
  abuela: { body: 'falda', c1: '#5b5468', sk: SK4, hair: 'mono', hc: '#c9c3c0', shawl: RED, sleeve: '#6d6580', glasses: 1, brow: 1, smile: 1 },
  joven: { body: 'saco', c1: '#3f5a66', c2: '#2c424c', hood: 1, sk: SK2, hair: 'rizos', hc: '#1e1414', leg: '#2a2e3c' },
  enfermera: { body: 'saco', c1: '#5f8a86', c2: '#3e605e', sk: SK3, hair: 'cola', hc: '#1a1010', leg: '#4d7370', boot: '#c8c0b4' },
  padre: { body: 'saco', c1: '#6a5444', c2: '#4a3a30', sk: SK, hair: 'corto', hc: '#2a1c18', beard: 1, bc: '#2a1c18', bl: .1, leg: '#2c2a34' },
  hija: { body: 'falda', c1: '#8a6a4a', c2: '#c09048', sk: SK, hair: 'cola', hc: '#33201a', r: .105, kid: 1, open: 1, smile: 1 },
  viejo: { body: 'saco', c1: '#4a4a56', c2: '#33333c', sk: SK4, hair: 'calvo', hc: '#c4beb8', leg: '#33303a', glasses: 1, brow: 1, scarf: '#6a7080' },
};
