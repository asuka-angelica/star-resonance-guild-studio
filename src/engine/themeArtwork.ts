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
  if (theme === 'location-scout') {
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
  if (el.shapeKind === 'route-pin') {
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
