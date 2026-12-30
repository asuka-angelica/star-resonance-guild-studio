import {
  ASPECT_CONFIG, CanvasElement, DEFAULT_GUILD_INFO, ImageElement, ShapeElement, TextElement,
} from '../types/editor';
import type { TemplateDefinition } from './templates';

type Box = [x: number, y: number, width: number, height: number];

function position(label: string, [x, y, width, height]: Box) {
  return {
    id: `portrait_${Math.random().toString(36).slice(2, 9)}`,
    label, x, y, width, height, rotation: 0, opacity: 1, visible: true, locked: false,
  };
}

function portrait(label: string, box: Box, options: Partial<ImageElement> = {}): ImageElement {
  return {
    ...position(label, box),
    type: 'image', assetId: '', placeholderLabel: label, frameStyle: 'none',
    borderRadius: 0, borderColor: '#ffffff', borderWidth: 0, shadowEnabled: false,
    cropX: 0, cropY: 0, cropZoom: 1, brightness: 100, contrast: 100, blur: 0,
    ...options,
  };
}

function shape(label: string, box: Box, color: string, options: Partial<ShapeElement> = {}): ShapeElement {
  return {
    ...position(label, box), type: 'shape', shapeKind: 'rect',
    fillColor: color, fillOpacity: 1, strokeColor: color, strokeWidth: 0, borderRadius: 0,
    ...options,
  };
}

interface Issue {
  slug: string;
  title: string;
  description: string;
  accentGradient: string;
  paper: string;
  aspectRatio: '4:5' | '9:16';
  compose: () => CanvasElement[];
}

