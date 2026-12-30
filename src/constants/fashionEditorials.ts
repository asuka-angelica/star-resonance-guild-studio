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
type Feature = Pick<TemplateDefinition, 'id' | 'name' | 'description' | 'accentGradient'> & {
  aspectRatio: '4:5' | '9:16';
  paper: string;
  layers: () => CanvasElement[];
  photos: number;
};

function position(label: string, [x, y, width, height]: Bounds) {
  return {
    id: 'feature_' + Math.random().toString(36).slice(2, 9),
    x, y, width, height, label,
    rotation: 0, opacity: 1, visible: true, locked: false,
  };
}

function photo(label: string, bounds: Bounds, options: Partial<ImageElement> = {}): ImageElement {
  return {
    ...position(label, bounds),
    type: 'image', assetId: '', placeholderLabel: label,
    frameStyle: 'none', borderRadius: 0, borderWidth: 0, borderColor: '#ffffff',
    shadowEnabled: false, cropX: 0, cropY: 0, cropZoom: 1,
    brightness: 100, contrast: 100, blur: 0,
    ...options,
  };
}

function rule(label: string, bounds: Bounds, color: string): ShapeElement {
  return {
    ...position(label, bounds),
    type: 'shape', shapeKind: 'rect', fillColor: color, fillOpacity: 1,
    strokeColor: color, strokeWidth: 0, borderRadius: 0,
  };
}

