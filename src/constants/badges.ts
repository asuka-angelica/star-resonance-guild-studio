import { BadgeShape } from '../types/editor';

export const STAR_RESONANCE_ACTIVITIES: string[] = [
  'ギルドハント',
  'ギルドダンス',
  'ギルド輸送',
  'ギルドチェックイン',
  'レイド・高難度攻略',
  '装備・素材周回',
  'SS撮影会',
  '雑談・まったり',
  '初心者サポート',
];

export const SS_EVENT_NOTES: string[] = [
  'イベントSSの生成AI利用・AI学習禁止',
  '他プレイヤーが写るSSのAI加工禁止',
  '自キャラ単独SSのAI加工のみOK',
  'イベントSSの無断転載禁止',
  '途中参加・退室OK',
  '初心者・ソロ大歓迎',
  '見学のみOK',
  'UI・名前非表示推奨',
  '周囲の方へ配慮を',
  '過度なエフェクト控えめ',
  '配信・録画NG',
  'SNS投稿大歓迎',
];

export interface BadgePreset {
  text: string;
  shape: BadgeShape;
  bgColor: string;
  textColor: string;
  borderColor: string;
  category: 'welcome' | 'style' | 'vc' | 'content' | 'ss-event';
}

export const BADGE_PRESETS: BadgePreset[] = [
  {
    text: '★ 初心者歓迎',
    shape: 'pill',
    bgColor: '#2563eb',
    textColor: '#ffffff',
    borderColor: '#93c5fd',
    category: 'welcome',
  },
  {
    text: '復帰勢OK',
    shape: 'pill',
    bgColor: '#0284c7',
    textColor: '#ffffff',
    borderColor: '#7dd3fc',
    category: 'welcome',
  },
  {
    text: '体験入団OK！',
    shape: 'ribbon',
    bgColor: '#d97706',
    textColor: '#ffffff',
    borderColor: '#fde68a',
    category: 'welcome',
  },
  {
    text: 'メンバー募集中！',
    shape: 'ribbon',
    bgColor: '#e11d48',
    textColor: '#ffffff',
    borderColor: '#fecdd3',
    category: 'welcome',
  },
  {
    text: 'まったり・エンジョイ',
    shape: 'pill',
    bgColor: '#10b981',
    textColor: '#ffffff',
    borderColor: '#a7f3d0',
    category: 'style',
  },
  {
    text: 'リアル優先',
    shape: 'pill',
    bgColor: '#0d9488',
    textColor: '#ffffff',
    borderColor: '#99f6e4',
    category: 'style',
  },
  {
    text: 'ノルマなし',
    shape: 'tag',
    bgColor: '#7c3aed',
    textColor: '#ffffff',
    borderColor: '#ddd6fe',
    category: 'style',
  },
  {
    text: '攻略ガチ勢',
    shape: 'tag',
    bgColor: '#dc2626',
    textColor: '#ffffff',
    borderColor: '#fecaca',
    category: 'style',
  },
  {
    text: 'VCなし・チャット中心',
    shape: 'pill',
    bgColor: '#334155',
    textColor: '#ffffff',
    borderColor: '#94a3b8',
    category: 'vc',
  },
  {
    text: 'VCあり（聞き専OK）',
    shape: 'pill',
    bgColor: '#4f46e5',
    textColor: '#ffffff',
    borderColor: '#c7d2fe',
    category: 'vc',
  },
  {
    text: 'ギルドハント積極参加',
    shape: 'tag',
    bgColor: '#ea580c',
    textColor: '#ffffff',
    borderColor: '#fed7aa',
    category: 'content',
  },
  {
    text: 'SS撮影会開催中♪',
    shape: 'pill',
    bgColor: '#db2777',
    textColor: '#ffffff',
    borderColor: '#fbcfe8',
    category: 'content',
  },
  // SS集会・撮影会向けスタンプ
  {
    text: '📸 SS集会開催！',
    shape: 'ribbon',
    bgColor: '#ec4899',
    textColor: '#ffffff',
    borderColor: '#fbcfe8',
    category: 'ss-event',
  },
  {
    text: '👗 ドレスコード自由',
    shape: 'pill',
    bgColor: '#8b5cf6',
    textColor: '#ffffff',
    borderColor: '#ddd6fe',
    category: 'ss-event',
  },
  {
    text: '🚪 途中入退室OK',
    shape: 'pill',
    bgColor: '#0ea5e9',
    textColor: '#ffffff',
    borderColor: '#bae6fd',
    category: 'ss-event',
  },
  {
    text: '👀 見学のみ大歓迎',
    shape: 'pill',
    bgColor: '#14b8a6',
    textColor: '#ffffff',
    borderColor: '#99f6e4',
    category: 'ss-event',
  },
  {
    text: '✨ 集合写真あり',
    shape: 'tag',
    bgColor: '#f59e0b',
    textColor: '#1e293b',
    borderColor: '#fef08a',
    category: 'ss-event',
  },
  {
    text: '🚫 配信・録画NG',
    shape: 'tag',
    bgColor: '#475569',
    textColor: '#ffffff',
    borderColor: '#cbd5e1',
    category: 'ss-event',
  },
  {
    text: '🚫 イベントSSのAI利用禁止',
    shape: 'tag',
    bgColor: '#b91c1c',
    textColor: '#ffffff',
    borderColor: '#fecaca',
    category: 'ss-event',
  },
  {
    text: '⚠ 生成AIへの読み込み禁止',
    shape: 'pill',
    bgColor: '#991b1b',
    textColor: '#ffffff',
    borderColor: '#fca5a5',
    category: 'ss-event',
  },
  {
    text: 'NO AI / 無断転載・AI加工NG',
    shape: 'pill',
    bgColor: '#334155',
    textColor: '#ffffff',
    borderColor: '#f87171',
    category: 'ss-event',
  },
];
