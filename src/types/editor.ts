export type AspectRatio = '16:9' | '4:5' | '9:16' | '1:1' | 'original';

export const ASPECT_CONFIG: Record<
  AspectRatio,
  { width: number; height: number; label: string; shortLabel: string; description: string }
> = {
  '16:9': {
    width: 1920,
    height: 1080,
    label: '横長 16:9（X定番・スクショ向き）',
    shortLabel: '横長 16:9',
    description: '集合スクショや宣伝ポスターに最適',
  },
  '4:5': {
    width: 1080,
    height: 1350,
    label: '縦長 4:5（スマホで見やすい）',
    shortLabel: '縦長 4:5',
    description: '募集要項の文字が大きく読める縦型',
  },
  '9:16': {
    width: 1080,
    height: 1920,
    label: 'スマホ縦長 9:16（全面ポスター・SS集会向け）',
    shortLabel: 'スマホ縦 9:16',
    description: 'キャラ全身SS＋タイポグラフィの映える縦長フライヤー',
  },
  '1:1': {
    width: 1080,
    height: 1080,
    label: '正方形 1:1（SNS万能）',
    shortLabel: '正方形 1:1',
    description: '複数枚投稿やDiscord告知にぴったり',
  },
  original: {
    width: 1920,
    height: 1080,
    label: '元画像サイズ（SSそのまま）',
    shortLabel: '元画像サイズ',
    description: '読み込んだスクショの縦横比・解像度をそのまま維持',
  },
};

export interface GuildInfo {
  guildName: string;
  guildId: string;
  guildLevel: string;
  memberCount: string;
  activeHours: string;
  playstyle: string;
  vcPolicy: string;
  quota: string;
  activities: string[];
  contact: string;
  message: string;
}

export const DEFAULT_GUILD_INFO: GuildInfo = {
  guildName: 'レグナス星詠み団',
  guildId: '1234567',
  guildLevel: 'Lv.5',
  memberCount: '18名 / 募集中',
  activeHours: '21:00〜24:00（週末は日中も）',
  playstyle: 'まったり・エンジョイ / リアル優先',
  vcPolicy: 'Discordあり（聞き専OK・任意参加）',
  quota: 'なし（マイペース歓迎）',
  activities: ['ギルドハント', 'ギルドダンス', 'ギルド輸送', 'SS撮影会'],
  contact: 'XのDM / リプライ / ゲーム内申請',
  message: '初心者さん・復帰勢・ソロの方も大歓迎！一緒に楽しくレグナス生活を送りましょう！',
};

export interface SsEventInfo {
  eventTitle: string;
  eventDate: string;
  location: string;
  channel: string;
  dressCode: string;
  schedule: string;
  notes: string[];
  host: string;
  hashtag: string;
  message: string;
}

export const DEFAULT_SS_EVENT_INFO: SsEventInfo = {
  eventTitle: '星降るアステルリーズ SS撮影会',
  eventDate: '12月28日（日）21:00〜23:00',
  location: '新生アステルリーズ 中央広場前 / ホーム',
  channel: 'Ch.3（※満員時はCh.4へ）',
  dressCode: '自由（冬コーデ・お気に入り衣装歓迎！）',
  schedule: '21:00 開場・集合\n21:30 集合写真①\n22:00 フリー撮影・交流\n22:45 集合写真②・解散',
  notes: [
    'イベントSSの生成AI利用・AI学習禁止',
    '他プレイヤーが写るSSのAI加工禁止',
    '途中参加・退室OK',
    '初心者・ソロ大歓迎',
    'UI・名前非表示推奨',
  ],
  host: '主催：レグナス星詠み団（@your_id）',
  hashtag: '#スタレゾSS部 #スタレゾ撮影会',
  message: '見学だけの方も大歓迎！お気に入りのコーデで素敵な思い出の1枚を撮りましょう♪',
};

export interface NewYearInfo {
  year: string;
  greeting: string;
  message: string;
  sender: string;
  stamp: string;
  hashtag: string;
}

