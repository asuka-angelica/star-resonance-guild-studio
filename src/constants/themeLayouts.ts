import { CanvasElement, ImageElement } from '../types/editor';
import { DesignTheme, createThemeOrnament } from './designThemes';

export interface ThemeLayoutContext {
  theme: DesignTheme;
  index: number;
  free: boolean;
  event: boolean;
  width: number;
  height: number;
  photoY: number;
  photoHeight: number;
  ink: string;
  edge: string;
  uid: (prefix: string) => string;
}

export interface ThemePhotoGeometry {
  inset: number;
  photoHeight: number;
  photoY: number;
  borderRadius: number;
  titleAlign: 'left' | 'center' | 'right';
}

const LEFT_ALIGN_THEMES = new Set<string>([
  'botanical-journey',
  'summit-pass',
  'victory-lap',
  'quiet-gallery',
  'impact-panel',
  'location-scout',
  'dye-sample',
  'open-house',
  'take-flight',
  'iris-mirror',
  'meeting-beacon',
  'cyber-neon-hud',
]);

const RIGHT_ALIGN_THEMES = new Set<string>([
  'folded-crane',
  'sound-stage',
  'candle-party',
  'rain-glass',
  'guild-press',
]);

export function getThemePhotoGeometry(
  theme: DesignTheme,
  free: boolean,
  event: boolean,
  height: number
): ThemePhotoGeometry {
  const id = theme.id;
  const cinema = id === 'retro-cinema';
  const peak = id === 'summit-pass';
  const moon = id === 'lunar-orbit';
  const crane = id === 'folded-crane';

  const inset = peak ? 0 : moon ? 86 : crane ? 72 : 54;
  const photoHeight = free
    ? cinema
      ? 660
      : moon
        ? 1000
        : peak
          ? 830
          : 950
    : event
      ? 816
      : 528;
  const photoY = free ? (height - photoHeight) / 2 : event ? 215 : 164;
  const borderRadius = id === 'sugar-dream' || id === 'pearl-tide' ? 100 : 24;
  const titleAlign = LEFT_ALIGN_THEMES.has(id)
    ? 'left'
    : RIGHT_ALIGN_THEMES.has(id)
      ? 'right'
      : 'center';

  return { inset, photoHeight, photoY, borderRadius, titleAlign };
}

/**
 * テーマ固有の写真配置・コラージュ・背景側オーナメントを適用する。
 * 独自のオーナメント配置まで完了した場合は true を返す。
 */
