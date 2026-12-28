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

type Box = [x: number, y: number, width: number, height: number];

function layer(label: string, [x, y, width, height]: Box) {
  return {
    id: `layer_${Math.random().toString(36).slice(2, 9)}`,
    label, x, y, width, height,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
  };
}

function photo(label: string, box: Box, frameStyle: ImageElement['frameStyle'] = 'none'): ImageElement {
  return {
    ...layer(label, box),
    type: 'image',
    assetId: '',
    placeholderLabel: label,
    frameStyle,
    borderRadius: 30,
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

function block(label: string, box: Box, fillColor: string, radius = 0): ShapeElement {
  return {
    ...layer(label, box),
    type: 'shape',
    shapeKind: 'rect',
    fillColor,
    fillOpacity: 1,
    strokeWidth: 0,
    strokeColor: fillColor,
    borderRadius: radius,
  };
}

// 可変長のフォーム項目は既存のバッジ描画で幅に合わせる
function field(
  label: string,
  box: Box,
  text: string,
  textTemplate: string,
  fontSize: number,
  textColor: string,
  bgColor: string
): BadgeElement {
  return {
    ...layer(label, box),
    type: 'badge',
    text, textTemplate,
    shape: 'pill',
    bgColor, textColor,
    borderColor: bgColor,
    borderWidth: 0,
    fontFamily: 'Zen Kaku Gothic New',
    fontSize,
    shadowEnabled: false,
  };
}

interface Story extends Omit<TemplateDefinition, 'buildProject'> {
  paper: string;
  compose: (guild: GuildInfo, ss: SsEventInfo) => CanvasElement[];
}

export function photoStories(baseText: (options: Partial<TextElement>) => TextElement): TemplateDefinition[] {
  const ink = '#15252b';
  const cream = '#fff7e7';
  const coral = '#ff6544';
  const navy = '#0a1d35';
  const mint = '#8cf2cc';
  const plum = '#361629';
  const peach = '#ffb593';

  function type(
    text: string, box: Box, fontSize: number, color: string,
    fontFamily = 'Zen Kaku Gothic New', align: TextElement['align'] = 'left'
  ) {
    return baseText({
      ...layer(text.replaceAll('\n', ' '), box),
      text, fontSize, color, fontFamily, align,
      innerStrokeEnabled: false,
      shadowEnabled: false,
      letterSpacing: 0,
      lineHeight: 1.14,
    });
  }

  const stories: Story[] = [
    {
      id: 'panorama-roll-call',
      name: '全員集合・パノラマ募集',
      category: 'recruit',
      aspectRatio: '16:9',
      description: '横長の集合SSを端まで見せて、参加方法は右側へ。大人数の紹介に。',
      accentGradient: 'from-orange-400 to-stone-100',
      tags: ['ギルド募集', '集合写真', '横長'],
      paper: cream,
      compose: (g) => [
        photo('横長の集合写真', [0, 0, 1344, 756]),
        block('募集帯', [0, 756, 1344, 324], ink),
        type('GUILD   /   OPEN CALL', [58, 790, 1170, 58], 39, coral, 'Montserrat'),
        field('ギルド名', [42, 855, 1258, 166], g.guildName, '{{guildName}}', 109, cream, ink),
        block('見出し飾り', [1402, 60, 98, 18], coral),
        type('ギルメン\n募集中', [1396, 115, 510, 250], 100, ink, 'Dela Gothic One'),
        type('活動時間', [1398, 415, 465, 60], 38, ink),
        field('活動時間', [1380, 477, 506, 82], g.activeHours, '{{activeHours}}', 42, ink, cream),
        block('区切り', [1404, 578, 455, 3], ink),
        type('連絡方法', [1398, 621, 465, 60], 38, ink),
        field('連絡方法', [1380, 693, 506, 90], g.contact, '{{contact}}', 42, ink, cream),
        field('ギルドID', [1395, 858, 474, 132], 'ID  ' + g.guildId, 'ID  {{guildId}}', 63, ink, coral),
      ],
    },
    {
      id: 'double-exposure-club',
      name: '静と動・ギルドの二面',
      category: 'poster',
      aspectRatio: '4:5',
      description: '一緒に挑む場面とくつろぐ場面を上下に。遊び方を写真で伝える宣伝ポスター。',
      accentGradient: 'from-slate-950 to-red-700',
      tags: ['宣伝ポスター', '写真2枚'],
      paper: '#18191f',
      compose: (g) => [
        photo('みんなで挑む一枚', [0, 0, 1080, 478]),
        photo('ひと息つく一枚', [0, 675, 1080, 470]),
        block('タイトル帯', [0, 478, 1080, 197], '#f14a38'),
        type('全力も、寄り道も。', [30, 487, 1020, 122], 92, '#ffffff', 'Dela Gothic One', 'center'),
        type('01   /   PARTY', [45, 606, 455, 48], 26, '#241418', 'Montserrat'),
        type('02   /   OFF DUTY', [580, 606, 455, 48], 26, '#241418', 'Montserrat', 'right'),
        field('ギルド名', [18, 1154, 645, 93], g.guildName, '{{guildName}}', 62, cream, '#18191f'),
        field('ギルドID', [660, 1168, 390, 66], 'ID   ' + g.guildId, 'ID   {{guildId}}', 40, cream, '#18191f'),
        field('プレイスタイル', [35, 1251, 1010, 70], g.playstyle, '{{playstyle}}', 37, cream, '#18191f'),
      ],
    },
    {
      id: 'meeting-point',
      name: '待ち合わせ・集合ガイド',
      category: 'ss-event',
      aspectRatio: '9:16',
      description: '集合場所の目印になるSSを大きく配置。開催直前の再告知に。',
      accentGradient: 'from-slate-900 to-emerald-400',
      tags: ['SS集会', '場所案内', 'スマホ'],
      paper: navy,
      compose: (_, ss) => {
        const stops = [
          ['集合場所', ss.location, '{{location}}'],
          ['チャンネル', ss.channel, '{{channel}}'],
          ['服装', ss.dressCode, '{{dressCode}}'],
        ];
        return [
          type('MEETING   POINT', [56, 55, 975, 104], 82, mint, 'Montserrat'),
          field('イベント名', [38, 173, 1004, 106], ss.eventTitle, '{{eventTitle}}', 64, cream, navy),
          photo('集合場所の目印', [52, 318, 976, 549], 'rounded'),
          field('開催日時', [50, 911, 980, 123], ss.eventDate, '{{eventDate}}', 54, navy, mint),
          block('案内線', [98, 1120, 5, 431], mint),
          ...stops.flatMap(([label, value, token], i) => {
            const y = 1088 + i * 210;
            return [
              block('案内点', [77, y + 11, 47, 47], mint, 24),
              type(label, [158, y, 855, 68], 39, mint),
              field(label, [145, y + 66, 895, 94], value, token, 52, cream, navy),
            ];
          }),
          block('区切り', [60, 1746, 960, 2], mint),
          field('主催者', [40, 1780, 1000, 88], ss.host, '{{host}}', 38, cream, navy),
        ];
      },
    },
    {
      id: 'sleeve-session',
      name: 'レコードジャケット・衣装集会',
      category: 'ss-event',
      aspectRatio: '1:1',
      description: '中央に人物がいるSSをレコードのラベルに。コーデやダンスの撮影会向け。',
      accentGradient: 'from-pink-950 to-orange-200',
      tags: ['SS集会', '衣装', '正方形'],
      paper: peach,
      compose: (_, ss) => [
        block('レコード盤', [321, 32, 722, 722], plum, 361),
        ...[670, 633, 590].map((size) => ({
          ...block('レコードの溝', [682 - size / 2, 393 - size / 2, size, size], plum, size / 2),
          strokeColor: '#9b5b6b', strokeWidth: 3,
        })),
        { ...photo('中央に顔のあるSS', [412, 123, 540, 540], 'circle'), borderColor: cream, borderWidth: 10 },
        type('SIDE A', [38, 47, 295, 80], 63, plum, 'Montserrat'),
        { ...type('衣装集会', [51, 171, 150, 480], 105, plum, 'Zen Old Mincho', 'center'), writingMode: 'vertical' },
        type('PHOTO CLUB', [33, 666, 334, 65], 38, plum, 'Montserrat'),
        block('告知欄', [0, 767, 1080, 313], plum),
        field('イベント名', [28, 774, 1024, 85], ss.eventTitle, '{{eventTitle}}', 62, cream, plum),
        field('開催日時', [18, 859, 602, 62], ss.eventDate, '{{eventDate}}', 39, peach, plum),
        field('チャンネル', [628, 859, 432, 62], ss.channel, '{{channel}}', 37, plum, peach),
        field('集合場所', [25, 928, 1030, 65], ss.location, '{{location}}', 38, cream, plum),
        field('服装', [25, 994, 1030, 65], '服装　' + ss.dressCode, '服装　{{dressCode}}', 38, peach, plum),
      ],
    },
    {
      id: 'quiet-triptych',
      name: '余韻・三枚の写真帖',
      category: 'free',
      aspectRatio: '4:5',
      description: '一番のお気に入りを大きく、表情違いや風景を下に添える撮影後の記録。',
      accentGradient: 'from-stone-100 to-slate-400',
      tags: ['自由加工', '写真3枚', '縦書き'],
      paper: '#f3f1ec',
      compose: () => [
        photo('主役の一枚', [54, 58, 813, 810]),
        photo('表情や小物', [54, 902, 470, 313]),
        photo('景色や別アングル', [556, 902, 470, 313]),
        { ...type('ひかりの余韻', [897, 68, 119, 696], 78, '#233e50', 'Shippori Mincho', 'center'),
          writingMode: 'vertical', letterSpacing: 17 },
        block('朱の印', [938, 784, 44, 44], '#c64328', 22),
        type('撮影の記録', [48, 1244, 405, 68], 34, '#233e50', 'Klee One'),
        type('PHOTO   ESSAY    /    01', [464, 1244, 570, 68], 29, '#233e50', 'Montserrat', 'right'),
      ],
    },
  ];

  return stories.map(({ paper, compose, ...definition }) => ({
    ...definition,
    buildProject: (guild = DEFAULT_GUILD_INFO, ss = DEFAULT_SS_EVENT_INFO) => {
      const now = Date.now();
      const { aspectRatio, category, name } = definition;
      const { width, height } = ASPECT_CONFIG[aspectRatio];
      const event = category === 'ss-event';
      return {
        id: `proj_${Math.random().toString(36).slice(2, 9)}`,
        name: category === 'free' ? name : `${event ? ss.eventTitle : guild.guildName} ${name}`,
        purpose: event ? 'ss-event' : 'guild',
        aspectRatio, width, height,
        guildInfo: { ...guild },
        ssEventInfo: event ? { ...ss } : undefined,
        createdAt: now,
        updatedAt: now,
        background: {
          type: 'solid',
          color: paper,
          gradientFrom: paper,
          gradientTo: paper,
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
        elements: compose(guild, ss),
      };
    },
  }));
}
