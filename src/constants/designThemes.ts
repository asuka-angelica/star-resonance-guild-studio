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
    id: 'seek-friend',
    colors: ['#ffec8a', '#ffd55e', '#172d46', '#fffff5'],
    font: 'Dela Gothic One',
    frame: 'rounded',
    filters: ['botanical', 'soda-float', 'digicam'],
    texture: 'none',
    ornament: 'seek-glass',
    label: '虫眼鏡と疑問符',
    gradient: 'from-yellow-200 to-amber-300',
  },
  {
    id: 'pumpkin-party',
    colors: ['#271338', '#552660', '#ffa441', '#21122d'],
    font: 'Cherry Bomb One',
    frame: 'rounded',
    filters: ['amethyst', 'crimson', 'tavern'],
    texture: 'none',
    ornament: 'pumpkin-bat',
    label: 'かぼちゃとコウモリ',
    gradient: 'from-purple-950 to-purple-800',
  },
  {
    id: 'cake-day',
    colors: ['#fff3ea', '#fbc6d3', '#893049', '#fffdf7'],
    font: 'M PLUS Rounded 1c',
    frame: 'rounded',
    filters: ['marshmallow', 'milky-pink', 'honey-tea'],
    texture: 'none',
    ornament: 'berry-cake',
    label: 'いちごのケーキ',
    gradient: 'from-orange-50 to-pink-200',
  },
  {
    id: 'return-ticket',
    colors: ['#daefdf', '#9fcaca', '#17483f', '#fffce9'],
    font: 'Zen Kurenaido',
    frame: 'rounded',
    filters: ['honey-tea', 'botanical', 'forest-mist'],
    texture: 'none',
    ornament: 'ticket-stub',
    label: '往復の切符',
    gradient: 'from-emerald-100 to-teal-300',
  },
  {
    id: 'shoe-focus',
    colors: ['#f5f0eb', '#cfc6bd', '#432d25', '#fffaf1'],
    font: 'Shippori Mincho',
    frame: 'none',
    filters: ['botanical', 'honey-tea', 'botanical'],
    texture: 'none',
    ornament: 'lace-boot',
    label: '編み上げブーツ',
    gradient: 'from-stone-100 to-stone-300',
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
