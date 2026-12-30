import { ImageFrameStyle, InfoCardElement, ShapeElement, TextTextureType } from '../types/editor';

type Context = CanvasRenderingContext2D;

// 同じパスを影・クリップ・枠線で共有する
export function buildThemeFrame(ctx: Context, frame: ImageFrameStyle, w: number, h: number) {
  ctx.beginPath();
  if (frame === 'sugar-heart') {
    ctx.moveTo(w / 2, h);
    ctx.bezierCurveTo(0.36 * w, 0.83 * h, 0, 0.66 * h, 0, 0.28 * h);
    ctx.bezierCurveTo(0, -0.02 * h, 0.32 * w, -0.11 * h, w / 2, 0.18 * h);
    ctx.bezierCurveTo(0.68 * w, -0.11 * h, w, -0.02 * h, w, 0.28 * h);
    ctx.bezierCurveTo(w, 0.66 * h, 0.64 * w, 0.83 * h, w / 2, h);
  } else if (frame === 'torn-paper') {
    for (let i = 0; i <= 48; i++) ctx.lineTo(w * i / 48, 8 + 7 * Math.sin(i * 37));
    for (let i = 48; i >= 0; i--) ctx.lineTo(w * i / 48, h - 8 + 7 * Math.sin(i * 27));
  } else if (frame === 'pixel-window') {
    ctx.rect(0, 0, w, h);
  } else if (frame === 'cathedral') {
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.45);
    ctx.quadraticCurveTo(0, h * 0.18, w / 2, 0);
    ctx.quadraticCurveTo(w, h * 0.18, w, h * 0.45);
    ctx.lineTo(w, h);
  } else if (frame === 'leaf-window') {
    const r = Math.min(w, h) * 0.32;
    ctx.roundRect(0, 0, w, h, [r, 12, r, 12]);
  } else {
    return false;
  }
  ctx.closePath();
  return true;
}

