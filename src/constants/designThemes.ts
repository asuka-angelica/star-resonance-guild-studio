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
    id: 'pearl-tide',
    colors: ['#bdeeea', '#659fb7', '#103e54', '#fff9ed'],
    font: 'Kaisei Decol',
    frame: 'rounded',
    filters: ['soda-float', 'marshmallow', 'milky-pink'],
    texture: 'none',
    ornament: 'scallop',
    label: '真珠貝',
    gradient: 'from-teal-100 to-sky-500',
  },
  {
    id: 'summit-pass',
    colors: ['#142e2e', '#376554', '#ffe896', '#132a25'],
    font: 'RocknRoll One',
    frame: 'diagonal',
    filters: ['heroic', 'forest-mist', 'honey-tea'],
    texture: 'none',
    ornament: 'peak-badge',
    label: '稜線の山章',
    gradient: 'from-emerald-950 to-teal-700',
  },
  {
    id: 'retro-cinema',
    colors: ['#201820', '#671b1d', '#ffe8b7', '#341715'],
    font: 'Shippori Mincho',
    frame: 'film',
    filters: ['tavern', 'crimson', 'silver'],
    texture: 'none',
    ornament: 'cinema-ticket',
    label: '映画の半券',
    gradient: 'from-zinc-950 to-red-900',
  },
  {
    id: 'lunar-orbit',
    colors: ['#101739', '#534b89', '#fff1b9', '#181b41'],
    font: 'Zen Old Mincho',
    frame: 'arch',
    filters: ['amethyst', 'silver', 'soda-float'],
    texture: 'none',
    ornament: 'orbit-moon',
    label: '三日月の軌道',
    gradient: 'from-indigo-950 to-violet-500',
  },
  {
    id: 'folded-crane',
    colors: ['#fff2d9', '#f3bcc0', '#982537', '#fff8e6'],
    font: 'Yuji Syuku',
    frame: 'torn-paper',
    filters: ['marshmallow', 'milky-pink', 'honey-tea'],
    texture: 'none',
    ornament: 'paper-crane',
    label: '紅の折り鶴',
    gradient: 'from-orange-50 to-rose-300',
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
