import { CanvasElement, ImageFrameStyle, InfoCardTheme, PhotoFilterPreset, ShapeKind, TextTextureType } from '../types/editor';

interface DesignTheme {
  id: InfoCardTheme;
  colors: [string, string, string, string];
  font: string;
  frame: ImageFrameStyle;
  filters: [PhotoFilterPreset, PhotoFilterPreset, PhotoFilterPreset];
  texture: TextTextureType;
  ornament: ShapeKind;
  label: string;
  gradient: string;
}

export const DESIGN_THEMES: DesignTheme[] = [
  {
    id: 'sugar-dream',
    colors: ['#ffd6e7', '#cdefff', '#a13262', '#ffffff'],
    font: 'Cherry Bomb One',
    frame: 'sugar-heart',
    filters: ['milky-pink', 'soda-float', 'marshmallow'],
    texture: 'gummy',
    ornament: 'satin-bow',
    label: 'サテンリボン',
    gradient: 'from-pink-200 via-purple-100 to-sky-100',
  },
  {
    id: 'quest-board',
    colors: ['#482719', '#986438', '#ffdf98', '#46200e'],
    font: 'Kaisei Tokumin',
    frame: 'torn-paper',
    filters: ['tavern', 'heroic', 'old-map'],
    texture: 'ink',
    ornament: 'wax-seal',
    label: '封蝋',
    gradient: 'from-amber-950 to-amber-600',
  },
  {
    id: 'digital-pop',
    colors: ['#ff83ce', '#818cf8', '#d9ff39', '#18132b'],
    font: 'Stick',
    frame: 'pixel-window',
    filters: ['digicam', 'rgb-split', 'crt'],
    texture: 'chrome',
    ornament: 'chrome-star',
    label: 'クロームスター',
    gradient: 'from-pink-400 via-indigo-400 to-cyan-300',
  },
  {
    id: 'midnight-rose',
    colors: ['#180d1a', '#671935', '#ffe0ac', '#190a16'],
    font: 'Shippori Antique B1',
    frame: 'cathedral',
    filters: ['crimson', 'amethyst', 'silver'],
    texture: 'silver-foil',
    ornament: 'gothic-rose',
    label: '薔薇',
    gradient: 'from-zinc-950 to-rose-950',
  },
  {
    id: 'botanical-journey',
    colors: ['#fff9e9', '#bfceb1', '#34533c', '#fff9ee'],
    font: 'Zen Kurenaido',
    frame: 'leaf-window',
    filters: ['forest-mist', 'honey-tea', 'botanical'],
    texture: 'pencil',
    ornament: 'leaf-sprig',
    label: 'ユーカリ',
    gradient: 'from-amber-50 to-green-200',
  },
  {
    id: 'air-letter',
    colors: ['#eaf3fa', '#c1dbec', '#184377', '#fffffa'],
    font: 'Zen Kurenaido',
    frame: 'polaroid',
    filters: ['soda-float', 'botanical', 'honey-tea'],
    texture: 'none',
    ornament: 'flight-mark',
    label: '飛行機の消印',
    gradient: 'from-sky-100 to-blue-300',
  },
  {
    id: 'victory-lap',
    colors: ['#211e22', '#45160f', '#ffb52d', '#28160d'],
    font: 'Dela Gothic One',
    frame: 'diagonal',
    filters: ['heroic', 'tavern', 'heroic'],
    texture: 'none',
    ornament: 'laurel-cup',
    label: '月桂冠と杯',
    gradient: 'from-stone-950 to-orange-900',
  },
  {
    id: 'twin-keys',
    colors: ['#ffe9ef', '#c6cdf5', '#673268', '#fff7e9'],
    font: 'Kiwi Maru',
    frame: 'rounded',
    filters: ['milky-pink', 'marshmallow', 'soda-float'],
    texture: 'none',
    ornament: 'heart-key',
    label: 'ハートの鍵',
    gradient: 'from-pink-100 to-indigo-200',
  },
  {
    id: 'quiet-gallery',
    colors: ['#faf9f4', '#e6e2d6', '#202824', '#ffffff'],
    font: 'Shippori Mincho',
    frame: 'none',
    filters: ['botanical', 'forest-mist', 'silver'],
    texture: 'none',
    ornament: 'gallery-corners',
    label: '額装の四隅',
    gradient: 'from-stone-50 to-stone-300',
  },
  {
    id: 'sound-stage',
    colors: ['#141431', '#4a146c', '#64ffe2', '#141431'],
    font: 'M PLUS Rounded 1c',
    frame: 'rounded',
    filters: ['amethyst', 'digicam', 'rgb-split'],
    texture: 'none',
    ornament: 'vinyl-disc',
    label: 'レコード盤',
    gradient: 'from-indigo-950 to-fuchsia-900',
  },
];

export function createThemeOrnament(
  theme: DesignTheme,
  x: number,
  y: number,
  size: number
): Extract<CanvasElement, { type: 'shape' }> {
  return {
    id: `shp_${Math.random().toString(36).slice(2, 9)}`,
    type: 'shape',
    label: theme.label,
    shapeKind: theme.ornament,
    x,
    y,
    width: size,
    height: size,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    fillColor: theme.id === 'quest-board' || theme.id === 'midnight-rose' ? '#aa183c' : theme.colors[2],
    fillOpacity: 1,
    strokeColor: theme.id === 'quest-board' ? '#ffcc77' : theme.colors[3],
    strokeWidth: 3,
    borderRadius: 0,
  };
}
