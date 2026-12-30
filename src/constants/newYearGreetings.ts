import {
  ASPECT_CONFIG,
  CanvasElement,
  DEFAULT_GUILD_INFO,
  DEFAULT_NEW_YEAR_INFO,
  ImageFrameStyle,
  NewYearInfo,
  ShapeKind,
  TextElement,
} from '../types/editor';
import type { TemplateDefinition } from './templates';

type TextFactory = (options: Partial<TextElement>) => TextElement;

type Box = [x: number, y: number, width: number, height: number];
type Line = 'year' | 'greeting' | 'message' | 'sender';

const fields = {
  year: ['西暦', '{{nyYear}}'],
  greeting: ['賀詞', '{{nyGreeting}}'],
  message: ['挨拶文', '{{nyMessage}}'],
  sender: ['差出人', '{{nySender}}'],
} as const;

function stationery(ny: NewYearInfo, ink: string, createBaseText: TextFactory) {
  const elements: CanvasElement[] = [];
  const base = (label: string, [x, y, width, height]: Box) => ({
    id: `ny_${Math.random().toString(36).slice(2, 10)}`,
    x, y, width, height, label, visible: true, locked: false, opacity: 1, rotation: 0,
  });
  const text = (key: Line, box: Box, fontSize: number, options: Partial<TextElement> = {}) => {
    const [label, textTemplate] = fields[key];
    elements.push(createBaseText({
      ...base(label, box),
      text: ny[key],
      textTemplate,
      fontSize,
      fontFamily: 'Shippori Mincho',
      color: ink,
      fitToBox: true,
      lineHeight: 1.24,
      innerStrokeEnabled: false,
      shadowEnabled: false,
      ...options,
    }));
  };
  const photo = (label: string, box: Box, frameStyle: ImageFrameStyle = 'none',
    borderWidth = 0, borderColor = '#fffdf3') => {
    elements.push({
      ...base(label, box),
      type: 'image', assetId: '', placeholderLabel: label,
      portraitFocus: frameStyle === 'circle' || label === 'とっておきの表情',
      frameStyle, borderWidth, borderColor, borderRadius: 0, shadowEnabled: false,
      brightness: 100, contrast: 100, blur: 0, cropX: 0, cropY: 0, cropZoom: 1,
    });
  };
  const ornament = (label: string, shapeKind: ShapeKind, box: Box, fillColor: string,
    strokeColor = '#c58b34', borderRadius = 0, rotation = 0) => {
    elements.push({
      ...base(label, box),
      type: 'shape', shapeKind, rotation, fillColor, fillOpacity: 1,
      strokeColor, strokeWidth: 0, borderRadius,
    });
  };
  const stamp = (x: number, y: number) => {
    elements.push({
      ...base('落款', [x, y, 94, 94]),
      type: 'badge', shape: 'tag', text: ny.stamp, textTemplate: '{{nyStamp}}',
      bgColor: '#b72629', textColor: '#fff6df', borderColor: '#fce5bd', borderWidth: 3,
      fontFamily: 'Yuji Syuku', fontSize: 35, rotation: -5, shadowEnabled: false,
    });
  };
  return { elements, text, photo, ornament, stamp };
}

interface Greeting {
  id: string;
  name: string;
  description: string;
  aspectRatio: '4:5' | '1:1';
  accentGradient: string;
  paper: string;
  ink: string;
  compose: (page: ReturnType<typeof stationery>) => void;
}

