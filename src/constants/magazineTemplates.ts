import {
  ASPECT_CONFIG,
  BadgeElement,
  CanvasElement,
  DEFAULT_GUILD_INFO,
  GuildInfo,
  ImageElement,
  ShapeElement,
  TextElement,
} from '../types/editor';
import type { TemplateDefinition } from './templates';

type Bounds = [x: number, y: number, width: number, height: number];

function base(label: string, [x, y, width, height]: Bounds) {
  return {
    id: `mag_${Math.random().toString(36).slice(2, 9)}`,
    label,
    x,
    y,
    width,
    height,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
  };
}

function photo(
  label: string,
  bounds: Bounds,
  options?: Partial<ImageElement>
): ImageElement {
  return {
    ...base(label, bounds),
    type: 'image',
    assetId: '',
    placeholderLabel: label,
    frameStyle: 'none',
    borderRadius: 0,
    borderColor: '#ffffff',
    borderWidth: 0,
    shadowEnabled: false,
    cropX: 0,
    cropY: 0,
    cropZoom: 1,
    brightness: 100,
    contrast: 100,
    blur: 0,
    ...options,
  };
}

function shape(
  label: string,
  bounds: Bounds,
  shapeKind: ShapeElement['shapeKind'],
  options?: Partial<ShapeElement>
): ShapeElement {
  return {
    ...base(label, bounds),
    type: 'shape',
    shapeKind,
    fillColor: '#ffffff',
    fillOpacity: 1,
    strokeColor: '#0f172a',
    strokeWidth: 0,
    borderRadius: 0,
    ...options,
  };
}

function badge(
  label: string,
  bounds: Bounds,
  text: string,
  options?: Partial<BadgeElement>
): BadgeElement {
  return {
    ...base(label, bounds),
    type: 'badge',
    text,
    shape: 'pill',
    bgColor: '#0f172a',
    textColor: '#ffffff',
    borderColor: '#ffffff',
    borderWidth: 0,
    fontFamily: 'Zen Kaku Gothic New',
    fontSize: 28,
    shadowEnabled: false,
    ...options,
  };
}

