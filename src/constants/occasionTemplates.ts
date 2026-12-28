import {
  ASPECT_CONFIG,
  BadgeElement,
  CanvasElement,
  DEFAULT_GUILD_INFO,
  DEFAULT_NEW_YEAR_INFO,
  DEFAULT_SS_EVENT_INFO,
  GuildInfo,
  ImageElement,
  NewYearInfo,
  ShapeElement,
  SsEventInfo,
  TextElement,
} from '../types/editor';
import type { TemplateDefinition } from './templates';

type Bounds = [x: number, y: number, width: number, height: number];

function base(label: string, [x, y, width, height]: Bounds) {
  return {
    id: `part_${Math.random().toString(36).slice(2, 9)}`,
    label, x, y, width, height,
    visible: true,
    locked: false,
    opacity: 1,
    rotation: 0,
  };
}

function shot(label: string, bounds: Bounds, frameStyle: ImageElement['frameStyle'] = 'none'): ImageElement {
  return {
    ...base(label, bounds),
    type: 'image',
    assetId: '',
    placeholderLabel: label,
    frameStyle,
    borderWidth: 0,
    borderColor: '#ffffff',
    borderRadius: 30,
    shadowEnabled: false,
    cropX: 0,
    cropY: 0,
    cropZoom: 1,
    brightness: 100,
    contrast: 100,
    blur: 0,
  };
}

function shape(label: string, bounds: Bounds, color: string, kind: ShapeElement['shapeKind'] = 'rect'): ShapeElement {
  return {
    ...base(label, bounds),
    type: 'shape',
    shapeKind: kind,
    fillColor: color,
    fillOpacity: 1,
    strokeWidth: 2,
    strokeColor: color,
    borderRadius: 0,
  };
}

interface Occasion extends Omit<TemplateDefinition, 'buildProject'> {
  paper: string;
  compose: (info: GuildInfo, ss: SsEventInfo, ny: NewYearInfo) => CanvasElement[];
}