export function getUpcomingNewYear(): string {
  const now = new Date();
  const y = now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear();
  return String(y);
}

export const DEFAULT_NEW_YEAR_INFO: NewYearInfo = {
  year: getUpcomingNewYear(),
  greeting: '謹賀新年',
  message: '旧年中は大変お世話になりました\n本年もレグナスでよろしくお願いいたします',
  sender: 'レグナス星詠み団 / プレイヤー名',
  stamp: '賀正',
  hashtag: '#スタレゾ #スターレゾナンス #スタレゾSS部 #年賀状 #レゾぱれ',
};

export type ProjectPurpose = 'guild' | 'ss-event' | 'new-year';

export type EffectOverlayType =
  | 'none'
  | 'snow'
  | 'sparkles'
  | 'petals'
  | 'gold-dust'
  | 'bokeh-glow'
  | 'sunbeams'
  | 'prism-leak'
  | 'heart-bokeh'
  | 'rain-drops'
  | 'light-leak'
  | 'lens-flare';

export type WatermarkStyle = 'none' | 'diagonal-grid' | 'bottom-bar';

export interface WatermarkConfig {
  style: WatermarkStyle;
  text: string;
  opacity: number;
  color: string;
}

export type OverlayType =
  | 'none'
  | 'solid'
  | 'gradient-bottom'
  | 'gradient-left'
  | 'gradient-right'
  | 'vignette';

export interface BackgroundConfig {
  type: 'solid' | 'gradient' | 'image';
  color: string;
  gradientFrom: string;
  gradientTo: string;
  gradientAngle: number;
  imageAssetId?: string;
  imageZoom: number;
  imageOffsetX: number;
  imageOffsetY: number;
  imageBlur: number;
  imageBrightness: number;
  overlayType: OverlayType;
  overlayColor: string;
  overlayOpacity: number;
  /** 雰囲気エフェクト（雪・星屑・花びら）を全面に重ねる */
  effectOverlay?: EffectOverlayType;
  /** AI学習対策などの透過ウォーターマーク（画像の上に重ねる） */
  watermark?: WatermarkConfig;
}

export type ElementType = 'text' | 'image' | 'infocard' | 'badge' | 'shape';

export interface BaseElement {
  id: string;
  type: ElementType;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  visible: boolean;
  locked: boolean;
}

export type TextTextureType =
  | 'none'
  | 'frost-snow'
  | 'gold-foil'
  | 'galaxy'
  | 'hologram'
  | 'metallic-bevel'
  | 'sakura-petal'
  | 'fire-ember'
  | 'watercolor'
  | 'gummy'
  | 'whip'
  | 'ink'
  | 'brand'
  | 'chrome'
  | 'aurora'
  | 'obsidian'
  | 'ruby'
  | 'silver-foil'
  | 'pencil'
  | 'stitch'
  | 'wood';

export interface TextElement extends BaseElement {
  type: 'text';
  text: string;
  /** ギルド情報フォームと連動するための任意テンプレート（例: "{{guildName}} メンバー募集"） */
  textTemplate?: string;
  fitSingleLine?: boolean;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  writingMode: 'horizontal' | 'vertical';
  fillMode: 'solid' | 'gradient' | 'hollow';
  /** 斜体（イタリック風シアー傾き） */
  italic?: boolean;
  color: string;
  gradientFrom: string;
  /** 3色光沢グラデーション用の中間色（任意） */
  gradientMid?: string;
  gradientTo: string;
  gradientAngle: number;
  /** 文字内部の質感テクスチャ＆ベベル（100%独自プロシージャル描画） */
  textTexture?: TextTextureType;
  /** 立体3D押し出しの厚み（0〜12px） */
  extrudeDepth?: number;
  extrudeColor?: string;
  /** 文字の湾曲アーチ強さ（-25〜+25、横書き時有効） */
  curveStrength?: number;
  /** 文字のまわりに繊細な ＋ キラキラを自動配置 */
  sparkleAccent?: boolean;
  innerStrokeEnabled: boolean;
  innerStrokeColor: string;
  innerStrokeWidth: number;
  outerStrokeEnabled: boolean;
  outerStrokeColor: string;
  outerStrokeWidth: number;
  shadowEnabled: boolean;
  shadowColor: string;
  shadowBlur: number;
  shadowOffsetX: number;
  shadowOffsetY: number;
  plateEnabled: boolean;
  plateColor: string;
  plateOpacity: number;
  plateBorderColor: string;
  plateBorderWidth: number;
  plateRadius: number;
  platePaddingX: number;
  platePaddingY: number;
  letterSpacing: number;
  lineHeight: number;
  align: 'left' | 'center' | 'right';
}