export function fashionPortraits(
  createBaseText: (options: Partial<TextElement>) => TextElement
): TemplateDefinition[] {
  function type(
    value: string, box: Box, fontSize: number, color: string, fontFamily: string,
    options: Partial<TextElement> = {}
  ) {
    return createBaseText({
      ...position(value.replaceAll('\n', ' '), box), text: value, fontFamily, fontSize, color,
      fitToBox: true, lineHeight: 1.1, letterSpacing: 0,
      innerStrokeEnabled: false, shadowEnabled: false, ...options,
    });
  }

  const ivory = '#fff8e7';
  const plum = '#581437';
  const blue = '#133a9e';
  const coral = '#ff684e';
  const issues: Issue[] = [
    {
      slug: 'length', title: '丈の余韻', paper: ivory, aspectRatio: '4:5',
      description: '足元まで入る縦長の全身写真に。和文の背と細い脇見出しが、服の縦の線を引き立てます。',
      accentGradient: 'from-amber-50 to-stone-800',
      compose: () => [
        portrait('靴まで入る全身の立ち姿', [220, 0, 760, 1350]),
        shape('背の綴じ線', [26, 40, 3, 1270], '#27261f'),
        type('衣景', [39, 36, 170, 345], 137, '#27261f', 'Shippori Mincho',
          { writingMode: 'vertical', letterSpacing: 22 }),
        type('01', [40, 394, 163, 105], 76, '#b13624', 'Cormorant Garamond'),
        type('丈の余韻', [50, 806, 148, 503], 92, '#27261f', 'Zen Old Mincho',
          { writingMode: 'vertical', letterSpacing: 36 }),
        type('裾と靴のちょうどいい距離', [984, 56, 92, 1200], 46, '#27261f', 'Shippori Mincho',
          { writingMode: 'vertical', letterSpacing: 24, fontWeight: 400 }),
      ],
    },
    {
      slug: 'lens', title: '顔まわりの研究', paper: '#ffe3db', aspectRatio: '4:5',
      description: '帽子や髪を手鏡のような丸窓に。縦長の人物写真の上部を大きく見せます。',
      accentGradient: 'from-pink-100 to-rose-950',
      compose: () => [
        shape('鏡の持ち手', [740, 873, 76, 460], plum, { rotation: -34, borderRadius: 38 }),
        portrait('髪・帽子・耳元のアップ', [65, 206, 918, 918],
          { frameStyle: 'circle', borderWidth: 13, borderColor: plum, portraitFocus: true }),
        type('FACE STUDY', [14, 0, 1024, 195], 139, plum, 'Cormorant Garamond',
          { curveStrength: 19, letterSpacing: 4 }),
        type('02', [59, 1015, 158, 105], 77, plum, 'IM Fell English'),
        type('髪色から選ぶ、\nわたしの帽子。', [48, 1113, 668, 208], 83, plum, 'Kaisei Decol',
          { align: 'left' }),
      ],
    },
    {
      slug: 'motion', title: '動きのかたち', paper: '#161520', aspectRatio: '9:16',
      description: '歩く姿やターンの一瞬に。誌名の傾きと二本の軌跡で布の動きを追います。',
      accentGradient: 'from-orange-500 to-neutral-900',
      compose: () => [
        portrait('歩く・振り向く・踊る', [0, 0, 1080, 1920]),
        shape('左端の陰影', [0, 0, 390, 1920], '#150924',
          { shapeKind: 'gradient-fade', fadeDirection: 'left', fillOpacity: 0.8 }),
        shape('誌名の陰影', [0, 950, 1080, 970], '#100921',
          { shapeKind: 'gradient-fade', fadeDirection: 'bottom', fillOpacity: 0.97 }),
        type('03', [36, 40, 188, 138], 108, ivory, 'Montserrat'),
        type('踊るシルエット', [43, 207, 129, 860], 79, ivory, 'Dela Gothic One',
          { writingMode: 'vertical', letterSpacing: 20 }),
        shape('軌跡・太', [24, 1420, 1032, 21], coral, { rotation: -11 }),
        shape('軌跡・細', [354, 1352, 702, 6], coral, { rotation: -11 }),
        type('SWING', [31, 1457, 1018, 305], 249, ivory, 'Montserrat', { rotation: -11 }),
        type('動くたび、服のかたちが変わる。', [228, 1813, 808, 92], 47, ivory,
          'Zen Kaku Gothic New', { align: 'right' }),
      ],
    },
    {
      slug: 'duet', title: 'ふたつの色', paper: '#f7f1df', aspectRatio: '4:5',
      description: '主役の色と小物の色を左右の半円で比較。図形の色と色名を手持ちの服に合わせて編集できます。',
      accentGradient: 'from-blue-800 to-orange-400',
      compose: () => [
        shape('主役の色', [0, 14, 840, 840], blue, { borderRadius: 420 }),
        shape('差し色', [546, 717, 524, 524], coral, { borderRadius: 262 }),
        portrait('二色を使った全身コーデ', [237, 82, 658, 1170]),
        type('色', [30, 281, 197, 218], 172, ivory, 'Kaisei Tokumin'),
        type('の', [46, 490, 175, 151], 110, ivory, 'Kaisei Tokumin'),
        type('比率', [901, 859, 136, 297], 107, '#22111a', 'Kaisei Tokumin',
          { writingMode: 'vertical', letterSpacing: 20 }),
        type('04', [911, 63, 145, 110], 89, blue, 'Montserrat'),
        type('TINT', [18, 879, 202, 106], 61, blue, 'Montserrat'),
        type('青を着て、コーラルをひとさじ。', [40, 1256, 1000, 85], 49, '#22111a',
          'Shippori Mincho', { align: 'left' }),
      ],
    },
    {
      slug: 'mirror', title: '鏡の記録', paper: '#13352e', aspectRatio: '9:16',
      description: '自分のコーデを日記の表紙に。鏡に書くように時刻とひとことを添えます。',
      accentGradient: 'from-emerald-950 to-yellow-100',
      compose: () => [
        portrait('今日の鏡に映る私', [82, 142, 916, 1628],
          { frameStyle: 'rounded', borderRadius: 120 }),
        shape('鏡の映り込み', [82, 957, 916, 813], '#13352e',
          { shapeKind: 'gradient-fade', fadeDirection: 'bottom', fillOpacity: 0.96 }),
        type('MY FIT DIARY', [66, 8, 714, 127], 88, '#e5ff9b', 'Montserrat',
          { align: 'left', letterSpacing: 2 }),
        type('Nº 05', [778, 23, 228, 104], 56, ivory, 'Cormorant Garamond', { align: 'right' }),
        type('今日は\nこの服で。', [125, 1128, 857, 356], 137, ivory, 'Yomogi',
          { align: 'left', rotation: -6, shadowEnabled: true }),
        type('just me', [415, 1440, 529, 185], 146, '#e5ff9b', 'Caveat', { rotation: -9 }),
        type('08 : 15', [78, 1788, 366, 106], 72, ivory, 'DotGothic16', { align: 'left' }),
        type('お出かけ前の一着', [460, 1793, 544, 101], 52, ivory, 'Klee One', { align: 'right' }),
      ],
    },
  ];

  return issues.map(({ slug, title, paper, description, accentGradient, aspectRatio, compose }) => {
    const name = '装いの表紙・' + title;
    return {
      id: 'fashion-portrait-' + slug,
      category: 'free',
      collectionGroup: 'magazine',
      name, description, accentGradient, aspectRatio,
      tags: ['表紙', 'SS1枚', title],
      buildProject: (guild = DEFAULT_GUILD_INFO) => {
        const now = Date.now();
        const { width, height } = ASPECT_CONFIG[aspectRatio];
        return {
          id: `proj_${Math.random().toString(36).slice(2, 9)}`,
          name, aspectRatio, width, height,
          guildInfo: { ...guild },
          createdAt: now, updatedAt: now,
          background: {
            type: 'solid', color: paper, gradientFrom: paper, gradientTo: paper,
            gradientAngle: 0, imageZoom: 1, imageOffsetX: 0, imageOffsetY: 0,
            imageBlur: 0, imageBrightness: 100,
            overlayType: 'none', overlayColor: '#000000', overlayOpacity: 0,
          },
          elements: compose(),
        };
      },
    };
  });
}
