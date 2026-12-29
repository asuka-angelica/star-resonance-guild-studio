export const defaults = {
  exposure: 0, contrast: 0, saturation: 0, temperature: 0, shadows: 0,
  red: 0, green: 0, blue: 0, bloom: 0, threshold: 72, spread: 35,
  grain: 0, blur: 0, rim: 0, rimColor: '#ffe4b8',
};

export type Settings = typeof defaults;
export type Point = { x: number; y: number };
export type Tool = 'protect' | 'erase' | 'light' | 'eye' | 'bright' | 'dark' | 'pen';
export interface Stroke {
  tool: Tool;
  points: Point[];
  color: string;
  size: number;
  opacity: number;
  star: boolean;
}
export interface Edit {
  settings: Settings;
  strokes: Stroke[];
  logo?: { image: HTMLImageElement; width: number; opacity: number; left: boolean };
}

function surface(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('画像を描画できません。小さい画像でお試しください。');
  return ctx;
}

// グローバル補正。粒子は固定シードから生成し、再描画のたびにちらつかないようにする。
function adjust(ctx: CanvasRenderingContext2D, s: Settings, glow: boolean) {
  const { width, height } = ctx.canvas;
  const pixels = ctx.getImageData(0, 0, width, height);
  const data = pixels.data;
  const gain = 2 ** (s.exposure / 100);
  const slope = 1 + s.contrast / 100;
  const warmth = s.temperature * 0.4;
  const cutoff = 2.55 * s.threshold;
  let seed = 123456789;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (glow) {
      const amount = Math.min(1, Math.max(0, (y - cutoff) / 40));
      data[i] *= amount;
      data[i + 1] *= amount;
      data[i + 2] *= amount;
      continue;
    }
    if (s.grain) {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
    }
    const noise = (seed / 2147483648) * s.grain * 0.42;
    const offset = 128 * (1 - slope) + s.shadows * (1 - y / 255) ** 2 + noise;
    const tint = (s.red * Math.max(0, r - Math.max(g, b)) +
      s.green * Math.max(0, g - Math.max(r, b)) +
      s.blue * Math.max(0, b - Math.max(r, g))) / 25500;
    const sat = 1 + s.saturation / 100 + tint;
    data[i] = (y + (r - y) * sat) * gain * slope + offset + warmth;
    data[i + 1] = (y + (g - y) * sat) * gain * slope + offset;
    data[i + 2] = (y + (b - y) * sat) * gain * slope + offset - warmth;
  }
  ctx.putImageData(pixels, 0, 0);
}

// 縮小した作業面で縦横に平均化。Canvas.filter 非対応の端末でも同じ処理を使う。
function soften(input: HTMLCanvasElement, radius: number) {
  const scale = Math.min(1, 4 / radius, 1280 / Math.max(input.width, input.height));
  const w = Math.max(1, Math.round(input.width * scale));
  const h = Math.max(1, Math.round(input.height * scale));
  const src = surface(w, h);
  src.drawImage(input, 0, 0, w, h);
  const tmp = surface(w, h);
  const d = radius * scale;
  for (const horizontal of [true, false]) {
    const dest = horizontal ? tmp : src;
    dest.clearRect(0, 0, w, h);
    dest.globalCompositeOperation = 'lighter';
    for (let step = -4; step <= 4; step++) {
      dest.globalAlpha = (5 - Math.abs(step)) / 25;
      const offset = step * d / 4;
      const x = horizontal ? offset : 0;
      const y = horizontal ? 0 : offset;
      const source = horizontal ? src.canvas : tmp.canvas;
      dest.drawImage(source, x, y);
      if (x) dest.drawImage(source, x > 0 ? 0 : w - 1, 0, 1, h, x > 0 ? 0 : w + x, 0, Math.abs(x), h);
      if (y) dest.drawImage(source, 0, y > 0 ? 0 : h - 1, w, 1, 0, y > 0 ? 0 : h + y, w, Math.abs(y));
    }
  }
  tmp.canvas.width = 0;
  src.globalAlpha = 1;
  src.globalCompositeOperation = 'source-over';
  return src;
}

