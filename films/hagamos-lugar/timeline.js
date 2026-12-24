// Única fuente de tiempos: imagen, música, foley y subtítulos leen de aquí.
export const BAR = 3.4, B = n => n * BAR, DUR = 34 * BAR; // 6/8 lento
export const SC = [ // escena, desde, hasta, transición de entrada
  { id: 'belen', a: 0, b: 12.7 }, { id: 'establo', a: 12.7, b: B(6), tr: ['mix', .8] }, { id: 'viaje', a: B(6), b: B(9), tr: ['hoja', 1.3] },
  { id: 'pan', a: B(9), b: B(11), tr: ['hoja', 1.3] }, { id: 'coro', a: B(11), b: B(13), tr: ['mix', 1.0] }, { id: 'tregua', a: B(13), b: B(17), tr: ['mix', 1.4] },
  { id: 'ciudad', a: B(17), b: B(19), tr: ['mix', 1.6] }, { id: 'mesa', a: B(19), b: DUR, tr: ['mix', 1.0] }];
export const DOORS = [6.8, 8.5, 10.2], LUZ = B(4), LAMP = 19.0;
export const RELEVO = [23.4, 26.0, 28.6];
export const PARTE = 33.4, DA = [34.4, 35.5], CAMP = [B(12), B(12.5)], APRETON = B(16);
export const PIE = 69.2, VELA = 70.6, PUERTA = B(22) - .5, MUROS = [B(22) + .3, B(22) + .8, B(22) + 1.5], UNE = B(23), FIN = B(30);
export const GRUPOS = [8.9, 16.2, 23, 30.2, 37]; // x de cada siglo en la mesa
export const SILLA = 42.6, TITULO = 106.4;
export const VO = [['v01', 3.5], ['v02', 7.4], ['v03', 10.65], ['v04', 16.9], ['v05', 22.0], ['v06', 31.9], ['v07', 38.5], ['v08', 45.0], ['v09', 58.9], ['v10', 65.7], ['v11', 71.0], ['v12', 76.2], ['v13', 82.4], ['v14', 86.2], ['v15', 89.6], ['v16', 95.0], ['v17', 101.2], ['v18', 104.2]];