export function drawWindowBar(ctx: Context, w: number, h: number, color: string) {
  const size = Math.min(w / 12, h / 10, 52);
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, size);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${size * 0.6}px monospace`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SS.png', size / 3, size / 2);
  ctx.fillText('− □ ×', w - size * 2.1, size / 2);
  ctx.restore();
}

export function drawThemeCard(ctx: Context, el: InfoCardElement) {
  const { width: w, height: h, borderColor, theme } = el;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, el.borderRadius);
  ctx.globalAlpha *= el.bgOpacity;
  ctx.fillStyle = el.bgColor;
  ctx.fill();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = theme === 'digital-pop' ? 6 : 3;
  ctx.stroke();
  ctx.clip();
  ctx.beginPath();
  if (theme === 'sugar-dream') {
    for (let x = 0; x < w; x += 24) {
      ctx.moveTo(x, 0);
      ctx.arc(x + 12, 0, 12, Math.PI, 0, true);
      ctx.moveTo(x, h);
      ctx.arc(x + 12, h, 12, Math.PI, 0);
    }
  } else if (theme === 'digital-pop') {
    ctx.fillStyle = el.accentColor;
    ctx.fillRect(0, 0, w, 18);
    ctx.fillStyle = el.bgColor;
    for (let i = 1; i <= 3; i++) ctx.fillRect(w - i * 18, 4, 10, 10);
  } else if (theme === 'quest-board') {
    ctx.rect(11, 11, w - 22, h - 22);
    const shade = ctx.createLinearGradient(0, 0, w, 0);
    shade.addColorStop(0, '#5a2c1740');
    shade.addColorStop(0.15, '#ffffff00');
    shade.addColorStop(0.85, '#ffffff00');
    shade.addColorStop(1, '#5a2c1740');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);
  } else if (theme === 'midnight-rose') {
    ctx.roundRect(11, 11, w - 22, h - 22, 24);
    for (const x of [17, w - 17]) {
      for (const y of [17, h - 17]) {
        ctx.moveTo(x, y - 13);
        ctx.lineTo(x + 11, y);
        ctx.lineTo(x, y + 13);
        ctx.lineTo(x - 11, y);
        ctx.closePath();
      }
    }
  } else if (theme === 'pearl-tide') {
    for (const y of [10, h - 10]) {
      ctx.moveTo(36, y);
      for (let x = 36; x < w - 58; x += 32) {
        ctx.bezierCurveTo(x + 12, y - 10, x + 20, y + 10, x + 32, y);
      }
    }
  } else if (theme === 'summit-pass') {
    for (const x of [0, w - 72]) {
      for (let i = 0; i < 3; i++) {
        ctx.moveTo(x + 4 + i * 18, 18);
        ctx.lineTo(x + 20 + i * 18, 2);
        ctx.moveTo(x + 4 + i * 18, h - 2);
        ctx.lineTo(x + 20 + i * 18, h - 18);
      }
    }
  } else if (theme === 'retro-cinema') {
    ctx.fillStyle = el.accentColor;
    for (let y = 12; y < h - 16; y += 28) {
      for (const x of [6, w - 15]) ctx.fillRect(x, y, 9, 15);
    }
  } else if (theme === 'lunar-orbit') {
    ctx.roundRect(10, 10, w - 20, h - 20, 22);
    for (const y of [10, h - 10]) {
      ctx.moveTo(w / 2 + 6, y);
      ctx.arc(w / 2, y, 6, 0, Math.PI * 2);
    }
  } else if (theme === 'folded-crane') {
    ctx.rect(7, 7, w - 14, h - 14);
    ctx.rect(14, 14, w - 28, h - 28);
  } else if (theme === 'air-letter') {
    for (let x = 8; x < w - 22; x += 32) {
      ctx.fillStyle = x % 64 === 8 ? borderColor : el.accentColor;
      for (const y of [3, h - 12]) {
        ctx.fill(new Path2D(`M${x} ${y} h16 l-6 9 h-16Z`));
      }
    }
  } else if (theme === 'victory-lap') {
    ctx.fillStyle = el.accentColor;
    for (let x = 0; x < w; x += 18) {
      ctx.fillRect(x, 0, 9, 9);
      ctx.fillRect(x + 9, 9, 9, 9);
    }
  } else if (theme === 'twin-keys') {
    ctx.roundRect(9, 9, w - 18, h - 18, 34);
    for (const x of [w / 2 - 9, w / 2 + 9]) {
      ctx.moveTo(x + 11, h - 13);
      ctx.arc(x, h - 13, 11, 0, Math.PI * 2);
    }
  } else if (theme === 'quiet-gallery') {
    ctx.fillStyle = el.accentColor;
    ctx.fillRect(0, 0, 7, h);
    ctx.fillRect(w - 92, h - 9, 92, 9);
  } else if (theme === 'sound-stage') {
    ctx.fillStyle = el.accentColor;
    for (let x = 10; x < w - 10; x += 8) {
      const level = 3 + 13 * Math.abs(Math.sin(x / 31) * Math.sin(x / 11));
      ctx.fillRect(x, h - level, 4, level);
    }
  } else if (theme === 'frost-lace') {
    ctx.roundRect(9, 9, w - 18, h - 18, 24);
    for (let x = 54; x < w - 30; x += 42) {
      for (const y of [9, h - 9]) {
        ctx.moveTo(x + 4, y);
        ctx.arc(x, y, 4, 0, Math.PI * 2);
      }
    }
  } else if (theme === 'time-dial') {
    for (let x = 12; x < w; x += 12) {
      ctx.moveTo(x, h);
      ctx.lineTo(x, h - (x % 60 ? 7 : 16));
    }
  } else if (theme === 'candle-party') {
    const count = Math.max(2, Math.floor((w - 64) / 32));
    const unit = (w - 64) / count;
    for (let i = 0; i < count; i++) {
      const x = 32 + i * unit;
      ctx.fillStyle = i % 2 ? el.accentColor : borderColor;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + unit / 2, i % 2 ? 12 : 16);
      ctx.lineTo(x + unit, 0);
      ctx.fill();
    }
    ctx.beginPath();
  } else if (theme === 'amber-window') {
    ctx.roundRect(10, 10, w - 20, h - 20, 8);
    for (const x of [12, w - 12]) {
      for (const y of [12, h - 12]) {
        ctx.moveTo(x + 5, y);
        ctx.arc(x, y, 5, 0, Math.PI * 2);
      }
    }
  } else if (theme === 'impact-panel') {
    ctx.lineWidth = 8;
    ctx.rect(4, 4, w - 8, h - 8);
    ctx.fillStyle = el.accentColor;
    ctx.fillRect(0, 0, w * 0.35, 13);
  } else if (theme === 'location-scout') {
    ctx.setLineDash([8, 6]);
    ctx.roundRect(10, 10, w - 20, h - 20, 8);
  } else if (theme === 'rain-glass') {
    ctx.roundRect(8, 8, w - 16, h - 16, 30);
    for (let x = 44; x < w - 34; x += 38) {
      ctx.moveTo(x, h - 14);
      ctx.lineTo(x - 5, h - 4);
    }
  } else if (theme === 'sticker-booth') {
    ctx.fillStyle = el.accentColor;
    for (let x = 42; x < w - 30; x += 24) {
      ctx.fillRect(x, 6, 8, 6);
      ctx.fillRect(x, h - 12, 8, 6);
    }
  } else if (theme === 'velvet-ball') {
    ctx.rect(8, 8, w - 16, h - 16);
    for (const x of [14, w - 14]) {
      for (const y of [14, h - 14]) {
        ctx.moveTo(x + 8, y);
        ctx.arc(x, y, 8, 0, 2 * Math.PI);
      }
    }
  } else if (theme === 'dye-sample') {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i === 0 ? el.accentColor : i === 1 ? el.textColor : borderColor;
      ctx.fillRect(i * w / 3, h - 9, w / 3, 9);
    }
  } else if (theme === 'festival-sky') {
    for (let x = 12; x < w; x += 24) {
      ctx.moveTo(x - 8, h - 4);
      ctx.quadraticCurveTo(x, h - 18, x + 8, h - 4);
    }
  } else if (theme === 'quilt-square') {
    ctx.setLineDash([6, 6]);
    ctx.roundRect(9, 9, w - 18, h - 18, 22);
  } else if (theme === 'chess-duet') {
    ctx.fillStyle = el.textColor;
    for (let x = 0; x < w; x += 20) {
      ctx.fillRect(x, 0, 10, 10);
      ctx.fillRect(x + 10, h - 10, 10, 10);
    }
  } else if (theme === 'open-house') {
    ctx.rect(7, 7, w - 14, h - 14);
    for (let x = 22; x < w - 20; x += 20) {
      ctx.moveTo(x, h - 7);
      ctx.lineTo(x, h - (x % 100 === 22 ? 17 : 12));
    }
  } else if (theme === 'paw-parade') {
    for (const y of [9, h - 9]) {
      for (let x = 52; x < w - 32; x += 32) {
        ctx.moveTo(x + 4, y);
        ctx.arc(x, y, 4, 0, Math.PI * 2);
      }
    }
  } else if (theme === 'coffee-break') {
    ctx.fillStyle = borderColor;
    ctx.globalAlpha *= 0.5;
    for (let x = 24; x < w - 24; x += 16) {
      ctx.fillRect(x, 0, 8, 15);
      ctx.fillRect(x, h - 15, 8, 15);
    }
    for (const y of [4, h - 12]) ctx.fillRect(24, y, w - 48, 8);
  } else if (theme === 'guild-press') {
    ctx.lineWidth = 2;
    for (const y of [8, 14, h - 8]) {
      ctx.moveTo(4, y);
      ctx.lineTo(w - 4, y);
    }
  } else if (theme === 'iris-mirror') {
    ctx.roundRect(10, 10, w - 20, h - 20, 22);
    for (const y of [10, h - 10]) {
      ctx.moveTo(w / 2 - 14, y);
      ctx.lineTo(w / 2, y - 8);
      ctx.lineTo(w / 2 + 14, y);
      ctx.lineTo(w / 2, y + 8);
      ctx.closePath();
    }
  } else if (theme === 'thank-you') {
    ctx.lineWidth = 2;
    ctx.roundRect(7, 7, w - 14, h - 14, 30);
    for (const x of [12, w - 12]) {
      for (const y of [22, h - 22]) {
        ctx.moveTo(x + 5, y);
        ctx.arc(x, y, 5, 0, Math.PI * 2);
      }
    }
  } else if (theme === 'take-flight') {
    ctx.fillStyle = el.accentColor;
    for (const x of [2, w - 52]) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 50, 0);
      ctx.lineTo(x + 25, 15);
      ctx.closePath();
      ctx.fill();
    }
    ctx.beginPath();
  } else if (theme === 'mood-dial') {
    for (const y of [12, h - 12]) {
      for (let x = 48; x < w - 40; x += 28) {
        ctx.moveTo(x + 4, y);
        ctx.arc(x, y, 4, 0, Math.PI * 2);
      }
    }
  } else if (theme === 'tailor-turn') {
    ctx.setLineDash([12, 6]);
    ctx.rect(10, 10, w - 20, h - 20);
  } else if (theme === 'cloud-scroll') {
    for (const y of [8, 15, h - 15, h - 8]) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
  } else if (theme === 'duel-signal') {
    for (const y of [0, h - 14]) {
      for (let x = 0; x < w; x += 32) {
        ctx.moveTo(x, y + 14);
        ctx.lineTo(x + 16, y);
      }
    }
  } else if (theme === 'meeting-beacon') {
    ctx.setLineDash([2, 10]);
    ctx.lineCap = 'round';
    ctx.roundRect(11, 11, w - 22, h - 22, 16);
  } else if (theme === 'trio-crest') {
    for (const y of [10, h - 10]) {
      ctx.moveTo(12, y);
      ctx.lineTo(w - 12, y);
      for (const x of [w / 3, w * 2 / 3]) {
        ctx.moveTo(x, y - 8);
        ctx.lineTo(x + 9, y);
        ctx.lineTo(x, y + 8);
        ctx.lineTo(x - 9, y);
        ctx.closePath();
      }
    }
  } else if (theme === 'holy-night') {
    ctx.setLineDash([26, 6, 4, 6]);
    ctx.roundRect(10, 10, w - 20, h - 20, 28);
  } else if (theme === 'heart-link') {
    for (const y of [10, h - 10]) {
      ctx.moveTo(52, y);
      for (let x = 52; x < w - 80; x += 40) {
        ctx.bezierCurveTo(x + 12, y - 12, x + 28, y + 12, x + 40, y);
      }
    }
  } else if (theme === 'lone-quill') {
    ctx.lineWidth = 1;
    for (const x of [8, 14, w - 14, w - 8]) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
  } else if (theme === 'outtake') {
    for (let x = 10; x < w - 20; x += 36) {
      ctx.rect(x, 5, 16, 8);
      ctx.rect(x, h - 13, 16, 8);
    }
  } else if (theme === 'seek-friend') {
    for (const y of [9, h - 9]) {
      for (let x = 12; x < w - 30; x += 40) {
        ctx.moveTo(x, y);
        ctx.lineTo(x + 12, y);
        ctx.moveTo(x + 18, y);
        ctx.lineTo(x + 21, y);
      }
    }
  } else if (theme === 'pumpkin-party') {
    for (let x = 34; x < w - 60; x += 36) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 18, 15);
      ctx.lineTo(x + 36, 0);
    }
  } else if (theme === 'cake-day') {
    ctx.lineCap = 'round';
    ctx.lineWidth = 6;
    ctx.setLineDash([1, 16]);
    ctx.roundRect(10, 10, w - 20, h - 20, 30);
  } else if (theme === 'return-ticket') {
    ctx.setLineDash([6, 6]);
    for (const x of [12, w - 12]) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
  } else if (theme === 'shoe-focus') {
    ctx.lineWidth = 1;
    ctx.rect(8, 8, w - 16, h - 16);
    for (let x = 20; x < w - 15; x += 10) {
      ctx.moveTo(x, h - 8);
      ctx.lineTo(x, h - (x % 50 ? 12 : 18));
    }
  } else if (theme === 'stained-chapel') {
    const mosaic = ['#38bdf844', '#fbbf2444', '#a855f744', '#2dd4bf44'];
    for (let x = 0; x < w; x += 36) {
      ctx.fillStyle = mosaic[(x / 36) % mosaic.length];
      ctx.fillRect(x, 0, 34, 12);
      ctx.fillRect(x, h - 12, 34, 12);
    }
    ctx.roundRect(10, 14, w - 20, h - 28, 8);
  } else if (theme === 'sakura-tea') {
    ctx.roundRect(9, 9, w - 18, h - 18, 22);
    for (const [cx, cy] of [[18, 18], [w - 18, 18], [18, h - 18], [w - 18, h - 18]]) {
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        ctx.moveTo(cx + Math.cos(a) * 6 + 3, cy + Math.sin(a) * 6);
        ctx.arc(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6, 3, 0, Math.PI * 2);
      }
    }
  } else if (theme === 'cyber-neon-hud') {
    ctx.fillStyle = el.accentColor;
    ctx.fillRect(0, 0, w * 0.28, 5);
    ctx.fillRect(w * 0.72, h - 5, w * 0.28, 5);
    ctx.moveTo(14, 14);
    ctx.lineTo(w - 14, 14);
    ctx.lineTo(w - 14, h - 14);
    ctx.lineTo(14, h - 14);
    ctx.closePath();
  } else if (theme === 'tarot-arcana') {
    ctx.rect(8, 8, w - 16, h - 16);
    ctx.rect(14, 14, w - 28, h - 28);
    for (const [cx, cy] of [[24, 24], [w - 24, 24], [24, h - 24], [w - 24, h - 24]]) {
      ctx.moveTo(cx, cy - 8);
      ctx.lineTo(cx + 8, cy);
      ctx.lineTo(cx, cy + 8);
      ctx.lineTo(cx - 8, cy);
      ctx.closePath();
    }
  } else if (theme === 'aquarium-prism') {
    ctx.roundRect(10, 10, w - 20, h - 20, 20);
    for (let x = 28; x < w - 20; x += 48) {
      const r = x % 96 === 28 ? 5 : 3;
      ctx.moveTo(x + r, h - 14);
      ctx.arc(x, h - 14, r, 0, Math.PI * 2);
    }
  } else {
    ctx.setLineDash([9, 7]);
    ctx.roundRect(12, 12, w - 24, h - 24, 16);
  }
  ctx.stroke();
  ctx.restore();
}

// 100×100 のローカル座標で描く。回転と不透明度は通常の図形と共通
export function drawThemeOrnament(ctx: Context, el: ShapeElement) {
  ctx.save();
  ctx.scale(el.width / 100, el.height / 100);
  ctx.fillStyle = el.fillColor;
  ctx.strokeStyle = el.strokeColor;
  ctx.lineWidth = el.strokeWidth * 100 / Math.max(1, el.width);
  const paint = (path: Path2D) => {
    ctx.save();
    ctx.globalAlpha *= el.fillOpacity;
    ctx.fill(path);
    ctx.restore();
    if (el.strokeWidth > 0) ctx.stroke(path);
  };
  const oval = (x: number, y: number, w: number, h: number, angle = 0) => {
    const path = new Path2D();
    path.ellipse(x, y, w, h, angle, 0, Math.PI * 2);
    paint(path);
  };
  if (el.shapeKind === 'hour-hand') {
    oval(50, 50, 46, 46);
    ctx.fillStyle = el.strokeColor;
    paint(new Path2D('M46 14 H54 V48 L77 62 L72 70 L46 54 Z'));
  } else if (el.shapeKind === 'voice-dots') {
    paint(new Path2D('M12 65 Q-17 5 51 9 Q103 8 96 48 Q92 79 45 76 L17 94 L23 72 Z'));
    ctx.fillStyle = el.strokeColor;
    for (const x of [28, 50, 72]) oval(x, 43, 5, 5);
  } else if (el.shapeKind === 'step-arrows') {
    paint(new Path2D('M0 17 H22 L51 50 L22 83 H0 L29 50 Z M45 17 H67 L96 50 L67 83 H45 L74 50Z'));
  } else if (el.shapeKind === 'fabric-snip') {
    paint(new Path2D('M5 9 H95 V73 L80 90 L65 73 L50 90 L35 73 L20 90 L5 73Z'));
    ctx.setLineDash([6, 5]);
    if (el.strokeWidth) ctx.stroke(new Path2D('M10 28 H90'));
  } else if (el.shapeKind === 'door-handle') {
    paint(new Path2D('M34 4 H66 V96 H34 Z'));
    oval(50, 35, 21, 21);
    ctx.fillStyle = el.strokeColor;
    oval(50, 74, 4, 8);
  } else if (el.shapeKind === 'satin-bow') {
    paint(new Path2D('M50 40 L76 90 L61 84 L55 96 L50 56 L39 96 L34 84 L18 90 Z'));
    paint(new Path2D('M50 40 Q-5 -15 6 51 Q9 77 50 45 Q96 78 95 48 Q103 -14 50 40Z'));
    oval(50, 42, 12, 14);
  } else if (el.shapeKind === 'wax-seal') {
    for (let i = 0; i < 12; i++) {
      const t = i * Math.PI / 6;
      oval(50 + 32 * Math.cos(t), 50 + 32 * Math.sin(t), 15, 15);
    }
    oval(50, 50, 39, 39);
    oval(50, 50, 32, 32);
    ctx.fillStyle = el.strokeColor;
    paint(new Path2D('M50 25 L57 43 L75 50 L57 57 L50 75 L43 57 L25 50 L43 43Z'));
  } else if (el.shapeKind === 'chrome-star') {
    const g = ctx.createLinearGradient(0, 0, 45, 100);
    [el.fillColor, '#ffffff', '#6259ad', '#ffffff', el.fillColor].forEach((c, i) => g.addColorStop(i / 4, c));
    ctx.fillStyle = g;
    paint(new Path2D('M50 2 Q56 44 98 50 Q56 56 50 98 Q44 56 2 50 Q44 44 50 2Z'));
  } else if (el.shapeKind === 'gothic-rose') {
    ctx.translate(50, 50);
    for (let i = 0; i < 13; i++) {
      ctx.rotate(2.4);
      oval(0, i * 1.8 - 25, 28 - i * 1.6, 21 - i * 1.3);
    }
  } else if (el.shapeKind === 'leaf-sprig') {
    paint(new Path2D('M12 96 Q51 53 83 14 Q57 56 12 96Z'));
    for (let i = 0; i < 4; i++) {
      oval(21 + i * 15, 64 - i * 15, 10, 16, -0.3);
      oval(40 + i * 15, 79 - i * 15, 15, 9, 0.12);
    }
  } else if (el.shapeKind === 'scallop') {
    paint(new Path2D('M50 88 Q-15 55 10 37 Q8 21 24 21 Q32 6 43 13 Q51 4 59 13 Q74 8 78 23 Q97 24 92 42 Q110 61 50 88Z'));
    for (const x of [12, 24, 42, 59, 78, 91]) {
      const y = 14 + Math.abs(50 - x) * 0.65;
      paint(new Path2D('M50 82 L' + x + ' ' + y));
    }
    ctx.fillStyle = el.strokeColor;
    oval(50, 74, 12, 12);
  } else if (el.shapeKind === 'peak-badge') {
    paint(new Path2D('M50 3 L92 22 V71 L50 97 L8 71 V22Z'));
    ctx.fillStyle = el.strokeColor;
    paint(new Path2D('M16 67 L39 26 L52 48 L63 34 L84 67Z'));
    ctx.fillStyle = el.fillColor;
    paint(new Path2D('M29 49 L39 29 L48 47 L40 43 L36 49Z'));
    oval(59, 23, 5, 5);
    paint(new Path2D('M33 76 H67 M44 82 H56'));
  } else if (el.shapeKind === 'cinema-ticket') {
    ctx.translate(50, 50);
    ctx.rotate(-0.34);
    paint(new Path2D('M-43 -24 H43 V-7 Q30 0 43 7 V24 H-43 V7 Q-30 0 -43 -7Z'));
    ctx.setLineDash([4, 3]);
    paint(new Path2D('M18 -22 V22'));
    ctx.setLineDash([]);
    ctx.fillStyle = el.strokeColor;
    paint(new Path2D('M-11 -16 L-6 -5 L7 -4 L-3 4 L0 16 L-11 10 L-22 16 L-19 4 L-29 -4 L-16 -5Z'));
    paint(new Path2D('M24 -14 H34 M24 14 H34'));
  } else if (el.shapeKind === 'orbit-moon') {
    paint(new Path2D('M66 10 A39 39 0 1 0 89 63 A34 34 0 0 1 66 10Z'));
    paint(new Path2D('M74 16 L77 29 L90 32 L77 35 L74 48 L71 35 L58 32 L71 29Z'));
    ctx.strokeStyle = el.fillColor;
    ctx.beginPath();
    ctx.ellipse(50, 54, 52, 11, -0.44, 0, 2 * Math.PI);
    if (el.strokeWidth) ctx.stroke();
  } else if (el.shapeKind === 'paper-crane') {
    for (const fold of ['M48 69 L3 12 L55 41Z', 'M48 69 L96 32 L66 74Z',
      'M48 69 L22 38 L9 40 L23 28Z', 'M48 69 L79 6 L70 55Z', 'M48 69 L63 50 L66 74Z']) {
      paint(new Path2D(fold));
    }
  } else if (el.shapeKind === 'flight-mark') {
    oval(48, 50, 43, 43);
    oval(48, 50, 37, 37);
    ctx.fillStyle = el.strokeColor;
    paint(new Path2D('M16 56 L39 44 L32 25 L40 23 L55 37 Q90 22 74 39 L58 50 L60 74 L53 78 L45 56 L28 64 L20 70 L18 66 L22 60Z'));
    for (const y of [59, 66, 73]) paint(new Path2D(`M65 ${y} q8 -6 16 0 t16 0`));
  } else if (el.shapeKind === 'laurel-cup') {
    paint(new Path2D('M32 20 H68 Q68 54 54 57 V71 L68 78 H32 L46 71 V57 Q32 54 32 20Z'));
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(50, 0);
      ctx.scale(side, 1);
      paint(new Path2D('M18 26 H30 Q31 44 14 45Z'));
      for (let i = 0; i < 6; i++) {
        const a = i * 0.23;
        oval(42 * Math.cos(a), 45 + 42 * Math.sin(a), 4, 9, a - 0.34);
      }
      ctx.restore();
    }
    ctx.fillStyle = el.strokeColor;
    paint(new Path2D('M50 25 L53 32 L61 33 L55 38 L57 46 L50 42 L43 46 L45 38 L39 33 L47 32Z'));
  } else if (el.shapeKind === 'heart-key') {
    ctx.translate(50, 50);
    ctx.rotate(0.66);
    paint(new Path2D('M-4 -3 H4 V25 H19 V39 H10 V33 H4 V45 H-4Z'));
    paint(new Path2D('M0 0 C-54 -36 -8 -55 0 -36 C8 -55 54 -36 0 0Z'));
    ctx.fillStyle = el.strokeColor;
    oval(0, -24, 6, 6);
  } else if (el.shapeKind === 'gallery-corners') {
    for (let i = 0; i < 4; i++) {
      paint(new Path2D('M2 2 H96 V4 H4 V96 H2Z'));
      ctx.translate(100, 0);
      ctx.rotate(Math.PI / 2);
    }
  } else if (el.shapeKind === 'vinyl-disc') {
    oval(50, 50, 47, 47);
    ctx.fillStyle = el.strokeColor;
    oval(50, 50, 43, 43);
    ctx.strokeStyle = el.fillColor;
    for (const radius of [38, 33, 28, 22]) oval(50, 50, radius, radius);
    ctx.fillStyle = el.fillColor;
    oval(50, 50, 16, 16);
    ctx.fillStyle = el.strokeColor;
    oval(50, 50, 5, 5);
  } else if (el.shapeKind === 'ice-flower') {
    ctx.translate(50, 50);
    for (let i = 0; i < 6; i++) {
      paint(new Path2D('M-3 0 L-3 -24 L-13 -34 L-10 -37 L-3 -31 L0 -48 L3 -31 L10 -37 L13 -34 L3 -24 L3 0Z'));
      ctx.rotate(Math.PI / 3);
    }
    paint(new Path2D('M0 -13 L11 -6 V6 L0 13 L-11 6 V-6Z'));
  } else if (el.shapeKind === 'sun-clock') {
    oval(50, 50, 46, 46);
    ctx.fillStyle = el.strokeColor;
    oval(50, 50, 40, 40);
    ctx.fillStyle = el.fillColor;
    ctx.translate(50, 50);
    ctx.strokeStyle = el.fillColor;
    for (let i = 0; i < 12; i++) {
      paint(new Path2D('M0 -35 V-29'));
      ctx.rotate(Math.PI / 6);
    }
    paint(new Path2D('M-16 -13 L0 -2 L22 -21 L2 2 L-2 2Z'));
    oval(0, 0, 3, 3);
  } else if (el.shapeKind === 'party-cake') {
    oval(50, 82, 45, 8);
    paint(new Path2D('M14 43 H86 V80 H14Z'));
    ctx.fillStyle = el.strokeColor;
    paint(new Path2D('M14 45 Q14 28 50 32 Q86 28 86 45 V56 Q78 67 68 55 Q56 76 44 55 Q32 67 24 55 Q17 65 14 56Z'));
    ctx.fillStyle = el.fillColor;
    paint(new Path2D('M46 22 H54 V43 H46Z M50 4 Q66 24 50 22 Q38 20 50 4Z'));
    for (const x of [28, 72]) oval(x, 35, 7, 8);
  } else if (el.shapeKind === 'brass-lamp') {
    oval(50, 16, 12, 12);
    paint(new Path2D('M18 35 L42 19 H58 L82 35 L73 41 V81 L82 91 H18 L27 81 V41Z'));
    ctx.fillStyle = el.strokeColor;
    paint(new Path2D('M33 41 H67 V79 H33Z'));
    ctx.fillStyle = el.fillColor;
    paint(new Path2D('M49 47 C44 60 32 71 50 77 C66 75 58 59 49 47Z'));
  } else if (el.shapeKind === 'speed-flash') {
    ctx.translate(50, 50);
    for (let i = 0; i < 48; i++) {
      const end = i % 3 === 0 ? -31 : i % 2 === 0 ? -38 : -44;
      paint(new Path2D('M-1 -50 L0 ' + end + ' L1 -50Z'));
      ctx.rotate(Math.PI / 24);
    }
  } else if (el.shapeKind === 'route-pin') {
    paint(new Path2D('M50 94 C43 82 16 61 16 37 A34 34 0 1 1 84 37 C84 61 57 82 50 94Z'));
    ctx.fillStyle = el.strokeColor;
    oval(50, 37, 18, 18);
    ctx.fillStyle = el.fillColor;
    paint(new Path2D('M37 40 H63 V47 H37Z M43 40 V32 L50 26 L57 32 V40Z'));
  } else if (el.shapeKind === 'rain-parasol') {
    ctx.translate(50, 50);
    ctx.rotate(-0.27);
    paint(new Path2D('M-2 -43 H2 V31 Q2 45 14 34 L18 37 Q-2 56 -2 30Z'));
    paint(new Path2D('M-45 4 Q-43 -32 0 -37 Q43 -32 45 4 Q32 -5 22 5 Q11 -4 0 6 Q-11 -4 -22 5 Q-32 -5 -45 4Z'));
    paint(new Path2D('M-22 5 Q-22 -22 0 -37 Q22 -22 22 5 M0 -37 V6'));
    for (const x of [-37, -21, 32]) oval(x, x === -21 ? 28 : 16, 2, 5);
  } else if (el.shapeKind === 'smile-sticker') {
    ctx.translate(50, 50);
    ctx.rotate(-0.22);
    oval(0, 0, 46, 46);
    ctx.fillStyle = '#ffe469';
    oval(0, 0, 40, 40);
    ctx.fillStyle = ctx.strokeStyle = el.fillColor;
    oval(-13, -9, 4, 8);
    oval(13, -9, 4, 8);
    paint(new Path2D('M-24 6 Q0 32 24 6 Q0 43 -24 6Z'));
  } else if (el.shapeKind === 'ball-mask') {
    paint(new Path2D('M50 42 Q33 18 4 16 L12 52 Q25 88 50 63 Q75 88 88 52 L96 16 Q67 18 50 42Z'));
    ctx.fillStyle = el.strokeColor;
    for (const side of [1, -1]) oval(50 + 21 * side, 48, 14, 6, -side * 0.37);
    paint(new Path2D('M50 28 L57 42 L50 56 L43 42Z'));
    for (const side of [1, -1]) {
      for (let i = 0; i < 4; i++) oval(50 + side * (17 + i * 6), 34 - i * 3, 1.4, 1.4);
    }
  } else if (el.shapeKind === 'paint-palette') {
    paint(new Path2D('M72 66 C45 59 76 93 41 91 C-20 82 2 5 52 7 C98 7 111 76 72 66Z'));
    ctx.fillStyle = el.strokeColor;
    oval(40, 68, 8, 8);
    for (const [x, y] of [[20, 48], [33, 29], [55, 22], [76, 40]]) oval(x, y, 7, 7);
  } else if (el.shapeKind === 'festival-burst') {
    ctx.translate(50, 50);
    ctx.strokeStyle = el.fillColor;
    for (let i = 0; i < 24; i++) {
      const radius = i % 2 ? 37 : 46;
      oval(0, -radius, 1.2, 2);
      paint(new Path2D('M0 -12 Q-2 -22 0 -31'));
      if (i % 3 === 0) oval(0, -7, 1, 1);
      ctx.rotate(Math.PI / 12);
    }
  } else if (el.shapeKind === 'sewn-button') {
    oval(50, 50, 46, 46);
    oval(50, 50, 36, 36);
    ctx.fillStyle = el.strokeColor;
    for (const x of [39, 61]) for (const y of [39, 61]) oval(x, y, 5, 5);
    paint(new Path2D('M37 39 L40 37 L63 61 L60 63Z M37 61 L40 63 L63 39 L60 37Z'));
  } else if (el.shapeKind === 'crown-piece') {
    paint(new Path2D('M47 4 H53 V12 H62 V18 H53 V27 H47 V18 H38 V12 H47Z'));
    paint(new Path2D('M35 51 Q5 14 50 28 Q95 14 65 51 L60 58 Q60 76 78 84 V94 H22 V84 Q40 76 40 58Z'));
    paint(new Path2D('M34 51 H66 V58 H34Z M23 84 H77'));
  } else if (el.shapeKind === 'room-chair') {
    paint(new Path2D('M23 66 L19 94 H26 L33 66Z M68 66 L74 94 H81 L78 66Z'));
    paint(new Path2D('M18 56 L14 25 Q14 9 32 9 H68 Q86 9 86 25 L82 56Z'));
    paint(new Path2D('M10 50 Q16 39 25 52 H75 Q84 39 90 50 L86 76 H14Z'));
    ctx.fillStyle = el.strokeColor;
    paint(new Path2D('M27 55 H73 V67 H27Z'));
    for (const x of [35, 65]) oval(x, 30, 2, 2);
  } else if (el.shapeKind === 'kitten-paw') {
    paint(new Path2D('M18 75 C18 60 39 41 50 41 C61 41 82 60 82 75 C82 98 62 84 50 84 C38 84 18 98 18 75Z'));
    oval(14, 42, 10, 14, -0.45);
    oval(36, 22, 11, 15, -0.12);
    oval(64, 22, 11, 15, 0.12);
    oval(86, 42, 10, 14, 0.45);
  } else if (el.shapeKind === 'latte-cup') {
    oval(50, 81, 45, 8);
    oval(80, 51, 16, 14);
    ctx.fillStyle = el.strokeColor;
    oval(80, 51, 10, 8);
    ctx.fillStyle = el.fillColor;
    paint(new Path2D('M10 36 H79 Q76 80 50 80 H39 Q14 80 10 36Z'));
    oval(44, 36, 34, 9);
    ctx.fillStyle = el.strokeColor;
    paint(new Path2D('M44 38 Q24 29 44 34 Q64 29 44 38Z'));
    ctx.strokeStyle = el.fillColor;
    for (const x of [30, 44, 58]) {
      ctx.beginPath();
      ctx.moveTo(x, 23);
      ctx.bezierCurveTo(x - 12, 14, x + 10, 13, x, 4);
      if (el.strokeWidth > 0) ctx.stroke();
    }
  } else if (el.shapeKind === 'extra-edition') {
    ctx.translate(50, 50);
    ctx.rotate(-0.17);
    paint(new Path2D('M-47 -23 H47 V23 H-47Z'));
    ctx.strokeRect(-43, -19, 86, 38);
    ctx.font = 'bold 30px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = el.strokeColor;
    ctx.fillText('号 外', 0, 1, 78);
  } else if (el.shapeKind === 'gem-mirror') {
    ctx.translate(50, 50);
    ctx.rotate(0.34);
    paint(new Path2D('M-4 6 H4 L7 44 Q0 52 -7 44Z'));
    oval(0, -14, 30, 34);
    ctx.fillStyle = el.strokeColor;
    oval(0, -14, 24, 28);
    ctx.fillStyle = el.fillColor;
    paint(new Path2D('M-5 -36 L-1 -20 L13 -16 L-1 -12 L-5 2 L-9 -12 L-22 -16 L-9 -20Z'));
    oval(12, -30, 3, 3);
  } else if (el.shapeKind === 'bouquet-wrap') {
    paint(new Path2D('M8 33 L49 96 L94 28 L48 48Z'));
    for (const [x, y] of [[24, 34], [50, 21], [76, 32], [50, 46]]) {
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 2 / 5;
        oval(x + Math.cos(a) * 10, y + Math.sin(a) * 10, 8, 8);
      }
      oval(x, y, 5, 5);
    }
    paint(new Path2D('M50 72 Q7 47 22 79 L50 72 Q96 47 77 80Z'));
  } else if (el.shapeKind === 'glider-trail') {
    paint(new Path2D('M14 33 L97 5 L72 75 L51 54 L37 68 L37 44Z'));
    paint(new Path2D('M37 68 L48 50 L97 5 L37 44Z'));
    ctx.strokeStyle = el.fillColor;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(0, 96);
    ctx.bezierCurveTo(48, 96, 5, 80, 33, 70);
    if (el.strokeWidth > 0) ctx.stroke();
  } else if (el.shapeKind === 'smile-dial') {
    oval(50, 50, 46, 46);
    ctx.fillStyle = el.strokeColor;
    oval(32, 40, 4, 8);
    paint(new Path2D('M56 42 Q67 22 80 41 Q67 35 56 42 M24 59 Q50 81 76 59 Q52 96 24 59'));
  } else if (el.shapeKind === 'tailor-hanger') {
    paint(new Path2D('M38 21 C38 -2 74 3 60 24 L53 31 V38 L95 60 V66 H5 V60 L47 38 V28 C70 10 42 7 44 21 Z M21 59 H79 L50 44 Z'));
    paint(new Path2D('M8 72 Q36 91 74 76 L68 69 L95 74 L79 95 L78 84 Q28 99 8 72'));
  } else if (el.shapeKind === 'scroll-gold-cloud') {
    for (const [x, y, width] of [[25, 24, 72], [4, 44, 90], [0, 64, 63]]) {
      const band = new Path2D();
      band.roundRect(x, y, width, 12, 6);
      paint(band);
    }
    paint(new Path2D('M43 25 L55 25 L40 55 H28 Z M60 45 H73 L58 75 H45 Z'));
  } else if (el.shapeKind === 'duel-bolt') {
    paint(new Path2D('M0 38 H100 L79 62 H0 L19 50 Z'));
    paint(new Path2D('M54 2 H84 L55 38 H78 L15 98 L39 56 H20 Z'));
  } else if (el.shapeKind === 'spot-pin') {
    oval(50, 89, 30, 6);
    paint(new Path2D('M50 88 C37 71 16 51 16 35 A34 34 0 1 1 84 35 C84 51 63 72 50 88Z'));
    ctx.fillStyle = el.strokeColor;
    oval(50, 35, 13, 13);
  } else if (el.shapeKind === 'triple-shield') {
    paint(new Path2D('M50 3 Q70 16 93 11 Q96 76 50 97 Q4 76 7 11 Q30 16 50 3Z'));
    ctx.fillStyle = el.strokeColor;
    for (const [x, y] of [[30, 36], [70, 36], [50, 60]]) {
      const star = new Path2D();
      star.moveTo(x, y - 13);
      star.lineTo(x + 8, y);
      star.lineTo(x, y + 13);
      star.lineTo(x - 8, y);
      star.closePath();
      paint(star);
    }
  } else if (el.shapeKind === 'holly-spray') {
    paint(new Path2D('M49 57 Q25 60 18 47 Q26 37 4 21 Q25 26 31 12 Q37 31 47 26 Z'));
    paint(new Path2D('M51 57 Q75 60 82 47 Q74 37 96 21 Q75 26 69 12 Q63 31 53 26 Z'));
    ctx.fillStyle = '#c72232';
    oval(38, 59, 12, 12);
    oval(62, 59, 12, 12);
    oval(50, 78, 12, 12);
  } else if (el.shapeKind === 'heart-loop') {
    paint(new Path2D('M1 72 Q70 75 84 36 C99 1 55 7 49 32 C30 3 4 23 19 48 Q36 79 98 82 Q39 71 25 45 C14 24 37 18 50 44 C60 13 92 12 76 38 Q58 67 1 72Z'));
  } else if (el.shapeKind === 'ink-quill') {
    paint(new Path2D('M8 91 L31 55 Q38 12 96 4 L83 29 L68 34 L80 35 Q66 61 39 58 Z'));
    paint(new Path2D('M6 94 Q82 71 58 83 Q43 94 96 82 Q43 99 52 86 Z'));
  } else if (el.shapeKind === 'take-board') {
    paint(new Path2D('M6 40 L89 6 L95 21 L12 54 Z M6 43 H94 V92 H6 Z'));
    ctx.fillStyle = el.strokeColor;
    for (const x of [16, 40, 64]) {
      ctx.save();
      ctx.translate(6, 40);
      ctx.rotate(-0.39);
      paint(new Path2D('M' + x + ' 1 l9 0 -8 13 h-9 Z'));
      ctx.restore();
    }
    paint(new Path2D('M14 58 H86 V62 H14 Z M14 74 H65 V78 H14 Z'));
  } else if (el.shapeKind === 'seek-glass') {
    paint(new Path2D('M56 65 L66 55 L96 84 L85 95 Z'));
    oval(40, 40, 36, 36);
    ctx.fillStyle = el.strokeColor;
    paint(new Path2D('M26 32 C25 11 59 13 55 33 Q54 39 43 45 V48 H36 V41 Q53 28 42 25 Q35 22 33 32 Z'));
    oval(40, 58, 4, 4);
  } else if (el.shapeKind === 'pumpkin-bat') {
    paint(new Path2D('M43 44 Q52 28 43 19 L56 16 L54 41 Z'));
    oval(50, 63, 44, 30);
    oval(50, 63, 24, 31);
    ctx.fillStyle = el.strokeColor;
    paint(new Path2D('M21 59 L31 47 L39 60 Z M61 60 L69 47 L79 59 Z M23 70 L41 73 V79 H49 V73 L77 69 Q50 97 23 70Z'));
    paint(new Path2D('M58 4 L77 11 L80 6 L84 12 L99 7 Q90 14 91 23 Q82 19 78 27 Q74 18 66 20Z'));
  } else if (el.shapeKind === 'berry-cake') {
    paint(new Path2D('M8 47 H92 V87 H8 Z M3 90 H97 V96 H3 Z M44 15 H56 V43 H44 Z'));
    oval(50, 8, 4, 6);
    oval(25, 37, 10, 11);
    oval(75, 37, 10, 11);
    ctx.fillStyle = el.strokeColor;
    paint(new Path2D('M9 49 H91 V65 Q84 76 76 61 Q63 53 56 67 Q47 80 39 63 Q29 53 22 65 Q13 76 9 62 Z'));
  } else if (el.shapeKind === 'ticket-stub') {
    paint(new Path2D('M3 20 H97 V41 A9 9 0 0 0 97 59 V80 H3 V59 A9 9 0 0 0 3 41Z'));
    ctx.fillStyle = el.strokeColor;
    paint(new Path2D('M16 38 H48 V31 L61 41 L48 51 V44 H16 Z M61 57 H29 V50 L16 60 L29 70 V63 H61 Z'));
    for (let y = 25; y < 80; y += 10) oval(73, y, 1, 1);
  } else if (el.shapeKind === 'lace-boot') {
    paint(new Path2D('M16 9 H56 L55 49 Q60 62 83 65 Q98 67 94 83 H15 L18 57 Z M15 85 H94 V92 H51 L36 87 V93 H15 Z'));
    ctx.fillStyle = el.strokeColor;
    for (let y = 20; y <= 50; y += 10) {
      paint(new Path2D('M34 ' + y + ' l22 -4 v3 l-22 4Z'));
    }
  } else if (el.shapeKind === 'stained-rosette') {
    oval(50, 50, 46, 46);
    ctx.translate(50, 50);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? el.fillColor : '#38bdf8';
      oval(0, -24, 9, 17);
      ctx.rotate(Math.PI / 4);
    }
    ctx.fillStyle = el.strokeColor;
    oval(0, 0, 12, 12);
  } else if (el.shapeKind === 'sakura-wagashi') {
    ctx.translate(50, 50);
    for (let i = 0; i < 5; i++) {
      paint(new Path2D('M0 -6 C-16 -18 -18 -40 -5 -44 L0 -36 L5 -44 C18 -40 16 -18 0 -6Z'));
      ctx.rotate((Math.PI * 2) / 5);
    }
    ctx.fillStyle = el.strokeColor;
    oval(0, 0, 9, 9);
  } else if (el.shapeKind === 'cyber-prism') {
    paint(new Path2D('M50 4 L90 27 V73 L50 96 L10 73 V27 Z'));
    ctx.fillStyle = el.strokeColor;
    paint(new Path2D('M50 18 L77 34 V66 L50 82 L23 66 V34 Z'));
    ctx.fillStyle = '#e879f9';
    paint(new Path2D('M50 32 L66 50 L50 68 L34 50 Z'));
  } else if (el.shapeKind === 'arcana-star') {
    oval(50, 50, 44, 44);
    ctx.translate(50, 50);
    ctx.fillStyle = el.strokeColor;
    oval(0, 0, 36, 36);
    ctx.fillStyle = el.fillColor;
    for (let i = 0; i < 8; i++) {
      paint(new Path2D('M0 -34 L5 -8 L0 -2 L-5 -8 Z'));
      ctx.rotate(Math.PI / 4);
    }
    oval(0, 0, 7, 7);
  } else if (el.shapeKind === 'aqua-jelly') {
    paint(new Path2D('M14 48 C14 14 86 14 86 48 Q70 55 50 51 Q30 55 14 48Z'));
    ctx.strokeStyle = el.fillColor;
    for (const x of [28, 42, 58, 72]) {
      paint(new Path2D(`M${x} 52 Q${x - 6} 68 ${x + 2} 86`));
    }
    ctx.fillStyle = el.strokeColor;
    oval(22, 22, 5, 5);
    oval(78, 16, 4, 4);
    oval(84, 72, 6, 6);
  }
  ctx.restore();
}

const TEXTURE_COLORS: Partial<Record<TextTextureType, string[]>> = {
  gummy: ['#fff2fd', '#ff80b0', '#db347c', '#ffc2ef'],
  whip: ['#ffffff', '#ffe7cf', '#ffffff', '#f7d6e8'],
  brand: ['#361508', '#ae5728', '#3f1808'],
  chrome: ['#242b56', '#ffffff', '#8297ce', '#151239', '#f5ffff', '#6874ba'],
  aurora: ['#53fbfd', '#fee6ff', '#ac7eff', '#faffaa', '#91ffde'],
  obsidian: ['#090717', '#615579', '#181125', '#02030b'],
  ruby: ['#ffbcca', '#9f0224', '#ff2e56', '#550519'],
  'silver-foil': ['#9a95a9', '#ffffff', '#b4abc2', '#fff8ff'],
  wood: ['#814826', '#cd935a', '#794728'],
};

export function drawThemeTexture(ctx: Context, texture: TextTextureType, w: number, h: number, rand: (i: number) => number) {
  const colors = TEXTURE_COLORS[texture];
  if (colors) {
    const g = ctx.createLinearGradient(0, 0, texture === 'aurora' ? w : 0, h);
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  if (texture === 'ink' || texture === 'brand' || texture === 'silver-foil') {
    ctx.fillStyle = '#fff9d966';
    for (let i = 0; i < 1900; i++) ctx.fillRect(rand(2 * i) * w, rand(2 * i + 1) * h, 3, 1.5);
  } else if (texture === 'wood' || texture === 'whip') {
    ctx.strokeStyle = texture === 'wood' ? '#411c1555' : '#ffffffbb';
    for (let y = 0; y < h; y += 7) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w / 3, y + 32 * rand(y), w * 0.7, y - 24, w, y);
      ctx.stroke();
    }
  } else if (texture === 'pencil' || texture === 'stitch') {
    ctx.strokeStyle = '#ffffff88';
    const stitch = texture === 'stitch';
    if (stitch) ctx.setLineDash([7, 4]);
    for (let x = -h; x < w; x += stitch ? 6 : 3) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h + (stitch ? 0 : rand(x) * 18), h);
      ctx.stroke();
    }
  }
}
