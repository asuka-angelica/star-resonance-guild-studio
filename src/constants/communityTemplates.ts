import {
  ASPECT_CONFIG,
  BadgeElement,
  CanvasElement,
  DEFAULT_GUILD_INFO,
  DEFAULT_SS_EVENT_INFO,
  GuildInfo,
  ImageElement,
  InfoCardElement,
  ShapeElement,
  SsEventInfo,
  TextElement,
} from '../types/editor';
import type { TemplateDefinition } from './templates';

type Bounds = [x: number, y: number, width: number, height: number];

function base(label: string, [x, y, width, height]: Bounds) {
  return {
    id: `community_${Math.random().toString(36).slice(2, 9)}`,
    label, x, y, width, height,
    visible: true,
    locked: false,
    opacity: 1,
    rotation: 0,
  };
}

function photo(label: string, bounds: Bounds, frameStyle: ImageElement['frameStyle'] = 'none'): ImageElement {
  return {
    ...base(label, bounds),
    type: 'image',
    assetId: '',
    placeholderLabel: label,
    frameStyle,
    borderWidth: 0,
    borderColor: '#ffffff',
    borderRadius: 28,
    shadowEnabled: false,
    cropX: 0,
    cropY: 0,
    cropZoom: 1,
    brightness: 100,
    contrast: 100,
    blur: 0,
  };
}

