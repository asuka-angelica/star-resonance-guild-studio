import { TextElement } from '../types/editor';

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

const VERTICAL_OFFSET_CHARS = new Set(['、', '。', '，', '．', 'ゃ', 'ゅ', 'ょ', 'っ', 'ぁ', 'ぃ', 'ぅ', 'ぇ', 'ぉ', 'ャ', 'ュ', 'ョ', 'ッ']);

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
  to: string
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
  grad.addColorStop(0, from);
  grad.addColorStop(1, to);
  return grad;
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

function drawVerticalColumns(
  ctx: CanvasRenderingContext2D,
  el: TextElement,
  innerX: number,
  innerY: number,
  innerW: number,
  innerH: number,
  fillStyle: string | CanvasGradient
) {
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

  const drawPass = (pass: 'shadow' | 'outer' | 'inner' | 'fill') => {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (pass === 'shadow') {
      ctx.shadowColor = el.shadowColor;
      ctx.shadowBlur = el.shadowBlur;
      ctx.shadowOffsetX = el.shadowOffsetX;
      ctx.shadowOffsetY = el.shadowOffsetY;
      ctx.fillStyle = el.shadowColor;
    } else if (pass === 'outer') {
      ctx.strokeStyle = el.outerStrokeColor;
      ctx.lineWidth = (el.innerStrokeEnabled ? el.innerStrokeWidth : 0) * 2 + el.outerStrokeWidth * 2;
    } else if (pass === 'inner') {
      ctx.strokeStyle = el.innerStrokeColor;
      ctx.lineWidth = el.innerStrokeWidth * 2;
    } else {
      ctx.fillStyle = fillStyle;
    }

    columns.forEach((col, colIdx) => {
      const colX = startColX - colIdx * colStepX;
      col.forEach((ch, rowIdx) => {
        const cy = innerY + el.fontSize / 2 + rowIdx * stepY;
        ctx.save();
        ctx.translate(colX, cy);
        if (VERTICAL_ROTATE_CHARS.has(ch)) {
          ctx.rotate(Math.PI / 2);
        } else if (VERTICAL_OFFSET_CHARS.has(ch)) {
          ctx.translate(el.fontSize * 0.18, -el.fontSize * 0.16);
        }
        if (pass === 'outer' || pass === 'inner') {
          ctx.strokeText(ch, 0, 0);
        } else {
          ctx.fillText(ch, 0, 0);
        }
        ctx.restore();
      });
    });

    ctx.restore();
  };

  if (el.shadowEnabled) drawPass('shadow');
  if (el.outerStrokeEnabled && el.outerStrokeWidth > 0) drawPass('outer');
  if (el.innerStrokeEnabled && el.innerStrokeWidth > 0) drawPass('inner');
  drawPass('fill');
}

export function drawTextElement(ctx: CanvasRenderingContext2D, el: TextElement) {
  const { width, height } = el;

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

  const padX = el.plateEnabled ? el.platePaddingX : 8;
  const padY = el.plateEnabled ? el.platePaddingY : 6;
  const innerX = padX;
  const innerY = padY;
  const innerW = Math.max(20, width - padX * 2);
  const innerH = Math.max(20, height - padY * 2);

  ctx.font = `${el.fontWeight} ${el.fontSize}px "${el.fontFamily}", "Noto Sans JP", sans-serif`;

  const fillStyle: string | CanvasGradient =
    el.fillMode === 'gradient'
      ? createLinearGradientForBox(ctx, innerX, innerY, innerW, innerH, el.gradientAngle, el.gradientFrom, el.gradientTo)
      : el.color;

  if (el.writingMode === 'vertical') {
    drawVerticalColumns(ctx, el, innerX, innerY, innerW, innerH, fillStyle);
    return;
  }

  const lines = wrapHorizontalLines(ctx, el.text, innerW, el.letterSpacing);
  const lineH = el.fontSize * el.lineHeight;
  const totalTextH = lines.length * lineH;
  const startY = innerY + Math.max(0, (innerH - totalTextH) / 2) + lineH / 2;

  const drawPass = (pass: 'shadow' | 'outer' | 'inner' | 'fill') => {
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (pass === 'shadow') {
      ctx.shadowColor = el.shadowColor;
      ctx.shadowBlur = el.shadowBlur;
      ctx.shadowOffsetX = el.shadowOffsetX;
      ctx.shadowOffsetY = el.shadowOffsetY;
      ctx.fillStyle = el.shadowColor;
    } else if (pass === 'outer') {
      ctx.strokeStyle = el.outerStrokeColor;
      ctx.lineWidth = (el.innerStrokeEnabled ? el.innerStrokeWidth : 0) * 2 + el.outerStrokeWidth * 2;
    } else if (pass === 'inner') {
      ctx.strokeStyle = el.innerStrokeColor;
      ctx.lineWidth = el.innerStrokeWidth * 2;
    } else {
      ctx.fillStyle = fillStyle;
    }

    lines.forEach((line, idx) => {
      const lw = measureLineWidth(ctx, line, el.letterSpacing);
      let lx = innerX;
      if (el.align === 'center') lx = innerX + (innerW - lw) / 2;
      else if (el.align === 'right') lx = innerX + innerW - lw;
      const ly = startY + idx * lineH;

      if (pass === 'outer' || pass === 'inner') {
        drawSpacedLine(ctx, line, lx, ly, el.letterSpacing, 'stroke');
      } else {
        drawSpacedLine(ctx, line, lx, ly, el.letterSpacing, 'fill');
      }
    });

    ctx.restore();
  };

  if (el.shadowEnabled) drawPass('shadow');
  if (el.outerStrokeEnabled && el.outerStrokeWidth > 0) drawPass('outer');
  if (el.innerStrokeEnabled && el.innerStrokeWidth > 0) drawPass('inner');
  drawPass('fill');
}
