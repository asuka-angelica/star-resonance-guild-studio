import {
  ASPECT_CONFIG,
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
    id: `ed_${Math.random().toString(36).slice(2, 9)}`,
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

function photo(label: string, bounds: Bounds, options?: Partial<ImageElement>): ImageElement {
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

function rule(
  label: string,
  bounds: Bounds,
  color: string,
  opacity = 1
): ShapeElement {
  return {
    ...base(label, bounds),
    type: 'shape',
    shapeKind: 'rect',
    fillColor: color,
    fillOpacity: opacity,
    strokeColor: color,
    strokeWidth: 0,
    borderRadius: 0,
  };
}

export function editorialTemplates(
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
      lineHeight: 1.35,
      ...options,
    });

  const solidBg = (color: string) => ({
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
    /* 1. 美術館ポスター風・黄金比スプリット ギルド募集（16:9） */
    {
      id: 'editorial-recruit-gallery',
      name: '美術館ポスター風・余白のギルド募集（16:9）',
      category: 'recruit',
      aspectRatio: '16:9',
      description: '黄金比38:62の非対称スプリットと和紙調オフホワイトの贅沢な余白。囲み枠を排し、極細罫線と明朝縦書きだけで魅せる上質なギルド募集。',
      accentGradient: 'from-stone-100 via-stone-200 to-stone-800',
      tags: ['高デザイン', '余白・ミニマル', '16:9'],
      buildProject: (info: GuildInfo = DEFAULT_GUILD_INFO) => {
        const dim = ASPECT_CONFIG['16:9'];
        const now = Date.now();
        return {
          id: `proj_${Math.random().toString(36).slice(2, 9)}`,
          name: `${info.guildName} 美術館ポスター募集`,
          purpose: 'guild',
          aspectRatio: '16:9',
          width: dim.width,
          height: dim.height,
          guildInfo: { ...info },
          createdAt: now,
          updatedAt: now,
          background: solidBg('#f4f1ea'),
          elements: [
            // 右62% 裁ち落とし全面SS（余白とのコントラストで圧倒的な存在感）
            photo('右メインSS（裁ち落とし）', [736, 0, 1184, 1080], {
              placeholderLabel: '雰囲気の伝わるSSを配置',
              photoFilter: 'cinematic',
              filterIntensity: 26,
              grain: 14,
            }),
            // 左38% 厳格グリッド（x=64基準・余白と極細ラインのみ）
            txt('上部メタ', 'GUILD RECRUITMENT   /   OPEN', [64, 56, 608, 26], {
              fontFamily: 'Montserrat',
              fontSize: 15,
              fontWeight: 700,
              color: '#78716c',
              align: 'left',
              letterSpacing: 4,
            }),
            rule('上部極細線', [64, 94, 608, 1.5], '#1c1917', 0.28),
            // 左上：巨大ナンバー（ジャンプ率で視線を掴む）
            txt('アクセント数字', '01', [58, 118, 220, 148], {
              fontFamily: 'Cormorant Garamond',
              fontSize: 148,
              fontWeight: 700,
              color: '#a16207',
              align: 'left',
              opacity: 0.22,
            }),
            // 繊細な縦書きキャッチコピー（日本ポスターの「間」）
            txt('縦書きキャッチ', '星の下、\n静かに集う場所。', [496, 134, 160, 404], {
              writingMode: 'vertical',
              fontFamily: 'Shippori Mincho',
              fontSize: 40,
              fontWeight: 700,
              color: '#1c1917',
              align: 'right',
              letterSpacing: 10,
              lineHeight: 1.55,
            }),
            // 左中：ギルド名＆ID（枠なしで美しく組版）
            txt('ギルド名', info.guildName, [64, 344, 412, 112], {
              textTemplate: '{{guildName}}',
              fontFamily: 'Shippori Mincho',
              fontSize: 44,
              fontWeight: 800,
              color: '#1c1917',
              align: 'left',
              lineHeight: 1.25,
            }),
            txt('ギルドID', `GUILD ID  —  ${info.guildId}`, [64, 464, 412, 28], {
              textTemplate: 'GUILD ID  —  {{guildId}}',
              fontFamily: 'Montserrat',
              fontSize: 16,
              fontWeight: 700,
              color: '#a16207',
              align: 'left',
              letterSpacing: 3,
            }),
            rule('中段極細線', [64, 540, 608, 1.5], '#1c1917', 0.22),
            // 左下：要項カード（bgOpacity: 0 で完全に紙面へ溶け込ませる）
            {
              id: `card_${Math.random().toString(36).slice(2, 9)}`,
              type: 'infocard',
              label: '募集要項（紙面組版）',
              x: 42,
              y: 556,
              width: 652,
              height: 416,
              rotation: 0,
              opacity: 1,
              visible: true,
              locked: false,
              title: 'INFORMATION',
              cardMode: 'guild',
              theme: 'magazine-editorial',
              syncWithGuildInfo: true,
              showActivities: false,
              showMessage: true,
              customRows: [],
              fontFamily: 'Shippori Mincho',
              fontSize: 21,
              accentColor: '#a16207',
              bgColor: '#f4f1ea',
              bgOpacity: 0,
              textColor: '#1c1917',
              borderColor: '#d6d3d1',
              borderRadius: 0,
            },
            rule('下部極細線', [64, 988, 608, 1.5], '#1c1917', 0.28),
            txt('連絡先フッター', `TRIAL WELCOME   /   ${info.contact}`, [64, 1004, 608, 30], {
              textTemplate: 'TRIAL WELCOME   /   {{contact}}',
              fontFamily: 'Montserrat',
              fontSize: 15,
              fontWeight: 700,
              color: '#44403c',
              align: 'left',
              letterSpacing: 2,
            }),
          ],
        };
      },
    },

    /* 2. スイス・タイポグラフィ建築系 ギルド募集（4:5・ダークモダン） */
    {
      id: 'editorial-swiss-recruit',
      name: 'スイスグリッド・建築モダン募集（4:5）',
      category: 'recruit',
      aspectRatio: '4:5',
      description: '国際タイポグラフィ様式（スイスグリッド）の厳密整列×極細ライン×3色配色（墨・白・朱赤5%）。角丸枠を使わない、洗練された大人のギルド募集。',
      accentGradient: 'from-neutral-950 via-neutral-800 to-red-600',
      tags: ['高デザイン', 'スイスグリッド', '4:5'],
      buildProject: (info: GuildInfo = DEFAULT_GUILD_INFO) => {
        const dim = ASPECT_CONFIG['4:5'];
        const now = Date.now();
        return {
          id: `proj_${Math.random().toString(36).slice(2, 9)}`,
          name: `${info.guildName} スイスグリッド募集`,
          purpose: 'guild',
          aspectRatio: '4:5',
          width: dim.width,
          height: dim.height,
          guildInfo: { ...info },
          createdAt: now,
          updatedAt: now,
          background: solidBg('#111113'),
          elements: [
            // 最上部メタ行（48pxグリッド厳守）
            txt('左上メタ', 'NEW MEMBERS WANTED', [48, 36, 480, 24], {
              fontFamily: 'Montserrat',
              fontSize: 15,
              fontWeight: 800,
              color: '#ef4444',
              align: 'left',
              letterSpacing: 4,
            }),
            txt('右上メタ', `ID ${info.guildId}  /  21:00–24:00`, [560, 36, 472, 24], {
              textTemplate: 'ID {{guildId}}  /  21:00–24:00',
              fontFamily: 'Montserrat',
              fontSize: 15,
              fontWeight: 700,
              color: '#a1a1aa',
              align: 'right',
              letterSpacing: 3,
            }),
            rule('上罫線', [48, 72, 984, 1.5], '#ffffff', 0.24),
            // 圧倒的ジャンプ率の大型タイトル
            txt('大型ギルド名', info.guildName, [48, 88, 984, 118], {
              textTemplate: '{{guildName}}',
              fontFamily: 'Zen Kaku Gothic New',
              fontSize: 78,
              fontWeight: 900,
              color: '#fafafa',
              align: 'left',
              letterSpacing: 2,
            }),
            rule('タイトル下罫線', [48, 220, 984, 2], '#fafafa', 0.85),
            // 中段：左カラム（3つの安心指標を番号でシャープに表現）＋右カラム（非対称SS）
            txt('指標01番号', '01', [48, 246, 80, 48], {
              fontFamily: 'Anton',
              fontSize: 44,
              fontWeight: 400,
              color: '#ef4444',
              align: 'left',
            }),
            txt('指標01内容', 'TRIAL JOIN\nまずは体験から歓迎', [48, 298, 232, 62], {
              fontFamily: 'Zen Kaku Gothic New',
              fontSize: 18,
              fontWeight: 700,
              color: '#e4e4e7',
              align: 'left',
              lineHeight: 1.45,
            }),
            rule('左区切り1', [48, 380, 220, 1], '#ffffff', 0.18),
            txt('指標02番号', '02', [48, 398, 80, 48], {
              fontFamily: 'Anton',
              fontSize: 44,
              fontWeight: 400,
              color: '#fafafa',
              align: 'left',
            }),
            txt('指標02内容', 'NO QUOTA\nノルマなし・リアル優先', [48, 450, 232, 62], {
              fontFamily: 'Zen Kaku Gothic New',
              fontSize: 18,
              fontWeight: 700,
              color: '#e4e4e7',
              align: 'left',
              lineHeight: 1.45,
            }),
            rule('左区切り2', [48, 532, 220, 1], '#ffffff', 0.18),
            txt('指標03番号', '03', [48, 550, 80, 48], {
              fontFamily: 'Anton',
              fontSize: 44,
              fontWeight: 400,
              color: '#fafafa',
              align: 'left',
            }),
            txt('指標03内容', 'VC OPTIONAL\n聞き専・チャット派OK', [48, 602, 232, 62], {
              fontFamily: 'Zen Kaku Gothic New',
              fontSize: 18,
              fontWeight: 700,
              color: '#e4e4e7',
              align: 'left',
              lineHeight: 1.45,
            }),
            // 右カラム：エッジの効いたメインSS
            photo('右非対称メインSS', [304, 246, 728, 466], {
              placeholderLabel: 'ギルドの雰囲気が伝わるSSを配置',
              photoFilter: 'cinematic',
              filterIntensity: 30,
              contrast: 106,
              grain: 12,
            }),
            rule('中下段罫線', [48, 742, 984, 1.5], '#ffffff', 0.24),
            // 下段：枠なし透過インフォカード（背景と完全一体化）
            {
              id: `card_${Math.random().toString(36).slice(2, 9)}`,
              type: 'infocard',
              label: '募集要項（グリッド組版）',
              x: 24,
              y: 756,
              width: 1032,
              height: 486,
              rotation: 0,
              opacity: 1,
              visible: true,
              locked: false,
              title: 'SPECIFICATION',
              cardMode: 'guild',
              theme: 'transparent-overlay',
              syncWithGuildInfo: true,
              showActivities: true,
              showMessage: true,
              customRows: [],
              fontFamily: 'Zen Kaku Gothic New',
              fontSize: 22,
              accentColor: '#ef4444',
              bgColor: '#111113',
              bgOpacity: 0,
              textColor: '#f4f4f5',
              borderColor: '#27272a',
              borderRadius: 0,
            },
            rule('最下部罫線', [48, 1264, 984, 1.5], '#ef4444', 0.85),
            txt('最下部左', `CONTACT  —  ${info.contact}`, [48, 1280, 720, 30], {
              textTemplate: 'CONTACT  —  {{contact}}',
              fontFamily: 'Montserrat',
              fontSize: 16,
              fontWeight: 800,
              color: '#fafafa',
              align: 'left',
              letterSpacing: 2,
            }),
            txt('最下部右', '#レゾぱれ', [800, 1280, 232, 30], {
              fontFamily: 'Montserrat',
              fontSize: 16,
              fontWeight: 700,
              color: '#a1a1aa',
              align: 'right',
              letterSpacing: 2,
            }),
          ],
        };
      },
    },

    /* 3. 劇場版アニメ・キービジュアル風ポスター（4:5・引き算の抜け感） */
    {
      id: 'editorial-keyvisual-45',
      name: '劇場版キービジュアル風・余白ポスター（4:5）',
      category: 'poster',
      aspectRatio: '4:5',
      description: 'アニメ映画ポスターの「抜け感と間（ま）」を再現。スプリットトーン＆光漏れ＋静かな縦書き明朝＋極大中抜き英字＋映画クレジット風フッター。',
      accentGradient: 'from-slate-950 via-sky-900 to-amber-200',
      tags: ['高デザイン', 'キービジュアル', '4:5'],
      buildProject: (info: GuildInfo = DEFAULT_GUILD_INFO) => {
        const dim = ASPECT_CONFIG['4:5'];
        const now = Date.now();
        return {
          id: `proj_${Math.random().toString(36).slice(2, 9)}`,
          name: '劇場版キービジュアル風ポスター',
          aspectRatio: '4:5',
          width: dim.width,
          height: dim.height,
          guildInfo: { ...info },
          createdAt: now,
          updatedAt: now,
          background: {
            ...solidBg('#070b14'),
            effectOverlay: 'lens-flare',
          },
          elements: [
            photo('全面キービジュアルSS', [0, 0, 1080, 1350], {
              placeholderLabel: '余白のある美しいSSを配置',
              splitHighlightColor: '#fde68a',
              splitShadowColor: '#0ea5e9',
              splitStrength: 42,
              contrast: 106,
              vignette: 26,
              grain: 14,
              cropY: 0.44,
            }),
            {
              ...base('下部静寂フェード', [0, 860, 1080, 490]),
              type: 'shape',
              shapeKind: 'gradient-fade',
              fadeDirection: 'bottom',
              fillColor: '#050811',
              fillOpacity: 0.88,
              strokeColor: '#000000',
              strokeWidth: 0,
              borderRadius: 0,
            },
            // 上部極小クレジット
            txt('上部英字クレジット', 'A  STORY  BENEATH  THE  STARLIGHT   —   2027', [64, 42, 952, 24], {
              fontFamily: 'Montserrat',
              fontSize: 15,
              fontWeight: 700,
              color: '#e2e8f0',
              align: 'center',
              letterSpacing: 6,
              opacity: 0.88,
            }),
            // 右上：静謐な縦書きキャッチコピー＋極細縦線
            rule('縦書き添え線', [924, 140, 1.5, 420], '#ffffff', 0.65),
            txt('縦書きコピー', 'その一瞬が、\n物語になる。', [940, 140, 96, 440], {
              writingMode: 'vertical',
              fontFamily: 'Shippori Mincho',
              fontSize: 38,
              fontWeight: 700,
              color: '#ffffff',
              align: 'center',
              letterSpacing: 12,
              lineHeight: 1.5,
              shadowEnabled: true,
              shadowColor: 'rgba(5,8,17,0.85)',
              shadowBlur: 14,
            }),
            // 左下：巨大中抜き英字＋繊細な明朝タイトルの重なり（圧倒的ジャンプ率）
            txt('背景中抜き英字', 'RESONANCE', [48, 946, 984, 148], {
              fontFamily: 'Montserrat',
              fontSize: 132,
              fontWeight: 900,
              italic: true,
              fillMode: 'hollow',
              color: '#ffffff',
              innerStrokeEnabled: true,
              innerStrokeColor: '#ffffff',
              innerStrokeWidth: 2,
              opacity: 0.24,
              align: 'left',
              letterSpacing: 8,
            }),
            txt('メインタイトル', info.guildName, [58, 1020, 964, 94], {
              textTemplate: '{{guildName}}',
              fontFamily: 'Shippori Mincho',
              fontSize: 68,
              fontWeight: 800,
              color: '#ffffff',
              align: 'left',
              letterSpacing: 10,
              shadowEnabled: true,
              shadowColor: 'rgba(5,8,17,0.9)',
              shadowBlur: 18,
            }),
            rule('タイトル下細線', [60, 1134, 960, 1.5], '#93c5fd', 0.65),
            txt('キャッチサブ', '星と共鳴する、もうひとつの日常へ。', [60, 1152, 680, 38], {
              fontFamily: 'Shippori Mincho',
              fontSize: 24,
              fontWeight: 500,
              color: '#e0f2fe',
              align: 'left',
              letterSpacing: 4,
            }),
            // 最下部：映画ポスター風クレジット行
            txt('映画風クレジット', `GUILD ID: ${info.guildId}   /   ACTIVE 21:00–24:00   /   ${info.contact}   /   #レゾぱれ`, [60, 1272, 960, 26], {
              textTemplate: 'GUILD ID: {{guildId}}   /   ACTIVE 21:00–24:00   /   {{contact}}   /   #レゾぱれ',
              fontFamily: 'Montserrat',
              fontSize: 14,
              fontWeight: 600,
              color: '#94a3b8',
              align: 'left',
              letterSpacing: 2.5,
            }),
          ],
        };
      },
    },

    /* 4. ギャラリー展示会風・パートカラーアートポスター（4:5） */
    {
      id: 'editorial-duotone-art',
      name: 'ギャラリー展示会風・パートカラーアート（4:5）',
      category: 'free',
      aspectRatio: '4:5',
      description: 'SSの差し色（ピンク・赤・青など）だけを残して背景をモノクロ化するパートカラー＋ハレーション演出。美術館の展覧会ポスターのような1枚に。',
      accentGradient: 'from-neutral-100 via-neutral-300 to-rose-400',
      tags: ['高デザイン', 'パートカラー', '4:5'],
      buildProject: (info: GuildInfo = DEFAULT_GUILD_INFO) => {
        const dim = ASPECT_CONFIG['4:5'];
        const now = Date.now();
        return {
          id: `proj_${Math.random().toString(36).slice(2, 9)}`,
          name: 'ギャラリー展示会風アート',
          aspectRatio: '4:5',
          width: dim.width,
          height: dim.height,
          guildInfo: { ...info },
          createdAt: now,
          updatedAt: now,
          background: solidBg('#f7f6f2'),
          elements: [
            txt('左上展示番号', 'EXHIBITION  NO. 01', [56, 44, 420, 24], {
              fontFamily: 'Montserrat',
              fontSize: 15,
              fontWeight: 700,
              color: '#52525b',
              align: 'left',
              letterSpacing: 4,
            }),
            txt('右上年号', '2027   COLLECTION', [604, 44, 420, 24], {
              fontFamily: 'Montserrat',
              fontSize: 15,
              fontWeight: 700,
              color: '#52525b',
              align: 'right',
              letterSpacing: 4,
            }),
            rule('上罫線', [56, 78, 968, 1.5], '#18181b', 0.85),
            txt('展覧会タイトル', 'MONOCHROME & BLOOM', [56, 102, 968, 84], {
              fontFamily: 'Cormorant Garamond',
              fontSize: 60,
              fontWeight: 700,
              color: '#18181b',
              align: 'center',
              letterSpacing: 5,
            }),
            // 中央アート写真（パートカラー：ピンク残し＋微細ハレーション＆粒子）
            photo('展示アートSS（パートカラー自動適用）', [56, 204, 968, 926], {
              placeholderLabel: '差し色が映えるSSを配置（右パネルで残す色を変更OK）',
              selectiveColor: '#f472b6',
              selectiveTolerance: 44,
              halation: 26,
              contrast: 110,
              grain: 14,
              cropY: 0.85,
            }),
            rule('下罫線', [56, 1158, 968, 1.5], '#18181b', 0.85),
            // 3カラム美術館キャプション組版
            txt('キャプション左', 'TITLE\nひとつの色だけを残す記憶', [56, 1180, 360, 76], {
              fontFamily: 'Shippori Mincho',
              fontSize: 20,
              fontWeight: 700,
              color: '#18181b',
              align: 'left',
              lineHeight: 1.65,
            }),
            txt('キャプション中', 'STYLE\nPARTIAL COLOR  /  35MM', [450, 1180, 290, 76], {
              fontFamily: 'Montserrat',
              fontSize: 15,
              fontWeight: 700,
              color: '#52525b',
              align: 'left',
              letterSpacing: 2,
              lineHeight: 1.85,
            }),
            txt('キャプション右', 'ARCHIVE\n#レゾぱれ', [774, 1180, 250, 76], {
              fontFamily: 'Montserrat',
              fontSize: 15,
              fontWeight: 700,
              color: '#be185d',
              align: 'right',
              letterSpacing: 2,
              lineHeight: 1.85,
            }),
          ],
        };
      },
    },
  ];
}