export function applyThemePhotoLayout(
  mainPhoto: ImageElement,
  elements: CanvasElement[],
  ctx: ThemeLayoutContext
): boolean {
  const { theme, index, free, event, width, photoY, photoHeight, ink, edge, uid } = ctx;
  const mid = photoY + photoHeight / 2;

  switch (theme.id) {
    case 'botanical-journey':
      if (free) {
        elements.push({
          ...mainPhoto,
          id: uid('img'),
          label: 'サブスクショ',
          placeholderLabel: '2枚目のスクショ',
          x: 618,
          y: 690,
          width: 396,
          height: 312,
          rotation: 7,
          frameStyle: 'polaroid',
          borderColor: '#ffffff',
          photoFilter: 'honey-tea',
        });
      }
      return false;

    /* ---- 20261229-23 ---- */
    case 'air-letter':
      Object.assign(mainPhoto, {
        x: 85,
        width: 910,
        y: photoY + 26,
        height: free ? 820 : photoHeight - 50,
        rotation: -2,
        borderColor: '#fffef4',
        borderWidth: 14,
      });
      return false;

    case 'victory-lap':
      Object.assign(mainPhoto, { x: 0, width, height: free ? 720 : photoHeight });
      if (free) {
        elements.push({
          ...mainPhoto,
          id: uid('img'),
          x: 68,
          y: 708,
          width: 470,
          height: 302,
          rotation: -4,
          label: '勝利の表情',
          placeholderLabel: '表情のアップ',
          frameStyle: 'rounded',
        });
      }
      return false;

    case 'twin-keys':
      Object.assign(mainPhoto, {
        width: 473,
        borderRadius: 112,
        borderWidth: 4,
        label: '左のコーデ',
        placeholderLabel: '１人目の写真',
      });
      elements.push({
        ...mainPhoto,
        id: uid('img'),
        x: 553,
        label: '右のコーデ',
        placeholderLabel: '２人目の写真',
      });
      return false;

    case 'quiet-gallery':
      Object.assign(mainPhoto, {
        x: 116,
        width: 848,
        y: photoY + 32,
        height: photoHeight - 64,
        borderWidth: 0,
        shadowEnabled: false,
        filterIntensity: 25,
      });
      return false;

    case 'sound-stage': {
      const gap = 16;
      const strip = Math.round(photoHeight * 0.26);
      Object.assign(mainPhoto, {
        height: photoHeight - strip - gap,
        borderWidth: 3,
        borderRadius: 6,
      });
      for (let i = 0; i < 2; i++) {
        const label = i === 0 ? 'ポーズ１' : 'ポーズ２';
        elements.push({
          ...mainPhoto,
          id: uid('img'),
          label,
          placeholderLabel: label,
          x: 54 + i * 494,
          y: photoY + photoHeight - strip,
          width: 478,
          height: strip,
          filterIntensity: 42,
        });
      }
      return false;
    }

    /* ---- 20261230-00 ---- */
    case 'frost-lace':
      Object.assign(mainPhoto, {
        borderRadius: 140,
        borderWidth: 5,
        borderColor: edge,
        filterIntensity: 42,
      });
      return false;

    case 'time-dial': {
      const half = (photoHeight - 12) / 2;
      Object.assign(mainPhoto, {
        height: half,
        label: '一つ目の時間帯',
        placeholderLabel: '朝の風景',
        borderWidth: 0,
        shadowEnabled: false,
        filterIntensity: 25,
      });
      elements.push({
        ...mainPhoto,
        id: uid('img'),
        label: '二つ目の時間帯',
        placeholderLabel: '夕方の風景',
        y: photoY + half + 12,
        photoFilter: 'honey-tea',
        filterIntensity: 38,
      });
      return false;
    }

    case 'candle-party': {
      const diameter = free ? 380 : event ? 328 : 258;
      Object.assign(mainPhoto, {
        label: 'お祝いの集合写真',
        height: photoHeight - diameter / 2,
        borderRadius: 60,
        borderColor: edge,
        filterIntensity: 44,
      });
      elements.push({
        ...mainPhoto,
        id: uid('img'),
        label: '主役の写真',
        placeholderLabel: '主役のアップ',
        x: 82,
        y: photoY + photoHeight - diameter,
        width: diameter,
        height: diameter,
        frameStyle: 'circle',
        borderWidth: 12,
        photoFilter: 'marshmallow',
      });
      return false;
    }

    case 'amber-window':
      Object.assign(mainPhoto, {
        x: 92,
        width: width - 184,
        borderRadius: 20,
        borderWidth: 6,
        filterIntensity: 50,
      });
      return false;

    case 'impact-panel': {
      const strip = Math.round(photoHeight * 0.28);
      Object.assign(mainPhoto, {
        label: '決めゴマ',
        y: photoY + strip + 16,
        height: photoHeight - strip - 16,
        borderWidth: 10,
        shadowEnabled: false,
        filterIntensity: 44,
      });
      elements.push({
        ...mainPhoto,
        id: uid('img'),
        label: '前のコマ',
        placeholderLabel: '目元や武器のアップ',
        y: photoY,
        height: strip,
        photoFilter: 'silver',
        filterIntensity: 100,
      });
      return false;
    }

    /* ---- 20261230-01 ---- */
    case 'location-scout': {
      const size = free ? 340 : event ? 296 : 214;
      Object.assign(mainPhoto, {
        label: '撮影地の全景',
        placeholderLabel: '周辺の景色',
        height: photoHeight - 48,
        filterIntensity: 30,
        borderWidth: 4,
      });
      elements.push({
        ...mainPhoto,
        id: uid('img'),
        label: '集合の目印',
        placeholderLabel: '目印のアップ',
        x: 1000 - size,
        y: photoY + photoHeight - size,
        width: size,
        height: size,
        borderWidth: 12,
        borderColor: edge,
        frameStyle: 'circle',
        photoFilter: 'botanical',
      });
      elements.push(createThemeOrnament(theme, 934 - size, photoY + photoHeight - 128, 120));
      return true;
    }

    case 'rain-glass':
      Object.assign(mainPhoto, {
        x: 94,
        width: 892,
        borderRadius: 150,
        borderWidth: 5,
        filterIntensity: 47,
      });
      elements.push(createThemeOrnament(theme, 16, photoY + photoHeight - 190, 192));
      return true;

    case 'sticker-booth': {
      const cellHeight = (photoHeight - 22) / 2;
      Object.assign(mainPhoto, {
        x: 70,
        width: 526,
        borderRadius: 62,
        borderWidth: 12,
        borderColor: edge,
        rotation: -2,
        label: 'メインの表情',
        placeholderLabel: 'お気に入りの１枚',
      });
      for (let i = 0; i < 2; i++) {
        const label = i ? '表情３' : '表情２';
        elements.push({
          ...mainPhoto,
          id: uid('img'),
          x: 628,
          y: photoY + i * (cellHeight + 22),
          label,
          placeholderLabel: label,
          width: 380,
          height: cellHeight,
          rotation: i ? -1 : 3,
          photoFilter: i ? 'milky-pink' : 'soda-float',
        });
      }
      elements.push(createThemeOrnament(theme, 534, photoY + cellHeight - 60, 148));
      return true;
    }

    case 'velvet-ball':
      Object.assign(mainPhoto, { x: 80, width: 920, borderWidth: 6, filterIntensity: 42 });
      elements.push(createThemeOrnament(theme, 440, photoY + photoHeight - 140, 200));
      return true;

    case 'dye-sample': {
      Object.assign(mainPhoto, {
        x: 54,
        width: 814,
        shadowEnabled: false,
        borderWidth: 0,
        filterIntensity: 0,
        label: '配色を見せる衣装',
        placeholderLabel: 'コーデの写真',
      });
      const swatches = ['#90c8bb', '#373151', '#d4a066'];
      const swatchHeight = (photoHeight - 150) / 3;
      swatches.forEach((fillColor, i) => {
        elements.push({
          ...createThemeOrnament(theme, 890, photoY + i * swatchHeight, 136),
          shapeKind: 'rect',
          height: swatchHeight - 8,
          fillColor,
          strokeWidth: 0,
          label: ['主色', '補助色', '差し色'][i] + '（色を変更）',
        });
      });
      elements.push(createThemeOrnament(theme, 890, photoY + photoHeight - 138, 136));
      return true;
    }

    /* ---- 20261230-02 ---- */
    case 'festival-sky': {
      const skyHeight = free ? 238 : event ? 148 : 70;
      Object.assign(mainPhoto, {
        label: '夜の集合写真',
        x: 0,
        width,
        y: photoY + skyHeight,
        height: photoHeight - skyHeight,
        borderWidth: 0,
        borderRadius: 0,
        filterIntensity: 38,
      });
      for (const [x, offset, size, fillColor] of [
        [32, 0, 188, '#ffafbb'],
        [208, 42, 96, '#83e6fc'],
        [862, 0, 168, ink],
      ] as const) {
        elements.push({ ...createThemeOrnament(theme, x, photoY + offset, size), fillColor });
      }
      return true;
    }

    case 'quilt-square': {
      const cell = (photoHeight - 24) / 2;
      Object.assign(mainPhoto, {
        label: '仲間１',
        placeholderLabel: '１人目',
        width: 474,
        height: cell,
        borderWidth: 9,
        borderColor: edge,
        borderRadius: 45,
        filterIntensity: 35,
      });
      for (let i = 1; i < 4; i++) {
        elements.push({
          ...mainPhoto,
          id: uid('img'),
          label: '仲間' + (i + 1),
          placeholderLabel: i + 1 + '人目',
          x: i % 2 ? 552 : 54,
          y: photoY + (i > 1 ? cell + 24 : 0),
        });
      }
      elements.push(createThemeOrnament(theme, 495, photoY + photoHeight / 2 - 45, 90));
      return true;
    }

    case 'chess-duet':
      Object.assign(mainPhoto, {
        label: '白のコーデ',
        placeholderLabel: '白のコーデ',
        width: 470,
        borderWidth: 14,
        borderColor: '#ffffff',
        filterIntensity: 18,
        rotation: -2,
      });
      elements.push({
        ...mainPhoto,
        id: uid('img'),
        x: 556,
        rotation: 2,
        label: '黒のコーデ',
        placeholderLabel: '黒のコーデ',
        borderColor: ink,
      });
      elements.push(createThemeOrnament(theme, 465, photoY + photoHeight - 154, 150));
      return true;

    case 'open-house': {
      Object.assign(mainPhoto, {
        label: '部屋の全景',
        placeholderLabel: '部屋の全景',
        width: 652,
        borderWidth: 4,
        shadowEnabled: false,
        filterIntensity: 24,
      });
      const cell = (photoHeight - 20) / 2;
      for (let i = 0; i < 2; i++) {
        const label = i ? 'お気に入りの家具' : 'こだわりの一角';
        elements.push({
          ...mainPhoto,
          id: uid('img'),
          label,
          placeholderLabel: label,
          x: 726,
          y: photoY + i * (cell + 20),
          width: 300,
          height: cell,
        });
      }
      elements.push(createThemeOrnament(theme, 656, photoY + photoHeight - 118, 120));
      return true;
    }

    case 'paw-parade': {
      const diameter = photoHeight;
      Object.assign(mainPhoto, {
        label: '耳まで入る顔写真',
        placeholderLabel: '耳まで入る顔写真',
        x: (width - diameter) / 2,
        width: diameter,
        borderWidth: 14,
        borderColor: edge,
        filterIntensity: 46,
      });
      for (const side of [-1, 1]) {
        const x = side === 1 ? 862 : 72;
        elements.push({ ...createThemeOrnament(theme, x, photoY + 32, 146), rotation: side * 25 });
        elements.push({
          ...createThemeOrnament(theme, x + 44, photoY + photoHeight - 118, 90),
          rotation: side * 35,
        });
      }
      return true;
    }

    /* ---- 20261230-03 ---- */
    case 'coffee-break': {
      const h = Math.min(photoHeight, 658);
      const y = photoY + (photoHeight - h) / 2;
      Object.assign(mainPhoto, {
        y,
        height: h,
        label: 'テーブルを囲む二人',
        borderRadius: 90,
        borderColor: edge,
        filterIntensity: 48,
      });
      elements.push(createThemeOrnament(theme, 444, y + h - 136, 192));
      return true;
    }

    case 'guild-press': {
      const lead = free ? 610 : event ? 530 : 342;
      const inset = photoHeight - lead - 18;
      Object.assign(mainPhoto, {
        label: '一面の集合写真',
        placeholderLabel: '集合写真',
        height: lead,
        shadowEnabled: false,
        borderWidth: 4,
        filterIntensity: 65,
      });
      for (let i = 0; i < 2; i++) {
        const label = i ? '活動写真２' : '活動写真１';
        elements.push({
          ...mainPhoto,
          id: uid('img'),
          x: 54 + i * 496,
          y: photoY + lead + 18,
          width: 476,
          height: inset,
          label,
          placeholderLabel: label,
          filterIntensity: 25,
        });
      }
      elements.push({ ...createThemeOrnament(theme, 18, photoY - 52, 162), fillColor: '#a02120' });
      return true;
    }

    case 'iris-mirror': {
      const diameter = free ? 412 : event ? 380 : 330;
      Object.assign(mainPhoto, {
        x: 62,
        width: 714,
        label: '顔全体',
        placeholderLabel: '顔全体',
        borderRadius: 120,
        borderWidth: 5,
        filterIntensity: 0,
      });
      elements.push({
        ...mainPhoto,
        id: uid('img'),
        label: '瞳のアップ',
        placeholderLabel: '目元の写真',
        x: 1020 - diameter,
        y: photoY + (photoHeight - diameter) / 2,
        width: diameter,
        height: diameter,
        frameStyle: 'circle',
        cropZoom: 2.5,
        borderWidth: 9,
      });
      elements.push(createThemeOrnament(theme, 860, photoY + (photoHeight + diameter) / 2 - 54, 140));
      return true;
    }

    case 'thank-you':
      Object.assign(mainPhoto, {
        x: 82,
        width: 916,
        y: photoY + 24,
        height: photoHeight - 76,
        label: '仲間と撮った記念写真',
        rotation: -2,
        borderRadius: 42,
        borderWidth: 18,
        borderColor: edge,
        filterIntensity: 42,
      });
      elements.push({ ...createThemeOrnament(theme, 816, photoY + photoHeight - 196, 214), rotation: 15 });
      return true;

    case 'take-flight':
      Object.assign(mainPhoto, {
        x: 0,
        width,
        height: photoHeight - 22,
        y: photoY + 11,
        label: '空中ポーズ',
        borderWidth: 7,
        borderColor: edge,
        filterIntensity: 50,
      });
      elements.push(createThemeOrnament(theme, 848, photoY - 2, 192));
      return true;

    /* ---- 20261230-04 ---- */
    case 'mood-dial': {
      const h = photoHeight / 2 - 9;
      const w = Math.min(477, h * 1.55);
      Object.assign(mainPhoto, {
        x: 531 - w,
        width: w,
        height: h,
        label: '喜',
        placeholderLabel: '喜',
        borderRadius: 68,
        borderWidth: 6,
        borderColor: edge,
        filterIntensity: 38,
      });
      ['怒', '哀', '楽'].forEach((label, i) => {
        elements.push({
          ...mainPhoto,
          id: uid('img'),
          label,
          placeholderLabel: label,
          x: i === 1 ? 531 - w : 549,
          y: i === 0 ? photoY : mid + 9,
        });
      });
      elements.push({ ...createThemeOrnament(theme, 480, mid - 60, 120), rotation: -12 });
      return true;
    }

    case 'tailor-turn':
      Object.assign(mainPhoto, {
        x: 90,
        width: 466,
        label: '正面の全身',
        placeholderLabel: '正面',
        borderRadius: 6,
        borderWidth: 12,
        borderColor: edge,
        filterIntensity: 12,
      });
      elements.push({
        ...mainPhoto,
        id: uid('img'),
        label: '後ろ姿',
        placeholderLabel: '後ろ姿',
        x: 588,
        width: 402,
        y: photoY + 40,
        height: photoHeight - 40,
      });
      elements.push(createThemeOrnament(theme, 498, photoY - 22, 148));
      return true;

    case 'cloud-scroll': {
      const h = Math.min(photoHeight - 20, 576);
      Object.assign(mainPhoto, {
        x: 28,
        width: 1024,
        y: mid - h / 2,
        height: h,
        label: '横一列の集合写真',
        borderWidth: 4,
        shadowEnabled: false,
        filterIntensity: 46,
      });
      elements.push(createThemeOrnament(theme, 0, mid - h / 2 - 76, 202));
      elements.push(createThemeOrnament(theme, 848, mid + h / 2 - 136, 232));
      return true;
    }

    case 'duel-signal':
      Object.assign(mainPhoto, {
        x: 40,
        width: 484,
        height: photoHeight - 44,
        label: '左の挑戦者',
        placeholderLabel: '左の挑戦者',
        borderColor: '#ff5865',
        borderRadius: 0,
        shadowEnabled: false,
        filterIntensity: 50,
      });
      elements.push({
        ...mainPhoto,
        id: uid('img'),
        label: '右の挑戦者',
        placeholderLabel: '右の挑戦者',
        x: 556,
        y: photoY + 44,
        borderColor: '#48caff',
      });
      elements.push(createThemeOrnament(theme, 431, mid - 109, 218));
      return true;

    case 'meeting-beacon': {
      const d = Math.min(394, Math.round(photoHeight * 0.57));
      Object.assign(mainPhoto, {
        label: '集合場所の全景',
        placeholderLabel: '集合場所の全景',
        width: 880,
        height: photoHeight - 54,
        borderRadius: 56,
        borderColor: edge,
        filterIntensity: 24,
      });
      elements.push({
        ...mainPhoto,
        id: uid('img'),
        label: '目印の写真',
        placeholderLabel: '目印',
        x: 1040 - d,
        y: photoY + photoHeight - d,
        width: d,
        height: d,
        frameStyle: 'circle',
      });
      elements.push({
        ...createThemeOrnament(theme, 976 - d, photoY + photoHeight - 144, 144),
        fillColor: '#db4629',
      });
      return true;
    }

    /* ---- 20261230-05 ---- */
    case 'trio-crest': {
      const h = Math.min(photoHeight - 50, 716);
      Object.assign(mainPhoto, {
        x: 43,
        y: mid - h / 2,
        width: 320,
        height: h,
        label: '左の仲間',
        placeholderLabel: '一人目',
        borderWidth: 5,
        filterIntensity: 45,
      });
      for (const side of [1, 2]) {
        elements.push({
          ...mainPhoto,
          id: uid('img'),
          x: 43 + 337 * side,
          label: side === 1 ? '中央の仲間' : '右の仲間',
          placeholderLabel: side === 1 ? '二人目' : '三人目',
        });
      }
      elements.push(createThemeOrnament(theme, 478, mid + h / 2 - 76, 124));
      return true;
    }

    case 'holy-night':
      Object.assign(mainPhoto, {
        x: 72,
        width: 936,
        y: photoY + 32,
        height: photoHeight - 64,
        label: 'クリスマスの記念写真',
        borderRadius: 122,
        borderWidth: 10,
        filterIntensity: 42,
      });
      for (const [x, y, rotation] of [
        [4, photoY - 26, -40],
        [886, photoY + photoHeight - 164, 140],
      ]) {
        elements.push({
          ...createThemeOrnament(theme, x, y, 190),
          rotation,
          fillColor: '#126148',
          strokeColor: ink,
        });
      }
      return true;

    case 'heart-link': {
      const h = Math.min(photoHeight, 688);
      Object.assign(mainPhoto, {
        x: 38,
        width: 1004,
        y: mid - h / 2,
        height: h,
        label: '二人の合わせポーズ',
        borderColor: edge,
        borderRadius: h / 2,
        borderWidth: 12,
        filterIntensity: 38,
      });
      elements.push({ ...createThemeOrnament(theme, 769, mid + h / 2 - 166, 212), rotation: -14 });
      return true;
    }

    case 'lone-quill': {
      const w = Math.min(738, photoHeight * 0.96);
      Object.assign(mainPhoto, {
        x: (width - w) / 2,
        width: w,
        label: '背中越しの一枚',
        shadowEnabled: false,
        borderWidth: 3,
        filterIntensity: 82,
      });
      elements.push(createThemeOrnament(theme, (width + w) / 2 - 92, photoY + photoHeight - 186, 184));
      return true;
    }

    case 'outtake': {
      Object.assign(mainPhoto, {
        x: 48,
        width: 878,
        height: photoHeight * 0.82,
        label: '決めた一枚',
        placeholderLabel: '決めた一枚',
        borderWidth: 6,
        filterIntensity: 46,
      });
      const h = Math.round(photoHeight * 0.43);
      elements.push({
        ...mainPhoto,
        id: uid('img'),
        label: '撮影の裏側',
        placeholderLabel: 'おまけの一枚',
        x: 582,
        y: photoY + photoHeight - h - 10,
        width: 444,
        height: h,
        rotation: 5,
        borderColor: edge,
        borderWidth: 14,
        filterIntensity: 22,
      });
      elements.push({ ...createThemeOrnament(theme, 445, photoY + photoHeight - 176, 170), rotation: -10 });
      return true;
    }

    /* ---- 20261230-06 ---- */
    case 'seek-friend': {
      const size = Math.round(photoHeight * 0.31);
      Object.assign(mainPhoto, {
        label: '探す人が写った集合写真',
        placeholderLabel: '集合写真',
        y: photoY + size + 12,
        height: photoHeight - size - 12,
        borderRadius: 12,
        borderWidth: 5,
        shadowEnabled: false,
        filterIntensity: 14,
      });
      elements.push({
        ...mainPhoto,
        id: uid('img'),
        label: '探す人の顔',
        placeholderLabel: 'お題',
        x: 540 - size / 2,
        y: photoY,
        width: size,
        height: size,
        frameStyle: 'circle',
      });
      elements.push(createThemeOrnament(theme, 532 + size / 2, photoY + size - 122, 124));
      return true;
    }

    case 'pumpkin-party':
      Object.assign(mainPhoto, {
        label: '仮装した仲間',
        y: photoY + 14,
        height: photoHeight - 42,
        borderRadius: 146,
        borderWidth: 6,
        filterIntensity: 50,
      });
      elements.push(createThemeOrnament(theme, 12, photoY + photoHeight - 174, 186));
      elements.push({ ...createThemeOrnament(theme, 924, photoY - 16, 124), rotation: 20 });
      return true;

    case 'cake-day': {
      const size = Math.min(photoHeight - 24, 568);
      Object.assign(mainPhoto, {
        label: '誕生日の主役',
        placeholderLabel: '主役',
        x: 24,
        width: size,
        y: mid - size / 2,
        height: size,
        frameStyle: 'circle',
        borderColor: edge,
        borderWidth: 14,
        filterIntensity: 44,
      });
      elements.push({
        ...mainPhoto,
        id: uid('img'),
        label: 'お祝いする仲間',
        placeholderLabel: '仲間の写真',
        x: 44 + size,
        y: mid - size * 0.34,
        width: 1012 - size,
        height: size * 0.68,
        frameStyle: 'rounded',
        borderRadius: 42,
      });
      elements.push(createThemeOrnament(theme, size - 52, mid + size * 0.19, 154));
      return true;
    }

    case 'return-ticket': {
      const stacked = event || free;
      const w = stacked ? 904 : 464;
      const h = stacked ? photoHeight / 2 - 20 : photoHeight;
      Object.assign(mainPhoto, {
        label: '出会った頃',
        placeholderLabel: '出会った頃',
        x: stacked ? 88 : 56,
        width: w,
        height: h,
        borderRadius: 10,
        borderColor: edge,
        borderWidth: 16,
        photoFilter: 'old-map',
        filterIntensity: 65,
      });
      elements.push({
        ...mainPhoto,
        id: uid('img'),
        label: '再会した日',
        placeholderLabel: '再会した日',
        x: stacked ? 88 : 560,
        y: stacked ? mid + 20 : photoY,
        photoFilter: theme.filters[index],
        filterIntensity: 34,
      });
      elements.push({ ...createThemeOrnament(theme, 462, mid - 78, 156), rotation: -12 });
      return true;
    }

    case 'shoe-focus': {
      const w = Math.round(photoHeight * 0.54);
      Object.assign(mainPhoto, {
        label: '全身コーデ',
        placeholderLabel: '全身',
        x: 58,
        width: w,
        shadowEnabled: false,
        borderWidth: 3,
        filterIntensity: 12,
      });
      const h = Math.min(526, photoHeight - 58);
      elements.push({
        ...mainPhoto,
        id: uid('img'),
        label: '足もとの拡大',
        placeholderLabel: '足もと',
        x: 94 + w,
        y: mid - h / 2,
        width: 928 - w,
        height: h,
      });
      elements.push(createThemeOrnament(theme, 908, mid + h / 2 - 114, 134));
      return true;
    }

    /* ---- レゾぱれ独自 5テーマ ---- */
    case 'stained-chapel':
      Object.assign(mainPhoto, {
        x: 84,
        width: width - 168,
        borderWidth: 7,
        borderColor: ink,
        filterIntensity: 48,
      });
      elements.push(createThemeOrnament(theme, 26, photoY - 12, 148));
      elements.push(createThemeOrnament(theme, width - 174, photoY + photoHeight - 136, 148));
      return true;

    case 'sakura-tea':
      Object.assign(mainPhoto, {
        x: 68,
        width: width - 136,
        borderRadius: 96,
        borderWidth: 10,
        borderColor: edge,
        filterIntensity: 44,
      });
      if (free) {
        elements.push({
          ...mainPhoto,
          id: uid('img'),
          label: '春の寄り写真',
          placeholderLabel: '2枚目のスクショ',
          x: 646,
          y: photoY + photoHeight - 318,
          width: 364,
          height: 294,
          rotation: 5,
          frameStyle: 'polaroid',
          borderColor: '#fffdf9',
          borderWidth: 10,
          photoFilter: 'marshmallow',
        });
      }
      elements.push(createThemeOrnament(theme, 26, photoY + photoHeight - 154, 162));
      elements.push({ ...createThemeOrnament(theme, width - 164, photoY - 14, 134), rotation: 18 });
      return true;

    case 'cyber-neon-hud':
      Object.assign(mainPhoto, {
        x: 42,
        width: width - 84,
        borderRadius: 10,
        borderWidth: 4,
        borderColor: ink,
        filterIntensity: 54,
      });
      if (free || event) {
        const subW = 360;
        const subH = 224;
        elements.push({
          ...mainPhoto,
          id: uid('img'),
          label: 'サブモニター',
          placeholderLabel: 'アップ・武器など',
          x: width - subW - 58,
          y: photoY + photoHeight - subH - 18,
          width: subW,
          height: subH,
          borderColor: '#f472b6',
          borderWidth: 5,
          photoFilter: 'rgb-split',
          filterIntensity: 40,
        });
      }
      elements.push(createThemeOrnament(theme, 26, photoY - 18, 132));
      elements.push(createThemeOrnament(theme, width - 156, photoY + 12, 118));
      return true;

    case 'tarot-arcana':
      Object.assign(mainPhoto, {
        x: 112,
        width: width - 224,
        y: photoY + 16,
        height: photoHeight - 32,
        borderWidth: 8,
        borderColor: ink,
        filterIntensity: 52,
      });
      elements.push(createThemeOrnament(theme, (width - 136) / 2, photoY - 46, 136));
      elements.push(createThemeOrnament(theme, (width - 120) / 2, photoY + photoHeight - 74, 120));
      return true;

    case 'aquarium-prism':
      Object.assign(mainPhoto, {
        x: 64,
        width: width - 128,
        borderRadius: 120,
        borderWidth: 6,
        borderColor: ink,
        filterIntensity: 50,
      });
      elements.push(createThemeOrnament(theme, width - 184, photoY + 12, 152));
      elements.push({ ...createThemeOrnament(theme, 24, photoY + photoHeight - 168, 166), rotation: -10 });
      return true;

    default:
      return false;
  }
}

