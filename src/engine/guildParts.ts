import { ShapeElement } from '../types/editor';
import { hexToRgba } from './textLayout';

export const GUILD_PART_KINDS = new Set<string>([
  'guild-crest',
  'guild-magic-circle',
  'guild-sword-emblem',
  'guild-shield-emblem',
  'guild-staff-emblem',
  'guild-ribbon-header',
  'guild-gold-frame',
  'guild-neon-frame',
  'guild-vc-badge',
  'guild-divider-wings',
  'cinema-bars-overlay',
]);

function drawStar4(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx, cy, cx + r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + r);
  ctx.quadraticCurveTo(cx, cy, cx - r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - r);
  ctx.closePath();
  ctx.fill();
}

export function drawGuildPart(ctx: CanvasRenderingContext2D, el: ShapeElement): boolean {
  if (!GUILD_PART_KINDS.has(el.shapeKind)) return false;
  const { width, height } = el;
  const fill = el.fillColor || '#38bdf8';
  const stroke = el.strokeColor || '#fde68a';
  const alpha = el.fillOpacity ?? 1;

  ctx.save();

  switch (el.shapeKind) {
    case 'guild-crest': {
      // 盾＋翼＋星章の王道MMOギルド紋章エンブレム
      const cx = width / 2;
      const cy = height / 2;
      const s = Math.min(width, height) / 140;
      ctx.translate(cx, cy);
      ctx.scale(s, s);
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 14;

      // 左右の翼
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.scale(dir, 1);
        ctx.beginPath();
        ctx.moveTo(28, -8);
        ctx.quadraticCurveTo(58, -42, 66, -18);
        ctx.quadraticCurveTo(56, -4, 42, 2);
        ctx.quadraticCurveTo(58, 6, 52, 22);
        ctx.quadraticCurveTo(38, 22, 28, 12);
        ctx.closePath();
        ctx.fillStyle = hexToRgba(stroke, alpha);
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#0f172a';
        ctx.stroke();
        ctx.restore();
      }

      // 中央の紋章盾
      ctx.beginPath();
      ctx.moveTo(0, -48);
      ctx.lineTo(36, -34);
      ctx.lineTo(32, 12);
      ctx.quadraticCurveTo(22, 38, 0, 52);
      ctx.quadraticCurveTo(-22, 38, -32, 12);
      ctx.lineTo(-36, -34);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, -48, 0, 52);
      grad.addColorStop(0, fill);
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = 4;
      ctx.strokeStyle = stroke;
      ctx.stroke();

      // 内枠＆中央の星章
      ctx.beginPath();
      ctx.moveTo(0, -38);
      ctx.lineTo(26, -27);
      ctx.lineTo(23, 8);
      ctx.quadraticCurveTo(15, 29, 0, 40);
      ctx.quadraticCurveTo(-15, 29, -23, 8);
      ctx.lineTo(-26, -27);
      ctx.closePath();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = hexToRgba(stroke, 0.7);
      ctx.stroke();

      ctx.fillStyle = stroke;
      drawStar4(ctx, 0, -2, 17);
      break;
    }

    case 'guild-magic-circle': {
      // 幻想MMO募集の背景に透かす幾何学魔法陣サークル
      const cx = width / 2;
      const cy = height / 2;
      const r = Math.min(width, height) * 0.46;
      ctx.strokeStyle = hexToRgba(stroke || fill, Math.max(0.2, alpha));
      ctx.fillStyle = hexToRgba(stroke || fill, Math.max(0.2, alpha));
      ctx.lineWidth = Math.max(2, el.strokeWidth || 2.5);

      // 外輪＆二重リング
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.56, 0, Math.PI * 2);
      ctx.stroke();

      // 六芒星（2つの正三角形）
      for (const offset of [0, Math.PI / 3]) {
        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
          const a = offset + (i * Math.PI * 2) / 3 - Math.PI / 2;
          const px = cx + Math.cos(a) * r * 0.88;
          const py = cy + Math.sin(a) * r * 0.88;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }

      // 外周12点の星印ルーン風ドット
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12;
        const px = cx + Math.cos(a) * r * 0.94;
        const py = cy + Math.sin(a) * r * 0.94;
        drawStar4(ctx, px, py, Math.max(3, r * 0.036));
      }
      drawStar4(ctx, cx, cy, r * 0.16);
      break;
    }

    case 'guild-sword-emblem': {
      // アタッカー・戦闘勢募集：交差双剣エンブレム
      const cx = width / 2;
      const cy = height / 2;
      const s = Math.min(width, height) / 120;
      ctx.translate(cx, cy);
      ctx.scale(s, s);
      ctx.shadowColor = 'rgba(0,0,0,0.4)';
      ctx.shadowBlur = 10;

      // 円形メダリオン下地
      ctx.beginPath();
      ctx.arc(0, 0, 52, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba('#0f172a', 0.82);
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = fill;
      ctx.stroke();
      ctx.shadowColor = 'transparent';

      // 交差する2本の剣
      for (const deg of [-38, 38]) {
        ctx.save();
        ctx.rotate((deg * Math.PI) / 180);
        // 刀身
        ctx.beginPath();
        ctx.moveTo(0, -38);
        ctx.lineTo(6, -24);
        ctx.lineTo(5, 16);
        ctx.lineTo(-5, 16);
        ctx.lineTo(-6, -24);
        ctx.closePath();
        ctx.fillStyle = '#f8fafc';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = fill;
        ctx.stroke();
        // 鍔＆柄
        ctx.fillStyle = stroke;
        ctx.fillRect(-14, 15, 28, 6);
        ctx.fillRect(-3.5, 21, 7, 15);
        ctx.beginPath();
        ctx.arc(0, 38, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'guild-shield-emblem': {
      // タンク・守護・初心者支援募集：守護盾エンブレム
      const cx = width / 2;
      const cy = height / 2;
      const s = Math.min(width, height) / 120;
      ctx.translate(cx, cy);
      ctx.scale(s, s);
      ctx.shadowColor = 'rgba(0,0,0,0.4)';
      ctx.shadowBlur = 10;

      ctx.beginPath();
      ctx.arc(0, 0, 52, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba('#0f172a', 0.82);
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = fill;
      ctx.stroke();
      ctx.shadowColor = 'transparent';

      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(28, -22);
      ctx.lineTo(24, 10);
      ctx.quadraticCurveTo(16, 28, 0, 38);
      ctx.quadraticCurveTo(-16, 28, -24, 10);
      ctx.lineTo(-28, -22);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // 盾の中央十字ライン
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(0, 26);
      ctx.moveTo(-16, -4);
      ctx.lineTo(16, -4);
      ctx.stroke();
      break;
    }

    case 'guild-staff-emblem': {
      // ヒーラー・支援職募集：癒やし杖＆光輪エンブレム
      const cx = width / 2;
      const cy = height / 2;
      const s = Math.min(width, height) / 120;
      ctx.translate(cx, cy);
      ctx.scale(s, s);
      ctx.shadowColor = 'rgba(0,0,0,0.4)';
      ctx.shadowBlur = 10;

      ctx.beginPath();
      ctx.arc(0, 0, 52, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba('#0f172a', 0.82);
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = fill;
      ctx.stroke();
      ctx.shadowColor = 'transparent';

      // 杖の柄
      ctx.save();
      ctx.rotate(0.32);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(0, 38);
      ctx.stroke();
      // 三日月リングヘッド
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, -22, 15, 0.3, Math.PI * 2 - 0.3);
      ctx.stroke();
      // 中央の回復クリスタル星
      ctx.fillStyle = fill;
      drawStar4(ctx, 0, -22, 12);
      ctx.restore();
      break;
    }

    case 'guild-ribbon-header': {
      // 両端V字カットの重厚ギルド見出しリボン帯
      const tail = Math.min(48, width * 0.11);
      const drop = Math.min(18, height * 0.22);
      const bodyH = height - drop;
      ctx.shadowColor = 'rgba(0,0,0,0.42)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 5;

      // 後ろの両端リボン尾
      ctx.fillStyle = hexToRgba(fill, alpha * 0.72);
      ctx.beginPath();
      ctx.moveTo(0, drop);
      ctx.lineTo(tail + 16, drop);
      ctx.lineTo(tail + 16, height);
      ctx.lineTo(0, height);
      ctx.lineTo(tail * 0.48, drop + bodyH / 2);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(width, drop);
      ctx.lineTo(width - tail - 16, drop);
      ctx.lineTo(width - tail - 16, height);
      ctx.lineTo(width, height);
      ctx.lineTo(width - tail * 0.48, drop + bodyH / 2);
      ctx.closePath();
      ctx.fill();

      // 中央メインプレート
      ctx.fillStyle = hexToRgba(fill, alpha);
      ctx.beginPath();
      ctx.roundRect(tail * 0.72, 0, width - tail * 1.44, bodyH, 8);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = Math.max(2.5, el.strokeWidth || 3);
      ctx.strokeStyle = stroke;
      ctx.stroke();

      // 内側の繊細金ライン
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = hexToRgba(stroke, 0.75);
      ctx.beginPath();
      ctx.roundRect(tail * 0.72 + 7, 7, width - tail * 1.44 - 14, bodyH - 14, 5);
      ctx.stroke();
      break;
    }

    case 'guild-gold-frame': {
      // ファンタジー金装飾外枠（四隅の菱形＆唐草コーナー＋二重細線）
      const m = 12;
      const c = Math.min(58, width * 0.08, height * 0.1);
      ctx.strokeStyle = stroke;
      ctx.fillStyle = stroke;
      ctx.lineWidth = Math.max(2, el.strokeWidth || 3);
      ctx.strokeRect(m, m, width - m * 2, height - m * 2);
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = hexToRgba(stroke, 0.65);
      ctx.strokeRect(m + 8, m + 8, width - (m + 8) * 2, height - (m + 8) * 2);

      const corners: [number, number, number, number][] = [
        [m, m, 1, 1],
        [width - m, m, -1, 1],
        [m, height - m, 1, -1],
        [width - m, height - m, -1, -1],
      ];
      for (const [cx, cy, sx, sy] of corners) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(sx, sy);
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = stroke;
        ctx.beginPath();
        ctx.moveTo(0, c);
        ctx.lineTo(0, 0);
        ctx.lineTo(c, 0);
        ctx.stroke();
        // コーナー菱形ダイヤ
        ctx.beginPath();
        ctx.moveTo(16, 4);
        ctx.lineTo(28, 16);
        ctx.lineTo(16, 28);
        ctx.lineTo(4, 16);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = stroke;
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'guild-neon-frame': {
      // サイバーSF角欠けネオン外枠（クール系ギルド募集用）
      const cut = Math.min(46, width * 0.06, height * 0.08);
      ctx.shadowColor = stroke;
      ctx.shadowBlur = 14;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = Math.max(3, el.strokeWidth || 3.5);
      ctx.beginPath();
      ctx.moveTo(cut, 4);
      ctx.lineTo(width - cut, 4);
      ctx.lineTo(width - 4, cut);
      ctx.lineTo(width - 4, height - cut);
      ctx.lineTo(width - cut, height - 4);
      ctx.lineTo(cut, height - 4);
      ctx.lineTo(4, height - cut);
      ctx.lineTo(4, cut);
      ctx.closePath();
      ctx.stroke();

      // サイバー accent ticks
      ctx.fillStyle = fill;
      ctx.fillRect(cut + 16, 0, Math.min(120, width * 0.16), 8);
      ctx.fillRect(width - cut - Math.min(120, width * 0.16) - 16, height - 8, Math.min(120, width * 0.16), 8);
      break;
    }

    case 'guild-vc-badge': {
      // VC・通話環境アイコン飾り（ヘッドセット＋音波）
      const cx = width / 2;
      const cy = height / 2;
      const s = Math.min(width, height) / 110;
      ctx.translate(cx, cy);
      ctx.scale(s, s);
      ctx.beginPath();
      ctx.arc(0, 0, 48, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba(fill, alpha);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = stroke;
      ctx.stroke();

      // ヘッドバンド
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 2, 24, Math.PI, 0);
      ctx.stroke();
      // 左右イヤーカップ
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(-30, 0, 11, 22, 5);
      ctx.roundRect(19, 0, 11, 22, 5);
      ctx.fill();
      // マイクアーム
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(24, 18);
      ctx.quadraticCurveTo(22, 32, 6, 30);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(4, 30, 4, 0, Math.PI * 2);
      ctx.fillStyle = stroke;
      ctx.fill();
      break;
    }

    case 'guild-divider-wings': {
      // 翼＆星章の募集要項区切りライン
      const midY = height / 2;
      const midX = width / 2;
      const gap = Math.min(54, width * 0.14);
      const gradL = ctx.createLinearGradient(0, midY, midX - gap, midY);
      gradL.addColorStop(0, hexToRgba(stroke, 0));
      gradL.addColorStop(1, stroke);
      ctx.strokeStyle = gradL;
      ctx.lineWidth = Math.max(2, el.strokeWidth || 2.5);
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(midX - gap, midY);
      ctx.stroke();

      const gradR = ctx.createLinearGradient(midX + gap, midY, width, midY);
      gradR.addColorStop(0, stroke);
      gradR.addColorStop(1, hexToRgba(stroke, 0));
      ctx.strokeStyle = gradR;
      ctx.beginPath();
      ctx.moveTo(midX + gap, midY);
      ctx.lineTo(width, midY);
      ctx.stroke();

      // 中央のミニ翼＋星
      ctx.fillStyle = fill;
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(midX, midY);
        ctx.scale(dir, 1);
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.quadraticCurveTo(28, -14, 42, -6);
        ctx.quadraticCurveTo(32, 4, 16, 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = stroke;
      drawStar4(ctx, midX, midY, Math.min(14, height * 0.42));
      break;
    }

    case 'cinema-bars-overlay': {
      // 映画風2.35:1シネスコ上下黒帯（SS加工の定番！）
      const barH = Math.round(height * 0.125);
      ctx.fillStyle = hexToRgba(fill || '#05070d', alpha);
      ctx.fillRect(0, 0, width, barH);
      ctx.fillRect(0, height - barH, width, barH);
      break;
    }
  }

  ctx.restore();
  return true;
}
