import { Engine } from './engine.js'; import * as T from './timeline.js'; import { clamp, seg, ss, eio, lerp, mulberry } from '/core/lib.js';
import * as S1 from './scenes1.js'; import * as S2 from './scenes2.js';
const S = { ...S1, ...S2 }; await document.fonts.load('600 40px CG'); await document.fonts.load('700 40px CG');
const E = new Engine(document.getElementById('gl')), ui = document.getElementById('ui').getContext('2d'); E.g.getError();
const built = {}; let cues = []; try { cues = await (await fetch('cues.json')).json(); } catch { }
const get = id => { if (!built[id]) { for (const k of Object.keys(built)) { const i = T.SC.findIndex(s => s.id === k), j = T.SC.findIndex(s => s.id === id); if (Math.abs(i - j) > 1) { E.free(built[k]); delete built[k]; } } built[id] = S[id].build(E); } return built[id]; };
// telón de papel que cruza el primer plano en los cambios de escena
const telon = E.tex(34, 15, 17, 7.5, x => { const r = mulberry(5); x.fillStyle = '#1d2140'; x.beginPath(); x.moveTo(-9.6, -7.5); for (let y = -7.5; y <= 7.5; y += .5) x.lineTo(-9.6 + .7 * Math.sin(y * .5) + r() * .35, y); for (let y = 7.5; y >= -7.5; y -= .5) x.lineTo(9.6 + .7 * Math.sin(y * .45 + 1) + r() * .35, y); x.fill(); }, 40);
const G = { belen: { expo: 1.12 }, establo: { expo: 1.05 }, tregua: { expo: 1.12, gain: [.97, 1, 1.02] }, ciudad: { expo: 1.02, gain: [.94, 1, 1.08] } };
window.DUR = T.DUR;
window.render = t => {
  let i = T.SC.findIndex(s => t < s.b); if (i < 0) i = T.SC.length - 1; let a = T.SC[i], b = null, mix = 0, tel = null; const nx = T.SC[i + 1];
  const half = s => s.tr[1] / 2; if (nx && t > nx.a - half(nx)) { if (nx.tr[0] === 'mix') { b = nx; mix = ss(seg(t, nx.a - half(nx), nx.a + half(nx))); } else tel = seg(t, nx.a - half(nx), nx.a + half(nx)); }
  else if (a.tr && t < a.a + half(a)) { if (a.tr[0] === 'mix') { b = a; a = T.SC[i - 1]; mix = ss(seg(t, b.a - half(b), b.a + half(b))); } else tel = seg(t, a.a - half(a), a.a + half(a)); }
  const one = (s, rt) => { const P = get(s.id); S[s.id].draw(E, P, t); E.cam.x += .012 * Math.sin(t * .9) + .006 * Math.sin(t * 2.3); E.cam.y += .010 * Math.sin(t * .7 + 1); if (tel !== null) { const c = E.cam; E.sheet(telon, c.x + lerp(18.6, -18.6, tel) * (c.z - 5) / 15, c.y, 5, { tr: .02, amb: .8, shadow: 0, s: (c.z - 5) / 15 * 1.05, blur: 6 }); } E.flush(rt, t); };
  one(a, E.A); if (b) one(b, E.B); const ga = G[a.id] || {}, gb = b ? G[b.id] || {} : ga, m = (k, d) => { const p = ga[k] ?? d, q = gb[k] ?? d; return Array.isArray(p) ? p.map((v, j) => lerp(v, q[j], mix)) : lerp(p, q, mix); };
  const fin = 1 - ss(seg(t, T.DUR - 1.6, T.DUR - .15)); E.post({ mix, expo: m('expo', 1.08) * fin * (S[a.id].expo ? S[a.id].expo(t) : 1), gain: m('gain', [1.04, 1, .92]), vig: .5, bloom: 1.0, seed: Math.round(t * 30) });
  ui.clearRect(0, 0, 1920, 1080); for (const c of cues) { const k = Math.min(seg(t, c.t0, c.t0 + .28), 1 - seg(t, c.t1 - .28, c.t1)); if (k <= 0) continue; ui.save(); ui.globalAlpha = k; ui.font = '600 45px CG'; ui.textAlign = 'center'; const g = ui.createLinearGradient(0, 930, 0, 1080); g.addColorStop(0, 'rgba(5,6,14,0)'); g.addColorStop(.6, 'rgba(5,6,14,.5)'); g.addColorStop(1, 'rgba(5,6,14,.5)'); ui.fillStyle = g; ui.fillRect(0, 930, 1920, 150); ui.shadowColor = 'rgba(0,0,0,.85)'; ui.shadowBlur = 12; ui.shadowOffsetY = 2; ui.fillStyle = '#f7ead2'; ui.fillText(c.text, 960, 1016); ui.restore(); }
};
window.TEXTS = t => t > T.TITULO + .9 && t < T.DUR - .5 ? [{ id: 'tit', text: 'Hagamos lugar · Feliz Navidad', x0: 500, y0: 100, x1: 1400, y1: 400 }] : [];
window.E = E; window.READY = true;
