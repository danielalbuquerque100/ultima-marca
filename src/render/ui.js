// Ícones de interface em pixel art (desenhados por código, viram data URLs uma única vez).
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const R = (x, c, X, Y, W, H) => { x.fillStyle = c; x.fillRect(X, Y, W, H); };

const DESENHOS = {
  madeira(x) {
    R(x, '#3b2514', 1, 4, 14, 9); R(x, '#8a5a2b', 2, 5, 12, 7); R(x, '#b17a40', 2, 5, 12, 2); R(x, '#6a4220', 2, 10, 12, 2);
    R(x, '#d9b57a', 2, 5, 4, 7); R(x, '#a07a44', 3, 7, 2, 3); R(x, '#d9b57a', 7, 7, 1, 1); R(x, '#5a3a1c', 9, 8, 4, 1);
  },
  pedra(x) {
    R(x, '#23232b', 2, 5, 12, 9); R(x, '#8a8a98', 3, 6, 10, 7); R(x, '#b8b8c6', 3, 6, 6, 2); R(x, '#6a6a78', 8, 10, 5, 3);
    R(x, '#8a8a98', 5, 4, 6, 2); R(x, '#23232b', 5, 3, 6, 1); R(x, '#b8b8c6', 5, 4, 3, 1); R(x, '#55555f', 6, 9, 1, 3);
  },
  comida(x) {
    R(x, '#7a5a1a', 7, 6, 2, 9); const g = '#e2b73a'; const l = '#fff0a0';
    for (const [a, b] of [[4, 2], [4, 5], [4, 8], [10, 2], [10, 5], [10, 8], [7, 1]]) { R(x, '#8a6a1a', a - 1 + (a < 7 ? 1 : 0), b - 1, 3, 4); R(x, g, a, b, 2, 3); R(x, l, a, b, 1, 1); }
  },
  ferro(x) {
    R(x, '#23262e', 1, 7, 14, 7); R(x, '#6c7a8c', 2, 8, 12, 5); R(x, '#a9b8c9', 4, 5, 9, 3); R(x, '#23262e', 3, 4, 11, 1); R(x, '#d2dde8', 5, 5, 4, 1); R(x, '#4a5666', 2, 11, 12, 2);
  },
  ouro(x) {
    R(x, '#5a3d00', 4, 2, 8, 12); R(x, '#5a3d00', 2, 4, 12, 8); R(x, '#f1c232', 4, 3, 8, 10); R(x, '#f1c232', 3, 4, 10, 8);
    R(x, '#fff0a0', 4, 4, 3, 2); R(x, '#c4901a', 5, 10, 6, 2); R(x, '#a9760f', 7, 6, 2, 5); R(x, '#fff0a0', 7, 5, 2, 1);
  },
  essencia(x) {
    R(x, '#2a1850', 7, 1, 2, 14); R(x, '#2a1850', 4, 4, 8, 8); R(x, '#2a1850', 5, 3, 6, 10);
    R(x, '#b98cff', 7, 2, 2, 12); R(x, '#b98cff', 5, 5, 6, 6); R(x, '#8a5ae0', 6, 4, 4, 8); R(x, '#f0e2ff', 7, 4, 1, 3); R(x, '#f0e2ff', 6, 6, 1, 2);
  },
  carga(x) {
    R(x, '#2a1a0e', 3, 3, 10, 12); R(x, '#8a5a2b', 4, 4, 8, 10); R(x, '#b17a40', 4, 4, 8, 3); R(x, '#5a3a1c', 5, 9, 6, 4); R(x, '#d9b34a', 7, 10, 2, 2); R(x, '#2a1a0e', 5, 1, 6, 3); R(x, '#6a4220', 6, 2, 4, 2);
  },
  corrupcao(x) {
    R(x, '#1d1428', 3, 2, 10, 9); R(x, '#d8cfe6', 4, 3, 8, 7); R(x, '#1d1428', 5, 6, 2, 2); R(x, '#1d1428', 9, 6, 2, 2);
    R(x, '#8a5ae0', 5, 6, 2, 2); R(x, '#8a5ae0', 9, 6, 2, 2); R(x, '#1d1428', 7, 9, 2, 1); R(x, '#1d1428', 4, 11, 8, 3); R(x, '#d8cfe6', 5, 11, 1, 2); R(x, '#d8cfe6', 7, 11, 1, 2); R(x, '#d8cfe6', 9, 11, 1, 2);
  },
  espada(x) {
    R(x, '#23262e', 9, 1, 5, 5); R(x, '#d2dde8', 10, 2, 3, 3); R(x, '#23262e', 6, 4, 6, 6); R(x, '#a9b8c9', 7, 5, 4, 4);
    R(x, '#23262e', 3, 8, 8, 3); R(x, '#d9b34a', 4, 9, 6, 1); R(x, '#23262e', 2, 10, 4, 5); R(x, '#8a5a2b', 3, 11, 2, 3);
  },
  escudo(x) {
    R(x, '#23262e', 2, 2, 12, 11); R(x, '#23262e', 4, 13, 8, 2); R(x, '#8a2a2a', 3, 3, 10, 9); R(x, '#8a2a2a', 5, 12, 6, 2); R(x, '#d9b34a', 7, 3, 2, 11); R(x, '#d9b34a', 3, 7, 10, 2);
  },
};

const cache = {};
export function icone(nome) {
  if (cache[nome]) return cache[nome];
  const c = cv(16, 16); const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  if (DESENHOS[nome]) DESENHOS[nome](x);
  return (cache[nome] = c.toDataURL());
}
export const imgIcone = (nome, cls = 'ic') => `<img class="${cls}" src="${icone(nome)}" alt="${nome}">`;
