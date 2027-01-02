import { drawThemeTexture } from './themeArtwork';
import { TextElement, TextTextureType } from '../types/editor';

const VERTICAL_ROTATE_CHARS = new Set([
  'ー',
  '―',
  '─',
  '－',
  '-',
  '〜',
  '～',
  '(',
  ')',
  '（',
  '）',
  '「',
  '」',
  '『',
  '』',
  '【',
  '】',
  '［',
  '］',
  '[',
  ']',
  '…',
  '‥',
  '：',
  ':',
  '＝',
  '=',
  '｜',
  '|',
]);

const VERTICAL_OFFSET_CHARS = new Set([
  '、',
  '。',
  '，',
  '．',
  'ゃ',
  'ゅ',
  'ょ',
  'っ',
  'ぁ',
  'ぃ',
  'ぅ',
  'ぇ',
  'ぉ',
  'ャ',
  'ュ',
  'ョ',
  'ッ',
]);

export function hexToRgba(hex: string, alpha: number): string {
  if (!hex) return `rgba(0,0,0,${alpha})`;
  if (hex.startsWith('rgba') || hex.startsWith('rgb')) return hex;
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(0,0,0,${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.max(0, Math.min(r, Math.min(w, h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function createLinearGradientForBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  angleDeg: number,
  from: string,
  to: string,
  mid?: string
): CanvasGradient {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const halfLen = Math.hypot(w, h) / 2;
  const x0 = cx - Math.cos(rad) * halfLen;
  const y0 = cy - Math.sin(rad) * halfLen;
  const x1 = cx + Math.cos(rad) * halfLen;
  const y1 = cy + Math.sin(rad) * halfLen;
  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  if (mid) {
    grad.addColorStop(0, from);
    grad.addColorStop(0.42, mid);
    grad.addColorStop(0.56, '#ffffff');
    grad.addColorStop(1, to);
  } else {
    grad.addColorStop(0, from);
    grad.addColorStop(1, to);
  }
  return grad;
}

function drawTextSparkleAccents(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  fontSize: number
) {
  ctx.save();
  const armBase = Math.max(8, Math.min(20, Math.round(fontSize * 0.22)));
  const spots = [
    { x: width * 0.14, y: height * 0.14, s: 1.0, a: 0.92 },
    { x: width * 0.56, y: height * 0.06, s: 1.15, a: 0.95 },
    { x: width * 0.87, y: height * 0.18, s: 0.92, a: 0.88 },
    { x: width * 0.28, y: height * 0.86, s: 0.65, a: 0.65 },
  ];

  for (const sp of spots) {
    const arm = armBase * sp.s;
    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.shadowColor = 'rgba(255, 255, 255, 0.9)';
    ctx.shadowBlur = 8;
    ctx.strokeStyle = `rgba(255, 255, 255, ${sp.a})`;
    ctx.lineWidth = Math.max(1.8, arm * 0.14);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-arm, 0);
    ctx.lineTo(arm, 0);
    ctx.moveTo(0, -arm);
    ctx.lineTo(0, arm);
    ctx.stroke();

    ctx.fillStyle = `rgba(255, 255, 255, ${sp.a})`;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.5, arm * 0.18), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function measureLineWidth(ctx: CanvasRenderingContext2D, line: string, letterSpacing: number): number {
  if (!line) return 0;
  const chars = Array.from(line);
  let total = 0;
  for (let i = 0; i < chars.length; i++) {
    total += ctx.measureText(chars[i]).width;
    if (i < chars.length - 1) total += letterSpacing;
  }
  return total;
}

function wrapHorizontalLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  letterSpacing: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];
  const safeMax = Math.max(40, maxWidth);

  for (const para of paragraphs) {
    if (!para) {
      lines.push('');
      continue;
    }
    const chars = Array.from(para);
    let current = '';
    for (const ch of chars) {
      const candidate = current + ch;
      if (current && measureLineWidth(ctx, candidate, letterSpacing) > safeMax) {
        lines.push(current);
        current = ch;
      } else {
        current = candidate;
      }
    }
    if (current) lines.push(current);
  }
  return lines.length > 0 ? lines : [''];
}

function drawSpacedLine(
  ctx: CanvasRenderingContext2D,
  line: string,
  startX: number,
  y: number,
  letterSpacing: number,
  mode: 'stroke' | 'fill'
) {
  const chars = Array.from(line);
  let cx = startX;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (mode === 'stroke') {
      ctx.strokeText(ch, cx, y);
    } else {
      ctx.fillText(ch, cx, y);
    }
    cx += ctx.measureText(ch).width + letterSpacing;
  }
}

interface ComputedLayout {
  fontStr: string;
  innerX: number;
  innerY: number;
  innerW: number;
  innerH: number;
  lines?: string[];
  lineH?: number;
  startY?: number;
  columns?: string[][];
  stepY?: number;
  colStepX?: number;
  startColX?: number;
}

function computeLayout(ctx: CanvasRenderingContext2D, el: TextElement): ComputedLayout {
  const padX = el.plateEnabled ? el.platePaddingX : 8;
  const padY = el.plateEnabled ? el.platePaddingY : 6;
  const innerX = padX;
  const innerY = padY;
  const innerW = Math.max(20, el.width - padX * 2);
  const innerH = Math.max(20, el.height - padY * 2);
  const fontStr = `${el.fontWeight} ${el.fontSize}px "${el.fontFamily}", "Noto Sans JP", sans-serif`;
  ctx.font = fontStr;

  if (el.writingMode === 'vertical') {
    const paragraphs = el.text.split('\n');
    const stepY = el.fontSize + el.letterSpacing;
    const colStepX = el.fontSize * el.lineHeight;
    const columns: string[][] = [];
    const maxCharsPerCol = Math.max(1, Math.floor((innerH + el.letterSpacing) / Math.max(8, stepY)));

    for (const para of paragraphs) {
      const chars = Array.from(para);
      if (chars.length === 0) {
        columns.push([]);
        continue;
      }
      for (let i = 0; i < chars.length; i += maxCharsPerCol) {
        columns.push(chars.slice(i, i + maxCharsPerCol));
      }
    }

    const totalColsWidth = columns.length * colStepX;
    let startColX = innerX + innerW - colStepX / 2;
    if (el.align === 'center') {
      startColX = innerX + (innerW + totalColsWidth) / 2 - colStepX / 2;
    } else if (el.align === 'left') {
      startColX = innerX + totalColsWidth - colStepX / 2;
    }
    return { fontStr, innerX, innerY, innerW, innerH, columns, stepY, colStepX, startColX };
  }

  const lines = wrapHorizontalLines(ctx, el.text, innerW, el.letterSpacing);
  const lineH = el.fontSize * el.lineHeight;
  const totalTextH = lines.length * lineH;
  const startY = innerY + Math.max(0, (innerH - totalTextH) / 2) + lineH / 2;
  return { fontStr, innerX, innerY, innerW, innerH, lines, lineH, startY };
}

function drawGlyphs(
  ctx: CanvasRenderingContext2D,
  el: TextElement,
  layout: ComputedLayout,
  mode: 'fill' | 'stroke',
  offsetX = 0,
  offsetY = 0
) {
  ctx.font = layout.fontStr;
  if (el.writingMode === 'vertical' && layout.columns) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    layout.columns.forEach((col, colIdx) => {
      const colX = (layout.startColX ?? 0) - colIdx * (layout.colStepX ?? el.fontSize) + offsetX;
      col.forEach((ch, rowIdx) => {
        const cy = layout.innerY + el.fontSize / 2 + rowIdx * (layout.stepY ?? el.fontSize) + offsetY;
        ctx.save();
        ctx.translate(colX, cy);
        if (VERTICAL_ROTATE_CHARS.has(ch)) {
          ctx.rotate(Math.PI / 2);
        } else if (VERTICAL_OFFSET_CHARS.has(ch)) {
          ctx.translate(el.fontSize * 0.18, -el.fontSize * 0.16);
        }
        if (mode === 'stroke') ctx.strokeText(ch, 0, 0);
        else ctx.fillText(ch, 0, 0);
        ctx.restore();
      });
    });
    return;
  }

  const curve = el.curveStrength ?? 0;
  ctx.textBaseline = 'middle';
  (layout.lines ?? ['']).forEach((line, idx) => {
    const lw = measureLineWidth(ctx, line, el.letterSpacing);
    let lx = layout.innerX;
    if (el.align === 'center') lx = layout.innerX + (layout.innerW - lw) / 2;
    else if (el.align === 'right') lx = layout.innerX + layout.innerW - lw;
    const ly = (layout.startY ?? 0) + idx * (layout.lineH ?? el.fontSize);

    if (Math.abs(curve) >= 1 && line.length > 1) {
      // 湾曲アーチ文字（正の値＝上向きアーチ、負の値＝下向きスマイル）
      const chars = Array.from(line);
      const radius = Math.max(lw * 0.65, (Math.max(260, layout.innerW) * 18) / Math.abs(curve));
      const sign = curve > 0 ? 1 : -1;
      const centerX = lx + lw / 2 + offsetX;
      const centerY = ly + offsetY + sign * radius;
      ctx.textAlign = 'center';

      let walked = 0;
      for (let i = 0; i < chars.length; i++) {
        const ch = chars[i];
        const cw = ctx.measureText(ch).width;
        const charCenter = walked + cw / 2;
        const arcOffset = charCenter - lw / 2;
        const theta = (arcOffset / radius) * sign;
        const px = centerX + Math.sin(theta) * radius;
        const py = centerY - sign * Math.cos(theta) * radius;

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(theta);
        if (mode === 'stroke') ctx.strokeText(ch, 0, 0);
        else ctx.fillText(ch, 0, 0);
        ctx.restore();

        walked += cw + el.letterSpacing;
      }
      return;
    }

    ctx.textAlign = 'left';
    drawSpacedLine(ctx, line, lx + offsetX, ly + offsetY, el.letterSpacing, mode);
  });
}

/**
 * 質感テクスチャ描画の軽量LRUキャッシュ（ドラッグ移動・回転時の毎フレーム再生成をゼロにして60fps維持）
 * ※Webフォント読み込み完了前のフォールバック書体をキャッシュし続けないよう、
 *   document.fonts の読み込み状態チェック＋loadingdone時の自動破棄＋書出時バイパスを徹底
 */
const MAX_TEX_CACHE = 24;
const texturedGlyphCache = new Map<string, HTMLCanvasElement>();
let fontCacheGeneration = 0;

export function clearTexturedGlyphCache() {
  texturedGlyphCache.clear();
  fontCacheGeneration += 1;
}

if (typeof document !== 'undefined' && document.fonts) {
  document.fonts.addEventListener?.('loadingdone', () => {
    clearTexturedGlyphCache();
  });
  document.fonts.ready
    .then(() => {
      clearTexturedGlyphCache();
    })
    .catch(() => {});
}

function isWebFontLoadedForText(el: TextElement): boolean {
  if (typeof document === 'undefined' || !document.fonts || !document.fonts.check) return true;
  try {
    const sample = (el.text || 'あA').replace(/\s+/g, '').slice(0, 24) || 'A';
    return document.fonts.check(`${el.fontWeight} ${el.fontSize}px "${el.fontFamily}"`, sample);
  } catch {
    return true;
  }
}

function buildTexturedGlyphCacheKey(el: TextElement, texture: TextTextureType): string {
  return [
    fontCacheGeneration,
    texture,
    el.text,
    el.fontFamily,
    el.fontSize,
    el.fontWeight,
    el.italic ? 'it' : 'nm',
    el.writingMode,
    el.align,
    el.letterSpacing,
    el.lineHeight,
    el.curveStrength ?? 0,
    Math.round(el.width),
    Math.round(el.height),
    el.fillMode,
    el.color,
    el.gradientFrom,
    el.gradientMid ?? '',
    el.gradientTo,
    el.gradientAngle,
    el.plateEnabled ? `${el.platePaddingX}:${el.platePaddingY}` : 'np',
  ].join('|');
}

function getCachedTexturedGlyphCanvas(
  el: TextElement,
  layout: ComputedLayout,
  baseFill: string | CanvasGradient,
  texture: TextTextureType,
  bypassCache = false
): HTMLCanvasElement | null {
  const fontLoaded = isWebFontLoadedForText(el);
  if (bypassCache || !fontLoaded) {
    return renderTexturedGlyphCanvas(el, layout, baseFill, texture);
  }

  const key = buildTexturedGlyphCacheKey(el, texture);
  const hit = texturedGlyphCache.get(key);
  if (hit) {
    // LRU更新
    texturedGlyphCache.delete(key);
    texturedGlyphCache.set(key, hit);
    return hit;
  }
  const rendered = renderTexturedGlyphCanvas(el, layout, baseFill, texture);
  if (rendered) {
    if (texturedGlyphCache.size >= MAX_TEX_CACHE) {
      const oldestKey = texturedGlyphCache.keys().next().value;
      if (oldestKey !== undefined) texturedGlyphCache.delete(oldestKey);
    }
    texturedGlyphCache.set(key, rendered);
  }
  return rendered;
}

/**
 * 100%独自プロシージャル描画による文字テクスチャ＆内側ベベル合成（外部素材不使用）
 * Canvas 2D の source-atop / destination-out で文字の輪郭内だけに雪・金箔・星空・ホログラム・3Dベベルを描画
 */
function renderTexturedGlyphCanvas(
  el: TextElement,
  layout: ComputedLayout,
  baseFill: string | CanvasGradient,
  texture: TextTextureType
): HTMLCanvasElement | null {
  const pad = 16;
  const cw = Math.max(16, Math.ceil(el.width + pad * 2));
  const ch = Math.max(16, Math.ceil(el.height + pad * 2));

  const mainOff = document.createElement('canvas');
  mainOff.width = cw;
  mainOff.height = ch;
  const octx = mainOff.getContext('2d');
  if (!octx) return null;

  // 1. ベース塗りで文字シルエットを描画
  octx.save();
  octx.translate(pad, pad);
  octx.fillStyle = baseFill;
  drawGlyphs(octx, el, layout, 'fill');
  octx.restore();

  // シルエットマスク（トップリム積雪・内側ベベル抽出用）
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = cw;
  maskCanvas.height = ch;
  const mctx = maskCanvas.getContext('2d');
  if (mctx) {
    mctx.translate(pad, pad);
    mctx.fillStyle = '#ffffff';
    drawGlyphs(mctx, el, layout, 'fill');
  }

  const pseudoRand = (n: number) => {
    const x = Math.sin(n * 91.3 + 417.1) * 43758.5453123;
    return x - Math.floor(x);
  };

  // 2. source-atop で文字の輪郭内だけにプロシージャル質感を流し込む
  octx.save();
  octx.globalCompositeOperation = 'source-atop';

  if (texture === 'frost-snow') {
    // 氷結メタルベース（雪の純白が映えるよう青銀・氷グレーのコントラストを強調）
    const iceGrad = octx.createLinearGradient(0, pad, 0, ch - pad);
    iceGrad.addColorStop(0, '#cbd5e1');
    iceGrad.addColorStop(0.28, '#93c5fd');
    iceGrad.addColorStop(0.54, '#e2e8f0');
    iceGrad.addColorStop(0.78, '#64748b');
    iceGrad.addColorStop(1, '#334155');
    octx.fillStyle = iceGrad;
    octx.fillRect(0, 0, cw, ch);

    // 氷の斜め結晶ファセット反射
    for (let i = 0; i < 16; i++) {
      const fx = pseudoRand(i * 4 + 1) * cw;
      const fw = 16 + pseudoRand(i * 4 + 2) * 48;
      octx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.34)' : 'rgba(30,58,138,0.22)';
      octx.beginPath();
      octx.moveTo(fx, 0);
      octx.lineTo(fx + fw, 0);
      octx.lineTo(fx + fw - ch * 0.45, ch);
      octx.lineTo(fx - ch * 0.45, ch);
      octx.closePath();
      octx.fill();
    }

    // 文字内部の細かな霜・氷粒テクスチャ
    for (let i = 0; i < 160; i++) {
      const sx = pseudoRand(i * 3 + 11) * cw;
      const sy = pseudoRand(i * 3 + 12) * ch;
      const sr = 0.8 + pseudoRand(i * 3 + 13) * 2.4;
      octx.fillStyle = `rgba(255,255,255,${(0.28 + pseudoRand(i * 3 + 14) * 0.52).toFixed(2)})`;
      octx.beginPath();
      octx.arc(sx, sy, sr, 0, Math.PI * 2);
      octx.fill();
    }
  } else if (texture === 'gold-foil') {
    // リアル金箔ベース
    const gGrad = octx.createLinearGradient(0, pad, 0, ch - pad);
    gGrad.addColorStop(0, '#fef9c3');
    gGrad.addColorStop(0.32, '#fde047');
    gGrad.addColorStop(0.52, '#f59e0b');
    gGrad.addColorStop(0.72, '#fef08a');
    gGrad.addColorStop(1, '#92400e');
    octx.fillStyle = gGrad;
    octx.fillRect(0, 0, cw, ch);

    // 金属の斜め鏡面反射帯
    for (let i = 0; i < 6; i++) {
      const sx = (cw / 6) * i + 20;
      const sheen = octx.createLinearGradient(sx - 35, 0, sx + 35, ch);
      sheen.addColorStop(0, 'rgba(255,255,255,0)');
      sheen.addColorStop(0.5, 'rgba(255,253,235,0.52)');
      sheen.addColorStop(1, 'rgba(255,255,255,0)');
      octx.fillStyle = sheen;
      octx.fillRect(0, 0, cw, ch);
    }

    // 微細な金箔ラメ・箔ムラ粒子
    for (let i = 0; i < 260; i++) {
      const gx = pseudoRand(i * 5 + 3) * cw;
      const gy = pseudoRand(i * 5 + 4) * ch;
      const gs = 1.1 + pseudoRand(i * 5 + 5) * 3.2;
      const bright = i % 3 !== 0;
      octx.fillStyle = bright
        ? `rgba(255, 252, 220, ${(0.35 + pseudoRand(i * 5 + 6) * 0.6).toFixed(2)})`
        : `rgba(120, 53, 15, ${(0.18 + pseudoRand(i * 5 + 6) * 0.25).toFixed(2)})`;
      octx.save();
      octx.translate(gx, gy);
      octx.rotate(pseudoRand(i * 5 + 7) * Math.PI);
      octx.fillRect(-gs / 2, -gs / 2, gs, gs * 0.75);
      octx.restore();
    }
  } else if (texture === 'galaxy') {
    // 星空・ギャラクシー内蔵ロゴ
    const spaceGrad = octx.createLinearGradient(0, 0, cw, ch);
    spaceGrad.addColorStop(0, '#0f172a');
    spaceGrad.addColorStop(0.35, '#312e81');
    spaceGrad.addColorStop(0.68, '#6d28d9');
    spaceGrad.addColorStop(1, '#0284c7');
    octx.fillStyle = spaceGrad;
    octx.fillRect(0, 0, cw, ch);

    // 星雲クラウド
    const nebulaColors = ['56, 189, 248', '232, 121, 249', '167, 139, 250', '125, 211, 252'];
    for (let i = 0; i < 10; i++) {
      const nx = pseudoRand(i * 4 + 41) * cw;
      const ny = pseudoRand(i * 4 + 42) * ch;
      const nr = Math.max(30, el.fontSize * (0.65 + pseudoRand(i * 4 + 43) * 0.9));
      const ng = octx.createRadialGradient(nx, ny, 0, nx, ny, nr);
      ng.addColorStop(0, `rgba(${nebulaColors[i % nebulaColors.length]}, 0.58)`);
      ng.addColorStop(1, `rgba(${nebulaColors[i % nebulaColors.length]}, 0)`);
      octx.fillStyle = ng;
      octx.beginPath();
      octx.arc(nx, ny, nr, 0, Math.PI * 2);
      octx.fill();
    }

    // 閉じ込められた星屑
    for (let i = 0; i < 190; i++) {
      const sx = pseudoRand(i * 3 + 71) * cw;
      const sy = pseudoRand(i * 3 + 72) * ch;
      const sr = 0.7 + pseudoRand(i * 3 + 73) * 2.1;
      octx.fillStyle =
        i % 5 === 0
          ? 'rgba(254, 240, 138, 0.95)'
          : `rgba(255, 255, 255, ${(0.45 + pseudoRand(i * 3 + 74) * 0.55).toFixed(2)})`;
      octx.beginPath();
      octx.arc(sx, sy, sr, 0, Math.PI * 2);
      octx.fill();
    }
  } else if (texture === 'hologram') {
    // ホログラム・プリズム光沢
    const holo = octx.createLinearGradient(0, 0, cw, ch);
    holo.addColorStop(0, '#bae6fd');
    holo.addColorStop(0.22, '#e9d5ff');
    holo.addColorStop(0.45, '#fbcfe8');
    holo.addColorStop(0.68, '#fef08a');
    holo.addColorStop(0.86, '#a7f3d0');
    holo.addColorStop(1, '#7dd3fc');
    octx.fillStyle = holo;
    octx.fillRect(0, 0, cw, ch);

    // 鋭い斜めホログラム反射筋
    for (let i = 0; i < 8; i++) {
      const hx = (cw / 7) * i;
      octx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      octx.beginPath();
      octx.moveTo(hx, 0);
      octx.lineTo(hx + 22, 0);
      octx.lineTo(hx - ch * 0.55 + 22, ch);
      octx.lineTo(hx - ch * 0.55, ch);
      octx.closePath();
      octx.fill();
    }

    // プリズム粒子
    for (let i = 0; i < 90; i++) {
      const px = pseudoRand(i * 3 + 91) * cw;
      const py = pseudoRand(i * 3 + 92) * ch;
      octx.fillStyle = 'rgba(255,255,255,0.85)';
      octx.beginPath();
      octx.arc(px, py, 1 + pseudoRand(i * 3 + 93) * 1.8, 0, Math.PI * 2);
      octx.fill();
    }
  } else if (texture === 'metallic-bevel') {
    // ぷっくり立体ツヤ（上部光沢バンド）
    const gloss = octx.createLinearGradient(0, pad, 0, pad + el.fontSize * 0.6);
    gloss.addColorStop(0, 'rgba(255,255,255,0.58)');
    gloss.addColorStop(0.55, 'rgba(255,255,255,0.22)');
    gloss.addColorStop(1, 'rgba(255,255,255,0)');
    octx.fillStyle = gloss;
    octx.fillRect(0, 0, cw, ch);
  } else if (texture === 'sakura-petal') {
    // 桜吹雪＆パールピンク内蔵
    const sk = octx.createLinearGradient(0, pad, 0, ch - pad);
    sk.addColorStop(0, '#fff5f7');
    sk.addColorStop(0.35, '#fbcfe8');
    sk.addColorStop(0.68, '#f472b6');
    sk.addColorStop(1, '#be185d');
    octx.fillStyle = sk;
    octx.fillRect(0, 0, cw, ch);

    // 淡いパール光沢帯
    const shimmer = octx.createLinearGradient(0, 0, cw, ch);
    shimmer.addColorStop(0, 'rgba(255,255,255,0.45)');
    shimmer.addColorStop(0.5, 'rgba(255,255,255,0)');
    shimmer.addColorStop(1, 'rgba(254,240,138,0.3)');
    octx.fillStyle = shimmer;
    octx.fillRect(0, 0, cw, ch);

    // 文字の中を舞う花びら片
    for (let i = 0; i < 65; i++) {
      const px = pseudoRand(i * 5 + 111) * cw;
      const py = pseudoRand(i * 5 + 112) * ch;
      const rx = 2.5 + pseudoRand(i * 5 + 113) * 5.2;
      const ry = rx * 0.55;
      octx.save();
      octx.translate(px, py);
      octx.rotate(pseudoRand(i * 5 + 114) * Math.PI);
      octx.fillStyle =
        i % 3 === 0 ? 'rgba(255,255,255,0.85)' : 'rgba(253,242,248,0.68)';
      octx.beginPath();
      octx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      octx.fill();
      octx.restore();
    }
  } else if (texture === 'fire-ember') {
    // 紅蓮フレイム＆火の粉内蔵（攻略・ギルドハント向け）
    const fg = octx.createLinearGradient(0, pad, 0, ch - pad);
    fg.addColorStop(0, '#fef9c3');
    fg.addColorStop(0.26, '#fbbf24');
    fg.addColorStop(0.54, '#f97316');
    fg.addColorStop(0.8, '#dc2626');
    fg.addColorStop(1, '#7f1d1d');
    octx.fillStyle = fg;
    octx.fillRect(0, 0, cw, ch);

    // ゆらめく炎の斜めハイライト
    for (let i = 0; i < 10; i++) {
      const fx = pseudoRand(i * 4 + 211) * cw;
      const fw = 18 + pseudoRand(i * 4 + 212) * 34;
      octx.fillStyle = i % 2 === 0 ? 'rgba(254,240,138,0.28)' : 'rgba(239,68,68,0.24)';
      octx.beginPath();
      octx.moveTo(fx, ch);
      octx.quadraticCurveTo(fx + fw * 0.5, ch * 0.45, fx - fw * 0.3, 0);
      octx.lineTo(fx + fw * 0.7, 0);
      octx.quadraticCurveTo(fx + fw * 1.1, ch * 0.5, fx + fw, ch);
      octx.closePath();
      octx.fill();
    }

    // 舞い上がる火の粉
    for (let i = 0; i < 130; i++) {
      const ex = pseudoRand(i * 3 + 241) * cw;
      const ey = pseudoRand(i * 3 + 242) * ch;
      const er = 0.9 + pseudoRand(i * 3 + 243) * 2.5;
      octx.fillStyle =
        i % 3 === 0 ? 'rgba(255,255,255,0.92)' : 'rgba(254,240,138,0.85)';
      octx.beginPath();
      octx.arc(ex, ey, er, 0, Math.PI * 2);
      octx.fill();
    }
  } else if (texture === 'watercolor') {
    // 水彩にじみ（やわらかマルチパステル）
    const baseWc = octx.createLinearGradient(0, 0, cw, ch);
    baseWc.addColorStop(0, '#e0f2fe');
    baseWc.addColorStop(0.5, '#fce7f3');
    baseWc.addColorStop(1, '#ede9fe');
    octx.fillStyle = baseWc;
    octx.fillRect(0, 0, cw, ch);

    const wcPal = ['56, 189, 248', '244, 114, 182', '167, 139, 250', '52, 211, 153', '251, 191, 36'];
    for (let i = 0; i < 18; i++) {
      const wx = pseudoRand(i * 4 + 311) * cw;
      const wy = pseudoRand(i * 4 + 312) * ch;
      const wr = Math.max(26, el.fontSize * (0.45 + pseudoRand(i * 4 + 313) * 0.75));
      const rgb = wcPal[i % wcPal.length];
      const wg = octx.createRadialGradient(wx, wy, 0, wx, wy, wr);
      wg.addColorStop(0, `rgba(${rgb}, 0.52)`);
      wg.addColorStop(0.7, `rgba(${rgb}, 0.22)`);
      wg.addColorStop(1, `rgba(${rgb}, 0)`);
      octx.fillStyle = wg;
      octx.beginPath();
      octx.arc(wx, wy, wr, 0, Math.PI * 2);
      octx.fill();
    }
  } else {
    drawThemeTexture(octx, texture, cw, ch, pseudoRand);
  }

  // 3. 文字ストロークの上辺ハイライト（積雪キャップ or 立体ベベル光沢）＋ 下辺内側シャドウ
  if (mctx) {
    const rimCanvas = document.createElement('canvas');
    rimCanvas.width = cw;
    rimCanvas.height = ch;
    const rctx = rimCanvas.getContext('2d');
    if (rctx) {
      // 上辺（積雪は厚め・ふっくら、他はくっきりベベル）
      const topShift =
        texture === 'frost-snow'
          ? Math.max(5.5, Math.min(13, el.fontSize * 0.145))
          : Math.max(2, Math.min(4.5, el.fontSize * 0.045));

      rctx.drawImage(maskCanvas, 0, 0);
      rctx.globalCompositeOperation = 'destination-out';
      rctx.drawImage(maskCanvas, 0, topShift);

      octx.save();
      if (texture === 'frost-snow') {
        // 文字上辺にこんもり積もった純白の雪＋雪の下に落ちる青い影
        octx.globalCompositeOperation = 'source-atop';
        octx.shadowColor = 'rgba(30, 58, 138, 0.55)';
        octx.shadowBlur = 3;
        octx.shadowOffsetY = 2.5;
        octx.globalAlpha = 1;
        octx.drawImage(rimCanvas, 0, 0);
        // 文字輪郭の少し上にもふんわり雪をかぶせて積雪感を強調
        octx.globalCompositeOperation = 'source-over';
        octx.shadowColor = 'rgba(255, 255, 255, 0.9)';
        octx.shadowBlur = 2;
        octx.shadowOffsetY = 0;
        octx.drawImage(rimCanvas, 0, -1.6);
        octx.drawImage(rimCanvas, 0, -0.6);
      } else {
        octx.globalCompositeOperation = 'source-atop';
        octx.globalAlpha = texture === 'metallic-bevel' ? 0.82 : 0.65;
        octx.drawImage(rimCanvas, 0, 0);
      }
      octx.restore();

      // 下右辺の内側立体シャドウ（エンボス感）
      rctx.globalCompositeOperation = 'source-over';
      rctx.clearRect(0, 0, cw, ch);
      rctx.fillStyle = texture === 'frost-snow' ? '#1e3a8a' : '#020617';
      rctx.fillRect(0, 0, cw, ch);
      rctx.globalCompositeOperation = 'destination-in';
      rctx.drawImage(maskCanvas, 0, 0);
      rctx.globalCompositeOperation = 'destination-out';
      const botShift = Math.max(1.5, Math.min(3.5, el.fontSize * 0.038));
      rctx.drawImage(maskCanvas, -botShift * 0.7, -botShift);

      octx.save();
      octx.globalCompositeOperation = 'source-atop';
      octx.globalAlpha = texture === 'metallic-bevel' ? 0.42 : 0.3;
      octx.drawImage(rimCanvas, 0, 0);
      octx.restore();
    }
  }

  octx.restore();
  return mainOff;
}

