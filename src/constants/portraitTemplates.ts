import {
  ASPECT_CONFIG,
  BadgeElement,
  CanvasElement,
  DEFAULT_GUILD_INFO,
  DEFAULT_SS_EVENT_INFO,
  GuildInfo,
  ImageElement,
  ShapeElement,
  SsEventInfo,
  TextElement,
} from '../types/editor';
import type { TemplateDefinition } from './templates';

type Bounds = [x: number, y: number, width: number, height: number];

function position(label: string, [x, y, width, height]: Bounds) {
  return {
    id: `portrait_${Math.random().toString(36).slice(2, 9)}`,
    label,
    x, y, width, height,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
  };
}

function image(label: string, bounds: Bounds, frameStyle: ImageElement['frameStyle']): ImageElement {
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
  layers: (guild: GuildInfo, event: SsEventInfo) => CanvasElement[];
}

export function portraitTemplates(createBaseText: (options: Partial<TextElement>) => TextElement): TemplateDefinition[] {
  const cream = '#fff8e5';
  const navy = '#22345f';
  const gold = '#ffcd54';
  const black = '#131119';
  const acid = '#dbff4d';
  const wine = '#713436';
  const pink = '#ffe6dd';
  const jade = '#0d584c';
  const vanilla = '#fff1ca';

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

  // 募集要項フォームと連動。長い値はバッジ内で横幅に収める。
  function value(
    key: string,
    content: string,
    bounds: Bounds,
    fontSize: number,
    textColor: string,
    bgColor: string,
    prefix = ''
  ): BadgeElement {
    return {
      ...position(prefix || content, bounds),
      type: 'badge',
      text: prefix + content,
      textTemplate: prefix + '{{' + key + '}}',
      shape: 'pill',
      bgColor, textColor,
      borderColor: bgColor,
      borderWidth: 0,
      fontFamily: 'Zen Kaku Gothic New',
      fontSize,
      shadowEnabled: false,
    };
  }

  const layouts: Layout[] = [
    {
      id: 'guild-front-desk',
      name: '入団前の質問室',
      category: 'recruit',
      aspectRatio: '4:5',
      description: '案内役の顔写真と、活動時間・VC・ノルマの答えを組み合わせる募集カード。',
      accentGradient: 'from-blue-950 to-yellow-300',
      tags: ['募集', 'Q&A', '顔写真1枚'],
      color: cream,
      layers: (g) => {
        const questions = [
          ['いつ遊んでる？', 'activeHours', g.activeHours],
          ['通話は必要？', 'vcPolicy', g.vcPolicy],
          ['ノルマはある？', 'quota', g.quota],
        ];
        return [
          panel('案内帯', [0, 0, 1080, 394], navy),
          text('GUILD   /   Q & A', [50, 38, 560, 70], 46, gold, 'Montserrat', 'left'),
          text('入団前の\n質問室', [45, 114, 550, 250], 99, cream, 'Dela Gothic One', 'left'),
          { ...image('案内役の顔写真', [620, 48, 392, 392], 'circle'), borderWidth: 13, borderColor: gold },
          ...questions.flatMap(([question, key, answer], i) => {
            const y = 465 + i * 202;
            return [
              panel('質問番号', [58, y, 80, 80], gold, 40),
              text('0' + (i + 1), [58, y, 80, 80], 39, navy, 'Montserrat'),
              text(question, [162, y, 820, 80], 53, navy, 'M PLUS Rounded 1c', 'left'),
              value(key, answer, [160, y + 88, 856, 82], 44, navy, '#f6eac9'),
            ];
          }),
          panel('募集先', [0, 1084, 1080, 266], navy),
          value('guildName', g.guildName, [24, 1103, 625, 100], 64, cream, navy),
          value('guildId', g.guildId, [664, 1118, 372, 73], 44, navy, gold, 'ID  '),
          value('contact', g.contact, [25, 1220, 1030, 80], 44, cream, navy, 'メンバー募集　／　'),
        ];
      },
    },
    {
      id: 'squad-lineup',
      name: '共闘ラインナップ',
      category: 'poster',
      aspectRatio: '16:9',
      description: '戦闘衣装のソロSSを斜めに3枚。集合写真がなくてもメンバーの顔を並べられます。',
      accentGradient: 'from-violet-900 to-lime-300',
      tags: ['宣伝', 'ソロSS3枚'],
      color: black,
      layers: (g) => [
        panel('アクセント', [0, 0, 1920, 24], acid),
        text('GUILD   /   RECRUIT', [54, 78, 733, 75], 47, acid, 'Montserrat', 'left'),
        text('共闘者\n求む。', [38, 192, 758, 470], 198, '#ffffff', 'Reggae One', 'left'),
        ...[0, 1, 2].map((i) => ({
          ...image(`メンバー ${i + 1}`, [765 + i * 373, 60 + i * 48, 392, 748], 'diagonal'),
          borderColor: acid,
          borderWidth: 5,
        })),
        value('guildName', g.guildName, [28, 690, 708, 127], 84, acid, black),
        value('guildId', g.guildId, [50, 840, 510, 110], 60, black, acid, 'ID  '),
        value('contact', g.contact, [744, 940, 1142, 98], 52, '#ffffff', black, '参加方法　／　'),
      ],
    },
    {
      id: 'twin-arcades',
      name: '双窓・ペアコーデ撮影会',
      category: 'ss-event',
      aspectRatio: '4:5',
      description: '左右の窓に一人ずつ。おそろいの服や対になる配色の告知に。',
      accentGradient: 'from-rose-200 to-red-900',
      tags: ['SS集会', 'ペア', '衣装指定'],
      color: pink,
      layers: (_, ss) => [
        text('D U E T', [46, 16, 988, 153], 127, wine, 'Cinzel'),
        value('eventTitle', ss.eventTitle, [33, 183, 1014, 83], 56, wine, pink),
        ...[0, 1].map((i) => ({
          ...image(i ? '右のコーデ' : '左のコーデ', [58 + i * 497, 301, 467, 553], 'arch'),
          borderColor: wine,
          borderWidth: 5,
        })),
        panel('窓の留め飾り', [480, 723, 120, 120], wine, 60),
        text('&', [480, 723, 120, 120], 76, pink, 'Cinzel'),
        value('dressCode', ss.dressCode, [42, 887, 996, 88], 46, pink, wine, '服装　'),
        value('eventDate', ss.eventDate, [31, 998, 1018, 88], 55, wine, pink),
        value('location', ss.location, [28, 1095, 1024, 77], 43, wine, pink),
        panel('区切り', [63, 1194, 954, 3], wine),
        value('channel', ss.channel, [36, 1219, 1008, 82], 44, wine, pink),
      ],
    },
    {
      id: 'curtain-call',
      name: 'カーテンコール・集合記念',
      category: 'free',
      aspectRatio: '1:1',
      description: '横長の集合SSにアーチ文字と舞台の飾り。イベント終了後のお礼投稿に。',
      accentGradient: 'from-emerald-950 to-amber-200',
      tags: ['お礼', '集合SS1枚'],
      color: jade,
      layers: () => [
        { ...text('THANK YOU', [70, 56, 940, 161], 125, vanilla, 'Montserrat'), curveStrength: 13 },
        { ...panel('星の飾り罫', [181, 216, 718, 43], vanilla), shapeKind: 'star-divider', strokeWidth: 3 },
        image('撮影会の集合写真', [44, 285, 992, 558], 'none'),
        text('ご参加ありがとうございました', [27, 865, 1026, 91], 55, vanilla, 'Kaisei Decol'),
        text('また、次の撮影会で。', [44, 965, 992, 69], 36, vanilla, 'Klee One'),
        ...[56, 980].flatMap((x) => [0, 1, 2].map((i) =>
          panel('舞台の照明', [x, 73 + i * 63, 37, 37], vanilla, 19)
        )),
      ],
    },
    {
      id: 'evening-wallpaper',
      name: '薄暮・スマホ壁紙',
      category: 'free',
      aspectRatio: '9:16',
      description: '中央寄りの立ち姿に。上部は時計用に空け、下に小さな署名を添えます。',
      accentGradient: 'from-indigo-950 to-orange-300',
      tags: ['壁紙', '縦長', '全身SS1枚'],
      color: '#211c37',
      layers: () => [
        { ...image('中央に立つ人物', [0, 354, 1080, 1566], 'none'), photoFilter: 'sunset-gold', filterIntensity: 32 },
        { ...panel('時計用の陰影', [0, 354, 1080, 395], '#211c37'), shapeKind: 'gradient-fade',
          fadeDirection: 'top', fillOpacity: 1 },
        { ...panel('署名用の陰影', [0, 1110, 1080, 810], '#191730'), shapeKind: 'gradient-fade',
          fadeDirection: 'bottom', fillOpacity: 1 },
        { ...panel('光の飾り罫', [276, 1498, 528, 43], '#ffdaaa'), shapeKind: 'asterisk-divider', strokeWidth: 2 },
        { ...text('TWILIGHT', [50, 1552, 980, 120], 87, '#fff6e6', 'Cinzel'), letterSpacing: 15 },
        text('夕暮れのレグナス', [80, 1680, 920, 86], 42, '#fff6e6', 'Shippori Mincho'),
      ],
    },
  ];

  return layouts.map(({ color, layers, ...template }) => ({
    ...template,
    buildProject: (guild = DEFAULT_GUILD_INFO, ss = DEFAULT_SS_EVENT_INFO) => {
      const now = Date.now();
      const event = template.category === 'ss-event';
      const { width, height } = ASPECT_CONFIG[template.aspectRatio];
      return {
        id: `proj_${Math.random().toString(36).slice(2, 9)}`,
        name: template.name,
        purpose: event ? 'ss-event' : 'guild',
        aspectRatio: template.aspectRatio,
        width, height,
        guildInfo: { ...guild },
        ssEventInfo: event ? { ...ss } : undefined,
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
        elements: layers(guild, ss),
      };
    },
  }));
}
