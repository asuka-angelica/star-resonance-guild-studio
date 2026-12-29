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
  if (theme === 'pearl-tide') {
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
  } else if (theme === 'sugar-dream') {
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
  if (el.shapeKind === 'scallop') {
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
