import { ShapeElement } from '../types/editor';
import { hexToRgba } from './textLayout';

export const STREET_PART_KINDS = new Set<string>([
  'checker-tape',
  'hazard-tape',
  'ripped-tape',
  'starburst-seal',
  'halftone-dots',
  'chrome-heart',
  'safety-pin',
  'doodle-arrow',
  'paint-splatter',
  'viewfinder-frame',
]);

export function drawStreetPart(ctx: CanvasRenderingContext2D, el: ShapeElement): boolean {
  if (!STREET_PART_KINDS.has(el.shapeKind)) return false;
  const { width, height } = el;
  const fill = el.fillColor || '#ff4da6';
  const stroke = el.strokeColor || '#0c0a14';
  const fillAlpha = el.fillOpacity ?? 1;

  ctx.save();

  switch (el.shapeKind) {
    case 'checker-tape': {
      // 市松ストリートチェッカー帯（fillColor × strokeColor）
      const cell = Math.max(10, Math.min(28, Math.round(height / 2)));
      const cols = Math.ceil(width / cell);
      const rows = Math.max(1, Math.ceil(height / cell));
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      ctx.clip();
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? hexToRgba(stroke, fillAlpha) : hexToRgba(fill, fillAlpha);
          ctx.fillRect(c * cell, r * cell, cell + 0.5, cell + 0.5);
        }
      }
      if (el.strokeWidth > 0) {
        ctx.strokeStyle = fill;
        ctx.lineWidth = Math.max(2, el.strokeWidth);
        ctx.beginPath();
        ctx.moveTo(0, 1);
        ctx.lineTo(width, 1);
        ctx.moveTo(0, height - 1);
        ctx.lineTo(width, height - 1);
        ctx.stroke();
      }
      break;
    }

    case 'hazard-tape': {
      // 45度斜線ストリート警戒ストライプ帯
      const stripe = Math.max(14, Math.min(34, Math.round(height * 0.65)));
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      ctx.clip();
      ctx.fillStyle = hexToRgba(stroke, fillAlpha);
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = hexToRgba(fill, fillAlpha);
      for (let x = -height * 2; x < width + height * 2; x += stripe * 2) {
        ctx.beginPath();
        ctx.moveTo(x, height);
        ctx.lineTo(x + stripe, height);
        ctx.lineTo(x + stripe + height, 0);
        ctx.lineTo(x + height, 0);
        ctx.closePath();
        ctx.fill();
      }
      if (el.strokeWidth > 0) {
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = Math.max(2, el.strokeWidth);
        ctx.beginPath();
        ctx.moveTo(0, 1);
        ctx.lineTo(width, 1);
        ctx.moveTo(0, height - 1);
        ctx.lineTo(width, height - 1);
        ctx.stroke();
      }
      break;
    }

    case 'ripped-tape': {
      // ギザギザちぎり紙・ZINE見出し帯
      const teeth = Math.max(12, Math.min(44, Math.round(width / 28)));
      const amp = Math.min(12, height * 0.12);
      ctx.shadowColor = 'rgba(0, 0, 0, 0.36)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 6;
      ctx.beginPath();
      ctx.moveTo(0, amp);
      for (let i = 1; i <= teeth; i++) {
        const px = (i / teeth) * width;
        const py = i % 2 === 0 ? amp * 1.15 : amp * 0.15 + ((i * 7) % 5) * 0.5;
        ctx.lineTo(px, py);
      }
      ctx.lineTo(width, height - amp);
      for (let i = teeth - 1; i >= 0; i--) {
        const px = (i / teeth) * width;
        const py = height - (i % 2 === 0 ? amp * 0.2 : amp * 1.15);
        ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = hexToRgba(fill, fillAlpha);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      if (el.strokeWidth > 0) {
        ctx.lineWidth = el.strokeWidth;
        ctx.strokeStyle = stroke;
        ctx.stroke();
      }
      break;
    }

    case 'starburst-seal': {
      // 20頂点ギザギザ爆弾シール（装飾図形版）
      const cx = width / 2;
      const cy = height / 2;
      const spikes = 20;
      const outerR = Math.min(width, height) * 0.48;
      const innerR = outerR * 0.78;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.38)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 5;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const a = (i * Math.PI) / spikes - Math.PI / 2;
        const r = i % 2 === 0 ? outerR : innerR;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, fill);
      grad.addColorStop(1, '#9333ea');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      if (el.strokeWidth > 0) {
        ctx.lineWidth = Math.max(2, el.strokeWidth);
        ctx.strokeStyle = stroke || '#ffffff';
        ctx.stroke();
      }
      break;
    }

    case 'halftone-dots': {
      // 印刷ZINE風ハーフトーン網点グラデーション
      const step = Math.max(12, Math.min(24, Math.round(Math.min(width, height) / 16)));
      const dir = el.fadeDirection ?? 'bottom';
      for (let y = step / 2; y < height; y += step) {
        const ty = dir === 'top' ? 1 - y / height : y / height;
        const t = Math.max(0, Math.min(1, ty));
        const r = (step * 0.34) * (0.25 + 0.75 * t);
        if (r < 0.8) continue;
        ctx.fillStyle = hexToRgba(fill, fillAlpha * (0.12 + 0.88 * t));
        for (let x = step / 2; x < width; x += step) {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'chrome-heart': {
      // Y2Kぷっくりメタリックハート
      const cx = width / 2;
      const cy = height / 2;
      const s = Math.min(width, height) / 100;
      ctx.translate(cx, cy);
      ctx.scale(s, s);
      ctx.shadowColor = 'rgba(255, 77, 166, 0.45)';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(0, 36);
      ctx.bezierCurveTo(-48, 8, -52, -32, -22, -40);
      ctx.bezierCurveTo(-6, -44, 0, -26, 0, -18);
      ctx.bezierCurveTo(0, -26, 6, -44, 22, -40);
      ctx.bezierCurveTo(52, -32, 48, 8, 0, 36);
      ctx.closePath();
      const g = ctx.createLinearGradient(-42, -40, 42, 36);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, fill);
      g.addColorStop(0.7, '#a855f7');
      g.addColorStop(1, '#ffffff');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = Math.max(3, el.strokeWidth || 4);
      ctx.strokeStyle = stroke;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // ぷっくりツヤハイライト
      ctx.beginPath();
      ctx.moveTo(-24, -22);
      ctx.quadraticCurveTo(-14, -30, -8, -16);
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.stroke();
      break;
    }

    case 'safety-pin': {
      // 原宿パンクガーリー安全ピン
      const cx = width / 2;
      const cy = height / 2;
      const s = Math.min(width, height) / 110;
      ctx.translate(cx, cy);
      ctx.scale(s, s);
      ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
      ctx.shadowBlur = 8;
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // 針ボディ（白台紙の上でも映える二重金属ライン）
      ctx.beginPath();
      ctx.roundRect(-13, -44, 26, 86, 13);
      ctx.strokeStyle = stroke || '#1e293b';
      ctx.lineWidth = 8.5;
      ctx.stroke();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 4.5;
      ctx.stroke();
      // 下のコイル輪
      ctx.beginPath();
      ctx.arc(0, 40, 11, 0, Math.PI * 2);
      ctx.fillStyle = stroke || '#18181b';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = fill;
      ctx.stroke();
      // 上の留め具ヘッド
      ctx.beginPath();
      ctx.roundRect(-17, -52, 34, 22, 7);
      const metal = ctx.createLinearGradient(-17, -52, 17, -30);
      metal.addColorStop(0, '#ffffff');
      metal.addColorStop(0.55, '#cbd5e1');
      metal.addColorStop(1, '#64748b');
      ctx.fillStyle = metal;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = stroke || '#0c0a14';
      ctx.stroke();
      break;
    }

    case 'doodle-arrow': {
      // 手描き風カーブ矢印（コーデ指差し解説用）
      ctx.strokeStyle = stroke || fill;
      ctx.lineWidth = Math.max(4, el.strokeWidth || 5);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 6;
      const sx = width * 0.08;
      const sy = height * 0.72;
      const ex = width * 0.88;
      const ey = height * 0.32;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(width * 0.48, height * 0.14, ex, ey);
      ctx.stroke();

      // 矢尻
      const head = Math.max(14, Math.min(width, height) * 0.24);
      ctx.beginPath();
      ctx.moveTo(ex - head * 0.92, ey - head * 0.35);
      ctx.lineTo(ex, ey);
      ctx.lineTo(ex - head * 0.42, ey + head * 0.82);
      ctx.stroke();
      break;
    }

    case 'paint-splatter': {
      // ストリートペイント飛沫（決定論的アート配置）
      const cx = width / 2;
      const cy = height / 2;
      const rBase = Math.min(width, height) * 0.24;
      ctx.fillStyle = hexToRgba(fill, fillAlpha);
      const blobs: [number, number, number][] = [
        [0, 0, 1.0],
        [-0.95, -0.55, 0.42],
        [1.05, -0.45, 0.5],
        [-0.75, 0.85, 0.34],
        [0.85, 0.72, 0.38],
        [1.45, 0.12, 0.22],
        [-1.38, 0.15, 0.25],
        [0.25, -1.25, 0.26],
        [-0.18, 1.28, 0.2],
        [1.32, -1.05, 0.16],
        [-1.22, -1.1, 0.15],
      ];
      for (const [ox, oy, sr] of blobs) {
        ctx.beginPath();
        ctx.arc(cx + ox * rBase, cy + oy * rBase, rBase * sr, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'viewfinder-frame': {
      // カメラファインダー四隅L字＋RECランプ（中央は透過で下の写真を邪魔しない）
      const len = Math.min(64, width * 0.08, height * 0.08);
      ctx.strokeStyle = stroke || '#7dd3fc';
      ctx.lineWidth = Math.max(3, el.strokeWidth || 4);
      ctx.lineCap = 'square';
      ctx.beginPath();
      ctx.moveTo(0, len);
      ctx.lineTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.moveTo(width - len, 0);
      ctx.lineTo(width, 0);
      ctx.lineTo(width, len);
      ctx.moveTo(0, height - len);
      ctx.lineTo(0, height);
      ctx.lineTo(len, height);
      ctx.moveTo(width - len, height);
      ctx.lineTo(width, height);
      ctx.lineTo(width, height - len);
      ctx.stroke();

      // 左上 REC ドット＆文字
      const recR = Math.max(5, Math.min(8, width * 0.008));
      ctx.fillStyle = fill || '#ff4da6';
      ctx.beginPath();
      ctx.arc(len + 18, 22, recR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = stroke || '#e0f2fe';
      ctx.font = `800 ${Math.max(13, Math.round(len * 0.28))}px "Montserrat", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('REC', len + 34, 23);
      break;
    }
  }

  ctx.restore();
  return true;
}
