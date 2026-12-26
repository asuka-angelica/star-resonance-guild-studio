export type FontCategory = 'rpg' | 'impact' | 'cute' | 'clean' | 'game';

export interface FontOption {
  family: string;
  label: string;
  category: FontCategory;
  sample: string;
  description: string;
  defaultWeight: number;
}

export const FONT_CATEGORY_LABELS: Record<FontCategory, string> = {
  rpg: 'RPG・上品・ファンタジー',
  impact: '力強い・ポスター見出し',
  cute: 'かわいい・親しみやすい',
  clean: 'きれい・読みやすい',
  game: '個性派・ゲーム系',
};

export const FONT_OPTIONS: FontOption[] = [
  // RPG・上品・ファンタジー
  {
    family: 'Shippori Mincho',
    label: 'しっぽり明朝',
    category: 'rpg',
    sample: '星と共鳴する冒険へ',
    description: '繊細で美しい明朝。世界観ポスターに最適',
    defaultWeight: 700,
  },
  {
    family: 'Hina Mincho',
    label: 'ひな明朝（情緒レトロ）',
    category: 'rpg',
    sample: 'あの日の星空をもう一度',
    description: '儚く上品な物語調明朝。エモいSS集会に',
    defaultWeight: 400,
  },
  {
    family: 'Zen Old Mincho',
    label: 'Zenオールド明朝（重厚）',
    category: 'rpg',
    sample: '蒼穹の彼方へ集え',
    description: '映画ポスター級の重厚明朝。和モダンにも',
    defaultWeight: 700,
  },
  {
    family: 'Kaisei Decol',
    label: '解星デコール',
    category: 'rpg',
    sample: 'ギルドメンバー募集',
    description: '端に装飾のあるファンタジー系明朝',
    defaultWeight: 700,
  },
  {
    family: 'Yuji Syuku',
    label: '佑字 粛（上品筆）',
    category: 'rpg',
    sample: 'いざ、新たな仲間と',
    description: 'しなやかな毛筆テイスト。和風・年賀状に',
    defaultWeight: 400,
  },
  {
    family: 'Yuji Boku',
    label: '佑字 朴（豪快筆）',
    category: 'rpg',
    sample: '一騎当千・謹賀新年',
    description: '力強い毛筆。迫力ロゴや和風ポスターに',
    defaultWeight: 400,
  },
  {
    family: 'Cinzel',
    label: 'Cinzel（RPG英字）',
    category: 'rpg',
    sample: 'GUILD RECRUIT',
    description: '映画・RPGタイトル風の王道英字フォント',
    defaultWeight: 800,
  },

  // 力強い・ポスター見出し
  {
    family: 'Dela Gothic One',
    label: 'Dela Gothic（極太）',
    category: 'impact',
    sample: '新メンバー大募集！',
    description: '極太インパクト。Xのタイムラインで抜群に目立つ',
    defaultWeight: 400,
  },
  {
    family: 'Reggae One',
    label: 'レゲエ One（アニメ風）',
    category: 'impact',
    sample: 'ギルドハント開幕！',
    description: '鋭く弾むアニメ・ゲーム見出し向け書体',
    defaultWeight: 400,
  },
  {
    family: 'RocknRoll One',
    label: 'RocknRoll（元気系）',
    category: 'impact',
    sample: '一緒に遊ぼう！',
    description: 'エッジの効いたポップ＆ロックな太字',
    defaultWeight: 400,
  },
  {
    family: 'Potta One',
    label: 'ぽった One（筆ポップ）',
    category: 'impact',
    sample: '初心者さん大歓迎！',
    description: '太筆で親しみやすい元気チラシ見出しに',
    defaultWeight: 400,
  },
  {
    family: 'Train One',
    label: 'トレイン One（中抜き線）',
    category: 'impact',
    sample: 'STAR RESONANCE',
    description: '二重線のおしゃれ中抜き。サイバー＆雑誌風に',
    defaultWeight: 400,
  },
  {
    family: 'Rampart One',
    label: 'Rampart（立体文字）',
    category: 'impact',
    sample: 'STAR RESONANCE',
    description: '立体的な影付きデザイン書体。見出しに映える',
    defaultWeight: 400,
  },
  {
    family: 'Orbitron',
    label: 'Orbitron（サイバー英字）',
    category: 'impact',
    sample: 'ID: 1234567',
    description: '近未来・星系UI風の英字。IDやLv表記に最適',
    defaultWeight: 800,
  },

  // かわいい・親しみやすい
  {
    family: 'M PLUS Rounded 1c',
    label: 'M PLUS Rounded（丸ゴシック）',
    category: 'cute',
    sample: 'まったり初心者歓迎',
    description: '優しく読みやすい丸文字。エンジョイ勢の定番',
    defaultWeight: 700,
  },
  {
    family: 'Kiwi Maru',
    label: 'キウイ丸明朝',
    category: 'cute',
    sample: 'のんびりSS撮影会',
    description: '丸みと品の良さを両立。アットホームな雰囲気に',
    defaultWeight: 500,
  },
  {
    family: 'Mochiy Pop One',
    label: 'Mochiy Pop（もちぃポップ）',
    category: 'cute',
    sample: '体験入団OK！',
    description: 'ぽってり可愛い太字。スタンプや見出しに',
    defaultWeight: 400,
  },
  {
    family: 'Hachi Maru Pop',
    label: 'はちまるポップ（ゆる手書き）',
    category: 'cute',
    sample: 'ゆるっと撮影会♪',
    description: 'まんまる可愛い手書き文字。カフェ＆癒やし系に',
    defaultWeight: 400,
  },
  {
    family: 'Klee One',
    label: 'クレー One（きれい手書き）',
    category: 'cute',
    sample: '素敵な思い出を1枚に',
    description: '整ったペン字・ノート風。ポラロイド＆手紙に',
    defaultWeight: 600,
  },
  {
    family: 'Yomogi',
    label: 'よもぎ（手書き風）',
    category: 'cute',
    sample: 'みんなで楽しく♪',
    description: '温かみある手書きペン字。ポラロイドのメモに',
    defaultWeight: 400,
  },

  // きれい・読みやすい
  {
    family: 'Zen Kaku Gothic New',
    label: 'Zen Kaku（角ゴシック）',
    category: 'clean',
    sample: '活動時間 21:00〜24:00',
    description: 'モダンで洗練されたゴシック。募集要項に最適',
    defaultWeight: 700,
  },
  {
    family: 'Noto Sans JP',
    label: 'Noto Sans（王道）',
    category: 'clean',
    sample: 'スマホでもくっきり',
    description: '小さくしても潰れにくい超高視認性フォント',
    defaultWeight: 700,
  },
  {
    family: 'Montserrat',
    label: 'Montserrat（モダン英字）',
    category: 'clean',
    sample: 'MEMBER WANTED',
    description: '雑誌風の洗練された英字タイトルに',
    defaultWeight: 800,
  },

  // 個性派・ゲーム系
  {
    family: 'DotGothic16',
    label: 'DotGothic16（ドット文字）',
    category: 'game',
    sample: 'ギルドメンバーぼしゅうちゅう',
    description: 'レトロゲーム風ドット書体。遊び心ある演出に',
    defaultWeight: 400,
  },
];
