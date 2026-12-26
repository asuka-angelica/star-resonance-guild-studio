import { PhotoFilterPreset } from '../types/editor';

export type PhotoFilterCategory = 'all' | 'clear-emo' | 'warm-film';

export interface PhotoFilterOption {
  id: PhotoFilterPreset;
  label: string;
  category: 'basic' | 'clear-emo' | 'warm-film';
  swatch: string;
  hint: string;
}

export const PHOTO_FILTER_OPTIONS: PhotoFilterOption[] = [
  {
    id: 'none',
    label: 'オリジナル',
    category: 'basic',
    swatch: 'linear-gradient(135deg, #e2e8f0, #94a3b8)',
    hint: '加工なしの元スクショ',
  },
  {
    id: 'clear-blue',
    label: '🫧 透明感ブルー',
    category: 'clear-emo',
    swatch: 'linear-gradient(135deg, #e0f2fe, #38bdf8, #c4b5fd)',
    hint: '青み＆やわらか光のにじみで澄んだ空気感',
  },
  {
    id: 'dreamy-glow',
    label: '✨ 発光グロー',
    category: 'clear-emo',
    swatch: 'linear-gradient(135deg, #ffffff, #bae6fd, #f5d0fe)',
    hint: '光がふんわり滲むドリーミー仕上がり',
  },
  {
    id: 'anime-poster',
    label: '🎬 ポスター',
    category: 'basic',
    swatch: 'linear-gradient(135deg, #38bdf8, #6366f1, #0f172a)',
    hint: 'くっきり鮮やか＋繊細な周辺暗く仕上げ',
  },
  {
    id: 'starlight',
    label: '🌌 星空クール',
    category: 'clear-emo',
    swatch: 'linear-gradient(135deg, #1e1b4b, #38bdf8)',
    hint: '夜空・幻想的なクールトーン',
  },
  {
    id: 'moonlight',
    label: '🌙 月光幻想',
    category: 'clear-emo',
    swatch: 'linear-gradient(135deg, #0f172a, #4338ca, #93c5fd)',
    hint: '深い藍の影と銀青の光が映える夜景向け',
  },
  {
    id: 'sunset-gold',
    label: '🌅 夕暮れ金光',
    category: 'warm-film',
    swatch: 'linear-gradient(135deg, #fef08a, #fb923c, #be185d)',
    hint: '右上から差し込む夕焼けの黄金光漏れ',
  },
  {
    id: 'film-fade',
    label: '🎞 フィルム風',
    category: 'warm-film',
    swatch: 'linear-gradient(135deg, #fef3c7, #94a3b8, #334155)',
    hint: '淡い黒と微細粒子で映画のワンシーン風',
  },
  {
    id: 'cinematic',
    label: 'シネマ',
    category: 'warm-film',
    swatch: 'linear-gradient(135deg, #0f766e, #f59e0b)',
    hint: '暗部ティール×明部オレンジの映画配色',
  },
  {
    id: 'pastel',
    label: '🌸 ふんわり',
    category: 'clear-emo',
    swatch: 'linear-gradient(135deg, #fff1f2, #fbcfe8, #ddd6fe)',
    hint: 'ミルキーでかわいいパステル調',
  },
  {
    id: 'warm',
    label: '☕ あったか',
    category: 'warm-film',
    swatch: 'linear-gradient(135deg, #fef3c7, #d97706)',
    hint: 'やさしく懐かしいセピア寄りの暖色',
  },
  {
    id: 'vivid',
    label: '💎 鮮やか',
    category: 'basic',
    swatch: 'linear-gradient(135deg, #34d399, #3b82f6, #f43f5e)',
    hint: '衣装の色がくっきり映える高彩度',
  },
  {
    id: 'mono',
    label: 'モノクロ',
    category: 'warm-film',
    swatch: 'linear-gradient(135deg, #f8fafc, #64748b, #0f172a)',
    hint: '重厚なコントラスト＆銀塩粒子モノクロ',
  },
];
