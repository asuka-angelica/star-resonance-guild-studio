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
    id: 'coffee-break',
    colors: ['#f9e6c1', '#dba070', '#592d24', '#fff7e3'],
    font: 'Kaisei Decol',
    frame: 'rounded',
    filters: ['honey-tea', 'tavern', 'honey-tea'],
    texture: 'none',
    ornament: 'latte-cup',
    label: '湯気のカップ',
    gradient: 'from-orange-100 to-amber-400',
  },
  {
    id: 'guild-press',
    colors: ['#f8f5eb', '#e4dcc8', '#242321', '#fffbf0'],
    font: 'Shippori Mincho',
    frame: 'none',
    filters: ['silver', 'old-map', 'silver'],
    texture: 'none',
    ornament: 'extra-edition',
    label: '号外の印',
    gradient: 'from-stone-50 to-stone-300',
  },
  {
    id: 'iris-mirror',
    colors: ['#141e42', '#514774', '#f9dbab', '#171c3d'],
    font: 'Zen Old Mincho',
    frame: 'rounded',
    filters: ['botanical', 'marshmallow', 'amethyst'],
    texture: 'none',
    ornament: 'gem-mirror',
    label: '宝石の手鏡',
    gradient: 'from-indigo-950 to-violet-800',
  },
  {
    id: 'thank-you',
    colors: ['#ffefe9', '#ebb5b6', '#7f2247', '#fff8f4'],
    font: 'Klee One',
    frame: 'rounded',
    filters: ['milky-pink', 'honey-tea', 'marshmallow'],
    texture: 'none',
    ornament: 'bouquet-wrap',
    label: 'お礼の花束',
    gradient: 'from-rose-50 to-rose-300',
  },
  {
    id: 'take-flight',
    colors: ['#bee5ff', '#fff9dc', '#12335a', '#ffffff'],
    font: 'RocknRoll One',
    frame: 'diagonal',
    filters: ['soda-float', 'botanical', 'soda-float'],
    texture: 'none',
    ornament: 'glider-trail',
    label: '紙飛行機の軌跡',
    gradient: 'from-sky-200 to-amber-50',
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