export function paint(ctx: CanvasRenderingContext2D, stroke: Stroke) {
  const { tool, points, size, color, opacity } = stroke;
  const { width, height } = ctx.canvas;
  const radius = size * Math.min(width, height) / 200;
  const x = points[0].x * width, y = points[0].y * height;
  ctx.save();
  ctx.globalAlpha = opacity / 100;
  ctx.fillStyle = ctx.strokeStyle = color;
  if (tool === 'light' || tool === 'eye') {
    ctx.globalCompositeOperation = 'screen';
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, color + '00');
    ctx.fillStyle = gradient;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    if (tool === 'eye') {
      ctx.fillStyle = color;
      ctx.beginPath();
      if (stroke.star) {
        for (let i = 0; i < 8; i++) {
          const r = i % 2 ? radius * 0.17 : radius;
          ctx.lineTo(x + Math.cos(i * Math.PI / 4) * r, y + Math.sin(i * Math.PI / 4) * r);
        }
      } else ctx.arc(x, y, radius * 0.5, 0, 2 * Math.PI);
      ctx.fill();
    }
  } else {
    if (tool === 'erase') ctx.globalCompositeOperation = 'destination-out';
    if (tool === 'bright' || tool === 'dark') {
      ctx.strokeStyle = tool === 'bright' ? '#ffffff' : '#000000';
      ctx.globalCompositeOperation = 'soft-light';
    }
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.lineWidth = radius * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    if (points.length === 1) ctx.lineTo(x + 0.001, y);
    for (const p of points) ctx.lineTo(p.x * width, p.y * height);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderRetouch(canvas: HTMLCanvasElement, image: HTMLImageElement | HTMLCanvasElement, edit: Edit, showMask = false) {
  // 補正のピクセル読み戻しで描画方式が途中で変わり、縮小時の輪郭が揺れるのを防ぐ。
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('描画に失敗しました');
  const { width: w, height: h } = canvas;
  const unit = Math.min(w, h) / 1000;
  const { settings: s, strokes, logo } = edit;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(image, 0, 0, w, h);
  if (s.exposure || s.contrast || s.saturation || s.temperature || s.shadows || s.grain || s.red || s.green || s.blue) {
    adjust(ctx, s, false);
  }
  if (s.bloom) {
    const highlights = surface(w, h);
    highlights.drawImage(canvas, 0, 0);
    adjust(highlights, s, true);
    const glow = soften(highlights.canvas, (2 + s.spread * 0.8) * unit);
    highlights.canvas.width = 0;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = s.bloom / 100;
    ctx.drawImage(glow.canvas, 0, 0, w, h);
    ctx.restore();
    glow.canvas.width = 0;
  }
  const maskStrokes = strokes.filter((p) => p.tool === 'protect' || p.tool === 'erase');
  if (maskStrokes.some((p) => p.tool === 'protect') && (s.blur || s.rim || showMask)) {
    const mask = surface(w, h);
    for (const stroke of maskStrokes) paint(mask, { ...stroke, color: '#2dd4bf', opacity: 100 });
    if (s.blur) {
      const background = soften(canvas, s.blur * 0.45 * unit);
      background.globalCompositeOperation = 'destination-out';
      background.drawImage(mask.canvas, 0, 0, background.canvas.width, background.canvas.height);
      ctx.drawImage(background.canvas, 0, 0, w, h);
      background.canvas.width = 0;
    }
    if (s.rim) {
      const halo = soften(mask.canvas, 20 * unit);
      const { width, height } = halo.canvas;
      halo.globalCompositeOperation = 'destination-out';
      halo.drawImage(mask.canvas, 0, 0, width, height);
      halo.globalCompositeOperation = 'source-in';
      halo.fillStyle = s.rimColor;
      halo.fillRect(0, 0, width, height);
      ctx.save();
      ctx.globalAlpha = s.rim / 100;
      ctx.globalCompositeOperation = 'screen';
      ctx.drawImage(halo.canvas, 0, 0, w, h);
      ctx.restore();
      halo.canvas.width = 0;
    }
    if (showMask) {
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.drawImage(mask.canvas, 0, 0);
      ctx.restore();
    }
    mask.canvas.width = 0;
  }
  for (const stroke of strokes) {
    if (stroke.tool !== 'protect' && stroke.tool !== 'erase') paint(ctx, stroke);
  }
  if (logo) {
    const margin = unit * 24;
    const scale = Math.min(w * logo.width / 100 / logo.image.naturalWidth, h * 0.4 / logo.image.naturalHeight);
    const width = scale * logo.image.naturalWidth, height = scale * logo.image.naturalHeight;
    ctx.save();
    ctx.globalAlpha = logo.opacity / 100;
    ctx.drawImage(logo.image, logo.left ? margin : w - width - margin, h - height - margin, width, height);
    ctx.restore();
  }
}
