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
    id: 'frost-lace',
    colors: ['#eefbff', '#a8c8f4', '#234e76', '#ffffff'],
    font: 'Zen Old Mincho',
    frame: 'rounded',
    filters: ['soda-float', 'silver', 'marshmallow'],
    texture: 'none',
    ornament: 'ice-flower',
    label: '氷の六花',
    gradient: 'from-sky-50 to-blue-300',
  },
  {
    id: 'time-dial',
    colors: ['#13304a', '#935439', '#fff1c5', '#182a41'],
    font: 'Shippori Antique B1',
    frame: 'none',
    filters: ['botanical', 'honey-tea', 'forest-mist'],
    texture: 'none',
    ornament: 'sun-clock',
    label: '日時計',
    gradient: 'from-slate-900 to-orange-800',
  },
  {
    id: 'candle-party',
    colors: ['#fff2bb', '#ffd0ad', '#842c43', '#fffbed'],
    font: 'M PLUS Rounded 1c',
    frame: 'rounded',
    filters: ['marshmallow', 'milky-pink', 'honey-tea'],
    texture: 'none',
    ornament: 'party-cake',
    label: 'お祝いケーキ',
    gradient: 'from-amber-100 to-rose-200',
  },
  {
    id: 'amber-window',
    colors: ['#231b18', '#583329', '#ffd889', '#32190d'],
    font: 'Kaisei Tokumin',
    frame: 'rounded',
    filters: ['honey-tea', 'tavern', 'honey-tea'],
    texture: 'none',
    ornament: 'brass-lamp',
    label: '真鍮のランタン',
    gradient: 'from-stone-900 to-amber-900',
  },
  {
    id: 'impact-panel',
    colors: ['#ffda39', '#ffa924', '#18151e', '#ffffff'],
    font: 'Dela Gothic One',
    frame: 'none',
    filters: ['heroic', 'digicam', 'heroic'],
    texture: 'none',
    ornament: 'speed-flash',
    label: '集中線',
    gradient: 'from-yellow-300 to-orange-400',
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