function card(spec: Greeting, createBaseText: TextFactory): TemplateDefinition {
  const { id, name, description, aspectRatio, accentGradient, paper, ink, compose } = spec;
  const { width, height } = ASPECT_CONFIG[aspectRatio];
  return {
    id: 'newyear-' + id,
    name,
    category: 'new-year',
    description,
    tags: ['年賀状', name, aspectRatio],
    aspectRatio,
    accentGradient,
    buildProject(info = DEFAULT_GUILD_INFO, _ss, ny = DEFAULT_NEW_YEAR_INFO) {
      const now = Date.now();
      const newYearInfo = { ...ny };
      if (ny === DEFAULT_NEW_YEAR_INFO) {
        newYearInfo.sender = info.guildName || ny.sender;
        newYearInfo.stamp = '福';
      }
      const page = stationery(newYearInfo, ink, createBaseText);
      compose(page);
      return {
        id: `proj_${Math.random().toString(36).slice(2, 10)}`,
        name: ny.year + '年 ' + name,
        purpose: 'new-year',
        aspectRatio, width, height,
        createdAt: now, updatedAt: now, guildInfo: { ...info }, newYearInfo,
        background: {
          type: 'solid', color: paper, gradientFrom: paper, gradientTo: paper, gradientAngle: 0,
          imageZoom: 1, imageOffsetX: 0, imageOffsetY: 0, imageBrightness: 100, imageBlur: 0,
          overlayType: 'none', overlayColor: paper, overlayOpacity: 0,
        },
        elements: page.elements,
      };
    },
  };
}

