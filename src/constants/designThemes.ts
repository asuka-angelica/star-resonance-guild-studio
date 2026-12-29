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
    id: 'mood-dial',
    colors: ['#fff6bf', '#ffad81', '#732652', '#fffdec'],
    font: 'M PLUS Rounded 1c',
    frame: 'rounded',
    filters: ['marshmallow', 'soda-float', 'milky-pink'],
    texture: 'none',
    ornament: 'smile-dial',
    label: 'ウインクボタン',
    gradient: 'from-yellow-100 to-orange-300',
  },
  {
    id: 'tailor-turn',
    colors: ['#ece7dd', '#d4c4b2', '#344649', '#fffbf4'],
    font: 'Shippori Mincho',
    frame: 'rounded',
    filters: ['botanical', 'honey-tea', 'botanical'],
    texture: 'none',
    ornament: 'tailor-hanger',
    label: 'ハンガーと回転矢印',
    gradient: 'from-stone-100 to-stone-300',
  },
  {
    id: 'cloud-scroll',
    colors: ['#102e35', '#235551', '#fdd888', '#183633'],
    font: 'Kaisei Tokumin',
    frame: 'none',
    filters: ['heroic', 'forest-mist', 'honey-tea'],
    texture: 'none',
    ornament: 'gold-cloud',
    label: 'たなびく金雲',
    gradient: 'from-teal-950 to-teal-800',
  },
  {
    id: 'duel-signal',
    colors: ['#131727', '#2c2149', '#eafe48', '#151628'],
    font: 'Dela Gothic One',
    frame: 'rounded',
    filters: ['heroic', 'digicam', 'crimson'],
    texture: 'none',
    ornament: 'duel-bolt',
    label: '交差する稲妻',
    gradient: 'from-slate-950 to-violet-950',
  },
  {
    id: 'meeting-beacon',
    colors: ['#dcf9f7', '#b1dafa', '#10466f', '#ffffff'],
    font: 'Kiwi Maru',
    frame: 'rounded',
    filters: ['forest-mist', 'botanical', 'soda-float'],
    texture: 'none',
    ornament: 'spot-pin',
    label: '待ち合わせピン',
    gradient: 'from-teal-100 to-blue-200',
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