export function occasionTemplates(createBaseText: (props: Partial<TextElement>) => TextElement): TemplateDefinition[] {
  const pine = '#093f35';
  const butter = '#ffe591';
  const night = '#170f34';
  const orchid = '#dfc3ff';
  const vermilion = '#a83123';
  const pearl = '#fffaeb';
  const cocoa = '#422d30';
  const violet = '#423959';
  const snow = '#f6f3fc';

  function heading(
    label: string, bounds: Bounds, fontSize: number, color: string,
    fontFamily = 'Zen Kaku Gothic New', align: TextElement['align'] = 'center'
  ) {
    return createBaseText({
      ...base(label, bounds),
      text: label,
      fontFamily, fontSize, color, align,
      letterSpacing: 0,
      innerStrokeEnabled: false,
      shadowEnabled: false,
      lineHeight: 1.12,
    });
  }

  // フォームに連動する可変長の見出しは、バッジの幅に収める
  function linked(
    field: string, text: string, bounds: Bounds, fontSize: number,
    textColor: string, bgColor: string, prefix = ''
  ): BadgeElement {
    return {
      ...base(prefix || text, bounds),
      type: 'badge',
      text: prefix + text,
      textTemplate: prefix + '{{' + field + '}}',
      shape: 'pill',
      fontFamily: 'Zen Kaku Gothic New',
      fontSize,
      textColor,
      bgColor,
      borderColor: bgColor,
      borderWidth: 0,
      shadowEnabled: false,
    };
  }

  const layouts: Occasion[] = [
    {
      id: 'guild-open-house',
      name: 'ギルド見学・メンバー紹介',
      category: 'recruit',
      aspectRatio: '1:1',
      description: '仲間と過ごす自然な一枚に、所属人数と遊び方を添える正方形の募集カード。',
      accentGradient: 'from-emerald-950 to-amber-200',
      tags: ['募集', '人数・雰囲気', '正方形'],
      paper: pine,
      compose: (g) => [
        heading('ギルメン募集', [32, 22, 1016, 144], 108, butter, 'Dela Gothic One'),
        shot('普段の仲間たち', [48, 189, 984, 502], 'rounded'),
        { ...linked('memberCount', g.memberCount, [509, 637, 501, 102], 55, pine, butter), rotation: -4 },
        linked('guildName', g.guildName, [25, 748, 1030, 108], 76, pearl, pine),
        linked('playstyle', g.playstyle, [29, 859, 1022, 72], 43, pearl, pine),
        shape('紹介と連絡先の区切り', [55, 950, 970, 2], butter),
        linked('guildId', g.guildId, [29, 970, 349, 78], 45, butter, pine, 'ID  '),
        linked('contact', g.contact, [394, 970, 657, 78], 37, pearl, pine),
      ],
    },
    {
      id: 'event-running-order',
      name: '夜の撮影会・進行表',
      category: 'ss-event',
      aspectRatio: '9:16',
      description: '集合写真や自由撮影の時刻を改行ごとに表示。途中参加の目安になる当日の案内。',
      accentGradient: 'from-violet-950 to-purple-300',
      tags: ['SS集会', '進行表', '縦長'],
      paper: night,
      compose: (_, ss) => [
        shot('会場や衣装の横長SS', [0, 0, 1080, 608]),
        { ...shape('写真下の陰影', [0, 405, 1080, 203], night, 'gradient-fade'), fadeDirection: 'bottom' },
        linked('eventTitle', ss.eventTitle, [32, 620, 1016, 116], 68, pearl, night),
        linked('eventDate', ss.eventDate, [60, 765, 960, 106], 58, night, orchid),
        heading('T I M E T A B L E', [61, 919, 955, 86], 60, orchid, 'Montserrat'),
        shape('星の区切り', [80, 1026, 920, 30], orchid, 'star-divider'),
        {
          ...linked('schedule', ss.schedule, [45, 1080, 990, 373], 63, pearl, night),
          label: 'タイムスケジュール',
          fontFamily: 'Noto Sans JP',
        },
        shape('案内の区切り', [80, 1472, 920, 30], orchid, 'star-divider'),
        linked('location', ss.location, [33, 1534, 1014, 92], 46, pearl, night, '集合　'),
        linked('channel', ss.channel, [49, 1648, 982, 85], 47, orchid, night),
        linked('hashtag', ss.hashtag, [44, 1787, 992, 79], 39, orchid, night),
      ],
    },
    {
      id: 'first-light-scroll',
      name: '初景・横長の年賀状',
      category: 'new-year',
      aspectRatio: '16:9',
      description: '横長の集合写真を一枚の絵巻に。右の朱色の余白に年と賀詞をまとめます。',
      accentGradient: 'from-red-900 to-amber-100',
      tags: ['年賀状', '横長', '集合写真'],
      paper: pearl,
      compose: (_, __, ny) => [
        shape('朱の帯', [1344, 0, 576, 1080], vermilion),
        shot('新年の集合写真', [48, 48, 1248, 702]),
        { ...shape('金の瑞雲', [1400, 80, 445, 148], '#ecc782', 'gold-cloud'), strokeColor: '#ffe5a8' },
        { ...linked('nyYear', ny.year, [1380, 257, 504, 207], 167, pearl, vermilion), fontFamily: 'Cinzel' },
        { ...linked('nyGreeting', ny.greeting, [1364, 493, 536, 156], 108, pearl, vermilion), fontFamily: 'Yuji Syuku' },
        { ...shape('結び水引', [1384, 704, 496, 162], pearl, 'mizuhiki-knot'), strokeColor: '#edc589' },
        { ...linked('nyMessage', ny.message, [49, 780, 1246, 147], 44, cocoa, pearl), fontFamily: 'Shippori Mincho' },
        linked('nySender', ny.sender, [59, 957, 1224, 82], 42, vermilion, pearl),
        { ...linked('nyStamp', ny.stamp, [1544, 890, 176, 104], 55, vermilion, pearl), fontFamily: 'Yuji Boku' },
      ],
    },
    {
      id: 'wardrobe-details',
      name: '衣装標本・ディテール解説',
      category: 'free',
      aspectRatio: '4:5',
      description: '大きなコーデ写真の横に小物や装飾のアップを2枚。見せたいポイントを直接書き込めます。',
      accentGradient: 'from-slate-100 to-violet-300',
      tags: ['自由加工', 'コーデ', '写真3枚'],
      paper: snow,
      compose: () => [
        heading('LOOKBOOK', [36, 22, 989, 166], 143, violet, 'Cinzel'),
        shape('細い罫線', [51, 202, 978, 2], violet),
        shot('主役のコーデ', [50, 249, 598, 880]),
        shot('ポイント1のアップ', [693, 249, 337, 302]),
        heading('01    スカート', [686, 566, 350, 77], 40, violet, 'Shippori Mincho', 'left'),
        { ...shot('ポイント2のアップ', [693, 700, 337, 302]), cropZoom: 2.2, cropY: 1 },
        heading('02    髪飾り', [686, 1018, 350, 77], 40, violet, 'Shippori Mincho', 'left'),
        shape('下の罫線', [51, 1174, 978, 2], violet),
        heading('今日のコーデ', [44, 1205, 699, 103], 66, violet, 'Shippori Mincho', 'left'),
        heading('STYLE  /  01', [722, 1223, 311, 76], 36, violet, 'Montserrat', 'right'),
      ],
    },
    {
      id: 'four-moments',
      name: '四つの思い出・振り返り',
      category: 'free',
      aspectRatio: '4:5',
      description: '4枚を同じ大きさで並べる記録用シート。下の短い見出しを日付や出来事に変更できます。',
      accentGradient: 'from-amber-100 to-rose-400',
      tags: ['自由加工', '記録', '写真4枚'],
      paper: '#f8e4cf',
      compose: () => [
        heading('あの日のこと', [36, 23, 1010, 168], 109, cocoa, 'Klee One'),
        ...['出会い', 'おそろい', '寄り道', '集合写真'].flatMap((label, i) => {
          const x = 42 + (i % 2) * 512;
          const y = 224 + Math.floor(i / 2) * 553;
          return [
            shape('台紙 ' + (i + 1), [x, y, 484, 505], '#fffdf7'),
            shot('思い出 ' + (i + 1), [x + 16, y + 16, 452, 385]),
            heading('0' + (i + 1), [x + 10, y + 410, 97, 80], 44, '#ad3d30', 'Montserrat'),
            heading(label, [x + 108, y + 410, 360, 80], 45, cocoa, 'Yomogi', 'left'),
            { ...shape('テープ ' + (i + 1), [x + 153, y - 16, 178, 42], '#c28553'), opacity: 0.62, rotation: i % 2 ? 5 : -5 },
          ];
        }),
      ],
    },
  ];

  return layouts.map(({ paper, compose, ...tpl }) => ({
    ...tpl,
    buildProject: (guild = DEFAULT_GUILD_INFO, ss = DEFAULT_SS_EVENT_INFO, ny = DEFAULT_NEW_YEAR_INFO) => {
      const now = Date.now();
      const { width, height } = ASPECT_CONFIG[tpl.aspectRatio];
      const purpose = tpl.category === 'ss-event' || tpl.category === 'new-year' ? tpl.category : 'guild';
      return {
        id: `proj_${Math.random().toString(36).slice(2, 9)}`,
        name: tpl.name,
        purpose,
        aspectRatio: tpl.aspectRatio,
        width, height,
        guildInfo: { ...guild },
        ssEventInfo: purpose === 'ss-event' ? { ...ss } : undefined,
        newYearInfo: purpose === 'new-year' ? { ...ny } : undefined,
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
        elements: compose(guild, ss, ny),
      };
    },
  }));
}