export type ImageFrameStyle =
  | 'none'
  | 'rounded'
  | 'polaroid'
  | 'rpg'
  | 'diagonal'
  | 'circle'
  | 'arch'
  | 'film'
  | 'sugar-heart'
  | 'torn-paper'
  | 'pixel-window'
  | 'cathedral'
  | 'leaf-window'
  | 'taped-photo'
  | 'cinema-bars'
  | 'slant-magazine';

export type PhotoFilterPreset =
  | 'none'
  | 'clear-blue'
  | 'dreamy-glow'
  | 'anime-poster'
  | 'starlight'
  | 'moonlight'
  | 'sunset-gold'
  | 'film-fade'
  | 'cinematic'
  | 'pastel'
  | 'warm'
  | 'vivid'
  | 'mono'
  | 'milky-pink'
  | 'soda-float'
  | 'marshmallow'
  | 'old-map'
  | 'tavern'
  | 'heroic'
  | 'digicam'
  | 'rgb-split'
  | 'crt'
  | 'crimson'
  | 'amethyst'
  | 'silver'
  | 'forest-mist'
  | 'honey-tea'
  | 'botanical';

export interface ImageElement extends BaseElement {
  type: 'image';
  assetId: string;
  placeholderLabel?: string;
  frameStyle: ImageFrameStyle;
  borderRadius: number;
  borderColor: string;
  borderWidth: number;
  shadowEnabled: boolean;
  cropX: number;
  cropY: number;
  cropZoom: number;
  brightness: number;
  contrast: number;
  blur: number;
  /** ワンクリック写真フィルター（色調プリセット） */
  photoFilter?: PhotoFilterPreset;
  /** フィルターの効き具合（0〜100%、既定100） */
  filterIntensity?: number;
  /** 鮮やかさ（彩度 0〜200%、既定100） */
  saturation?: number;
  /** 色温度（-50:クール青み 〜 +50:暖かみ、既定0） */
  warmth?: number;
  /** 光のにじみ・ソフト発光（0〜100%、既定0） */
  bloom?: number;
  /** 周辺を暗くして主役を引き立てる（0〜100%、既定0） */
  vignette?: number;
  /** フィルム粒子・アナログ質感（0〜100%、既定0） */
  grain?: number;
  /** ハレーション（フィルム特有の赤〜暖色ハイライトにじみ 0〜100%、既定0） */
  halation?: number;
  /** スプリットトーン：ハイライト色 */
  splitHighlightColor?: string;
  /** スプリットトーン：シャドウ色 */
  splitShadowColor?: string;
  /** スプリットトーン強さ（0〜100%、既定0） */
  splitStrength?: number;
  /** パートカラー（部分色彩）：残したい色（#hex、未設定で無効） */
  selectiveColor?: string;
  /** パートカラー許容幅（15〜80、既定42） */
  selectiveTolerance?: number;
  caption?: string;
}

