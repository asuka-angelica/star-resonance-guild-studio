import { InfoCardElement, InfoCardTheme } from '../types/editor';

export interface InfoCardThemePreset {
  id: InfoCardTheme;
  name: string;
  vibe: string;
  description: string;
  swatchBg: string;
  swatchAccent: string;
  swatchText: string;
  patch: Pick<
    InfoCardElement,
    | 'theme'
    | 'bgColor'
    | 'bgOpacity'
    | 'textColor'
    | 'accentColor'
    | 'borderColor'
    | 'borderRadius'
    | 'fontFamily'
  >;
}

export const INFO_CARD_THEME_PRESETS: InfoCardThemePreset[] = [
  {
    id: 'transparent-overlay',
    name: '透過ガラス（画像重ね用）',
    vibe: '透過・重ね',
    description: '後ろのスクショが透けて見える半透明ボックス',
    swatchBg: '#1e293b',
    swatchAccent: '#7dd3fc',
    swatchText: '#ffffff',
    patch: {
      theme: 'transparent-overlay',
      bgColor: '#0f172a',
      bgOpacity: 0.42,
      textColor: '#ffffff',
      accentColor: '#7dd3fc',
      borderColor: '#ffffff',
      borderRadius: 20,
      fontFamily: 'Zen Kaku Gothic New',
    },
  },
  {
    id: 'cute-notebook',
    name: 'マステ＆方眼ノート',
    vibe: 'かわいい',
    description: 'マステ飾り＋方眼紙。まったり・SS勢に大人気',
    swatchBg: '#fffdf5',
    swatchAccent: '#f472b6',
    swatchText: '#475569',
    patch: {
      theme: 'cute-notebook',
      bgColor: '#fffdf7',
      bgOpacity: 0.96,
      textColor: '#334155',
      accentColor: '#ec4899',
      borderColor: '#f9a8d4',
      borderRadius: 20,
      fontFamily: 'Kiwi Maru',
    },
  },
  {
    id: 'pop-comic',
    name: 'ポップ＆元気チラシ',
    vibe: 'ポップ',
    description: '極太フチ＋くっきり影＋斜め帯で目を引く！',
    swatchBg: '#fef08a',
    swatchAccent: '#ef4444',
    swatchText: '#0f172a',
    patch: {
      theme: 'pop-comic',
      bgColor: '#ffffff',
      bgOpacity: 0.98,
      textColor: '#0f172a',
      accentColor: '#f97316',
      borderColor: '#0f172a',
      borderRadius: 18,
      fontFamily: 'M PLUS Rounded 1c',
    },
  },
  {
    id: 'magazine-editorial',
    name: 'おしゃれ雑誌風',
    vibe: '洗練',
    description: 'ファッション誌・特集ページ風のすっきり都会派',
    swatchBg: '#f8fafc',
    swatchAccent: '#0f172a',
    swatchText: '#0f172a',
    patch: {
      theme: 'magazine-editorial',
      bgColor: '#ffffff',
      bgOpacity: 0.94,
      textColor: '#1e293b',
      accentColor: '#2563eb',
      borderColor: '#cbd5e1',
      borderRadius: 4,
      fontFamily: 'Zen Kaku Gothic New',
    },
  },
  {
    id: 'wafu-scroll',
    name: '和モダン・和紙額縁',
    vibe: '和風・雅',
    description: '和紙調の生成り×朱色×金線。和風・大人ギルドに',
    swatchBg: '#f9f3e6',
    swatchAccent: '#b91c1c',
    swatchText: '#292524',
    patch: {
      theme: 'wafu-scroll',
      bgColor: '#faf4e8',
      bgOpacity: 0.95,
      textColor: '#292524',
      accentColor: '#b91c1c',
      borderColor: '#b45309',
      borderRadius: 6,
      fontFamily: 'Shippori Mincho',
    },
  },
  {
    id: 'fantasy-gold',
    name: '星詠みアンティーク金枠',
    vibe: '幻想RPG',
    description: '深い紺×アンティークゴールドの二重装飾額縁',
    swatchBg: '#172554',
    swatchAccent: '#f59e0b',
    swatchText: '#fef3c7',
    patch: {
      theme: 'fantasy-gold',
      bgColor: '#131d3b',
      bgOpacity: 0.9,
      textColor: '#fefce8',
      accentColor: '#fbbf24',
      borderColor: '#f59e0b',
      borderRadius: 12,
      fontFamily: 'Kaisei Decol',
    },
  },
  {
    id: 'glass-light',
    name: 'クリア・すりガラス',
    vibe: '透明感',
    description: '背景スクショの美しさを活かす軽やかクリア枠',
    swatchBg: '#e0f2fe',
    swatchAccent: '#0284c7',
    swatchText: '#0f172a',
    patch: {
      theme: 'glass-light',
      bgColor: '#ffffff',
      bgOpacity: 0.78,
      textColor: '#0f172a',
      accentColor: '#0284c7',
      borderColor: '#ffffff',
      borderRadius: 24,
      fontFamily: 'M PLUS Rounded 1c',
    },
  },
  {
    id: 'neon-cyber',
    name: 'サイバーHUD・面取り',
    vibe: '近未来',
    description: '斜めカット枠×ネオン光彩。攻略・SF好きに',
    swatchBg: '#090d16',
    swatchAccent: '#e879f9',
    swatchText: '#f8fafc',
    patch: {
      theme: 'neon-cyber',
      bgColor: '#090d16',
      bgOpacity: 0.88,
      textColor: '#f8fafc',
      accentColor: '#e879f9',
      borderColor: '#c084fc',
      borderRadius: 12,
      fontFamily: 'Zen Kaku Gothic New',
    },
  },
  {
    id: 'rpg-dark',
    name: '王道RPGステータス',
    vibe: '定番',
    description: 'スタレゾ定番のクールで見やすいステータス画面風',
    swatchBg: '#0f172a',
    swatchAccent: '#38bdf8',
    swatchText: '#f8fafc',
    patch: {
      theme: 'rpg-dark',
      bgColor: '#0f172a',
      bgOpacity: 0.85,
      textColor: '#f8fafc',
      accentColor: '#38bdf8',
      borderColor: '#38bdf8',
      borderRadius: 20,
      fontFamily: 'Zen Kaku Gothic New',
    },
  },
];