export function drawTextElement(
  ctx: CanvasRenderingContext2D,
  el: TextElement,
  options?: { bypassCache?: boolean }
) {
  const { width, height } = el;

  // Keep the original size editable when a linked field grows or shrinks.
  if (el.fitSingleLine && el.writingMode === 'horizontal') {
    const text = el.text.replace(/[\r\n]+/g, ' ');
    const available = width - 2 * (el.plateEnabled ? el.platePaddingX : 8);
    const letterSpacing = Math.min(el.letterSpacing, available / Math.max(1, Array.from(text).length) / 3);
    let low = 1;
    let high = el.fontSize;
    while (low < high) {
      const size = Math.ceil((low + high) / 2);
      ctx.font = `${el.fontWeight} ${size}px "${el.fontFamily}", "Noto Sans JP", sans-serif`;
      if (measureLineWidth(ctx, text, letterSpacing) <= available) low = size;
      else high = size - 1;
    }
    el = { ...el, text, letterSpacing, fontSize: low };
  }

  // 背景プレート描画
  if (el.plateEnabled) {
    ctx.save();
    drawRoundedRectPath(ctx, 0, 0, width, height, el.plateRadius);
    ctx.fillStyle = hexToRgba(el.plateColor, el.plateOpacity);
    ctx.fill();
    if (el.plateBorderWidth > 0) {
      ctx.lineWidth = el.plateBorderWidth;
      ctx.strokeStyle = el.plateBorderColor;
      ctx.stroke();
    }
    ctx.restore();
  }

  const layout = computeLayout(ctx, el);
  const isHollow = el.fillMode === 'hollow';
  const fillStyle: string | CanvasGradient =
    el.fillMode === 'gradient'
      ? createLinearGradientForBox(
          ctx,
          layout.innerX,
          layout.innerY,
          layout.innerW,
          layout.innerH,
          el.gradientAngle,
          el.gradientFrom,
          el.gradientTo,
          el.gradientMid
        )
      : el.color;

  ctx.save();
  if (el.italic) {
    ctx.translate(width / 2, height / 2);
    ctx.transform(1, 0, -0.18, 1, 0, 0);
    ctx.translate(-width / 2, -height / 2);
  }

  // 1. 影・発光（ドロップシャドウ／グロー）
  if (el.shadowEnabled) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.shadowColor = el.shadowColor;
    ctx.shadowBlur = el.shadowBlur;
    ctx.shadowOffsetX = el.shadowOffsetX;
    ctx.shadowOffsetY = el.shadowOffsetY;
    if (isHollow) {
      ctx.strokeStyle = el.shadowColor;
      ctx.lineWidth = Math.max(3, el.innerStrokeEnabled ? el.innerStrokeWidth : Math.round(el.fontSize * 0.032));
      drawGlyphs(ctx, el, layout, 'stroke');
    } else {
      ctx.fillStyle = el.shadowColor;
      drawGlyphs(ctx, el, layout, 'fill');
    }
    ctx.restore();
  }

  // 2. 立体3D押し出し（多段厚み）
  const extrude = isHollow ? 0 : Math.max(0, Math.min(14, Math.round(el.extrudeDepth ?? 0)));
  if (extrude > 0) {
    ctx.save();
    ctx.fillStyle = el.extrudeColor || '#0f172a';
    for (let i = extrude; i >= 1; i--) {
      drawGlyphs(ctx, el, layout, 'fill', i * 0.55, i * 0.9);
    }
    ctx.restore();
  }

  if (isHollow) {
    // 中抜きアウトライン文字（内側透過・くっきり線のみ）
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = el.innerStrokeEnabled ? el.innerStrokeColor : el.color;
    ctx.lineWidth = Math.max(
      2.5,
      el.innerStrokeEnabled ? el.innerStrokeWidth : Math.round(el.fontSize * 0.032)
    );
    drawGlyphs(ctx, el, layout, 'stroke');
    ctx.restore();
  } else {
    // 3. 外フチ・内フチ（袋文字）
    if (el.outerStrokeEnabled && el.outerStrokeWidth > 0) {
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = el.outerStrokeColor;
      ctx.lineWidth =
        (el.innerStrokeEnabled ? el.innerStrokeWidth : 0) * 2 + el.outerStrokeWidth * 2;
      drawGlyphs(ctx, el, layout, 'stroke');
      ctx.restore();
    }

    if (el.innerStrokeEnabled && el.innerStrokeWidth > 0) {
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = el.innerStrokeColor;
      ctx.lineWidth = el.innerStrokeWidth * 2;
      drawGlyphs(ctx, el, layout, 'stroke');
      ctx.restore();
    }

    // 4. 文字塗り（通常塗り OR 独自プロシージャル質感＋内側ベベル）
    const texture = el.textTexture ?? 'none';
    if (texture !== 'none') {
      const texCanvas = getCachedTexturedGlyphCanvas(
        el,
        layout,
        fillStyle,
        texture,
        options?.bypassCache ?? false
      );
      if (texCanvas) {
        ctx.drawImage(texCanvas, -16, -16);
      }
    } else {
      ctx.save();
      ctx.fillStyle = fillStyle;
      drawGlyphs(ctx, el, layout, 'fill');
      ctx.restore();
    }
  }

  ctx.restore();

  // 5. 文字まわりの繊細な ＋ キラキラ装飾
  if (el.sparkleAccent) {
    drawTextSparkleAccents(ctx, width, height, el.fontSize);
  }
}