export type InfoCardTheme =
  | 'transparent-overlay'
  | 'rpg-dark'
  | 'cute-notebook'
  | 'pop-comic'
  | 'magazine-editorial'
  | 'wafu-scroll'
  | 'fantasy-gold'
  | 'glass-light'
  | 'neon-cyber'
  | 'sugar-dream'
  | 'quest-board'
  | 'digital-pop'
  | 'midnight-rose'
  | 'botanical-journey'
  | 'pearl-tide'
  | 'summit-pass'
  | 'retro-cinema'
  | 'lunar-orbit'
  | 'folded-crane'
  | 'air-letter'
  | 'victory-lap'
  | 'twin-keys'
  | 'quiet-gallery'
  | 'sound-stage'
  | 'frost-lace'
  | 'time-dial'
  | 'candle-party'
  | 'amber-window'
  | 'impact-panel'
  | 'location-scout'
  | 'rain-glass'
  | 'sticker-booth'
  | 'velvet-ball'
  | 'dye-sample'
  | 'festival-sky'
  | 'quilt-square'
  | 'chess-duet'
  | 'open-house'
  | 'paw-parade'
  | 'coffee-break'
  | 'guild-press'
  | 'iris-mirror'
  | 'thank-you'
  | 'take-flight'
  | 'mood-dial'
  | 'tailor-turn'
  | 'cloud-scroll'
  | 'duel-signal'
  | 'meeting-beacon'
  | 'trio-crest'
  | 'holy-night'
  | 'heart-link'
  | 'lone-quill'
  | 'outtake'
  | 'seek-friend'
  | 'pumpkin-party'
  | 'cake-day'
  | 'return-ticket'
  | 'shoe-focus'
  | 'stained-chapel'
  | 'sakura-tea'
  | 'cyber-neon-hud'
  | 'tarot-arcana'
  | 'aquarium-prism';

export interface InfoRow {
  label: string;
  value: string;
}

export interface InfoCardElement extends BaseElement {
  type: 'infocard';
  title: string;
  theme: InfoCardTheme;
  /** ギルド募集要項 か SS集会・撮影会要項 か */
  cardMode?: 'guild' | 'ss-event';
  syncWithGuildInfo: boolean;
  /** 活動・注意事項のみを拡大表示するカード */
  tagsOnly?: boolean;
  showActivities: boolean;
  showMessage: boolean;
  customRows: InfoRow[];
  fontFamily: string;
  fontSize: number;
  accentColor: string;
  bgColor: string;
  bgOpacity: number;
  textColor: string;
  borderColor: string;
  borderRadius: number;
}

export type BadgeShape =
  | 'pill'
  | 'ribbon'
  | 'tag'
  | 'diamond'
  | 'circle'
  | 'star'
  | 'shield'
  | 'heart'
  | 'speech'
  | 'starburst';

export interface BadgeElement extends BaseElement {
  type: 'badge';
  text: string;
  textTemplate?: string;
  shape: BadgeShape;
  bgColor: string;
  /** 2色グラデーション用の2色目（任意） */
  bgColor2?: string;
  textColor: string;
  borderColor: string;
  borderWidth: number;
  fontFamily: string;
  fontSize: number;
  shadowEnabled?: boolean;
}

export interface CustomBadgeItem {
  id: string;
  name: string;
  text: string;
  shape: BadgeShape;
  width: number;
  height: number;
  bgColor: string;
  bgColor2?: string;
  textColor: string;
  borderColor: string;
  borderWidth: number;
  fontFamily: string;
  fontSize: number;
  createdAt: number;
}

