import {
  CanvasElement, DEFAULT_GUILD_INFO, GuildInfo, ImageElement, ShapeElement, TextElement,
} from '../types/editor';
import type { TemplateDefinition } from './templates';

type Box = [number, number, number, number];
type Key = Exclude<keyof GuildInfo, 'activities' | 'message'>;

export function guildInvites(makeText: (p: Partial<TextElement>) => TextElement): TemplateDefinition[] {
  const white = '#ffffff';
  const dark = '#141829';
  const wine = '#861746';
  const green = '#dfffad';
  const base = (label: string, [x, y, width, height]: Box) => ({
    id: 'invite_' + Math.random().toString(36).slice(2, 11),
    label, x, y, width, height, opacity: 1, visible: true, locked: false, rotation: 0,
  });
  const image = (label: string, box: Box, frameStyle: ImageElement['frameStyle'] = 'none'): ImageElement => ({
    ...base(label, box), type: 'image', assetId: '', placeholderLabel: label, frameStyle,
    portraitFocus: frameStyle === 'arch' || frameStyle === 'circle',
    borderRadius: 38, borderColor: white, borderWidth: 0, shadowEnabled: false,
    cropX: 0, cropY: 0, cropZoom: 1, brightness: 100, contrast: 100, blur: 0,
  });
  const shape = (box: Box, fillColor: string, shapeKind: ShapeElement['shapeKind'] = 'rect',
    strokeColor = white): ShapeElement => ({
    ...base(shapeKind === 'rect' ? '色面' : '飾り', box), type: 'shape', shapeKind,
    fillColor, fillOpacity: 1, strokeWidth: 0, strokeColor, borderRadius: 0,
  });
  const type = (text: string, box: Box, fontSize: number, color: string,
    opts: Partial<TextElement> = {}) => makeText({
    ...base(text, box), text, fontSize, color, fontFamily: 'Zen Kaku Gothic New',
    fitToBox: true, shadowEnabled: false, innerStrokeEnabled: false, lineHeight: 1.13, ...opts,
  });
  const left = { align: 'left' } as const;
  const right = { align: 'right' } as const;
  const serif = { fontFamily: 'Shippori Mincho' };
  const banner = { plateEnabled: true, plateColor: dark, plateOpacity: 0.88, plateBorderWidth: 0, plateRadius: 0 };
  const call = 'ギルドメンバー募集';
  function invite(id: string, name: string, description: string, color: string, accentGradient: string,
    compose: (field: (key: Key, box: Box, size: number, ink: string,
      opts?: Partial<TextElement>, prefix?: string) => TextElement) => CanvasElement[]): TemplateDefinition {
    return {
      id: 'invite-' + id, name: 'ギルド募集・' + name, category: 'recruit', aspectRatio: '4:5',
      description, accentGradient, tags: ['ギルド募集', name],
      buildProject: (guild: GuildInfo = DEFAULT_GUILD_INFO) => {
        const now = Date.now();
        return {
          id: base(name, [0, 0, 0, 0]).id, name, purpose: 'guild', aspectRatio: '4:5',
          width: 1080, height: 1350, guildInfo: { ...guild }, createdAt: now, updatedAt: now,
          background: { type: 'solid', color, gradientFrom: color, gradientTo: color, gradientAngle: 0,
            imageZoom: 1, imageOffsetX: 0, imageOffsetY: 0, imageBlur: 0, imageBrightness: 100,
            overlayType: 'none', overlayColor: dark, overlayOpacity: 0 },
          elements: compose((key, box, size, ink, opts, prefix = '') =>
            type(prefix + guild[key], box, size, ink, { ...opts, textTemplate: prefix + '{{' + key + '}}' })),
        };
      },
    };
  }

  return [
    invite('lookup', '検索番号の大見出し', 'ギルド検索で使う番号を大きく掲載', '#ffe437',
      'from-yellow-300 to-amber-400', f => [
        image('仲間の集合写真', [0, 388, 1080, 962]),
        type(call, [40, 18, 660, 94], 62, dark, left),
        shape([905, 34, 130, 130], dark, 'lookup-lens', '#ffe437'),
        f('guildId', [30, 110, 1000, 251], 187, dark, { ...left, fontFamily: 'Montserrat' }, 'ID '),
        f('guildName', [0, 394, 976, 158], 90, white, { ...banner, ...left }),
        f('activeHours', [0, 1106, 890, 106], 51, white, { ...banner, ...left }),
        f('contact', [0, 1212, 1080, 138], 59, '#ffe437', { ...banner, ...left }),
      ]),
    invite('letter', '連絡先のしおり', '相談窓口と担当者の顔をひと目で確認', '#fff1df',
      'from-orange-50 to-rose-200', f => [
        shape([88, 0, 6, 1350], wine),
        image('窓口のメンバー', [295, 156, 750, 750], 'circle'),
        type(call, [130, 10, 890, 117], 54, wine, right),
        f('guildName', [133, 151, 160, 734], 83, wine, serif),
        shape([22, 915, 142, 142], wine, 'letter-fold'),
        type('お問い合わせ', [180, 913, 840, 94], 52, wine, left),
        f('contact', [174, 1003, 880, 168], 52, wine, left),
        f('guildId', [173, 1195, 878, 104], 60, wine, right, 'ID  '),
      ]),
    invite('quote', '遊び方の一節', '活動のスタイルを大きな引用として伝える', '#10251c',
      'from-emerald-950 to-lime-900', f => [
        image('活動の一場面', [0, 0, 1080, 1350]),
        { ...shape([0, 0, 1080, 1350], '#05140e'), opacity: 0.47 },
        type(call, [40, 22, 990, 99], 60, white, left),
        f('guildName', [40, 118, 1000, 177], 102, green, { ...left, ...serif }),
        shape([42, 598, 112, 112], green, 'quote-corner'),
        f('playstyle', [105, 682, 870, 255], 78, white, serif),
        { ...shape([923, 910, 112, 112], green, 'quote-corner'), rotation: 180 },
        f('activeHours', [40, 1028, 1000, 95], 53, white),
        f('contact', [40, 1120, 1000, 116], 55, green),
        f('guildId', [40, 1230, 1000, 95], 53, white, {}, 'ID  '),
      ]),
    invite('scale', '人数の目盛り', 'メンバー数とギルドレベルで規模を紹介', '#17359e',
      'from-blue-700 to-indigo-900', f => [
        image('仲間の姿', [545, 0, 535, 1350]),
        ...Array.from({ length: 10 }, (_, i) => shape([0, i * 135, 65, 135], white, 'scale-tick')),
        type('ギルド募集', [90, 33, 425, 112], 71, white, left),
        f('guildName', [90, 164, 425, 253], 87, white, left),
        f('memberCount', [90, 451, 425, 260], 58, '#93ffed', left),
        f('guildLevel', [90, 722, 425, 123], 84, white, left),
        f('guildId', [90, 890, 425, 114], 59, white, left, 'ID '),
        f('contact', [90, 1016, 425, 306], 46, white, left),
      ]),
    invite('pair', '参加条件の対比', 'ノルマと通話の条件を別々に掲載', '#f4e7ff',
      'from-fuchsia-50 to-violet-200', f => [
        type(call, [30, 18, 1020, 95], 58, wine),
        f('guildName', [24, 107, 1032, 150], 95, dark),
        type('ノルマ', [24, 262, 248, 132], 55, wine),
        f('quota', [280, 262, 760, 132], 63, dark, left),
        image('二人のスナップ', [0, 412, 1080, 500]),
        shape([15, 861, 158, 108], '#ff85b2', 'paired-loops'),
        type('通話', [24, 941, 248, 137], 55, wine),
        f('vcPolicy', [280, 941, 760, 137], 58, dark, left),
        shape([50, 1100, 980, 4], wine),
        f('guildId', [34, 1117, 1012, 93], 57, wine, {}, 'ID  '),
        f('contact', [34, 1210, 1012, 118], 53, dark),
      ]),
    invite('overlap', '重なる時間', '同じ時間帯に遊べるメンバーを募る', '#121731',
      'from-indigo-950 to-purple-900', f => [
        image('活動開始の風景', [40, 170, 638, 638], 'circle'),
        image('活動中の仲間', [420, 510, 620, 620], 'circle'),
        type(call, [35, 24, 1010, 119], 75, '#f8cda6'),
        f('guildName', [699, 187, 343, 322], 79, white, serif),
        f('activeHours', [36, 572, 1008, 198], 57, dark, { ...banner, plateColor: '#ffd4a4', plateOpacity: 0.97, plateRadius: 99 }),
        f('guildId', [29, 876, 385, 177], 64, white, {}, 'ID  '),
        f('contact', [28, 1145, 1024, 169], 60, white),
      ]),
    invite('raid', '攻略の一瞬', '攻略中の写真と遊び方で仲間を募る', '#ff5529',
      'from-red-600 to-orange-400', f => [
        image('戦闘中の一枚', [0, 244, 1080, 841], 'diagonal'),
        type('ギルド募集', [24, 3, 1032, 227], 182, dark, { fontFamily: 'Dela Gothic One' }),
        f('guildName', [31, 256, 947, 152], 85, white, { ...banner, rotation: -5 }),
        f('playstyle', [80, 913, 974, 136], 62, white, { ...banner, rotation: -5 }),
        f('activeHours', [25, 1095, 1025, 97], 56, dark),
        f('guildId', [21, 1199, 389, 137], 56, dark, {}, 'ID '),
        f('contact', [417, 1199, 646, 137], 53, dark),
      ]),
    invite('gallery', '仲間の横顔', '三人の表情で普段の雰囲気を伝える', '#fffaf1',
      'from-stone-100 to-stone-300', f => [
        image('一人目', [38, 40, 474, 551], 'arch'),
        image('二人目', [551, 411, 490, 554], 'arch'),
        image('三人目', [38, 691, 474, 558], 'arch'),
        type('ギルド募集', [534, 25, 510, 121], 72, wine, serif),
        f('guildName', [533, 152, 510, 215], 81, dark, serif),
        f('guildId', [37, 594, 474, 93], 53, wine, {}, 'ID '),
        f('contact', [551, 1007, 490, 279], 49, dark),
      ]),
    invite('listening', '声の波形', '聞き専や通話の参加方針を主役に', '#231633',
      'from-violet-950 to-fuchsia-900', f => [
        type(call, [22, 22, 1036, 103], 61, '#ffc4ed'),
        f('guildName', [20, 123, 1040, 162], 106, white),
        image('雑談の様子', [232, 306, 616, 616], 'circle'),
        ...[91, 168, 304, 144, 221].flatMap((h, i) => [32 + i * 39, 1024 - i * 39].map(x =>
          ({ ...shape([x, 614 - h / 2, 22, h], '#ff88cd'), borderRadius: 11 }))),
        f('vcPolicy', [35, 927, 1010, 189], 79, '#ffc4ed'),
        f('contact', [36, 1122, 1008, 106], 53, white),
        f('guildId', [36, 1229, 1008, 95], 54, white, {}, 'ID '),
      ]),
    invite('pace', 'それぞれの歩幅', 'ひとり時間と集まる時間を写真で比較', '#f5f4da',
      'from-lime-50 to-teal-200', f => [
        image('ひとりの時間', [0, 0, 492, 810], 'leaf-window'),
        image('集まった時間', [282, 817, 798, 533], 'leaf-window'),
        type('ギルド募集', [505, 33, 553, 109], 74, '#006252', left),
        f('guildName', [505, 171, 553, 237], 94, dark, { ...serif, ...left }),
        f('playstyle', [505, 437, 553, 184], 62, '#006252', left),
        f('activeHours', [505, 623, 553, 182], 57, dark, left),
        f('guildId', [12, 844, 254, 248], 55, '#006252', {}, 'ID '),
        f('contact', [26, 1124, 1028, 178], 61, white, { ...banner, plateColor: '#004539' }),
      ]),
  ];
}
