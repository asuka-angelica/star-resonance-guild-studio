import {
  ASPECT_CONFIG,
  CanvasElement,
  DEFAULT_GUILD_INFO,
  ImageElement,
  ShapeElement,
  TextElement,
} from '../types/editor';
import type { TemplateDefinition } from './templates';

type Bounds = [x: number, y: number, width: number, height: number];

function position(label: string, [x, y, width, height]: Bounds) {
  return {
    id: `cover_${Math.random().toString(36).slice(2, 9)}`,
    label,
    x, y, width, height,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
  };
}

function image(label: string, bounds: Bounds, frameStyle: ImageElement['frameStyle'] = 'none'): ImageElement {
  return {
    ...position(label, bounds),
    type: 'image',
    assetId: '',
    placeholderLabel: label,
    frameStyle,
    borderRadius: 24,
    borderColor: '#ffffff',
    borderWidth: 0,
    shadowEnabled: false,
    cropX: 0,
    cropY: 0,
    cropZoom: 1,
    brightness: 100,
    contrast: 100,
    blur: 0,
  };
}

function panel(label: string, bounds: Bounds, color: string, radius = 0): ShapeElement {
  return {
    ...position(label, bounds),
    type: 'shape',
    shapeKind: 'rect',
    fillColor: color,
    fillOpacity: 1,
    strokeColor: color,
    strokeWidth: 0,
    borderRadius: radius,
  };
}

interface Layout extends Omit<TemplateDefinition, 'buildProject'> {
  color: string;
  layers: () => CanvasElement[];
}