export type ShapeKind =
  | 'rect'
  | 'line'
  | 'star-divider'
  | 'asterisk-divider'
  | 'corner-frame'
  | 'gradient-fade'
  | 'privacy-blur'
  | 'mizuhiki-knot'
  | 'ume-blossom'
  | 'gold-cloud'
  | 'hinode'
  | 'kadomatsu'
  | 'kagami-mochi'
  | 'ema-plaque'
  | 'ny-stamp-frame'
  | 'joya-bell'
  | 'kohaku-banner'
  | 'satin-bow'
  | 'wax-seal'
  | 'chrome-star'
  | 'gothic-rose'
  | 'leaf-sprig'
  | 'magazine-barcode'
  | 'magazine-fold'
  | 'scallop'
  | 'peak-badge'
  | 'cinema-ticket'
  | 'orbit-moon'
  | 'paper-crane'
  | 'flight-mark'
  | 'laurel-cup'
  | 'heart-key'
  | 'gallery-corners'
  | 'vinyl-disc'
  | 'ice-flower'
  | 'sun-clock'
  | 'party-cake'
  | 'brass-lamp'
  | 'speed-flash'
  | 'route-pin'
  | 'rain-parasol'
  | 'smile-sticker'
  | 'ball-mask'
  | 'paint-palette'
  | 'festival-burst'
  | 'sewn-button'
  | 'crown-piece'
  | 'room-chair'
  | 'kitten-paw'
  | 'latte-cup'
  | 'extra-edition'
  | 'gem-mirror'
  | 'bouquet-wrap'
  | 'glider-trail'
  | 'smile-dial'
  | 'tailor-hanger'
  | 'scroll-gold-cloud'
  | 'duel-bolt'
  | 'spot-pin'
  | 'triple-shield'
  | 'holly-spray'
  | 'heart-loop'
  | 'ink-quill'
  | 'take-board'
  | 'seek-glass'
  | 'pumpkin-bat'
  | 'berry-cake'
  | 'ticket-stub'
  | 'lace-boot'
  | 'stained-rosette'
  | 'sakura-wagashi'
  | 'cyber-prism'
  | 'arcana-star'
  | 'aqua-jelly'
  | 'checker-tape'
  | 'hazard-tape'
  | 'ripped-tape'
  | 'starburst-seal'
  | 'halftone-dots'
  | 'chrome-heart'
  | 'safety-pin'
  | 'doodle-arrow'
  | 'paint-splatter'
  | 'viewfinder-frame'
  | 'guild-coin-frame'
  | 'guild-cover-frame'
  | 'cover-shade'
  | 'cover-heart'
  | 'cover-spark'
  | 'cover-tape'
  | 'cover-swoosh'
  | 'cover-underline'
  | 'guild-seat-frame'
  | 'guild-crest'
  | 'guild-magic-circle'
  | 'guild-sword-emblem'
  | 'guild-shield-emblem'
  | 'guild-staff-emblem'
  | 'guild-ribbon-header'
  | 'guild-gold-frame'
  | 'guild-neon-frame'
  | 'guild-vc-badge'
  | 'guild-divider-wings'
  | 'guild-activity-graph'
  | 'guild-join-steps'
  | 'guild-vibe-meter'
  | 'cinema-bars-overlay'
  | 'pastel-confetti';

export interface ShapeElement extends BaseElement {
  type: 'shape';
  shapeKind: ShapeKind;
  fillColor: string;
  fillOpacity: number;
  strokeColor: string;
  strokeWidth: number;
  borderRadius: number;
  fadeDirection?: 'bottom' | 'top' | 'left' | 'right';
}

export type CanvasElement =
  | TextElement
  | ImageElement
  | InfoCardElement
  | BadgeElement
  | ShapeElement;

export interface Project {
  id: string;
  name: string;
  purpose?: ProjectPurpose;
  aspectRatio: AspectRatio;
  width: number;
  height: number;
  background: BackgroundConfig;
  guildInfo: GuildInfo;
  ssEventInfo?: SsEventInfo;
  newYearInfo?: NewYearInfo;
  elements: CanvasElement[];
  createdAt: number;
  updatedAt: number;
}

export interface ProjectSummary {
  id: string;
  name: string;
  aspectRatio: AspectRatio;
  thumbnailDataUrl?: string;
  updatedAt: number;
  createdAt: number;
}

export type AssetMap = Record<string, string>;

export interface ProjectFileBundle {
  format: 'star-resonance-guild-studio';
  version: 1;
  exportedAt: number;
  project: Project;
  assets: AssetMap;
}