/**
 * テキスト＆要項カードのあとに重ねるオーナメント配置（既存＆22/23/00番台テーマ用）
 */
export function addPostThemeOrnaments(
  elements: CanvasElement[],
  ctx: ThemeLayoutContext
): void {
  const { theme, free, width, photoY, photoHeight } = ctx;
  const id = theme.id;

  if (id === 'quiet-gallery') {
    const mount = createThemeOrnament(theme, 80, photoY, 920);
    elements.push({ ...mount, height: photoHeight, strokeWidth: 0 });
    return;
  }

  if (id === 'air-letter' || id === 'victory-lap' || id === 'twin-keys' || id === 'sound-stage') {
    const pair = id === 'twin-keys';
    const stage = id === 'sound-stage';
    const size = pair ? 108 : stage ? 124 : 142;
    const x = pair ? (width - size) / 2 : stage ? 26 : 886;
    const y = stage
      ? photoY + Math.round(photoHeight * 0.74) - 70
      : photoY + photoHeight - size + 18;
    elements.push(createThemeOrnament(theme, x, y, size));
    return;
  }

  if (id === 'time-dial') {
    elements.push(createThemeOrnament(theme, 818, photoY + photoHeight / 2 - 64, 128));
    return;
  }

  if (id === 'impact-panel') {
    const top = photoY + Math.round(photoHeight * 0.28) + 16;
    const rays = createThemeOrnament(theme, 60, top + 6, width - 120);
    elements.push({ ...rays, height: photoY + photoHeight - top - 12, strokeWidth: 0, fillOpacity: 0.76 });
    return;
  }

  if (id === 'amber-window') {
    for (const x of [26, width - 158]) {
      elements.push(createThemeOrnament(theme, x, photoY + 18, 132));
    }
    return;
  }

  if (id === 'candle-party') {
    elements.push(createThemeOrnament(theme, 830, photoY + photoHeight - 166, 156));
    return;
  }

  const journal = id === 'botanical-journey';
  const crane = id === 'folded-crane';
  const moon = id === 'lunar-orbit';
  const cinema = id === 'retro-cinema';
  const frost = id === 'frost-lace';

  const ornamentX = journal || crane ? 36 : moon ? 850 : 892;
  elements.push(createThemeOrnament(theme, ornamentX, photoY + photoHeight - 112, 146));
  if ((free || frost) && !moon) {
    elements.push(
      createThemeOrnament(theme, crane ? 896 : 26, frost ? photoY - 18 : cinema ? 64 : 18, 136)
    );
  }
  if (moon) {
    elements.push(createThemeOrnament(theme, 34, photoY + 12, 118));
  }
}
