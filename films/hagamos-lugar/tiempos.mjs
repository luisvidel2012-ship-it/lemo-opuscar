import * as T from './timeline.js'; import fs from 'fs';
const o = Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v !== 'function')); o.SILLA_T = 104.2; fs.writeFileSync(new URL('./tiempos.json', import.meta.url), JSON.stringify(o));
