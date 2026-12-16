/**
 * Le filet de la cabane (fiche 0039) : ce que rapporte un lancer, à côté de ce qu'il rapporterait le lac plein. Les
 * mailles vides sont les poissons qui manquent. Dessiné en pixels par le code, comme le reste du village.
 */
const SLOT = 12;
const HEIGHT = 10;
const MESH = '#8a6436';
const FISH = '#b8c4cc';
const FISH_DARK = '#6f7f8a';
const FISH_SHAPE = ['  ddd    d', ' dllld  dd', 'dlelllddld', ' dllld  dd', '  ddd    d'];

/** Dessine `full` mailles, dont `caught` portent un poisson (arrondis au plus proche). */
export function drawNet(canvas: HTMLCanvasElement, caught: number, full: number): void {
  const slots = Math.max(1, Math.round(full));
  const filled = Math.min(slots, Math.round(caught));
  canvas.width = slots * SLOT + 1;
  canvas.height = HEIGHT + 1;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = MESH;
  // Les mailles : un quadrillage en losanges, une maille par poisson du lac plein.
  for (let x = 0; x <= slots * SLOT; x++)
    for (let y = 0; y <= HEIGHT; y++) {
      const u = (x + y) % 6;
      const v = (x - y + 60) % 6;
      if (u === 0 || v === 0) ctx.fillRect(x, y, 1, 1);
    }
  ctx.fillRect(0, 0, slots * SLOT + 1, 1);
  // Un poisson de profil : le corps clair, le contour, l'œil, la queue ouverte.
  const colors: Record<string, string> = { d: FISH_DARK, l: FISH, e: '#2b2420' };
  for (let i = 0; i < filled; i++) {
    const x0 = i * SLOT + 1;
    FISH_SHAPE.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const c = colors[row[x]!];
        if (!c) continue;
        ctx.fillStyle = c;
        ctx.fillRect(x0 + x, 2 + y, 1, 1);
      }
    });
  }
}
