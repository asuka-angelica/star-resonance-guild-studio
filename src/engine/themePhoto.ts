import { THEME_FILTERS } from '../constants/themeFilters';
import { PhotoFilterPreset } from '../types/editor';

export interface AdvancedPhotoGrade {
  splitHighlightColor?: string;
  splitShadowColor?: string;
  splitStrength?: number;
  selectiveColor?: string;
  selectiveTolerance?: number;
}

// 色域・スプリットトーン・パートカラー処理は原画像に対してキャッシュし、移動・拡大時の再計算を避ける
const cache = new WeakMap<
  HTMLImageElement,
  {
    key: string;
    canvas: HTMLCanvasElement;
  }
>();

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHueSat(r: number, g: number, b: number): [number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  const sat = max === 0 ? 0 : d / max;
  if (d < 0.0001) return [0, 0];
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
  else if (max === gn) h = ((bn - rn) / d + 2) * 60;
  else h = ((rn - gn) / d + 4) * 60;
  return [h, sat];
}

export function getThemePhoto(
  img: HTMLImageElement,
  preset: PhotoFilterPreset,
  k: number,
  grade?: AdvancedPhotoGrade
) {
  const hasPresetPx = k > 0.01 && ['crimson', 'botanical', 'rgb-split'].includes(preset);
  const splitK = Math.max(0, Math.min(1, (grade?.splitStrength ?? 0) / 100));
  const hasSplit = splitK > 0.01 && Boolean(grade?.splitHighlightColor || grade?.splitShadowColor);
  const hasSelective = Boolean(grade?.selectiveColor && grade.selectiveColor.startsWith('#'));

  if (!hasPresetPx && !hasSplit && !hasSelective) return img;

  const key = [
    img.src.slice(0, 64),
    img.src.length,
    hasPresetPx ? `${preset}:${k.toFixed(2)}` : 'np',
    hasSplit
      ? `${grade?.splitHighlightColor ?? ''}:${grade?.splitShadowColor ?? ''}:${splitK.toFixed(2)}`
      : 'ns',
    hasSelective ? `${grade?.selectiveColor}:${grade?.selectiveTolerance ?? 42}` : 'nsel',
  ].join('|');

  const prev = cache.get(img);
  if (prev?.key === key) {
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
  const [hiR, hiG, hiB] = hasSplit
    ? parseHexRgb(grade?.splitHighlightColor || '#fb923c')
    : [0, 0, 0];
  const [shR, shG, shB] = hasSplit
    ? parseHexRgb(grade?.splitShadowColor || '#0ea5e9')
    : [0, 0, 0];

  let targetHue = 0;
  let tolDeg = 42;
  if (hasSelective && grade?.selectiveColor) {
    const [tr, tg, tb] = parseHexRgb(grade.selectiveColor);
    [targetHue] = rgbToHueSat(tr, tg, tb);
    tolDeg = Math.max(14, Math.min(85, grade.selectiveTolerance ?? 42));
  }

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    if (hasPresetPx) {
      if (preset === 'rgb-split') {
        if ((i % (canvas.width * 4)) + shift < canvas.width * 4) {
          r = r + (data[i + shift] - r) * k;
        }
      } else {
        const grey = 0.299 * r + 0.587 * g + 0.114 * b;
        const strength =
          preset === 'crimson'
            ? -0.94 * (1 - Math.min(1, Math.max(0, r - Math.max(g, b)) / 60))
            : 0.55 * Math.min(1, Math.max(0, g - b) / 50);
        r += (r - grey) * strength * k;
        g += (g - grey) * strength * k;
        b += (b - grey) * strength * k;
      }
    }

    // パートカラー（部分色彩）：指定色相付近だけ鮮やかに残し、他をクールなモノクロへ
    if (hasSelective) {
      const [h, sat] = rgbToHueSat(r, g, b);
      let diff = Math.abs(h - targetHue);
      if (diff > 180) diff = 360 - diff;
      const hueKeep =
        diff <= tolDeg * 0.55
          ? 1
          : diff >= tolDeg * 1.15
            ? 0
            : 1 - (diff - tolDeg * 0.55) / (tolDeg * 0.6);
      const satGate = sat < 0.12 ? 0 : Math.min(1, (sat - 0.12) / 0.18);
      const keep = hueKeep * satGate;
      if (keep < 0.99) {
        const grey = 0.299 * r + 0.587 * g + 0.114 * b;
        r = grey + (r - grey) * keep;
        g = grey + (g - grey) * keep;
        b = grey + (b - grey) * keep;
      }
    }

    // スプリットトーン（明暗独立2色グレーディング）
    if (hasSplit) {
      const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const hiW = Math.max(0, (luma - 0.35) / 0.65) * splitK * 0.36;
      const shW = Math.max(0, (0.65 - luma) / 0.65) * splitK * 0.38;
      r = r * (1 - hiW - shW) + hiR * hiW + shR * shW;
      g = g * (1 - hiW - shW) + hiG * hiW + shG * shW;
      b = b * (1 - hiW - shW) + hiB * hiW + shB * shW;
    }

    data[i] = Math.max(0, Math.min(255, r));
    data[i + 1] = Math.max(0, Math.min(255, g));
    data[i + 2] = Math.max(0, Math.min(255, b));
  }

  ctx.putImageData(pixels, 0, 0);
  cache.set(img, { key, canvas });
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
