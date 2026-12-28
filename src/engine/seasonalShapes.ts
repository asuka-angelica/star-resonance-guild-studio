import { ShapeElement } from '../types/editor';
import { drawRoundedRectPath, hexToRgba } from './textLayout';

/**
 * 年末年始・年賀状向けの和風装飾パーツ（100%独自Canvas 2Dベクター描画・権利侵害ゼロ）
 * 拡大してもボケず、右パネルの「塗り色・枠線色」でアレンジ可能
 */
export function drawSeasonalShape(ctx: CanvasRenderingContext2D, el: ShapeElement): boolean {
  const { width, height } = el;
  const primary = el.fillColor || '#dc2626';
  const accent = el.strokeColor || '#f59e0b';

  switch (el.shapeKind) {
    case 'mizuhiki-knot': {
      // 水引・あわじ結びライン（年賀状・お祝いの区切りに最適）
      const cy = height / 2;
      const cx = width / 2;
      const r = Math.min(height * 0.34, width * 0.09);

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // 左右へ伸びる紅白・金の3本水引コード
      const cordOffsets = [-5, 0, 5];
      const cordColors = [primary, '#fffbeb', accent];
      cordOffsets.forEach((dy, idx) => {
        ctx.strokeStyle = cordColors[idx];
        ctx.lineWidth = idx === 1 ? 2.5 : 3.5;
        // 左側しなやかカーブ
        ctx.beginPath();
        ctx.moveTo(14, cy + dy * 0.7);
        ctx.bezierCurveTo(
          cx * 0.42,
          cy - r * 0.85 + dy,
          cx * 0.72,
          cy + r * 0.45 + dy,
          cx - r * 0.9,
          cy + dy * 0.5
        );
        ctx.stroke();

        // 右側しなやかカーブ
        ctx.beginPath();
        ctx.moveTo(width - 14, cy + dy * 0.7);
        ctx.bezierCurveTo(
          width - cx * 0.42,
          cy - r * 0.85 + dy,
          width - cx * 0.72,
          cy + r * 0.45 + dy,
          cx + r * 0.9,
          cy + dy * 0.5
        );
        ctx.stroke();
      });

      // 中央のあわじ結び（左右の輪＋中央ループ）
      const drawLoop = (lx: number, ly: number, rx: number, ry: number) => {
        cordColors.forEach((col, i) => {
          const shrink = i * 3.2;
          ctx.strokeStyle = col;
          ctx.lineWidth = i === 1 ? 2.2 : 3.2;
          ctx.beginPath();
          ctx.ellipse(lx, ly, Math.max(4, rx - shrink), Math.max(4, ry - shrink), 0, 0, Math.PI * 2);
          ctx.stroke();
        });
      };
      drawLoop(cx - r * 0.78, cy, r * 0.86, r * 0.72);
      drawLoop(cx + r * 0.78, cy, r * 0.86, r * 0.72);
      drawLoop(cx, cy - r * 0.2, r * 0.62, r * 0.72);

      // 結び目の金アクセント
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(4, r * 0.24), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return true;
    }

    case 'ume-blossom': {
      // 紅白うめ花飾り＋松葉アクセント
      const s = Math.min(width, height);
      const cx = width / 2;
      const cy = height / 2;

      const drawPlum = (px: number, py: number, rad: number, petalCol: string, rimCol: string) => {
        ctx.save();
        ctx.translate(px, py);
        for (let i = 0; i < 5; i++) {
          const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
          ctx.fillStyle = petalCol;
          ctx.strokeStyle = rimCol;
          ctx.lineWidth = Math.max(1.5, rad * 0.06);
          ctx.beginPath();
          ctx.arc(Math.cos(a) * rad * 0.52, Math.sin(a) * rad * 0.52, rad * 0.44, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        // 中央のしべ（金）
        ctx.strokeStyle = accent;
        ctx.lineWidth = Math.max(1.5, rad * 0.07);
        for (let i = 0; i < 5; i++) {
          const a = (i * Math.PI * 2) / 5 - Math.PI / 2 + 0.3;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * rad * 0.34, Math.sin(a) * rad * 0.34);
          ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(Math.cos(a) * rad * 0.36, Math.sin(a) * rad * 0.36, Math.max(2, rad * 0.08), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(3, rad * 0.14), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      ctx.save();
      // 後ろの松葉（深い緑）
      ctx.strokeStyle = '#15803d';
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(3, s * 0.025);
      for (let i = -3; i <= 3; i++) {
        const ang = -Math.PI * 0.72 + i * 0.14;
        ctx.beginPath();
        ctx.moveTo(cx - s * 0.08, cy + s * 0.05);
        ctx.lineTo(cx - s * 0.08 + Math.cos(ang) * s * 0.44, cy + s * 0.05 + Math.sin(ang) * s * 0.44);
        ctx.stroke();
      }
      // 白梅（右上）＆ 紅梅（メイン中央）＆ つぼみ（左下）
      drawPlum(cx + s * 0.2, cy - s * 0.16, s * 0.24, '#fffbeb', accent);
      drawPlum(cx - s * 0.06, cy + s * 0.08, s * 0.32, primary, '#fef3c7');
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.arc(cx - s * 0.32, cy + s * 0.32, s * 0.065, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return true;
    }

    case 'gold-cloud': {
      // 金の和雲・瑞雲（エ霞スタイル）
      ctx.save();
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#fef9c3');
      grad.addColorStop(0.45, primary);
      grad.addColorStop(1, accent);
      ctx.fillStyle = grad;
      ctx.strokeStyle = hexToRgba('#fffbeb', 0.8);
      ctx.lineWidth = 2;

      const hBar = height * 0.26;
      // 上段の細長い丸雲
      drawRoundedRectPath(ctx, width * 0.14, height * 0.08, width * 0.76, hBar, hBar / 2);
      ctx.fill();
      ctx.stroke();
      // 中段のつなぎ雲
      drawRoundedRectPath(ctx, width * 0.02, height * 0.37, width * 0.72, hBar, hBar / 2);
      ctx.fill();
      ctx.stroke();
      // 下段のアクセント雲
      drawRoundedRectPath(ctx, width * 0.28, height * 0.66, width * 0.68, hBar, hBar / 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return true;
    }

    case 'hinode': {
      // 初日の出・放射サンバースト＆金雲
      const cx = width / 2;
      const baseY = height * 0.78;
      const sunR = Math.min(width * 0.26, height * 0.42);
      const rayR = Math.max(width, height) * 0.64;

      ctx.save();
      // 放射状の黄金光線
      const rays = 11;
      for (let i = 0; i < rays; i++) {
        const a0 = Math.PI + (i / rays) * Math.PI;
        const a1 = Math.PI + ((i + 0.5) / rays) * Math.PI;
        const rg = ctx.createRadialGradient(cx, baseY, sunR * 0.5, cx, baseY, rayR);
        rg.addColorStop(0, hexToRgba(accent, 0.75));
        rg.addColorStop(1, hexToRgba(accent, 0));
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.moveTo(cx, baseY);
        ctx.arc(cx, baseY, rayR, a0, a1);
        ctx.closePath();
        ctx.fill();
      }

      // 真紅の朝日本体
      const sunGrad = ctx.createLinearGradient(cx, baseY - sunR, cx, baseY);
      sunGrad.addColorStop(0, '#fef08a');
      sunGrad.addColorStop(0.28, primary);
      sunGrad.addColorStop(1, '#991b1b');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(cx, baseY, sunR, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();

      // 手前の金霞
      ctx.fillStyle = '#fde68a';
      drawRoundedRectPath(ctx, width * 0.08, baseY - 10, width * 0.42, 16, 8);
      ctx.fill();
      drawRoundedRectPath(ctx, width * 0.52, baseY - 4, width * 0.4, 16, 8);
      ctx.fill();
      ctx.restore();
      return true;
    }

    case 'kadomatsu': {
      // かわいい門松（3本竹＋松＋紅白結び台）
      const cx = width / 2;
      ctx.save();

      // 後ろの松（扇形）
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.ellipse(cx - width * 0.16, height * 0.52, width * 0.24, height * 0.18, -0.35, 0, Math.PI * 2);
      ctx.ellipse(cx + width * 0.16, height * 0.52, width * 0.24, height * 0.18, 0.35, 0, Math.PI * 2);
      ctx.fill();

      // 3本の竹（斜めカット）
      const drawBamboo = (bx: number, topY: number, bw: number) => {
        const botY = height * 0.66;
        const bGrad = ctx.createLinearGradient(bx - bw / 2, topY, bx + bw / 2, topY);
        bGrad.addColorStop(0, '#16a34a');
        bGrad.addColorStop(0.5, '#4ade80');
        bGrad.addColorStop(1, '#15803d');
        ctx.fillStyle = bGrad;
        ctx.beginPath();
        ctx.moveTo(bx - bw / 2, topY + bw * 0.4);
        ctx.lineTo(bx + bw / 2, topY);
        ctx.lineTo(bx + bw / 2, botY);
        ctx.lineTo(bx - bw / 2, botY);
        ctx.closePath();
        ctx.fill();

        // 斜め切り口（クリーム色）
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.ellipse(bx, topY + bw * 0.2, bw * 0.52, bw * 0.2, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#166534';
        ctx.lineWidth = 2;
        ctx.stroke();

        // 竹の節ライン
        ctx.strokeStyle = '#bbf7d0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx - bw / 2, topY + (botY - topY) * 0.55);
        ctx.lineTo(bx + bw / 2, topY + (botY - topY) * 0.55);
        ctx.stroke();
      };

      const bw = width * 0.17;
      drawBamboo(cx - bw * 0.92, height * 0.24, bw);
      drawBamboo(cx + bw * 0.92, height * 0.28, bw);
      drawBamboo(cx, height * 0.08, bw * 1.08);

      // 藁の土台（こも巻き）
      const baseW = width * 0.66;
      const baseH = height * 0.34;
      const baseX = cx - baseW / 2;
      const baseY = height * 0.62;
      drawRoundedRectPath(ctx, baseX, baseY, baseW, baseH, 12);
      ctx.fillStyle = '#fef3c7';
      ctx.fill();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // 赤白金の帯紐
      ctx.fillStyle = primary;
      ctx.fillRect(baseX, baseY + baseH * 0.32, baseW, baseH * 0.22);
      ctx.fillStyle = accent;
      ctx.fillRect(baseX, baseY + baseH * 0.54, baseW, baseH * 0.1);

      // 小さな紅梅ワンポイント
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.arc(cx, baseY + baseH * 0.14, Math.min(width, height) * 0.065, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(cx, baseY + baseH * 0.14, Math.min(width, height) * 0.025, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return true;
    }

    case 'kagami-mochi': {
      // かわいい鏡餅（三方＋四方紅＋二段餅＋橙みかん）
      const cx = width / 2;
      ctx.save();

      // 木の三方（台）
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.5;
      drawRoundedRectPath(ctx, cx - width * 0.22, height * 0.76, width * 0.44, height * 0.2, 6);
      ctx.fill();
      ctx.stroke();
      drawRoundedRectPath(ctx, cx - width * 0.38, height * 0.66, width * 0.76, height * 0.12, 6);
      ctx.fill();
      ctx.stroke();

      // 四方紅の紙（白地に赤い縁）
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = primary;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - width * 0.3, height * 0.68);
      ctx.lineTo(cx + width * 0.3, height * 0.68);
      ctx.lineTo(cx, height * 0.88);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 下段のお餅
      const m1Grad = ctx.createRadialGradient(cx - width * 0.08, height * 0.52, 4, cx, height * 0.58, width * 0.36);
      m1Grad.addColorStop(0, '#ffffff');
      m1Grad.addColorStop(1, '#e2e8f0');
      ctx.fillStyle = m1Grad;
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, height * 0.57, width * 0.33, height * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 上段のお餅
      ctx.beginPath();
      ctx.ellipse(cx, height * 0.4, width * 0.24, height * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // みかん（橙）＋緑の葉
      const orangeR = Math.min(width, height) * 0.12;
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.ellipse(cx + orangeR * 0.85, height * 0.2, orangeR * 0.7, orangeR * 0.32, -0.4, 0, Math.PI * 2);
      ctx.fill();
      const oGrad = ctx.createRadialGradient(cx - orangeR * 0.3, height * 0.23, 2, cx, height * 0.26, orangeR);
      oGrad.addColorStop(0, '#fde047');
      oGrad.addColorStop(0.55, '#f97316');
      oGrad.addColorStop(1, '#c2410c');
      ctx.fillStyle = oGrad;
      ctx.beginPath();
      ctx.ellipse(cx, height * 0.25, orangeR * 1.08, orangeR * 0.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return true;
    }

    case 'ema-plaque': {
      // 絵馬プレート（五角形の木板＋赤い掛け紐：上に願い事や文字を置ける！）
      const cx = width / 2;
      const topY = height * 0.18;
      const shoulderY = height * 0.36;
      ctx.save();

      // 上部の赤い掛け紐ループ
      ctx.strokeStyle = primary;
      ctx.lineWidth = Math.max(4, Math.min(width, height) * 0.025);
      ctx.beginPath();
      ctx.moveTo(cx, topY + 14);
      ctx.quadraticCurveTo(cx - width * 0.14, 4, cx, 6);
      ctx.quadraticCurveTo(cx + width * 0.14, 4, cx, topY + 14);
      ctx.stroke();

      // 絵馬の木板本体
      const woodGrad = ctx.createLinearGradient(0, topY, 0, height);
      woodGrad.addColorStop(0, '#fef3c7');
      woodGrad.addColorStop(0.55, '#fde68a');
      woodGrad.addColorStop(1, '#f59e0b');
      ctx.fillStyle = woodGrad;
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(3, el.strokeWidth || 4);
      ctx.lineJoin = 'round';

      ctx.beginPath();
      ctx.moveTo(cx, topY);
      ctx.lineTo(width - 10, shoulderY);
      ctx.lineTo(width - 22, height - 10);
      ctx.lineTo(22, height - 10);
      ctx.lineTo(10, shoulderY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 内側の赤い細枠
      ctx.strokeStyle = hexToRgba(primary, 0.55);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, topY + 14);
      ctx.lineTo(width - 24, shoulderY + 8);
      ctx.lineTo(width - 34, height - 22);
      ctx.lineTo(34, height - 22);
      ctx.lineTo(24, shoulderY + 8);
      ctx.closePath();
      ctx.stroke();

      // 紐穴
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.arc(cx, topY + 24, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return true;
    }

    case 'ny-stamp-frame': {
      // 年賀はがき風 切手枠＆「年賀」スタンプ
      ctx.save();
      const stampH = height * 0.72;
      drawRoundedRectPath(ctx, 4, 4, width - 8, stampH, 8);
      ctx.fillStyle = hexToRgba('#fffdf8', 0.92);
      ctx.fill();
      ctx.strokeStyle = primary;
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);
      ctx.stroke();
      ctx.setLineDash([]);

      // 内枠
      drawRoundedRectPath(ctx, 14, 14, width - 28, stampH - 20, 4);
      ctx.strokeStyle = hexToRgba(accent, 0.85);
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // 中の小さな富士＆初日の出ワンポイント
      const cx = width / 2;
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.arc(cx + width * 0.14, stampH * 0.34, Math.min(width, stampH) * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.moveTo(22, stampH - 12);
      ctx.lineTo(cx, stampH * 0.36);
      ctx.lineTo(width - 22, stampH - 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(cx - width * 0.14, stampH * 0.56);
      ctx.lineTo(cx, stampH * 0.36);
      ctx.lineTo(cx + width * 0.14, stampH * 0.56);
      ctx.lineTo(cx + width * 0.05, stampH * 0.51);
      ctx.lineTo(cx, stampH * 0.57);
      ctx.lineTo(cx - width * 0.06, stampH * 0.51);
      ctx.closePath();
      ctx.fill();

      // 下部の赤い「年賀」枠
      const tagY = stampH + 12;
      const tagH = Math.max(24, height - tagY - 4);
      drawRoundedRectPath(ctx, width * 0.12, tagY, width * 0.76, tagH, 6);
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.fillStyle = '#fffbeb';
      ctx.font = `700 ${Math.round(tagH * 0.62)}px "Shippori Mincho", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('年  賀', cx, tagY + tagH / 2 + 1);
      ctx.restore();
      return true;
    }

    case 'joya-bell': {
      // 除夜の鐘（年末カウントダウン・年越しSS集会向け）
      const cx = width / 2;
      ctx.save();
      // 背後のかすかな金色オーラ
      const aura = ctx.createRadialGradient(cx, height * 0.5, 10, cx, height * 0.5, Math.min(width, height) * 0.5);
      aura.addColorStop(0, hexToRgba(accent, 0.42));
      aura.addColorStop(1, hexToRgba(accent, 0));
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, height * 0.5, Math.min(width, height) * 0.5, 0, Math.PI * 2);
      ctx.fill();

      // 鐘の本体（重厚ブロンズ〜青銅グラデ）
      const bellGrad = ctx.createLinearGradient(cx - width * 0.35, 0, cx + width * 0.35, 0);
      bellGrad.addColorStop(0, '#1e293b');
      bellGrad.addColorStop(0.35, primary);
      bellGrad.addColorStop(0.6, accent);
      bellGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = bellGrad;
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2.5;

      // 龍頭（上部の吊り輪）
      ctx.beginPath();
      ctx.arc(cx, height * 0.16, width * 0.1, Math.PI, 0, false);
      ctx.stroke();

      // 梵鐘のシルエット
      ctx.beginPath();
      ctx.moveTo(cx - width * 0.24, height * 0.24);
      ctx.quadraticCurveTo(cx, height * 0.14, cx + width * 0.24, height * 0.24);
      ctx.quadraticCurveTo(cx + width * 0.3, height * 0.65, cx + width * 0.38, height * 0.86);
      ctx.lineTo(cx - width * 0.38, height * 0.86);
      ctx.quadraticCurveTo(cx - width * 0.3, height * 0.65, cx - width * 0.24, height * 0.24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 鐘の横帯＆撞座（金の丸紋）
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - width * 0.29, height * 0.54);
      ctx.lineTo(cx + width * 0.29, height * 0.54);
      ctx.moveTo(cx - width * 0.34, height * 0.74);
      ctx.lineTo(cx + width * 0.34, height * 0.74);
      ctx.stroke();

      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(cx, height * 0.64, Math.min(width, height) * 0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return true;
    }

    case 'kohaku-banner': {
      // 紅白お祝いストライプ飾り帯（上下金トリム）
      ctx.save();
      drawRoundedRectPath(ctx, 0, 0, width, height, el.borderRadius || 6);
      ctx.clip();

      const stripes = Math.max(6, Math.round(width / 46));
      const sw = width / stripes;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? primary : '#fffdf8';
        ctx.fillRect(i * sw, 0, sw + 1, height);
      }

      // 上下の金ライン
      const trim = Math.max(4, height * 0.12);
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, width, trim);
      ctx.fillRect(0, height - trim, width, trim);
      ctx.restore();
      return true;
    }

    default:
      return false;
  }
}
