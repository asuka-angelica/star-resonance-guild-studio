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
    id: 'location-scout',
    colors: ['#fff6db', '#d2e5c6', '#24574c', '#fffbea'],
    font: 'Zen Kaku Gothic New',
    frame: 'rounded',
    filters: ['forest-mist', 'botanical', 'honey-tea'],
    texture: 'none',
    ornament: 'route-pin',
    label: '道しるべのピン',
    gradient: 'from-amber-50 to-emerald-200',
  },
  {
    id: 'rain-glass',
    colors: ['#24314c', '#4f7480', '#c0f6fc', '#182c41'],
    font: 'Shippori Mincho',
    frame: 'rounded',
    filters: ['silver', 'soda-float', 'amethyst'],
    texture: 'none',
    ornament: 'rain-parasol',
    label: '雨傘',
    gradient: 'from-slate-900 to-cyan-700',
  },
  {
    id: 'sticker-booth',
    colors: ['#ffe56d', '#f895bd', '#562755', '#ffffff'],
    font: 'Mochiy Pop One',
    frame: 'rounded',
    filters: ['digicam', 'milky-pink', 'marshmallow'],
    texture: 'none',
    ornament: 'smile-sticker',
    label: 'スマイルシール',
    gradient: 'from-yellow-200 to-pink-300',
  },
  {
    id: 'velvet-ball',
    colors: ['#092d30', '#16414a', '#ffdb8e', '#142327'],
    font: 'Kaisei Tokumin',
    frame: 'cathedral',
    filters: ['tavern', 'amethyst', 'heroic'],
    texture: 'none',
    ornament: 'ball-mask',
    label: '舞踏会の仮面',
    gradient: 'from-teal-950 to-emerald-800',
  },
  {
    id: 'dye-sample',
    colors: ['#f2eee7', '#d5d4cf', '#252733', '#ffffff'],
    font: 'Kiwi Maru',
    frame: 'none',
    filters: ['botanical', 'silver', 'honey-tea'],
    texture: 'none',
    ornament: 'paint-palette',
    label: '絵の具パレット',
    gradient: 'from-stone-50 to-slate-300',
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