export function fashionCovers(createBaseText: (options: Partial<TextElement>) => TextElement): TemplateDefinition[] {
  const ivory = '#fff2d4';
  const ink = '#2e2017';
  const acid = '#dfff48';
  const berry = '#982348';
  const blush = '#ffdae3';
  const pearl = '#ecedff';
  const full: Bounds = [0, 0, 1080, 1350];

  function text(
    value: string,
    bounds: Bounds,
    fontSize: number,
    color: string,
    fontFamily = 'Zen Kaku Gothic New',
    align: TextElement['align'] = 'center'
  ): TextElement {
    return createBaseText({
      ...position(value.replaceAll('\n', ' '), bounds),
      text: value,
      fontFamily, fontSize, color, align,
      lineHeight: 1.15,
      letterSpacing: 0,
      innerStrokeEnabled: false,
      shadowEnabled: false,
    });
  }

  function shade(direction: 'top' | 'bottom'): ShapeElement {
    return {
      ...panel('文字背景の陰影', [0, direction === 'top' ? 0 : 790, 1080, 560], '#140f21'),
      shapeKind: 'gradient-fade',
      fadeDirection: direction,
      fillOpacity: 0.72,
    };
  }

  const layouts: Layout[] = [
    {
      id: 'cover-floral',
      name: '雑誌表紙・花のモード',
      category: 'free',
      aspectRatio: '4:5',
      description: '顔を右寄りに置き、左下に短い見出しを添えるモード誌風の表紙。',
      accentGradient: 'from-rose-900 to-amber-200',
      tags: ['表紙', 'モード', 'SS1枚'],
      color: '#4a2330',
      layers: () => [
        image('表紙のポートレート', full),
        shade('top'),
        shade('bottom'),
        text('BLOOM', [20, 0, 1040, 320], 244, ivory, 'Cormorant Garamond'),
        text('01　 /　 THE FLOWER ISSUE', [60, 306, 960, 62], 34, ivory, 'Montserrat', 'right'),
        text('花を、\nまとう。', [58, 855, 900, 330], 128, ivory, 'Shippori Mincho', 'left'),
        panel('見出しの罫線', [64, 1214, 952, 3], ivory),
        text('私の横顔に、春が来た。', [64, 1230, 956, 90], 42, ivory, 'Zen Old Mincho', 'left'),
      ],
    },
    {
      id: 'cover-casual',
      name: '雑誌表紙・休日カジュアル',
      category: 'free',
      aspectRatio: '4:5',
      description: '生成りの余白と大きな欧文タイトル。お気に入りの小物を主役に。',
      accentGradient: 'from-amber-100 to-orange-800',
      tags: ['表紙', 'カジュアル', 'SS1枚'],
      color: '#fff4dc',
      layers: () => [
        image('休日のコーデ', [48, 304, 984, 894]),
        text('Off Duty', [24, 0, 1032, 255], 205, ink, 'IM Fell English'),
        text('THE EVERYDAY STYLE BOOK　　 /　　 OCT.　10', [36, 232, 1008, 60], 31, ink, 'Montserrat'),
        { ...text('Boyish\nmood', [76, 875, 864, 295], 112, '#ffe984', 'IM Fell English', 'left'),
          shadowEnabled: true },
        text('今日は、キャップから決める。', [40, 1216, 1000, 108], 52, ink, 'Shippori Mincho'),
      ],
    },
    {
      id: 'cover-street',
      name: '雑誌表紙・ネオンストリート',
      category: 'free',
      aspectRatio: '4:5',
      description: 'ライム色の極太見出しで、髪色やコーデの変化を大胆に見せます。',
      accentGradient: 'from-lime-300 to-slate-900',
      tags: ['表紙', 'ストリート', 'SS1枚'],
      color: '#171717',
      layers: () => [
        image('ヘアスタイルのアップ', full),
        shade('top'),
        shade('bottom'),
        text('HAIR', [28, 0, 860, 340], 255, acid, 'Dela Gothic One', 'left'),
        text('03\nMAR.', [890, 45, 160, 165], 49, acid, 'Montserrat', 'right'),
        text('髪、\n着替えた。', [42, 836, 1020, 365], 138, acid, 'Dela Gothic One', 'left'),
        panel('特集帯', [0, 1244, 1080, 106], acid),
        text('HAIR & STYLE　 /　 ミント色の新しい私', [48, 1250, 990, 90], 41, '#171717', 'Zen Kaku Gothic New', 'left'),
      ],
    },
    {
      id: 'cover-pair',
      name: '雑誌表紙・ふたりのリンクコーデ',
      category: 'free',
      aspectRatio: '4:5',
      description: '横長のツーショットをピンクの上下帯で包み、手書き風の題字を添えます。',
      accentGradient: 'from-pink-200 to-rose-700',
      tags: ['表紙', 'ペア', 'SS1枚'],
      color: blush,
      layers: () => [
        image('ふたりのコーデ', [0, 284, 1080, 770]),
        text('Two of us', [32, 0, 1016, 235], 195, berry, 'Caveat'),
        text('06　 JUNE　 /　 SPECIAL EDITION', [50, 218, 980, 58], 32, berry, 'Montserrat'),
        { ...text('おそろいの、\nその先。', [42, 965, 982, 276], 105, berry, 'M PLUS Rounded 1c', 'right'),
          innerStrokeEnabled: true, innerStrokeColor: blush, innerStrokeWidth: 16 },
        text('ふたりで選んだ、夏の白。　　PAIR LOOK BOOK', [24, 1254, 1032, 70], 37, berry),
      ],
    },
    {
      id: 'cover-night',
      name: '雑誌表紙・夜のジュエル',
      category: 'free',
      aspectRatio: '4:5',
      description: '右側に余白がある夜の一枚に。縦書きの明朝と銀色の題字を重ねます。',
      accentGradient: 'from-indigo-950 to-slate-300',
      tags: ['表紙', '夜景', 'SS1枚'],
      color: '#15142c',
      layers: () => [
        image('夜のポートレート', full),
        shade('top'),
        shade('bottom'),
        { ...text('NIGHT', [24, 0, 1032, 290], 198, pearl, 'Cinzel'), letterSpacing: 26 },
        text('12　 /　 THE JEWEL ISSUE', [50, 289, 970, 60], 33, pearl, 'Montserrat', 'right'),
        { ...text('光を\nひと粒。', [775, 390, 245, 600], 80, pearl, 'Shippori Mincho'),
          writingMode: 'vertical', letterSpacing: 10, shadowEnabled: true },
        text('Midnight Blue', [36, 1100, 1008, 210], 136, pearl, 'Cormorant Garamond'),
      ],
    },
  ];


  return layouts.map(({ color, layers, ...template }) => ({
    ...template,
    buildProject: (guild = DEFAULT_GUILD_INFO) => {
      const now = Date.now();
      const { width, height } = ASPECT_CONFIG[template.aspectRatio];
      return {
        id: `proj_${Math.random().toString(36).slice(2, 9)}`,
        name: template.name,
        aspectRatio: template.aspectRatio,
        width, height,
        guildInfo: { ...guild },
        createdAt: now,
        updatedAt: now,
        background: {
          type: 'solid',
          color,
          gradientFrom: color,
          gradientTo: color,
          gradientAngle: 0,
          imageZoom: 1,
          imageOffsetX: 0,
          imageOffsetY: 0,
          imageBlur: 0,
          imageBrightness: 100,
          overlayType: 'none',
          overlayColor: '#000000',
          overlayOpacity: 0,
        },
        elements: layers(),
      };
    },
  }));
}