export function fashionEditorials(
  createBaseText: (options: Partial<TextElement>) => TextElement
): TemplateDefinition[] {
  const serif = 'Shippori Mincho';
  const sans = 'Zen Kaku Gothic New';
  const latin = 'Montserrat';
  const display = 'Cormorant Garamond';
  const copy = (
    text: string, bounds: Bounds, fontSize: number, color: string, fontFamily: string,
    options: Partial<TextElement> = {}
  ) => createBaseText({
    ...position(text.replaceAll('\n', ' '), bounds),
    text, fontSize, color, fontFamily, align: 'left',
    innerStrokeEnabled: false, shadowEnabled: false, fitToBox: true,
    lineHeight: 1.14, letterSpacing: 0, ...options,
  });

  const navy = '#1c2343';
  const cream = '#fff2d8';
  const wine = '#76213c';
  const ice = '#deeff6';
  const orange = '#ff7945';
  const coral = '#a72045';
  const features: Feature[] = [
    {
      id: 'mag-shift-hours',
      name: '雑誌特集・昼と夜の一着',
      description: '昼と夜の縦写真を同じ大きさに。光が変わるときの色と素材感を比べます。',
      accentGradient: 'from-amber-100 to-indigo-950',
      aspectRatio: '4:5',
      paper: cream,
      photos: 2,
      layers: () => [
        rule('夜の紙面', [540, 0, 540, 1350], navy),
        photo('昼の全身・縦', [24, 310, 492, 875]),
        photo('夜の全身・縦', [564, 165, 492, 875]),
        copy('10 AM', [24, 25, 490, 168], 144, navy, display),
        copy('陽だまりの服', [30, 190, 480, 94], 62, navy, serif),
        copy('01    /    DAYLIGHT', [20, 1220, 490, 80], 36, navy, latin),
        copy('02    /    AFTER DARK', [570, 48, 490, 80], 36, cream, latin, { align: 'right' }),
        copy('街灯の下で', [566, 1066, 480, 94], 62, cream, serif, { align: 'right' }),
        copy('09 PM', [566, 1157, 490, 168], 144, cream, display, { align: 'right' }),
      ],
    },
    {
      id: 'mag-accessory-study',
      name: '雑誌特集・顔まわり研究',
      description: '右に縦の全身、左の丸窓に帽子や髪飾り。丸窓は縦写真の上側を切り取ります。',
      accentGradient: 'from-sky-100 to-rose-900',
      aspectRatio: '4:5',
      paper: ice,
      photos: 2,
      layers: () => [
        photo('装いの全体・縦', [360, 35, 720, 1280]),
        photo('帽子や髪飾り・縦', [24, 426, 480, 480], {
          frameStyle: 'circle', portraitFocus: true, borderWidth: 10, borderColor: ice,
        }),
        copy('DETAIL\nSTUDY', [22, 36, 330, 210], 78, wine, display),
        rule('小物研究の罫線', [30, 265, 274, 4], wine),
        copy('VOL. 02', [22, 278, 310, 84], 38, wine, latin, { letterSpacing: 4 }),
        copy('顔まわり\nひとつで、\n変わる。', [20, 948, 335, 282], 60, wine, serif),
        copy('小物と髪の相性', [20, 1236, 332, 68], 38, wine, sans),
      ],
    },
    {
      id: 'mag-pose-contact',
      name: '雑誌特集・立つ、振り向く、座る',
      description: '正面と横向きの縦写真から、腰掛けた横写真へ。ポーズで変わる服の輪郭を追います。',
      accentGradient: 'from-stone-950 to-orange-500',
      aspectRatio: '4:5',
      paper: '#171718',
      photos: 3,
      layers: () => [
        photo('01 正面・縦', [188, 54, 420, 747]),
        photo('02 横向き・縦', [624, 54, 420, 747]),
        photo('03 座り姿・横', [188, 829, 856, 482]),
        copy('服の輪郭を追う', [30, 46, 130, 764], 80, cream, 'Zen Old Mincho', {
          writingMode: 'vertical', align: 'center', letterSpacing: 14,
        }),
        copy('01    /    FRONT', [180, 0, 418, 54], 31, orange, latin),
        copy('02    /    TURN', [616, 0, 420, 54], 31, orange, latin),
        rule('ポーズの区切り', [188, 813, 856, 4], orange),
        copy('03', [14, 806, 161, 136], 98, orange, latin),
        copy('SIT', [16, 932, 154, 80], 44, orange, latin),
        copy('座って\n変わる\n裾の\nライン', [14, 1044, 162, 264], 44, cream, sans),
      ],
    },
    {
      id: 'mag-color-rhythm',
      name: '雑誌特集・三色のリズム',
      description: '同じポーズで色を変えた縦写真3枚を、スマホの縦画面で左右にたどる染色特集。',
      accentGradient: 'from-lime-200 to-pink-800',
      aspectRatio: '9:16',
      paper: '#e9f698',
      photos: 3,
      layers: () => [
        photo('一色目・縦', [32, 32, 444, 789]),
        photo('二色目・縦', [556, 504, 492, 875]),
        photo('三色目・縦', [32, 1099, 444, 789]),
        copy('COLOR\nBEAT', [523, 32, 540, 292], 111, coral, 'Dela Gothic One'),
        copy('染めて、もう一度。', [527, 333, 520, 100], 51, coral, sans),
        copy('01', [26, 836, 238, 230], 170, coral, latin),
        copy('元の色', [266, 858, 224, 188], 52, coral, sans),
        copy('差し色', [546, 1417, 216, 188], 52, coral, sans, { align: 'right' }),
        copy('02', [769, 1404, 271, 214], 170, coral, latin, { align: 'right' }),
        rule('拍の区切り', [555, 1639, 493, 8], coral),
        copy('03', [546, 1670, 268, 216], 170, coral, latin),
        copy('同系色', [815, 1684, 220, 188], 52, coral, sans),
      ],
    },
    {
      id: 'mag-street-rest',
      name: '雑誌特集・街角の休憩',
      description: '腰掛けた横写真から、歩き出す縦写真へ。街と服を短い言葉でつなぐ写真エッセイ。',
      accentGradient: 'from-stone-100 to-emerald-900',
      aspectRatio: '4:5',
      paper: '#f5efe4',
      photos: 2,
      layers: () => [
        photo('街でひと休み・横', [0, 0, 1080, 608]),
        photo('歩き出す姿・縦', [617, 547, 434, 772], {
          borderWidth: 10, borderColor: '#f5efe4', rotation: 3,
        }),
        copy('Street Notes', [30, 647, 550, 142], 97, '#245044', 'Caveat'),
        copy('歩幅を\nゆるめて。', [32, 802, 548, 267], 95, '#17382e', 'Hina Mincho'),
        rule('本文の始まり', [42, 1105, 87, 4], '#245044'),
        copy('石段に腰かけたら、\n靴ひもを結び直して。\nもう少しだけ、歩こう。', [32, 1138, 546, 178], 42, '#17382e', serif),
      ],
    },
  ];

  return features.map(({ layers, paper, photos, ...feature }) => ({
    ...feature,
    category: 'free',
    collectionGroup: 'magazine',
    tags: ['雑誌特集', 'SS' + photos + '枚', feature.aspectRatio],
    buildProject: (guild = DEFAULT_GUILD_INFO) => {
      const now = Date.now();
      const { width, height } = ASPECT_CONFIG[feature.aspectRatio];
      return {
        id: 'proj_' + Math.random().toString(36).slice(2, 9),
        name: feature.name,
        aspectRatio: feature.aspectRatio,
        width, height, guildInfo: { ...guild },
        createdAt: now, updatedAt: now,
        background: {
          type: 'solid', color: paper, gradientFrom: paper, gradientTo: paper, gradientAngle: 0,
          imageZoom: 1, imageOffsetX: 0, imageOffsetY: 0, imageBlur: 0, imageBrightness: 100,
          overlayType: 'none', overlayColor: '#000000', overlayOpacity: 0,
        },
        elements: layers(),
      };
    },
  }));
}
