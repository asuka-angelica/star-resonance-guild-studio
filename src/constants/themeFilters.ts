import { PhotoFilterPreset } from '../types/editor';

interface ThemeFilter {
  brightness: number;
  contrast: number;
  saturation: number;
  sepia: number;
  shadows: string;
  lights: string;
}

export const THEME_FILTERS: Partial<Record<PhotoFilterPreset, ThemeFilter>> = {
  'milky-pink': {
    brightness: 110, contrast: 91, saturation: 97, sepia: 0,
    shadows: '#ffabc8', lights: '#fff7f8',
  },
  'soda-float': {
    brightness: 107, contrast: 97, saturation: 107, sepia: 0,
    shadows: '#a2daff', lights: '#caacf5',
  },
  'marshmallow': {
    brightness: 108, contrast: 90, saturation: 93, sepia: 0,
    shadows: '#ffe6ed', lights: '#fffedb',
  },
  'old-map': {
    brightness: 99, contrast: 110, saturation: 82, sepia: 79,
    shadows: '#956332', lights: '#f5dcac',
  },
  'tavern': {
    brightness: 101, contrast: 114, saturation: 125, sepia: 25,
    shadows: '#682614', lights: '#ffb545',
  },
  'heroic': {
    brightness: 105, contrast: 127, saturation: 109, sepia: 11,
    shadows: '#454467', lights: '#ffda97',
  },
  'digicam': {
    brightness: 119, contrast: 118, saturation: 115, sepia: 0,
    shadows: '#fafffa', lights: '#f48dd4',
  },
  'rgb-split': {
    brightness: 100, contrast: 106, saturation: 110, sepia: 0,
    shadows: '#ff315b', lights: '#27eafc',
  },
  'crt': {
    brightness: 96, contrast: 115, saturation: 108, sepia: 0,
    shadows: '#16393e', lights: '#3efad8',
  },
  'crimson': {
    brightness: 95, contrast: 115, saturation: 100, sepia: 0,
    shadows: '#30091c', lights: '#c12542',
  },
  'amethyst': {
    brightness: 99, contrast: 111, saturation: 96, sepia: 0,
    shadows: '#652296', lights: '#ddd4fb',
  },
  'silver': {
    brightness: 106, contrast: 109, saturation: 0, sepia: 0,
    shadows: '#5c749d', lights: '#f6faff',
  },
  'forest-mist': {
    brightness: 112, contrast: 85, saturation: 84, sepia: 0,
    shadows: '#9ac7af', lights: '#f7f9ea',
  },
  'honey-tea': {
    brightness: 105, contrast: 94, saturation: 109, sepia: 27,
    shadows: '#aa6946', lights: '#ffdf92',
  },
  'botanical': {
    brightness: 102, contrast: 103, saturation: 100, sepia: 0,
    shadows: '#368453', lights: '#f4d851',
  },
};