function ornament(label: string, bounds: Bounds, color: string, kind: ShapeElement['shapeKind'] = 'rect'): ShapeElement {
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

function field(
  key: string, content: string, bounds: Bounds, fontSize: number,
  textColor: string, bgColor: string, prefix = ''
): BadgeElement {
  return {
    ...base(prefix || content, bounds),
    type: 'badge',
    text: prefix + content,
    textTemplate: prefix + '{{' + key + '}}',
    fontFamily: 'Zen Kaku Gothic New',
    fontSize, textColor, bgColor,
    shape: 'pill',
    borderColor: bgColor,
    borderWidth: 0,
    shadowEnabled: false,
  };
}

function listCard(
  mode: 'guild' | 'ss-event', bounds: Bounds, bgColor: string, textColor: string, accentColor: string
): InfoCardElement {
  return {
    ...base(mode === 'guild' ? '活動一覧' : '撮影時のお願い', bounds),
    type: 'infocard',
    theme: 'transparent-overlay',
    title: '',
    cardMode: mode,
    tagsOnly: true,
    syncWithGuildInfo: true,
    showActivities: true,
    showMessage: false,
    customRows: [],
    fontFamily: 'Zen Kaku Gothic New',
    fontSize: 42,
    bgColor, textColor, accentColor,
    bgOpacity: 1,
    borderRadius: 24,
    borderColor: bgColor,
  };
}

interface CommunityLayout extends Omit<TemplateDefinition, 'buildProject'> {
  color: string;
  compose: (guild: GuildInfo, ss: SsEventInfo) => CanvasElement[];
}

export function communityTemplates(createBaseText: (props: Partial<TextElement>) => TextElement): TemplateDefinition[] {
  const ink = '#201f39';
  const yellow = '#ffcc55';
  const white = '#fffdf7';
  const teal = '#175354';
  const ice = '#e1f2ec';
  const lilac = '#e2dcff';
  const grape = '#422d6a';
  const gold = '#f6dc99';
  const blue = '#0e2039';

  function title(
    text: string, bounds: Bounds, fontSize: number, color: string,
    fontFamily = 'Zen Kaku Gothic New', align: TextElement['align'] = 'center'
  ): TextElement {
    return createBaseText({
      ...base(text, bounds),
      text, fontSize, color, fontFamily, align,
      innerStrokeEnabled: false,
      shadowEnabled: false,
      lineHeight: 1.14,
      letterSpacing: 0,
    });
  }

  const layouts: CommunityLayout[] = [
    {
      id: 'guild-play-menu',
      name: '今日は何する？・活動メニュー募集',
      category: 'recruit',
      aspectRatio: '4:5',
      description: '遊んでいる様子を一枚。募集要項で選んだ活動を大きな一覧にして紹介。',
      accentGradient: 'from-indigo-950 to-amber-300',
      tags: ['ギルド募集', '活動一覧'],
      color: ink,
      compose: (g) => [
        title('今日は何する？', [30, 23, 1020, 159], 126, yellow, 'Dela Gothic One'),
        photo('活動中の横長SS', [46, 202, 988, 482], 'rounded'),
        { ...field('guildName', g.guildName, [79, 628, 922, 108], 65, ink, yellow), rotation: -2 },
        listCard('guild', [42, 764, 996, 329], '#303053', white, yellow),
        title('メンバー募集中', [43, 1116, 540, 92], 55, white, 'Zen Kaku Gothic New', 'left'),
        field('guildId', g.guildId, [598, 1120, 429, 90], 50, yellow, ink, 'ID  '),
        field('contact', g.contact, [35, 1230, 1010, 78], 44, white, ink, '参加方法　'),
      ],
    },
    {
      id: 'event-courtesy',
      name: '撮影のしおり・参加前のお願い',
      category: 'ss-event',
      aspectRatio: '4:5',
      description: '撮影会の告知に添える2枚目。注意事項の選択と連動し、撮影・投稿のルールを共有。',
      accentGradient: 'from-emerald-100 to-teal-900',
      tags: ['SS集会', '注意事項'],
      color: ice,
      compose: (_, ss) => [
        title('PHOTO   /   GUIDE', [49, 48, 676, 70], 46, teal, 'Montserrat', 'left'),
        title('撮影のしおり', [41, 123, 725, 153], 101, teal, 'Shippori Mincho', 'left'),
        { ...photo('案内役の顔写真', [766, 39, 250, 250], 'circle'), borderColor: white, borderWidth: 10 },
        field('eventTitle', ss.eventTitle, [47, 324, 986, 102], 54, white, teal),
        listCard('ss-event', [47, 468, 986, 624], white, '#132e35', teal),
        field('hashtag', ss.hashtag, [27, 1125, 1026, 76], 45, teal, ice),
        field('host', ss.host, [27, 1226, 1026, 72], 38, teal, ice),
      ],
    },
    {
      id: 'friend-namecard',
      name: 'はじめまして・フレンド名刺',
      category: 'free',
      aspectRatio: '16:9',
      description: '左にソロSS、右に自己紹介。名前・時間・遊び方を文字パーツで編集。UIDは載せずに使えます。',
      accentGradient: 'from-violet-200 to-violet-800',
      tags: ['フレンド募集', '自己紹介'],
      color: lilac,
      compose: () => [
        photo('お気に入りのソロSS', [62, 65, 768, 950], 'arch'),
        title('HELLO!', [889, 59, 980, 225], 196, grape, 'Montserrat', 'left'),
        title('フレンド募集中', [898, 299, 904, 117], 86, grape, 'M PLUS Rounded 1c', 'left'),
        ornament('仕切り線', [906, 449, 894, 4], grape),
        ...['名前', '時間', '好きなこと'].flatMap((key, i) => {
          const y = 498 + 154 * i;
          return [
            { ...ornament('見出しの背景', [907, y, 279, 98], grape), borderRadius: 49 },
            title(key, [907, y, 279, 98], 44, white),
            title(['プレイヤー名', '夜に遊んでいます', '一緒に写真を撮ること'][i],
              [1213, y, 665, 98], 52, grape, 'Klee One', 'left'),
          ];
        }),
        title('気軽に声をかけてね。', [895, 953, 948, 72], 42, grape, 'Yomogi', 'right'),
      ],
    },
    {
      id: 'anniversary-orbit',
      name: '星環・ギルド周年記念',
      category: 'poster',
      aspectRatio: '1:1',
      description: '円陣や中央に集まる構図を記念メダルに。周年数は中央下の文字から変更。',
      accentGradient: 'from-slate-950 to-yellow-600',
      tags: ['周年記念', '円陣'],
      color: blue,
      compose: (g) => [
        { ...ornament('外周の金線', [147, 50, 786, 786], gold), borderRadius: 393, fillOpacity: 0 },
        { ...ornament('内周の金線', [160, 63, 760, 760], gold), borderRadius: 380, fillOpacity: 0 },
        photo('中央に集まった記念SS', [184, 87, 712, 712], 'circle'),
        ...[45, 918].map((x) => ornament('両脇の星', [x, 395, 117, 96], gold, 'star-divider')),
        { ...ornament('記念帯', [130, 706, 820, 142], gold), borderRadius: 71 },
        title('結成 1 周年', [152, 711, 776, 132], 88, blue, 'Zen Old Mincho'),
        field('guildName', g.guildName, [30, 865, 1020, 115], 72, white, blue),
        title('A N N I V E R S A R Y', [85, 990, 910, 55], 32, gold, 'Cinzel'),
      ],
    },
    {
      id: 'sideways-portrait',
      name: '横撮りを縦に・全身ポスター',
      category: 'free',
      aspectRatio: '9:16',
      description: '横向きに撮った16:9写真を左へ90度回転。頭が左の写真は編集で180度回転できます。',
      accentGradient: 'from-stone-50 to-zinc-700',
      tags: ['横向きSS専用', '全身'],
      color: '#f4f0e9',
      compose: () => [
        // 回転後の表示領域は x=54, y=96, 幅972, 高さ1728
        { ...photo('頭が右の横向きSS', [-324, 474, 1728, 972]), rotation: -90 },
        title('PORTRAIT     /     01', [44, 13, 725, 66], 36, '#28242d', 'Montserrat', 'left'),
        title('全身の記録', [768, 14, 266, 66], 40, '#28242d', 'Shippori Mincho', 'right'),
        title('お気に入りの一着', [44, 1837, 717, 65], 43, '#28242d', 'Shippori Mincho', 'left'),
        ornament('署名の飾り罫', [792, 1850, 226, 42], '#28242d', 'asterisk-divider'),
      ],
    },
  ];

  return layouts.map(({ compose, color, ...template }) => ({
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
        elements: compose(guild, ss),
      };
    },
  }));
}
