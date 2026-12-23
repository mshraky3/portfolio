// The 0s and 1s used across the site.
let tiles = {};

// A small repeating texture of digits, as a CSS url().
export function digitTile(color = "#f2f2f5", { size = 240, cell = 12, min = 0.15, max = 0.9 } = {}) {
  const key = `${color}${size}${cell}${min}${max}`;
  if (tiles[key]) return tiles[key];
  const dpr = 2;
  const c = document.createElement("canvas");
  c.width = c.height = size * dpr;
  const x = c.getContext("2d");
  x.scale(dpr, dpr);
  x.font = `500 ${cell * 1.25}px "IBM Plex Mono", monospace`;
  x.textBaseline = "top";
  x.fillStyle = color;
  const cw = cell * 0.8;
  for (let j = 0; j * cell < size; j++)
    for (let i = 0; i * cw < size; i++) {
      x.globalAlpha = min + Math.random() ** 2 * (max - min);
      x.fillText(Math.random() < 0.5 ? "0" : "1", i * cw, j * cell);
    }
  tiles[key] = `url(${c.toDataURL()})`;
  return tiles[key];
}

// Text as the bits that really travel: UTF-8, eight per byte.
export const toBits = (text) => [...new TextEncoder().encode(text)].map((b) => b.toString(2).padStart(8, "0"));
