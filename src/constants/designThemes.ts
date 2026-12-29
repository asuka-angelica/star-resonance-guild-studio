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
    id: 'festival-sky',
    colors: ['#0e193d', '#422857', '#ffe2aa', '#191533'],
    font: 'Yuji Syuku',
    frame: 'rounded',
    filters: ['amethyst', 'crimson', 'amethyst'],
    texture: 'none',
    ornament: 'festival-burst',
    label: '打ち上げ花火',
    gradient: 'from-blue-950 to-purple-900',
  },
  {
    id: 'quilt-square',
    colors: ['#f8eacd', '#b8d3c7', '#34584e', '#fff5dd'],
    font: 'Kiwi Maru',
    frame: 'rounded',
    filters: ['honey-tea', 'marshmallow', 'botanical'],
    texture: 'none',
    ornament: 'sewn-button',
    label: '糸留めボタン',
    gradient: 'from-amber-100 to-teal-200',
  },
  {
    id: 'chess-duet',
    colors: ['#eee9da', '#c3bfb4', '#161a20', '#ffffff'],
    font: 'Zen Old Mincho',
    frame: 'none',
    filters: ['silver', 'silver', 'silver'],
    texture: 'none',
    ornament: 'crown-piece',
    label: 'キングの駒',
    gradient: 'from-stone-100 to-stone-400',
  },
  {
    id: 'open-house',
    colors: ['#eef0df', '#c0b8a1', '#274453', '#fffbf2'],
    font: 'Zen Kaku Gothic New',
    frame: 'none',
    filters: ['botanical', 'forest-mist', 'honey-tea'],
    texture: 'none',
    ornament: 'room-chair',
    label: '読書椅子',
    gradient: 'from-lime-50 to-stone-400',
  },
  {
    id: 'paw-parade',
    colors: ['#ffbd95', '#fff1bf', '#633645', '#fffbf0'],
    font: 'Mochiy Pop One',
    frame: 'circle',
    filters: ['milky-pink', 'soda-float', 'marshmallow'],
    texture: 'none',
    ornament: 'kitten-paw',
    label: 'ねこの肉球',
    gradient: 'from-orange-200 to-amber-100',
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