export function magazineTemplates(
  createBaseText: (props: Partial<TextElement>) => TextElement
): TemplateDefinition[] {
  const txt = (
    label: string,
    text: string,
    bounds: Bounds,
    options?: Partial<TextElement>
  ): TextElement =>
    createBaseText({
      ...base(label, bounds),
      text,
      innerStrokeEnabled: false,
      shadowEnabled: false,
      letterSpacing: 0,
      lineHeight: 1.2,
      ...options,
    });

  const makeBg = (color: string) => ({
    type: 'solid' as const,
    color,
    gradientFrom: color,
    gradientTo: color,
    gradientAngle: 0,
    imageZoom: 1,
    imageOffsetX: 0,
    imageOffsetY: 0,
    imageBlur: 0,
    imageBrightness: 100,
    overlayType: 'none' as const,
    overlayColor: '#000000',
    overlayOpacity: 0,
  });

  return [
    /* 1. モード・ハイファッション表紙 (4:5) */
    {
      id: 'mag-mode-cover',
      name: 'モード誌表紙・ハイファッション',
      category: 'free',
      collectionGroup: 'magazine',
      aspectRatio: '4:5',
      description: '極大セリフ体誌名と余白の美学。黒系・ドレス・クールな立ち姿SSが一気にハイブランド誌表紙に。',
      accentGradient: 'from-zinc-950 via-stone-800 to-amber-200',
      tags: ['雑誌表紙', 'モード', '4:5'],
      buildProject: (info: GuildInfo = DEFAULT_GUILD_INFO) => {
        const dim = ASPECT_CONFIG['4:5'];
        const now = Date.now();
        return {
          id: `proj_${Math.random().toString(36).slice(2, 9)}`,
          name: 'モード誌表紙',
          aspectRatio: '4:5',
          width: dim.width,
          height: dim.height,
          guildInfo: { ...info },
          createdAt: now,
          updatedAt: now,
          background: makeBg('#0b0c10'),
          elements: [
            photo('表紙モデルSS（全身・立ち姿）', [0, 0, 1080, 1350], {
              photoFilter: 'cinematic',
              filterIntensity: 36,
            }),
            shape('上部グラデ暗幕', [0, 0, 1080, 320], 'gradient-fade', {
              fillColor: '#09090b',
              fillOpacity: 0.62,
              fadeDirection: 'top',
            }),
            shape('下部グラデ暗幕', [0, 860, 1080, 490], 'gradient-fade', {
              fillColor: '#09090b',
              fillOpacity: 0.82,
              fadeDirection: 'bottom',
            }),
            txt('雑誌名ロゴ', 'LUMINA', [36, 20, 1008, 176], {
              fontFamily: 'Cormorant Garamond',
              fontSize: 164,
              fontWeight: 700,
              color: '#ffffff',
              align: 'center',
              letterSpacing: 18,
              shadowEnabled: true,
              shadowColor: 'rgba(0,0,0,0.45)',
              shadowBlur: 18,
            }),
            txt('号数サブタイトル', 'MODE  &  STYLE   /   AUTUMN-WINTER ISSUE   /   VOL.01', [48, 198, 984, 34], {
              fontFamily: 'Montserrat',
              fontSize: 20,
              fontWeight: 600,
              color: '#f5e6c8',
              align: 'center',
              letterSpacing: 4,
            }),
            txt('メイン特集見出し', 'THE NEW\nSILHOUETTE', [52, 460, 400, 148], {
              fontFamily: 'Cinzel',
              fontSize: 52,
              fontWeight: 600,
              color: '#f5e6c8',
              align: 'left',
              letterSpacing: 3,
              lineHeight: 1.15,
              shadowEnabled: true,
              shadowColor: 'rgba(0,0,0,0.65)',
              shadowBlur: 12,
            }),
            shape('特集区切り線', [54, 622, 160, 4], 'line', {
              strokeColor: '#f5e6c8',
              strokeWidth: 2,
            }),
            txt('特集サブコピー', '静寂をまとう、\n冬の主役コーデ。', [52, 642, 390, 96], {
              fontFamily: 'Shippori Mincho',
              fontSize: 32,
              fontWeight: 700,
              color: '#ffffff',
              align: 'left',
              lineHeight: 1.38,
              shadowEnabled: true,
              shadowColor: 'rgba(0,0,0,0.75)',
              shadowBlur: 10,
            }),
            txt('右下キャッチ', 'SPECIAL FEATURE\n星と光が織りなす\nモノトーンの美学', [650, 950, 380, 130], {
              fontFamily: 'Hina Mincho',
              fontSize: 28,
              fontWeight: 400,
              color: '#f8fafc',
              align: 'right',
              lineHeight: 1.4,
              shadowEnabled: true,
              shadowColor: 'rgba(0,0,0,0.75)',
              shadowBlur: 10,
            }),
            txt('号数クレジット', 'SPECIAL EDITION  /  REGNAS COLLECTION', [52, 1260, 620, 38], {
              fontFamily: 'Montserrat',
              fontSize: 20,
              fontWeight: 600,
              color: '#e2e8f0',
              align: 'left',
              letterSpacing: 2,
            }),
            shape('雑誌バーコード', [832, 1188, 196, 112], 'magazine-barcode', {
              fillColor: '#ffffff',
              fillOpacity: 0,
              strokeColor: '#ffffff',
              strokeWidth: 0,
            }),
          ],
        };
      },
    },

    /* 2. ガーリー＆フェミニン表紙 (4:5) */
    {
      id: 'mag-girly-cover',
      name: 'ガーリー＆フェミニン雑誌表紙',
      category: 'free',
      collectionGroup: 'magazine',
      aspectRatio: '4:5',
      description: '甘めピンク＆キャッチコピー盛りだくさんの女性誌風。かわいい衣装や笑顔のSSが華やかに映えます。',
      accentGradient: 'from-pink-300 via-rose-200 to-amber-100',
      tags: ['雑誌表紙', 'ガーリー', '4:5'],
      buildProject: (info: GuildInfo = DEFAULT_GUILD_INFO) => {
        const dim = ASPECT_CONFIG['4:5'];
        const now = Date.now();
        return {
          id: `proj_${Math.random().toString(36).slice(2, 9)}`,
          name: 'ガーリー雑誌表紙',
          aspectRatio: '4:5',
          width: dim.width,
          height: dim.height,
          guildInfo: { ...info },
          createdAt: now,
          updatedAt: now,
          background: makeBg('#fff1f5'),
          elements: [
            photo('表紙モデルSS（かわいいコーデ）', [0, 0, 1080, 1350], {
              photoFilter: 'milky-pink',
              filterIntensity: 38,
            }),
            shape('下部ローズ霧フェード', [0, 880, 1080, 470], 'gradient-fade', {
              fillColor: '#6d1b45',
              fillOpacity: 0.62,
              fadeDirection: 'bottom',
            }),
            shape('繊細白枠フレーム', [26, 26, 1028, 1298], 'rect', {
              fillColor: '#ffffff',
              fillOpacity: 0,
              strokeColor: '#ffffff',
              strokeWidth: 3,
              borderRadius: 16,
              opacity: 0.85,
            }),
            txt('雑誌名ロゴ', 'Chérie', [48, 32, 984, 178], {
              fontFamily: 'Cormorant Garamond',
              fontSize: 162,
              fontWeight: 700,
              color: '#ffffff',
              align: 'center',
              letterSpacing: 6,
              innerStrokeEnabled: true,
              innerStrokeColor: '#be185d',
              innerStrokeWidth: 5,
              shadowEnabled: true,
              shadowColor: 'rgba(190, 24, 93, 0.45)',
              shadowBlur: 18,
            }),
            txt('サブ誌名', 'GIRLY STYLE  &  COORDINATE BOOK   ♥   VOL.04', [54, 210, 972, 34], {
              fontFamily: 'Montserrat',
              fontSize: 20,
              fontWeight: 700,
              color: '#ffffff',
              align: 'center',
              letterSpacing: 3,
              shadowEnabled: true,
              shadowColor: 'rgba(131, 24, 67, 0.7)',
              shadowBlur: 8,
            }),
            badge('丸い大特集シール', [854, 256, 176, 176], '今月の\n大特集♥', {
              shape: 'circle',
              bgColor: '#f472b6',
              bgColor2: '#db2777',
              textColor: '#ffffff',
              borderColor: '#ffffff',
              borderWidth: 4,
              fontFamily: 'M PLUS Rounded 1c',
              fontSize: 30,
              rotation: 8,
              shadowEnabled: true,
            }),
            badge('特集ピル見出し', [50, 474, 290, 52], '♥ 着回し＆コーデ図鑑', {
              shape: 'pill',
              bgColor: '#fdf2f8',
              textColor: '#be185d',
              borderColor: '#f472b6',
              borderWidth: 2,
              fontFamily: 'M PLUS Rounded 1c',
              fontSize: 22,
              shadowEnabled: true,
            }),
            txt('大特集コピー', '愛され冬コーデ\n完全ガイド♡', [50, 542, 410, 146], {
              fontFamily: 'M PLUS Rounded 1c',
              fontSize: 48,
              fontWeight: 800,
              color: '#ffffff',
              align: 'left',
              lineHeight: 1.25,
              innerStrokeEnabled: true,
              innerStrokeColor: '#9d174d',
              innerStrokeWidth: 6,
            }),
            txt('サブトピック', 'ヘア・リボン・小物で\nかわいく盛れるコツ12選', [52, 704, 380, 88], {
              fontFamily: 'Zen Maru Gothic',
              fontSize: 26,
              fontWeight: 700,
              color: '#fff1f2',
              align: 'left',
              lineHeight: 1.38,
              shadowEnabled: true,
              shadowColor: 'rgba(80, 7, 36, 0.85)',
              shadowBlur: 10,
            }),
            txt('右下部トピック', '甘めパステルから\nクラシカルまで\nときめく一着を♪', [656, 1070, 372, 138], {
              fontFamily: 'Zen Maru Gothic',
              fontSize: 27,
              fontWeight: 700,
              color: '#ffffff',
              align: 'right',
              lineHeight: 1.4,
              shadowEnabled: true,
              shadowColor: 'rgba(80, 7, 36, 0.8)',
              shadowBlur: 10,
            }),
            shape('雑誌バーコード', [52, 1188, 198, 110], 'magazine-barcode', {
              fillColor: '#ffffff',
              fillOpacity: 0.94,
              strokeColor: '#831843',
              strokeWidth: 1,
              borderRadius: 6,
            }),
            txt('下部クレジット', 'WINTER SPECIAL  /  PHOTO & STYLE', [540, 1262, 488, 34], {
              fontFamily: 'Montserrat',
              fontSize: 18,
              fontWeight: 700,
              color: '#fbcfe8',
              align: 'right',
              letterSpacing: 2,
            }),
          ],
        };
      },
    },

    /* 3. ストリート＆カルチャー雑誌表紙 (4:5) */
    {
      id: 'mag-street-cover',
      name: 'ストリート＆カルチャー雑誌表紙',
      category: 'free',
      collectionGroup: 'magazine',
      aspectRatio: '4:5',
      description: '太ゴシック誌名＋イエロー＆レッドの差し色が映えるストリート誌風。カジュアル服や男キャラ・ペアSSに。',
      accentGradient: 'from-zinc-900 via-yellow-400 to-red-500',
      tags: ['雑誌表紙', 'ストリート', '4:5'],
      buildProject: (info: GuildInfo = DEFAULT_GUILD_INFO) => {
        const dim = ASPECT_CONFIG['4:5'];
        const now = Date.now();
        return {
          id: `proj_${Math.random().toString(36).slice(2, 9)}`,
          name: 'ストリート雑誌表紙',
          aspectRatio: '4:5',
          width: dim.width,
          height: dim.height,
          guildInfo: { ...info },
          createdAt: now,
          updatedAt: now,
          background: makeBg('#111827'),
          elements: [
            photo('ストリートスナップSS', [0, 0, 1080, 1350], {
              photoFilter: 'film-fade',
              filterIntensity: 42,
              contrast: 106,
            }),
            shape('上部ダーク帯フェード', [0, 0, 1080, 290], 'gradient-fade', {
              fillColor: '#09090b',
              fillOpacity: 0.72,
              fadeDirection: 'top',
            }),
            shape('下部ダークフェード', [0, 890, 1080, 460], 'gradient-fade', {
              fillColor: '#09090b',
              fillOpacity: 0.86,
              fadeDirection: 'bottom',
            }),
            shape('トップアクセントライン', [0, 0, 1080, 16], 'rect', {
              fillColor: '#facc15',
              fillOpacity: 1,
            }),
            txt('上部メタ表記', 'CULTURE  &  STREET SNAP   //   ISSUE NO.012', [48, 28, 984, 34], {
              fontFamily: 'Audiowide',
              fontSize: 20,
              fontWeight: 400,
              color: '#facc15',
              align: 'center',
              letterSpacing: 3,
            }),
            txt('ストリート誌名', 'URBAN', [36, 56, 1008, 174], {
              fontFamily: 'Audiowide',
              fontSize: 152,
              fontWeight: 400,
              color: '#facc15',
              align: 'center',
              letterSpacing: 14,
              innerStrokeEnabled: true,
              innerStrokeColor: '#0f172a',
              innerStrokeWidth: 8,
              shadowEnabled: true,
              shadowColor: 'rgba(0,0,0,0.6)',
              shadowBlur: 14,
            }),
            badge('斜めステッカー', [46, 260, 316, 62], 'STREET SNAP 2027', {
              shape: 'tag',
              bgColor: '#ef4444',
              textColor: '#ffffff',
              borderColor: '#ffffff',
              borderWidth: 2,
              fontFamily: 'Montserrat',
              fontSize: 24,
              rotation: -4,
              shadowEnabled: true,
            }),
            txt('メイン見出し', 'ルール無用の\nストリートコーデ。', [48, 948, 660, 152], {
              fontFamily: 'Dela Gothic One',
              fontSize: 54,
              fontWeight: 400,
              color: '#ffffff',
              align: 'left',
              lineHeight: 1.24,
              innerStrokeEnabled: true,
              innerStrokeColor: '#09090b',
              innerStrokeWidth: 8,
            }),
            badge('キーワード帯', [48, 1118, 520, 52], 'SNEAKER  /  LAYERED  /  UNISEX', {
              shape: 'ribbon',
              bgColor: '#facc15',
              textColor: '#0f172a',
              borderColor: '#0f172a',
              borderWidth: 2,
              fontFamily: 'Montserrat',
              fontSize: 22,
              shadowEnabled: false,
            }),
            txt('小見出し', '街で映える差し色テク＆アウター重ね着スナップ特集', [48, 1192, 680, 44], {
              fontFamily: 'Zen Kaku Gothic New',
              fontSize: 24,
              fontWeight: 700,
              color: '#e5e7eb',
              align: 'left',
            }),
            shape('雑誌バーコード', [832, 1186, 200, 112], 'magazine-barcode', {
              fillColor: '#ffffff',
              fillOpacity: 0.96,
              strokeColor: '#0f172a',
              strokeWidth: 1,
              borderRadius: 4,
            }),
          ],
        };
      },
    },

    /* 4. 白枠フレーム・シティカジュアル表紙 (4:5) */
    {
      id: 'mag-city-frame-cover',
      name: '白枠シティカジュアル表紙',
      category: 'free',
      collectionGroup: 'magazine',
      aspectRatio: '4:5',
      description: '生成りの紙余白で写真を囲むトラッド・ナチュラル誌風。背景が賑やかなSSでも必ず上品にまとまります。',
      accentGradient: 'from-stone-100 via-amber-50 to-slate-700',
      tags: ['雑誌表紙', '白枠トラッド', '4:5'],
      buildProject: (info: GuildInfo = DEFAULT_GUILD_INFO) => {
        const dim = ASPECT_CONFIG['4:5'];
        const now = Date.now();
        return {
          id: `proj_${Math.random().toString(36).slice(2, 9)}`,
          name: '白枠シティカジュアル表紙',
          aspectRatio: '4:5',
          width: dim.width,
          height: dim.height,
          guildInfo: { ...info },
          createdAt: now,
          updatedAt: now,
          background: makeBg('#f6f3ec'),
          elements: [
            txt('左上号数', 'VOL.08\nMONTHLY', [74, 52, 180, 68], {
              fontFamily: 'Montserrat',
              fontSize: 18,
              fontWeight: 700,
              color: '#64748b',
              align: 'left',
              lineHeight: 1.35,
              letterSpacing: 2,
            }),
            txt('雑誌名ロゴ', 'ATELIER', [240, 34, 600, 118], {
              fontFamily: 'Cinzel',
              fontSize: 94,
              fontWeight: 800,
              color: '#1e293b',
              align: 'center',
              letterSpacing: 10,
            }),
            txt('右上テーマ', 'CITY &\nDAILY STYLE', [826, 52, 180, 68], {
              fontFamily: 'Montserrat',
              fontSize: 18,
              fontWeight: 700,
              color: '#64748b',
              align: 'right',
              lineHeight: 1.35,
              letterSpacing: 2,
            }),
            shape('上部細線', [74, 158, 932, 4], 'line', {
              strokeColor: '#1e293b',
              strokeWidth: 2,
            }),
            txt('特集サブ帯', 'THE ORDINARY GOOD DAY   —   街角スナップと心地よい服。', [74, 168, 932, 34], {
              fontFamily: 'Shippori Mincho',
              fontSize: 21,
              fontWeight: 700,
              color: '#475569',
              align: 'center',
              letterSpacing: 2,
            }),
            photo('メインスナップSS（風景込みOK）', [74, 214, 932, 908], {
              frameStyle: 'none',
              photoFilter: 'honey-tea',
              filterIntensity: 28,
            }),
            shape('下部細線', [74, 1144, 932, 4], 'line', {
              strokeColor: '#cbd5e1',
              strokeWidth: 2,
            }),
            txt('表紙キャッチ', 'いつもの街角で、お気に入りの一着を。', [74, 1164, 710, 56], {
              fontFamily: 'Shippori Mincho',
              fontSize: 34,
              fontWeight: 700,
              color: '#1e293b',
              align: 'left',
            }),
            txt('目次リスト', '01  コートとブーツの黄金比  /  02  季節の色合わせ  /  03  旅先スナップ', [74, 1228, 720, 44], {
              fontFamily: 'Zen Kaku Gothic New',
              fontSize: 20,
              fontWeight: 500,
              color: '#475569',
              align: 'left',
            }),
            txt('英字フッター', 'STANDARD WARDROBE  &  PHOTO JOURNAL', [74, 1278, 600, 30], {
              fontFamily: 'Montserrat',
              fontSize: 16,
              fontWeight: 600,
              color: '#64748b',
              align: 'left',
              letterSpacing: 2,
            }),
            shape('雑誌バーコード', [814, 1168, 192, 112], 'magazine-barcode', {
              fillColor: '#f6f3ec',
              fillOpacity: 0,
              strokeColor: '#1e293b',
              strokeWidth: 0,
            }),
          ],
        };
      },
    },

    /* 5. 雑誌2ページ見開き・コーデ特集 (16:9) */
    {
      id: 'mag-spread-feature',
      name: '雑誌見開き・コーデ特集ページ',
      category: 'free',
      collectionGroup: 'magazine',
      aspectRatio: '16:9',
      description: '中央に本の綴じ目影を入れた2ページ見開き構成。左に全身メインSS、右にアップ2枚＆着こなし解説を掲載。',
      accentGradient: 'from-stone-50 via-neutral-200 to-slate-800',
      tags: ['雑誌見開き', '写真3枚', '16:9'],
      buildProject: (info: GuildInfo = DEFAULT_GUILD_INFO) => {
        const dim = ASPECT_CONFIG['16:9'];
        const now = Date.now();
        return {
          id: `proj_${Math.random().toString(36).slice(2, 9)}`,
          name: '雑誌見開き・コーデ特集',
          aspectRatio: '16:9',
          width: dim.width,
          height: dim.height,
          guildInfo: { ...info },
          createdAt: now,
          updatedAt: now,
          background: makeBg('#faf8f4'),
          elements: [
            /* 左ページ */
            txt('左ページ柱', 'ATELIER MAGAZINE   —   FASHION FEATURE', [56, 30, 620, 32], {
              fontFamily: 'Montserrat',
              fontSize: 18,
              fontWeight: 600,
              color: '#64748b',
              align: 'left',
              letterSpacing: 2,
            }),
            photo('左ページ：全身メインコーデSS', [56, 76, 846, 916], {
              photoFilter: 'clear-blue',
              filterIntensity: 24,
            }),
            badge('左ページ見出しタグ', [84, 886, 286, 56], 'LOOK 01  /  WINTER', {
              shape: 'pill',
              bgColor: '#0f172a',
              textColor: '#ffffff',
              borderColor: '#ffffff',
              borderWidth: 2,
              fontFamily: 'Montserrat',
              fontSize: 22,
              shadowEnabled: true,
            }),
            txt('左ページ番号', '024   |   MAIN COORDINATE', [56, 1014, 420, 32], {
              fontFamily: 'Montserrat',
              fontSize: 18,
              fontWeight: 600,
              color: '#64748b',
              align: 'left',
              letterSpacing: 2,
            }),

            /* 右ページ */
            txt('右ページ柱', 'COORDINATE FILE   /   01', [1320, 30, 544, 32], {
              fontFamily: 'Montserrat',
              fontSize: 18,
              fontWeight: 600,
              color: '#64748b',
              align: 'right',
              letterSpacing: 2,
            }),
            txt('特集タイトル', '冬の主役コーデ図鑑', [1024, 74, 840, 82], {
              fontFamily: 'Shippori Mincho',
              fontSize: 60,
              fontWeight: 800,
              color: '#1e293b',
              align: 'left',
              letterSpacing: 4,
            }),
            shape('特集下の細線', [1024, 166, 840, 4], 'line', {
              strokeColor: '#1e293b',
              strokeWidth: 2,
            }),
            txt('リード文', '光の差し込む街角に映える、シルエットと小物のバランス。お気に入りの組み合わせを記録するコーデ特集ページ。', [1024, 182, 840, 74], {
              fontFamily: 'Klee One',
              fontSize: 24,
              fontWeight: 600,
              color: '#475569',
              align: 'left',
              lineHeight: 1.45,
            }),
            photo('詳細アップ 01（顔・アクセ等）', [1024, 274, 404, 390], {
              frameStyle: 'none',
            }),
            photo('詳細アップ 02（衣装・靴等）', [1460, 274, 404, 390], {
              frameStyle: 'none',
            }),
            txt('写真キャプション1', '01  HAIR & ACCESSORY', [1024, 676, 404, 30], {
              fontFamily: 'Montserrat',
              fontSize: 17,
              fontWeight: 700,
              color: '#64748b',
              align: 'left',
              letterSpacing: 1,
            }),
            txt('写真キャプション2', '02  SILHOUETTE & SHOES', [1460, 676, 404, 30], {
              fontFamily: 'Montserrat',
              fontSize: 17,
              fontWeight: 700,
              color: '#64748b',
              align: 'left',
              letterSpacing: 1,
            }),
            shape('解説パネル', [1024, 728, 840, 264], 'rect', {
              fillColor: '#f1ede4',
              fillOpacity: 1,
              strokeColor: '#e2dcd0',
              strokeWidth: 2,
              borderRadius: 12,
            }),
            txt('解説見出し', 'COORDINATE NOTES', [1052, 748, 420, 34], {
              fontFamily: 'Montserrat',
              fontSize: 20,
              fontWeight: 800,
              color: '#0f172a',
              align: 'left',
              letterSpacing: 3,
            }),
            txt(
              '解説本文',
              '・OUTER / TOPS：ここにメイン衣装やカラーのポイントを記入\n・ACCESSORY：髪飾りやイヤリングなどこだわり小物を紹介\n・PHOTO SPOT：撮影した場所・時間帯・おすすめフィルター',
              [1052, 796, 784, 178],
              {
                fontFamily: 'Zen Kaku Gothic New',
                fontSize: 24,
                fontWeight: 500,
                color: '#334155',
                align: 'left',
                lineHeight: 1.7,
              }
            ),
            txt('右ページ番号', 'STYLING  &  SNAP   |   025', [1444, 1014, 420, 32], {
              fontFamily: 'Montserrat',
              fontSize: 18,
              fontWeight: 600,
              color: '#64748b',
              align: 'right',
              letterSpacing: 2,
            }),

            /* 中央の雑誌綴じ目（ノド）シャドウ */
            shape('雑誌の見開き綴じ目影', [912, 0, 96, 1080], 'magazine-fold', {
              fillColor: '#0f172a',
              fillOpacity: 0.72,
            }),
          ],
        };
      },
    },
  ];
}
