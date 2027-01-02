import { invitationLines, invitations, type InvitationStyle } from './coinInvitation';
import {
  ASPECT_CONFIG,
  BadgeElement,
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
    id: `rec_${Math.random().toString(36).slice(2, 9)}`,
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
    frameStyle: 'rounded',
    borderRadius: 18,
    borderColor: '#7dd3fc',
    borderWidth: 4,
    shadowEnabled: true,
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
    fillColor: '#38bdf8',
    fillOpacity: 1,
    strokeColor: '#fde68a',
    strokeWidth: 2.5,
    borderRadius: 16,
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
    bgColor: '#2563eb',
    textColor: '#ffffff',
    borderColor: '#bae6fd',
    borderWidth: 2,
    fontFamily: 'M PLUS Rounded 1c',
    fontSize: 22,
    shadowEnabled: true,
    ...options,
  };
}

export function recruitTemplates(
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
      letterSpacing: 1,
      lineHeight: 1.3,
      ...options,
    });

  return [
    ...(Object.keys(invitations) as InvitationStyle[]).map((style): TemplateDefinition => {
      const design = invitations[style];
      return {
        id: 'recruit-' + style + '-invitation',
        name: design.name,
        category: 'recruit',
        aspectRatio: design.ratio,
        description: design.description,
        accentGradient: design.gradient,
        tags: ['ギルド募集', '集合写真', '体験', design.ratio],
        buildProject: (info: GuildInfo = DEFAULT_GUILD_INFO) => {
          const now = Date.now();
          const color = design.paper;
          const lines = invitationLines({ ...info, trial: '募集中' }, style);
          return {
            id: 'proj_' + Math.random().toString(36).slice(2, 9),
            name: info.guildName + ' ' + design.name,
            purpose: 'guild',
            aspectRatio: design.ratio,
            width: design.width, height: design.height,
            guildInfo: { ...info }, createdAt: now, updatedAt: now,
            background: {
              type: 'solid', color, gradientFrom: color, gradientTo: color, gradientAngle: 0,
              imageZoom: 1, imageOffsetX: 0, imageOffsetY: 0, imageBlur: 0, imageBrightness: 100,
              overlayType: 'none', overlayColor: color, overlayOpacity: 0,
            },
            elements: [
              ...design.photos.map(({ x, y, width, height, cropX, cropY, cropZoom }, i) =>
                photo(design.photos.length === 1 ? '横長の集合写真' : i === 0 ? '集合写真・左側' : '同じ集合写真・右側',
                  [x, y, width, height], {
                    frameStyle: 'none', borderRadius: 0, borderWidth: 0, shadowEnabled: false,
                    cropX, cropY, cropZoom,
                  })),
              shape(design.name + 'の装飾', [0, 0, design.width, design.height], design.frame, { locked: true }),
              ...lines.map(({ label, text, cx, cy, width, size, color, font, tracking, token, vertical, rotation }) => {
                const h = vertical ? Array.from(text).length * (size + tracking) - tracking + 12
                  : Math.ceil(size * 1.05) + 12;
                return txt(label, text, [cx - width / 2, cy - h / 2, width, h], {
                  ...(token ? { textTemplate: token } : {}),
                  fontSize: size, fontFamily: font, color, letterSpacing: tracking,
                  lineHeight: 1.05, align: 'center', fitSingleLine: !vertical,
                  rotation, writingMode: vertical ? 'vertical' : 'horizontal',
                });
              }),
            ],
          };
        },
      };
    }),
    /* 1. 応募率UP！体験入団＆活動グラフ募集（4:5・スマホX最大面積） */
    {
      id: 'recruit-conversion-45',
      name: '🎯 応募率UP！体験入団＆活動グラフ募集（4:5）',
      category: 'recruit',
      aspectRatio: '4:5',
      description: 'Xのスマホ画面で最も目立つ4:5縦長。ターゲット明示キャッチ＋24時間活動グラフ＋雰囲気バランス＋体験入団3ステップで応募のハードルを一気に下げます。',
      accentGradient: 'from-slate-950 via-blue-800 to-cyan-400',
      tags: ['メンバー募集', '体験歓迎', '4:5'],
      buildProject: (info: GuildInfo = DEFAULT_GUILD_INFO) => {
        const dim = ASPECT_CONFIG['4:5'];
        const now = Date.now();
        return {
          id: `proj_${Math.random().toString(36).slice(2, 9)}`,
          name: `${info.guildName} 応募率UP募集（4:5）`,
          purpose: 'guild',
          aspectRatio: '4:5',
          width: dim.width,
          height: dim.height,
          guildInfo: { ...info },
          createdAt: now,
          updatedAt: now,
          background: {
            type: 'gradient',
            color: '#091128',
            gradientFrom: '#091128',
            gradientTo: '#172554',
            gradientAngle: 155,
            imageZoom: 1,
            imageOffsetX: 0,
            imageOffsetY: 0,
            imageBlur: 0,
            imageBrightness: 100,
            overlayType: 'none',
            overlayColor: '#000000',
            overlayOpacity: 0,
            effectOverlay: 'sparkles',
          },
          elements: [
            shape('背景魔法陣', [660, 20, 400, 400], 'guild-magic-circle', {
              fillColor: '#38bdf8',
              strokeColor: '#7dd3fc',
              opacity: 0.25,
            }),
            shape('外枠ファンタジー金枠', [16, 16, 1048, 1318], 'guild-gold-frame', {
              fillColor: '#1e3a8a',
              strokeColor: '#f5d07a',
              strokeWidth: 2.5,
              opacity: 0.86,
            }),
            badge('ターゲット明示フック', [52, 42, 650, 48], '🌙 夜21時〜まったり社会人・初心者＆復帰者さん歓迎！', {
              bgColor: '#0284c7',
              bgColor2: '#4f46e5',
              borderColor: '#fde68a',
              fontSize: 22,
            }),
            badge('体験OKシール', [758, 36, 270, 56], '★ お試し体験OK！', {
              shape: 'tag',
              bgColor: '#f59e0b',
              textColor: '#0f172a',
              borderColor: '#ffffff',
              borderWidth: 2.5,
              fontSize: 23,
            }),
            txt('ギルド名見出し', info.guildName, [52, 102, 740, 82], {
              textTemplate: '{{guildName}}',
              fontFamily: 'Dela Gothic One',
              fontSize: 56,
              fontWeight: 400,
              fillMode: 'gradient',
              gradientFrom: '#ffffff',
              gradientMid: '#e0f2fe',
              gradientTo: '#7dd3fc',
              innerStrokeEnabled: true,
              innerStrokeColor: '#0f172a',
              innerStrokeWidth: 7,
              align: 'left',
            }),
            badge('ギルドIDタグ', [804, 114, 224, 54], `ID: ${info.guildId}`, {
              textTemplate: 'ID: {{guildId}}',
              shape: 'pill',
              bgColor: '#0f172a',
              textColor: '#7dd3fc',
              borderColor: '#38bdf8',
              fontFamily: 'Montserrat',
              fontSize: 22,
            }),
            photo('ギルド集合・雰囲気SS', [52, 198, 976, 396], {
              placeholderLabel: 'ギルドの楽しさが伝わる集合SSを配置',
              frameStyle: 'rpg',
              borderColor: '#38bdf8',
              borderWidth: 4,
              photoFilter: 'clear-blue',
              filterIntensity: 24,
            }),
            {
              id: `card_${Math.random().toString(36).slice(2, 9)}`,
              type: 'infocard',
              label: '募集要項カード',
              x: 52,
              y: 612,
              width: 516,
              height: 392,
              rotation: 0,
              opacity: 1,
              visible: true,
              locked: false,
              title: 'GUILD PROFILE',
              cardMode: 'guild',
              theme: 'transparent-overlay',
              syncWithGuildInfo: true,
              showActivities: true,
              showMessage: false,
              customRows: [],
              fontFamily: 'Zen Kaku Gothic New',
              fontSize: 20,
              accentColor: '#38bdf8',
              bgColor: '#0f172a',
              bgOpacity: 0.78,
              textColor: '#f8fafc',
              borderColor: '#7dd3fc',
              borderRadius: 16,
            },
            shape('24時間活動グラフ', [586, 612, 442, 192], 'guild-activity-graph', {
              fillColor: '#38bdf8',
              strokeColor: '#fde68a',
            }),
            shape('雰囲気バランスゲージ', [586, 818, 442, 186], 'guild-vibe-meter', {
              fillColor: '#38bdf8',
              strokeColor: '#fde68a',
            }),
            shape('体験入団3ステップ図', [52, 1024, 976, 174], 'guild-join-steps', {
              fillColor: '#38bdf8',
              strokeColor: '#fde68a',
            }),
            txt('応募連絡先フッター', `📩 まずはお気軽に！：${info.contact}`, [52, 1218, 976, 72], {
              textTemplate: '📩 まずはお気軽に！：{{contact}}',
              fontFamily: 'M PLUS Rounded 1c',
              fontSize: 25,
              fontWeight: 800,
              color: '#fef08a',
              align: 'center',
              plateEnabled: true,
              plateColor: '#0284c7',
              plateOpacity: 0.42,
              plateBorderColor: '#7dd3fc',
              plateBorderWidth: 2,
              plateRadius: 14,
              platePaddingX: 20,
              platePaddingY: 10,
            }),
          ],
        };
      },
    },

    /* 2. こんな人におすすめ！チェックリスト型募集（16:9・X＆Discord定番） */
    {
      id: 'recruit-checklist-169',
      name: '✅ こんな人におすすめ！チェックリスト型募集（16:9）',
      category: 'recruit',
      aspectRatio: '16:9',
      description: '「あ、自分のことだ！」と共感を呼ぶチェックリスト＋24時間活動グラフ＋体験入団3ステップ図で、相性の合う仲間をピンポイントで集めます。',
      accentGradient: 'from-indigo-950 via-blue-700 to-emerald-400',
      tags: ['メンバー募集', 'チェックリスト', '16:9'],
      buildProject: (info: GuildInfo = DEFAULT_GUILD_INFO) => {
        const dim = ASPECT_CONFIG['16:9'];
        const now = Date.now();
        return {
          id: `proj_${Math.random().toString(36).slice(2, 9)}`,
          name: `${info.guildName} チェックリスト募集`,
          purpose: 'guild',
          aspectRatio: '16:9',
          width: dim.width,
          height: dim.height,
          guildInfo: { ...info },
          createdAt: now,
          updatedAt: now,
          background: {
            type: 'gradient',
            color: '#0b132b',
            gradientFrom: '#0b132b',
            gradientTo: '#1c2541',
            gradientAngle: 135,
            imageZoom: 1,
            imageOffsetX: 0,
            imageOffsetY: 0,
            imageBlur: 0,
            imageBrightness: 100,
            overlayType: 'none',
            overlayColor: '#000000',
            overlayOpacity: 0,
          },
          elements: [
            shape('サイバー角欠け外枠', [22, 22, 1876, 1036], 'guild-neon-frame', {
              fillColor: '#38bdf8',
              strokeColor: '#38bdf8',
              strokeWidth: 3,
              opacity: 0.72,
            }),
            shape('ギルド紋章', [54, 42, 118, 118], 'guild-crest', {
              fillColor: '#2563eb',
              strokeColor: '#fde68a',
            }),
            txt('ギルド名見出し', `${info.guildName} メンバー募集！`, [186, 48, 1140, 86], {
              textTemplate: '{{guildName}} メンバー募集！',
              fontFamily: 'Dela Gothic One',
              fontSize: 58,
              fontWeight: 400,
              fillMode: 'gradient',
              gradientFrom: '#ffffff',
              gradientTo: '#7dd3fc',
              innerStrokeEnabled: true,
              innerStrokeColor: '#0f172a',
              innerStrokeWidth: 7,
              align: 'left',
            }),
            badge('ギルドIDバッジ', [1510, 60, 344, 66], `ID: ${info.guildId}`, {
              textTemplate: 'ID: {{guildId}}',
              shape: 'tag',
              bgColor: '#0284c7',
              borderColor: '#fde68a',
              fontFamily: 'Montserrat',
              fontSize: 28,
            }),
            photo('左メイン集合SS', [60, 174, 836, 496], {
              placeholderLabel: 'ギルドの楽しさが伝わる集合SS',
              frameStyle: 'rounded',
              borderColor: '#38bdf8',
              borderWidth: 4,
            }),
            shape('左下24時間活動グラフ', [60, 692, 836, 214], 'guild-activity-graph', {
              fillColor: '#38bdf8',
              strokeColor: '#fde68a',
            }),
            shape('右チェックリストパネル', [926, 174, 932, 354], 'rect', {
              fillColor: '#0f172a',
              fillOpacity: 0.84,
              strokeColor: '#34d399',
              strokeWidth: 3,
              borderRadius: 18,
            }),
            badge('チェックリスト見出し', [956, 194, 420, 48], '✅ こんな方におすすめです！', {
              bgColor: '#059669',
              borderColor: '#a7f3d0',
              fontSize: 23,
            }),
            txt(
              'おすすめチェック項目',
              '☑ 初心者・復帰者で気軽に聞ける仲間がほしい\n☑ 夜21:00〜24:00にまったり＆ワイワイ遊びたい\n☑ リアル優先・ノルマなしでマイペースに楽しみたい\n☑ 聞き専OKのゆるい空気感でSS撮影や攻略に行きたい',
              [958, 260, 872, 246],
              {
                fontFamily: 'M PLUS Rounded 1c',
                fontSize: 26,
                fontWeight: 800,
                color: '#f8fafc',
                align: 'left',
                lineHeight: 1.65,
              }
            ),
            {
              id: `card_${Math.random().toString(36).slice(2, 9)}`,
              type: 'infocard',
              label: '募集要項カード',
              x: 926,
              y: 548,
              width: 932,
              height: 358,
              rotation: 0,
              opacity: 1,
              visible: true,
              locked: false,
              title: 'GUILD INFO',
              cardMode: 'guild',
              theme: 'neon-cyber',
              syncWithGuildInfo: true,
              showActivities: true,
              showMessage: false,
              customRows: [],
              fontFamily: 'Zen Kaku Gothic New',
              fontSize: 22,
              accentColor: '#38bdf8',
              bgColor: '#0f172a',
              bgOpacity: 0.86,
              textColor: '#f8fafc',
              borderColor: '#38bdf8',
              borderRadius: 16,
            },
            shape('下部体験入団3ステップ', [60, 922, 1140, 110], 'guild-join-steps', {
              fillColor: '#34d399',
              strokeColor: '#fde68a',
            }),
            txt('連絡先ボックス', `📩 ${info.contact}`, [1222, 922, 636, 110], {
              textTemplate: '📩 {{contact}}',
              fontFamily: 'M PLUS Rounded 1c',
              fontSize: 24,
              fontWeight: 800,
              color: '#fef08a',
              align: 'center',
              plateEnabled: true,
              plateColor: '#0284c7',
              plateOpacity: 0.45,
              plateBorderColor: '#7dd3fc',
              plateBorderWidth: 2.5,
              plateRadius: 16,
              platePaddingX: 18,
              platePaddingY: 12,
            }),
          ],
        };
      },
    },

    /* 3. 初心者・復帰者あんしんウェルカム募集（16:9・ロール＆雰囲気ゲージ付き） */
    {
      id: 'recruit-beginner-welcome',
      name: '🌱 初心者・復帰者あんしんウェルカム募集（16:9）',
      category: 'recruit',
      aspectRatio: '16:9',
      description: '「入ったら怒られない？ついていける？」の不安を解消！雰囲気バランスゲージ・ロール紋章（剣/盾/杖）・VCアイコン・体験OKアピールで親しみやすさ全開。',
      accentGradient: 'from-sky-100 via-emerald-100 to-amber-100',
      tags: ['メンバー募集', '初心者歓迎', '16:9'],
      buildProject: (info: GuildInfo = DEFAULT_GUILD_INFO) => {
        const dim = ASPECT_CONFIG['16:9'];
        const now = Date.now();
        return {
          id: `proj_${Math.random().toString(36).slice(2, 9)}`,
          name: `${info.guildName} 初心者あんしん募集`,
          purpose: 'guild',
          aspectRatio: '16:9',
          width: dim.width,
          height: dim.height,
          guildInfo: { ...info },
          createdAt: now,
          updatedAt: now,
          background: {
            type: 'gradient',
            color: '#f0f9ff',
            gradientFrom: '#e0f2fe',
            gradientTo: '#ecfdf5',
            gradientAngle: 135,
            imageZoom: 1,
            imageOffsetX: 0,
            imageOffsetY: 0,
            imageBlur: 0,
            imageBrightness: 100,
            overlayType: 'none',
            overlayColor: '#ffffff',
            overlayOpacity: 0,
          },
          elements: [
            shape('上部見出しリボン', [350, 26, 1220, 108], 'guild-ribbon-header', {
              fillColor: '#0284c7',
              strokeColor: '#fde68a',
              strokeWidth: 3,
            }),
            txt('リボン内タイトル', `🌱 ${info.guildName}　初心者＆復帰者さん大歓迎！`, [410, 34, 1100, 74], {
              textTemplate: '🌱 {{guildName}}　初心者＆復帰者さん大歓迎！',
              fontFamily: 'M PLUS Rounded 1c',
              fontSize: 42,
              fontWeight: 800,
              color: '#ffffff',
              align: 'center',
            }),
            photo('メイン集合SS', [56, 158, 860, 520], {
              placeholderLabel: 'ほのぼのしたギルド集合・風景SSを配置',
              frameStyle: 'polaroid',
              borderColor: '#ffffff',
              rotation: -1.5,
              caption: 'みんなでまったり冒険中♪',
            }),
            shape('左下ロール剣', [76, 712, 104, 104], 'guild-sword-emblem', {
              fillColor: '#f43f5e',
              strokeColor: '#fde68a',
            }),
            shape('左下ロール盾', [200, 712, 104, 104], 'guild-shield-emblem', {
              fillColor: '#3b82f6',
              strokeColor: '#fde68a',
            }),
            shape('左下ロール杖', [324, 712, 104, 104], 'guild-staff-emblem', {
              fillColor: '#10b981',
              strokeColor: '#fde68a',
            }),
            shape('左下VCアイコン', [448, 712, 104, 104], 'guild-vc-badge', {
              fillColor: '#6366f1',
              strokeColor: '#fde68a',
            }),
            txt('ロール補足', '全ロール大歓迎！\n聞き専・無言もOK', [572, 720, 340, 88], {
              fontFamily: 'M PLUS Rounded 1c',
              fontSize: 27,
              fontWeight: 800,
              color: '#0f172a',
              align: 'left',
              lineHeight: 1.4,
            }),
            shape('左下体験ステップ', [56, 846, 860, 178], 'guild-join-steps', {
              fillColor: '#10b981',
              strokeColor: '#fde68a',
            }),
            {
              id: `card_${Math.random().toString(36).slice(2, 9)}`,
              type: 'infocard',
              label: 'あんしん募集要項カード',
              x: 948,
              y: 158,
              width: 916,
              height: 510,
              rotation: 0,
              opacity: 1,
              visible: true,
              locked: false,
              title: 'ギルドのご案内（ノルマなし・体験OK）',
              cardMode: 'guild',
              theme: 'cute-notebook',
              syncWithGuildInfo: true,
              showActivities: true,
              showMessage: true,
              customRows: [],
              fontFamily: 'M PLUS Rounded 1c',
              fontSize: 24,
              accentColor: '#0284c7',
              bgColor: '#ffffff',
              bgOpacity: 0.96,
              textColor: '#1e293b',
              borderColor: '#38bdf8',
              borderRadius: 20,
            },
            shape('右下雰囲気バランス', [948, 690, 916, 232], 'guild-vibe-meter', {
              fillColor: '#0284c7',
              strokeColor: '#fde68a',
            }),
            txt('連絡先フッター', `📩 お問い合わせ・体験希望：${info.contact}`, [948, 942, 916, 82], {
              textTemplate: '📩 お問い合わせ・体験希望：{{contact}}',
              fontFamily: 'M PLUS Rounded 1c',
              fontSize: 26,
              fontWeight: 800,
              color: '#ffffff',
              align: 'center',
              plateEnabled: true,
              plateColor: '#0284c7',
              plateOpacity: 0.92,
              plateBorderColor: '#7dd3fc',
              plateBorderWidth: 3,
              plateRadius: 16,
              platePaddingX: 20,
              platePaddingY: 12,
            }),
          ],
        };
      },
    },
  ];
}
