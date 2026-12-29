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
    id: 'trio-crest',
    colors: ['#182946', '#355079', '#f3d49a', '#18233b'],
    font: 'Kaisei Tokumin',
    frame: 'cathedral',
    filters: ['heroic', 'honey-tea', 'botanical'],
    texture: 'none',
    ornament: 'triple-shield',
    label: '三つ星の盾',
    gradient: 'from-slate-900 to-blue-900',
  },
  {
    id: 'holy-night',
    colors: ['#780f21', '#391c28', '#fff0ca', '#4c081c'],
    font: 'Shippori Mincho',
    frame: 'rounded',
    filters: ['honey-tea', 'tavern', 'marshmallow'],
    texture: 'none',
    ornament: 'holly-spray',
    label: '柊と赤い実',
    gradient: 'from-red-900 to-stone-900',
  },
  {
    id: 'heart-link',
    colors: ['#fdf1f7', '#ffc7cb', '#ac2459', '#ffffff'],
    font: 'Kiwi Maru',
    frame: 'rounded',
    filters: ['milky-pink', 'marshmallow', 'milky-pink'],
    texture: 'none',
    ornament: 'heart-loop',
    label: 'ハートの軌跡',
    gradient: 'from-pink-50 to-rose-200',
  },
  {
    id: 'lone-quill',
    colors: ['#161518', '#39333b', '#e9e6df', '#272327'],
    font: 'Shippori Antique B1',
    frame: 'none',
    filters: ['silver', 'amethyst', 'silver'],
    texture: 'none',
    ornament: 'ink-quill',
    label: '羽根筆の署名',
    gradient: 'from-zinc-950 to-zinc-700',
  },
  {
    id: 'outtake',
    colors: ['#ffd543', '#ff933a', '#202531', '#fffbea'],
    font: 'Dela Gothic One',
    frame: 'none',
    filters: ['digicam', 'soda-float', 'digicam'],
    texture: 'none',
    ornament: 'take-board',
    label: 'カチンコ',
    gradient: 'from-amber-300 to-orange-400',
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
