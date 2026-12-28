import { THEME_FILTERS } from '../constants/themeFilters';
import { PhotoFilterPreset } from '../types/editor';

// 色域処理は原画像に対して一度だけ行い、移動・拡大時の再計算を避ける
const cache = new WeakMap<HTMLImageElement, {
  src: string;
  preset: PhotoFilterPreset;
  intensity: number;
  canvas: HTMLCanvasElement;
}>();

export function getThemePhoto(img: HTMLImageElement, preset: PhotoFilterPreset, k: number) {
  if (k <= 0.01 || !['crimson', 'botanical', 'rgb-split'].includes(preset)) return img;
  const prev = cache.get(img);
  if (prev?.src === img.src && prev.preset === preset && prev.intensity === k) {
    return prev.canvas;
  }

  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return img;
  ctx.drawImage(img, 0, 0);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = pixels.data;
  const shift = Math.max(1, Math.round(canvas.width * 0.006)) * 4;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    if (preset === 'rgb-split') {
      if (i % (canvas.width * 4) + shift < canvas.width * 4) {
        data[i] += (data[i + shift] - r) * k;
      }
    } else {
      const grey = 0.299 * r + 0.587 * g + 0.114 * b;
      const strength = preset === 'crimson'
        ? -0.94 * (1 - Math.min(1, Math.max(0, r - Math.max(g, b)) / 60))
        : 0.55 * Math.min(1, Math.max(0, g - b) / 50);
      data[i] += (r - grey) * strength * k;
      data[i + 1] += (g - grey) * strength * k;
      data[i + 2] += (b - grey) * strength * k;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  cache.set(img, { src: img.src, preset, intensity: k, canvas });
  return canvas;
}

export function drawThemeTint(
  ctx: CanvasRenderingContext2D,
  preset: PhotoFilterPreset,
  k: number,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const spec = THEME_FILTERS[preset];
  if (!spec || k <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= k * 0.28;
  ctx.globalCompositeOperation = 'soft-light';
  const tint = ctx.createLinearGradient(x, y + h, x + w, y);
  tint.addColorStop(0, spec.shadows);
  tint.addColorStop(1, spec.lights);
  ctx.fillStyle = tint;
  ctx.fillRect(x, y, w, h);
  if (preset === 'crt') {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = '#08151c';
    for (let i = 0; i < h; i += 5) ctx.fillRect(x, y + i, w, 2);
  }
  ctx.restore();
}