const greetings: Greeting[] = [
  {
    id: 'cloud-sun',
    name: '雲間の初日',
    description: '朝日に見立てた丸い写真を金雲に重ね、風景や表情を主役にする正方形の年賀状',
    aspectRatio: '1:1',
    accentGradient: 'from-indigo-950 via-indigo-900 to-amber-400',
    paper: '#16223f',
    ink: '#fff7da',
    compose({ ornament, photo, text, stamp }) {
      ornament('遠くの霞', 'gold-cloud', [652, 168, 414, 122], '#dfaa4a');
      photo('初日の出に重ねる一枚', [236, 114, 608, 608], 'circle', 14, '#f96b4c');
      ornament('手前の霞', 'gold-cloud', [18, 531, 398, 136], '#ffb950');
      text('year', [16, 30, 246, 96], 63, { fontFamily: 'Cinzel', color: '#ffcf7b' });
      text('greeting', [35, 712, 1010, 135], 96, {
        fontFamily: 'Yuji Syuku', fontWeight: 400, letterSpacing: 20,
      });
      text('message', [50, 849, 980, 126], 43);
      text('sender', [55, 982, 970, 77], 43, { color: '#ffcf7b' });
      stamp(908, 588);
    },
  },
  {
    id: 'open-gate',
    name: '門びらき',
    description: '両脇に門松を立てた入口から、晴れ着の全身写真で仲間を迎える一枚',
    aspectRatio: '4:5',
    accentGradient: 'from-emerald-900 via-emerald-700 to-yellow-100',
    paper: '#f9f1d5',
    ink: '#184937',
    compose({ ornament, photo, text, stamp }) {
      photo('迎える人の全身', [32, 66, 575, 1174], 'arch', 7, '#275d49');
      ornament('左の門松', 'kadomatsu', [5, 1069, 186, 253], '#187455');
      ornament('右の門松', 'kadomatsu', [459, 1069, 186, 253], '#187455');
      text('year', [646, 80, 395, 126], 80, { fontFamily: 'Cinzel' });
      text('greeting', [650, 227, 388, 400], 150, {
        fontFamily: 'Yuji Boku', fontWeight: 400, color: '#a8351e', letterSpacing: 8,
      });
      ornament('手紙の罫線', 'rect', [691, 650, 308, 4], '#a8351e');
      text('message', [646, 684, 392, 396], 44, { align: 'left', lineHeight: 1.38 });
      text('sender', [638, 1122, 405, 170], 46, { align: 'right' });
      stamp(26, 26);
    },
  },
  {
    id: 'paired-mochi',
    name: 'ふたりの鏡餅',
    description: '大小の丸い餅に一人ずつ。大切な相棒に贈る二人分の年賀状',
    aspectRatio: '1:1',
    accentGradient: 'from-orange-100 via-white to-orange-400',
    paper: '#ffdfb9',
    ink: '#672d21',
    compose({ ornament, photo, text, stamp }) {
      ornament('三方の脚', 'rect', [194, 871, 278, 118], '#a55b3a');
      ornament('三方の天板', 'rect', [30, 826, 610, 64], '#ce7741', '#ce7741', 16);
      ornament('四方紅', 'rect', [134, 815, 398, 82], '#ca3828');
      photo('相棒の表情', [57, 405, 554, 414], 'circle', 24);
      photo('自分の表情', [114, 105, 440, 334], 'circle', 22);
      ornament('橙', 'rect', [276, 25, 116, 99], '#ef660f', '#ef660f', 49);
      ornament('橙の葉', 'rect', [335, 26, 89, 36], '#366643', '#366643', 18, -18);
      text('year', [180, 892, 310, 93], 61, { color: '#ffffff', fontFamily: 'Montserrat' });
      text('greeting', [640, 96, 404, 298], 89, {
        fontFamily: 'M PLUS Rounded 1c', color: '#b8381e', letterSpacing: 10,
      });
      text('message', [647, 407, 386, 395], 43, {
        fontFamily: 'Zen Maru Gothic', align: 'left', lineHeight: 1.4,
      });
      text('sender', [651, 832, 382, 172], 40, { fontFamily: 'Zen Maru Gothic' });
      stamp(40, 37);
    },
  },
  {
    id: 'group-cord',
    name: '水引の連名状',
    description: '大人数の集合写真を端まで広く使い、ギルド一同からの年始の手紙に',
    aspectRatio: '4:5',
    accentGradient: 'from-red-900 via-red-800 to-rose-600',
    paper: '#911e29',
    ink: '#fffaf1',
    compose({ ornament, photo, text, stamp }) {
      text('greeting', [42, 38, 996, 178], 125, {
        fontFamily: 'Zen Old Mincho', letterSpacing: 24,
      });
      text('year', [180, 217, 720, 92], 64, { fontFamily: 'Cinzel', letterSpacing: 10, color: '#ffdf96' });
      photo('横に並んだギルド一同', [0, 346, 1080, 608]);
      ornament('仲間を結ぶ水引', 'mizuhiki-knot', [0, 873, 1080, 172], '#dd9a35');
      text('message', [47, 1045, 986, 147], 46, { lineHeight: 1.4 });
      text('sender', [43, 1210, 994, 100], 52, { fontFamily: 'Yuji Syuku', fontWeight: 400 });
      stamp(909, 232);
    },
  },
  {
    id: 'plum-trail',
    name: '梅の小径',
    description: '斜めに咲く梅に三つの思い出を添え、去年のありがとうを伝える便り',
    aspectRatio: '4:5',
    accentGradient: 'from-rose-100 via-pink-100 to-rose-300',
    paper: '#fff1f0',
    ink: '#5e2946',
    compose({ ornament, photo, text, stamp }) {
      text('year', [34, 38, 432, 134], 92, { fontFamily: 'Cinzel', color: '#a1224e' });
      text('greeting', [43, 179, 423, 224], 90, {
        fontFamily: 'Kaisei Decol', letterSpacing: 3,
      });
      photo('忘れられない景色', [495, 34, 546, 539], 'leaf-window');
      photo('とっておきの表情', [49, 467, 509, 526], 'leaf-window');
      photo('仲間とのひととき', [612, 610, 409, 397], 'leaf-window');
      ornament('早咲きの梅', 'ume-blossom', [371, 351, 199, 199], '#be345d');
      ornament('道端の梅', 'ume-blossom', [477, 822, 175, 175], '#dd5478');
      text('message', [47, 1048, 986, 137], 46);
      text('sender', [173, 1195, 859, 109], 47, { align: 'right', color: '#a1224e' });
      stamp(62, 1200);
    },
  },
];

export function newYearGreetings(createBaseText: TextFactory): TemplateDefinition[] {
  return greetings.map((spec) => card(spec, createBaseText));
}
