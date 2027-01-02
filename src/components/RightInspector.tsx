import React, { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ChevronDown,
  ChevronRight,
  ImagePlus,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import { useEditorStore } from '../store/useEditorStore';
import {
  BadgeElement,
  BadgeShape,
  ImageElement,
  ImageFrameStyle,
  InfoCardElement,
  ShapeElement,
  TextElement,
  TextTextureType,
} from '../types/editor';
import { INFO_CARD_THEME_PRESETS } from '../constants/infoCardThemes';
import { DESIGN_THEMES } from '../constants/designThemes';
import { THEME_FILTERS } from '../constants/themeFilters';
import {
  FONT_CATEGORY_LABELS,
  FONT_OPTIONS,
  FontCategory,
} from '../constants/fonts';
import { TEXT_STYLE_PRESETS, TextPresetCategory } from '../constants/textPresets';
import { PHOTO_FILTER_OPTIONS, PhotoFilterCategory } from '../constants/photoFilters';
import {
  loadMyCustomBadges,
  optimizeUploadedImageFile,
  saveMyCustomBadges,
} from '../storage/projectDb';
import { badgeElementToCustomItem, encodeBadgeShareCode } from '../storage/badgeShare';
import { renderBadgeToTransparentPngDataUrl } from '../engine/canvasRenderer';
import { BADGE_SHAPE_OPTIONS } from './BadgeStudioSection';
import { LeftTabId } from './LeftToolRail';

interface RightInspectorProps {
  onJumpLeftTab: (tab: LeftTabId) => void;
  fullWidth?: boolean;
}

export const RightInspector: React.FC<RightInspectorProps> = ({
  onJumpLeftTab,
  fullWidth = false,
}) => {
  const { project, selectedId, updateElement, registerAsset } = useEditorStore();
  const [fontCategory, setFontCategory] = useState<'all' | FontCategory>('all');
  const [showAdvancedText, setShowAdvancedText] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  if (!project) return null;
  const el = project.elements.find((item) => item.id === selectedId);

  if (!el) {
    return (
      <aside
        className={`flex h-full shrink-0 flex-col justify-between bg-white p-4 ${
          fullWidth ? 'w-full' : 'w-[290px] border-l border-slate-200 lg:w-[320px]'
        }`}
      >
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-sm font-extrabold text-slate-900">選び方・編集のコツ</h3>
            <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-600">
              <li>
                ・画面上の<strong>文字やスクショをクリック</strong>すると、ここに文字の形・色・大きさの設定が表示されます。
              </li>
              <li>
                ・<strong>ドラッグ</strong>で好きな場所へ移動、四隅の丸でサイズ変更、下の回転マークで傾けられます。
              </li>
              <li>
                ・文字を<strong>ダブルクリック</strong>するとその場で文章を打ち替えられます。
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-extrabold text-slate-700">よく使うメニューへすぐ移動</p>
            <button
              onClick={() => onJumpLeftTab('photo')}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-xs font-bold text-slate-800 hover:border-blue-400 hover:bg-blue-50/40"
            >
              📷 スクショを追加・差し替える →
            </button>
            <button
              onClick={() => onJumpLeftTab('guild')}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-xs font-bold text-slate-800 hover:border-blue-400 hover:bg-blue-50/40"
            >
              {project.purpose === 'new-year'
                ? '🎍 年賀状の賀詞・あいさつをまとめて編集 →'
                : project.purpose === 'ss-event'
                  ? '📸 SS集会の日時・場所・注意事項を入力 →'
                  : '📋 ギルド名・ID・募集要項をまとめて入力 →'}
            </button>
            <button
              onClick={() => onJumpLeftTab('text')}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-xs font-bold text-slate-800 hover:border-blue-400 hover:bg-blue-50/40"
            >
              ✨ 新しいデザイン文字を追加する →
            </button>
          </div>
        </div>
      </aside>
    );
  }

  const handleReplaceImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || el.type !== 'image') return;
    const optimized = await optimizeUploadedImageFile(file);
    const assetId = await registerAsset(optimized);
    updateElement(el.id, { assetId }, true);
  };

  return (
    <aside
      className={`h-full shrink-0 overflow-y-auto bg-white p-4 ${
        fullWidth ? 'w-full' : 'w-[290px] border-l border-slate-200 lg:w-[320px]'
      }`}
    >
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        onChange={handleReplaceImage}
        className="hidden"
      />

      {el.type === 'text' && (
        <TextInspector
          el={el}
          fontCategory={fontCategory}
          setFontCategory={setFontCategory}
          showAdvanced={showAdvancedText}
          setShowAdvanced={setShowAdvancedText}
          onChange={(patch, history = true) => updateElement(el.id, patch, history)}
        />
      )}

      {el.type === 'image' && (
        <ImageInspector
          el={el}
          onPickImage={() => photoInputRef.current?.click()}
          onChange={(patch, history = true) => updateElement(el.id, patch, history)}
        />
      )}

      {el.type === 'infocard' && (
        <InfoCardInspector
          el={el}
          onJumpGuildForm={() => onJumpLeftTab('guild')}
          onChange={(patch, history = true) => updateElement(el.id, patch, history)}
        />
      )}

      {el.type === 'badge' && (
        <BadgeInspector
          el={el}
          onChange={(patch, history = true) => updateElement(el.id, patch, history)}
        />
      )}

      {el.type === 'shape' && (
        <ShapeInspector
          el={el}
          onChange={(patch, history = true) => updateElement(el.id, patch, history)}
        />
      )}
    </aside>
  );
};

/* ---------------- 文字インスペクタ ---------------- */
const TextInspector: React.FC<{
  el: TextElement;
  fontCategory: 'all' | FontCategory;
  setFontCategory: (c: 'all' | FontCategory) => void;
  showAdvanced: boolean;
  setShowAdvanced: (v: boolean) => void;
  onChange: (patch: Partial<TextElement>, history?: boolean) => void;
}> = ({ el, fontCategory, setFontCategory, showAdvanced, setShowAdvanced, onChange }) => {
  const [fontSearch, setFontSearch] = useState('');
  const [presetTab, setPresetTab] = useState<'featured' | TextPresetCategory | 'all'>('featured');
  const [textureTab, setTextureTab] = useState<'all' | 'classic' | 'sweet-nature' | 'metal-dark'>(
    'all'
  );

  const query = fontSearch.trim().toLowerCase();
  const fonts = FONT_OPTIONS.filter((f) => {
    if (fontCategory !== 'all' && f.category !== fontCategory) return false;
    if (!query) return true;
    return (
      f.label.toLowerCase().includes(query) ||
      f.family.toLowerCase().includes(query) ||
      f.description.toLowerCase().includes(query)
    );
  });

  const visiblePresets = TEXT_STYLE_PRESETS.filter((p) => {
    if (presetTab === 'all') return true;
    if (presetTab === 'featured') return Boolean(p.featured);
    return p.category === presetTab;
  });
  const currentFontLabel =
    FONT_OPTIONS.find((f) => f.family === el.fontFamily)?.label ?? el.fontFamily;

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-extrabold text-slate-900">文字のデザイン編集</h3>

      {/* テキスト入力 */}
      <label className="block">
        <span className="mb-1 block text-xs font-bold text-slate-700">表示する文章</span>
        <textarea
          rows={2}
          value={el.text}
          onChange={(e) => onChange({ text: e.target.value }, false)}
          className="w-full rounded-xl border border-slate-300 bg-white p-2 text-sm font-medium text-slate-900 focus:border-blue-500 focus:outline-none"
        />
      </label>

      {/* 文字色（単色／グラデーション） */}
      <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-slate-800">文字の色（自由に変更）</span>
          <div className="flex rounded-lg bg-slate-200/80 p-0.5 text-[11px] font-bold">
            <button
              onClick={() => onChange({ fillMode: 'solid' }, true)}
              className={`rounded-md px-2 py-0.5 ${
                el.fillMode === 'solid' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              単色
            </button>
            <button
              onClick={() => onChange({ fillMode: 'gradient' }, true)}
              className={`rounded-md px-2 py-0.5 ${
                el.fillMode === 'gradient' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              グラデ
            </button>
            <button
              onClick={() => onChange({ fillMode: 'hollow' }, true)}
              className={`rounded-md px-2 py-0.5 ${
                el.fillMode === 'hollow' ? 'bg-white text-pink-600 shadow-xs' : 'text-slate-600'
              }`}
            >
              中抜き
            </button>
          </div>
        </div>

        {el.fillMode !== 'gradient' ? (
          <input
            type="color"
            value={el.color}
            onChange={(e) => onChange({ color: e.target.value }, false)}
            className="h-9 w-full cursor-pointer rounded-lg border border-slate-300"
          />
        ) : (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <label className="text-[11px] font-bold text-slate-600">
                色1（上・左）
                <input
                  type="color"
                  value={el.gradientFrom}
                  onChange={(e) => onChange({ gradientFrom: e.target.value }, false)}
                  className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-300"
                />
              </label>
              <label className="text-[11px] font-bold text-slate-600">
                色2（下・右）
                <input
                  type="color"
                  value={el.gradientTo}
                  onChange={(e) => onChange({ gradientTo: e.target.value }, false)}
                  className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-300"
                />
              </label>
            </div>
            <label className="flex items-center justify-between text-[11px] font-bold text-slate-700">
              <span>光沢ツヤ（3色クリスタル/金箔風）</span>
              <input
                type="checkbox"
                checked={Boolean(el.gradientMid)}
                onChange={(e) =>
                  onChange({ gradientMid: e.target.checked ? '#bae6fd' : undefined }, true)
                }
              />
            </label>
          </div>
        )}

        <label className="flex items-center justify-between border-t border-slate-200 pt-2 text-[11px] font-extrabold text-slate-700">
          <span>✨ 文字のまわりにキラキラ（＋）を散らす</span>
          <input
            type="checkbox"
            checked={Boolean(el.sparkleAccent)}
            onChange={(e) => onChange({ sparkleAccent: e.target.checked }, true)}
          />
        </label>
        <label className="flex items-center justify-between text-[11px] font-extrabold text-slate-700">
          <span>⚡ 斜体にする（ストリート雑誌風スピード傾き）</span>
          <input
            type="checkbox"
            checked={Boolean(el.italic)}
            onChange={(e) => onChange({ italic: e.target.checked }, true)}
          />
        </label>
      </div>

      {/* 文字内部の質感テクスチャ（21種）＆立体3D */}
      <div className="space-y-2 rounded-xl border border-indigo-100 bg-indigo-50/50 p-2.5">
        <div className="flex items-center justify-between gap-1">
          <span className="text-xs font-extrabold text-indigo-900">
            文字の質感テクスチャ＆立体3D
          </span>
          <span className="rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
            21種類
          </span>
        </div>

        <div className="flex gap-0.5 rounded-lg bg-white/80 p-0.5 text-[10px] font-bold">
          {(
            [
              { id: 'all', label: 'すべて(21)' },
              { id: 'classic', label: '定番・光' },
              { id: 'sweet-nature', label: 'ゆめ・自然' },
              { id: 'metal-dark', label: '金属・ダーク' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTextureTab(t.id)}
              className={`flex-1 whitespace-nowrap rounded px-1 py-1 transition ${
                textureTab === t.id
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="max-h-[164px] overflow-y-auto pr-1">
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                { id: 'none', label: '標準', group: 'classic' },
                { id: 'frost-snow', label: '❄ 積雪＆氷結', group: 'classic' },
                { id: 'gold-foil', label: '✨ 金箔ラメ', group: 'classic' },
                { id: 'galaxy', label: '🌌 星空内蔵', group: 'classic' },
                { id: 'sakura-petal', label: '🌸 桜吹雪', group: 'classic' },
                { id: 'fire-ember', label: '🔥 紅蓮炎', group: 'classic' },
                { id: 'hologram', label: '🌈 プリズム', group: 'classic' },
                { id: 'watercolor', label: '🎨 水彩', group: 'classic' },
                { id: 'metallic-bevel', label: '💎 立体ツヤ', group: 'classic' },
                { id: 'gummy', label: '🍬 グミ', group: 'sweet-nature' },
                { id: 'whip', label: '🍦 ホイップ', group: 'sweet-nature' },
                { id: 'pencil', label: '✏️ 色鉛筆', group: 'sweet-nature' },
                { id: 'stitch', label: '🧵 刺繍', group: 'sweet-nature' },
                { id: 'wood', label: '🪵 木目', group: 'sweet-nature' },
                { id: 'ink', label: '🖋 かすれインク', group: 'metal-dark' },
                { id: 'brand', label: '🔥 焼き印', group: 'metal-dark' },
                { id: 'chrome', label: '🪩 クローム', group: 'metal-dark' },
                { id: 'aurora', label: '🌈 オーロラ金属', group: 'metal-dark' },
                { id: 'obsidian', label: '🖤 黒曜石', group: 'metal-dark' },
                { id: 'ruby', label: '♦ ルビー', group: 'metal-dark' },
                { id: 'silver-foil', label: '🪙 銀箔', group: 'metal-dark' },
              ] as { id: TextTextureType; label: string; group: 'classic' | 'sweet-nature' | 'metal-dark' }[]
            )
              .filter((tx) => textureTab === 'all' || tx.id === 'none' || tx.group === textureTab)
              .map((tx) => (
                <button
                  key={tx.id}
                  onClick={() => onChange({ textTexture: tx.id }, true)}
                  className={`truncate whitespace-nowrap rounded-lg border px-1 py-1.5 text-[10px] font-bold transition ${
                    (el.textTexture ?? 'none') === tx.id
                      ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                  title={tx.label}
                >
                  {tx.label}
                </button>
              ))}
          </div>
        </div>
        <PropSlider
          label="立体3Dの厚み"
          value={el.extrudeDepth ?? 0}
          min={0}
          max={10}
          unit="px"
          onChange={(v) => onChange({ extrudeDepth: v }, false)}
        />
      </div>

      {/* ワンクリック文字デザイン（カテゴリ切替でスッキリ表示） */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-xs font-extrabold text-slate-800">
            <Sparkles className="h-3.5 w-3.5 text-blue-600" />
            ワンクリック文字加工
          </div>
          <div className="flex gap-0.5 rounded-lg bg-slate-100 p-0.5 text-[10px] font-bold">
            {(
              [
                { id: 'featured', label: '人気' },
                { id: 'texture', label: '質感' },
                { id: 'classic', label: '定番' },
                { id: 'all', label: '全部' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPresetTab(t.id)}
                className={`rounded px-1.5 py-0.5 transition ${
                  presetTab === t.id ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {visiblePresets.map((preset) => (
            <button
              key={preset.id}
              onClick={() => onChange(preset.patch, true)}
              style={{ backgroundColor: preset.previewBg }}
              className="rounded-lg border border-slate-300 px-2 py-2 text-[11px] font-extrabold transition hover:scale-[1.02]"
            >
              <span
                className={
                  preset.previewBg === '#f1f5f9' ||
                  preset.previewBg === '#fff7ed' ||
                  preset.previewBg === '#cbd5e1'
                    ? 'text-slate-800'
                    : 'text-white'
                }
              >
                {preset.name}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* デザインフォント選択（39書体・検索＆カテゴリ絞り込み付きで迷わない） */}
      <div className="space-y-2 border-t border-slate-200 pt-3">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-extrabold text-slate-800">
            フォント（{FONT_OPTIONS.length}種類のデザイン書体）
          </label>
          <span className="max-w-[120px] truncate rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
            {currentFontLabel}
          </span>
        </div>

        {/* キーワード検索 */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={fontSearch}
            onChange={(e) => setFontSearch(e.target.value)}
            placeholder="書体名・雰囲気でさがす（例：明朝、筆、手書き）"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2.5 text-[11px] text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          <button
            onClick={() => setFontCategory('all')}
            className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
              fontCategory === 'all' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            すべて({FONT_OPTIONS.length})
          </button>
          {(Object.keys(FONT_CATEGORY_LABELS) as FontCategory[]).map((cat) => (
            <button
              key={cat}
              onClick={() => setFontCategory(cat)}
              className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                fontCategory === cat ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {FONT_CATEGORY_LABELS[cat].split('・')[0]}
            </button>
          ))}
        </div>

        <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-1.5">
          {fonts.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-500">
              条件に合うフォントがありません
            </p>
          ) : (
            fonts.map((f) => {
              const active = el.fontFamily === f.family;
              return (
                <button
                  key={f.family}
                  onClick={() =>
                    onChange({ fontFamily: f.family, fontWeight: f.defaultWeight }, true)
                  }
                  className={`flex w-full flex-col rounded-lg px-2.5 py-1.5 text-left transition ${
                    active
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-white text-slate-800 hover:bg-blue-50'
                  }`}
                >
                  <span
                    style={{ fontFamily: `"${f.family}", sans-serif` }}
                    className="truncate text-sm"
                  >
                    {f.label} — {f.sample}
                  </span>
                  <span
                    className={`mt-0.5 text-[10px] ${active ? 'text-blue-100' : 'text-slate-500'}`}
                  >
                    {f.description}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* 大きさ・向き・揃え */}
      <div className="space-y-3 border-t border-slate-200 pt-3">
        <PropSlider
          label="文字の大きさ"
          value={el.fontSize}
          min={14}
          max={180}
          unit="px"
          onChange={(v) => onChange({ fontSize: v }, false)}
        />

        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className="mb-1 block text-xs font-bold text-slate-700">文字の向き</span>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-0.5">
              <button
                onClick={() => onChange({ writingMode: 'horizontal' }, true)}
                className={`rounded-md py-1 text-xs font-bold ${
                  el.writingMode === 'horizontal' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                横書き
              </button>
              <button
                onClick={() => onChange({ writingMode: 'vertical' }, true)}
                className={`rounded-md py-1 text-xs font-bold ${
                  el.writingMode === 'vertical' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                縦書き
              </button>
            </div>
          </div>

          <div>
            <span className="mb-1 block text-xs font-bold text-slate-700">揃え位置</span>
            <div className="grid grid-cols-3 gap-0.5 rounded-lg bg-slate-100 p-0.5">
              {(
                [
                  { id: 'left', label: '左揃え', icon: <AlignLeft className="h-4 w-4" /> },
                  { id: 'center', label: '中央揃え', icon: <AlignCenter className="h-4 w-4" /> },
                  { id: 'right', label: '右揃え', icon: <AlignRight className="h-4 w-4" /> },
                ] as const
              ).map((a) => (
                <button
                  key={a.id}
                  onClick={() => onChange({ align: a.id }, true)}
                  aria-label={a.label}
                  title={a.label}
                  className={`flex h-9 items-center justify-center rounded-md ${
                    el.align === a.id ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {a.icon}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 文字のフチ（二重フチ対応） */}
      <div className="space-y-2.5 border-t border-slate-200 pt-3">
        <label className="flex items-center justify-between text-xs font-extrabold text-slate-800">
          <span>文字のフチ（袋文字）</span>
          <input
            type="checkbox"
            checked={el.innerStrokeEnabled}
            onChange={(e) => onChange({ innerStrokeEnabled: e.target.checked }, true)}
          />
        </label>
        {el.innerStrokeEnabled && (
          <div className="space-y-2 rounded-xl bg-slate-50 p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-600">内フチの色</span>
              <input
                type="color"
                value={el.innerStrokeColor}
                onChange={(e) => onChange({ innerStrokeColor: e.target.value }, false)}
                className="h-7 w-14 cursor-pointer rounded border border-slate-300"
              />
            </div>
            <PropSlider
              label="内フチの太さ"
              value={el.innerStrokeWidth}
              min={1}
              max={24}
              unit="px"
              onChange={(v) => onChange({ innerStrokeWidth: v }, false)}
            />
            <label className="flex items-center justify-between pt-1 text-[11px] font-bold text-slate-700">
              <span>さらに外フチ（二重袋文字）</span>
              <input
                type="checkbox"
                checked={el.outerStrokeEnabled}
                onChange={(e) => onChange({ outerStrokeEnabled: e.target.checked }, true)}
              />
            </label>
            {el.outerStrokeEnabled && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-600">外フチの色</span>
                  <input
                    type="color"
                    value={el.outerStrokeColor}
                    onChange={(e) => onChange({ outerStrokeColor: e.target.value }, false)}
                    className="h-7 w-14 cursor-pointer rounded border border-slate-300"
                  />
                </div>
                <PropSlider
                  label="外フチの太さ"
                  value={el.outerStrokeWidth}
                  min={1}
                  max={20}
                  unit="px"
                  onChange={(v) => onChange({ outerStrokeWidth: v }, false)}
                />
              </>
            )}
          </div>
        )}
      </div>

      {/* 影・ネオン発光 */}
      <div className="space-y-2 border-t border-slate-200 pt-3">
        <label className="flex items-center justify-between text-xs font-extrabold text-slate-800">
          <span>影・発光（グロー）</span>
          <input
            type="checkbox"
            checked={el.shadowEnabled}
            onChange={(e) => onChange({ shadowEnabled: e.target.checked }, true)}
          />
        </label>
        {el.shadowEnabled && (
          <div className="space-y-2 rounded-xl bg-slate-50 p-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-600">影・光の色</span>
              <input
                type="color"
                value={el.shadowColor.startsWith('#') ? el.shadowColor : '#000000'}
                onChange={(e) => onChange({ shadowColor: e.target.value }, false)}
                className="h-7 w-14 cursor-pointer rounded border border-slate-300"
              />
            </div>
            <PropSlider
              label="ぼかし・光の広がり"
              value={el.shadowBlur}
              min={0}
              max={48}
              unit="px"
              onChange={(v) => onChange({ shadowBlur: v }, false)}
            />
          </div>
        )}
      </div>

      {/* 背景プレート（帯） */}
      <div className="space-y-2 border-t border-slate-200 pt-3">
        <label className="flex items-center justify-between text-xs font-extrabold text-slate-800">
          <span>文字の後ろに帯（背景）を敷く</span>
          <input
            type="checkbox"
            checked={el.plateEnabled}
            onChange={(e) => onChange({ plateEnabled: e.target.checked }, true)}
          />
        </label>
        {el.plateEnabled && (
          <div className="space-y-2 rounded-xl bg-slate-50 p-2.5">
            <div className="grid grid-cols-2 gap-2">
              <label className="text-[11px] font-bold text-slate-600">
                帯の色
                <input
                  type="color"
                  value={el.plateColor}
                  onChange={(e) => onChange({ plateColor: e.target.value }, false)}
                  className="mt-1 h-7 w-full cursor-pointer rounded border border-slate-300"
                />
              </label>
              <label className="text-[11px] font-bold text-slate-600">
                枠の色
                <input
                  type="color"
                  value={el.plateBorderColor}
                  onChange={(e) => onChange({ plateBorderColor: e.target.value }, false)}
                  className="mt-1 h-7 w-full cursor-pointer rounded border border-slate-300"
                />
              </label>
            </div>
            <PropSlider
              label="帯の濃さ"
              value={Math.round(el.plateOpacity * 100)}
              min={10}
              max={100}
              unit="%"
              onChange={(v) => onChange({ plateOpacity: v / 100 }, false)}
            />
            <PropSlider
              label="角の丸み"
              value={el.plateRadius}
              min={0}
              max={40}
              unit="px"
              onChange={(v) => onChange({ plateRadius: v }, false)}
            />
          </div>
        )}
      </div>

      {/* 細かい調整（折りたたみ：カーブ・字間・行間・傾き） */}
      <div className="border-t border-slate-200 pt-3">
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="flex w-full items-center justify-between text-xs font-extrabold text-slate-700"
        >
          <span>詳しい調整（カーブ・字間・行間・傾き）</span>
          {showAdvanced ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </button>
        {showAdvanced && (
          <div className="mt-3 space-y-2.5">
            {el.writingMode === 'horizontal' && (
              <PropSlider
                label="文字のカーブ（アーチ）"
                value={el.curveStrength ?? 0}
                min={-25}
                max={25}
                unit=""
                onChange={(v) => onChange({ curveStrength: v }, false)}
              />
            )}
            <PropSlider
              label="文字の間隔"
              value={el.letterSpacing}
              min={-4}
              max={28}
              unit="px"
              onChange={(v) => onChange({ letterSpacing: v }, false)}
            />
            <PropSlider
              label="行の間隔"
              value={Math.round(el.lineHeight * 100)}
              min={100}
              max={200}
              unit="%"
              onChange={(v) => onChange({ lineHeight: v / 100 }, false)}
            />
            <PropSlider
              label="傾き（角度）"
              value={el.rotation}
              min={-45}
              max={45}
              unit="°"
              onChange={(v) => onChange({ rotation: v }, false)}
            />
            <PropSlider
              label="透け具合（濃さ）"
              value={Math.round(el.opacity * 100)}
              min={10}
              max={100}
              unit="%"
              onChange={(v) => onChange({ opacity: v / 100 }, false)}
            />
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------------- スクショインスペクタ ---------------- */
const ImageInspector: React.FC<{
  el: ImageElement;
  onPickImage: () => void;
  onChange: (patch: Partial<ImageElement>, history?: boolean) => void;
}> = ({ el, onPickImage, onChange }) => {
  const [filterCategory, setFilterCategory] = useState<
    PhotoFilterCategory | 'classic' | 'theme'
  >('all');
  const [filterSearch, setFilterSearch] = useState('');
  const [showProRetouch, setShowProRetouch] = useState(false);
  const [showCropControls, setShowCropControls] = useState(false);

  const fQuery = filterSearch.trim().toLowerCase();
  const visibleFilters = PHOTO_FILTER_OPTIONS.filter((pf) => {
    const isTheme = Boolean(THEME_FILTERS[pf.id]);
    const matchesCat =
      filterCategory === 'all'
        ? true
        : pf.id === 'none'
          ? true
          : filterCategory === 'theme'
            ? isTheme
            : filterCategory === 'classic'
              ? !isTheme
              : pf.category === filterCategory;
    if (!matchesCat) return false;
    if (!fQuery) return true;
    return pf.label.toLowerCase().includes(fQuery) || pf.hint.toLowerCase().includes(fQuery);
  });

  const hasCustomRetouch =
    el.brightness !== 100 ||
    el.contrast !== 100 ||
    el.blur !== 0 ||
    (el.saturation ?? 100) !== 100 ||
    (el.warmth ?? 0) !== 0 ||
    (el.bloom ?? 0) !== 0 ||
    (el.vignette ?? 0) !== 0 ||
    (el.grain ?? 0) !== 0 ||
    (el.halation ?? 0) !== 0 ||
    (el.splitStrength ?? 0) !== 0 ||
    Boolean(el.selectiveColor) ||
    (el.photoFilter ?? 'none') !== 'none';

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-extrabold text-slate-900">スクショの編集</h3>

      <button
        onClick={onPickImage}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-3 text-sm font-extrabold text-white shadow-xs hover:bg-blue-700"
      >
        <ImagePlus className="h-4 w-4" />
        {el.assetId ? '別のスクショに差し替える' : 'スクショを選ぶ'}
      </button>

      {Math.abs(el.rotation) === 90 && (
        <button
          type="button"
          onClick={() => onChange({ rotation: -el.rotation }, true)}
          className="w-full rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-800 hover:bg-blue-100"
        >
          写真が逆さのときは180度回転
        </button>
      )}

      {/* ワンクリック写真フィルター（カテゴリ＆検索＆コンパクトスクロールで迷わない） */}
      <div className="space-y-2 border-t border-slate-200 pt-3">
        <div className="flex items-center justify-between gap-1">
          <p className="text-xs font-extrabold text-slate-800">
            ワンクリック写真フィルター（ポスター仕上げ）
          </p>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={filterSearch}
            onChange={(e) => setFilterSearch(e.target.value)}
            placeholder="フィルター名でさがす（例：ピンク、夜）"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2.5 text-[11px] text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-0.5 text-[10px] font-bold">
          {(
            [
              { id: 'all', label: `すべて(${PHOTO_FILTER_OPTIONS.length})` },
              { id: 'classic', label: '定番' },
              { id: 'theme', label: 'テーマ別' },
              { id: 'clear-emo', label: '透明感・エモ' },
              { id: 'warm-film', label: 'あたたか・映画' },
            ] as { id: PhotoFilterCategory | 'classic' | 'theme'; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterCategory(tab.id)}
              className={`flex-1 whitespace-nowrap rounded-md px-1.5 py-1 transition ${
                filterCategory === tab.id
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="max-h-[216px] overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/50 p-1.5">
          {visibleFilters.length === 0 ? (
            <p className="py-4 text-center text-[11px] text-slate-500">
              一致するフィルターがありません
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              {visibleFilters.map((pf) => {
                const active = (el.photoFilter ?? 'none') === pf.id;
                return (
                  <button
                    key={pf.id}
                    title={pf.hint}
                    onClick={() => onChange({ photoFilter: pf.id }, true)}
                    className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left text-[11px] font-bold transition ${
                      active
                        ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-2xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-slate-300/80"
                      style={{ background: pf.swatch }}
                    />
                    <span className="truncate">{pf.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {(el.photoFilter ?? 'none') !== 'none' && (
          <div className="rounded-xl bg-blue-50/60 p-2.5">
            <PropSlider
              label="フィルターの効き具合"
              value={el.filterIntensity ?? 100}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => onChange({ filterIntensity: v }, false)}
            />
          </div>
        )}
      </div>

      {/* 写真のフレーム・切り抜き（16種コンパクトグリッド） */}
      <div className="space-y-2 border-t border-slate-200 pt-3">
        <p className="text-xs font-extrabold text-slate-800">写真のフレーム・切り抜き形（16種）</p>
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { id: 'none', label: '枠なし' },
              { id: 'rounded', label: '角丸' },
              { id: 'rpg', label: 'RPG枠' },
              { id: 'polaroid', label: 'ポラロイド' },
              { id: 'taped-photo', label: 'マステ留め' },
              { id: 'slant-magazine', label: '斜め雑誌帯' },
              { id: 'cinema-bars', label: '映画黒帯' },
              { id: 'diagonal', label: '斜め' },
              { id: 'circle', label: '丸型' },
              { id: 'arch', label: 'アーチ窓' },
              { id: 'film', label: 'フィルム' },
              { id: 'sugar-heart', label: 'ハート' },
              { id: 'torn-paper', label: '羊皮紙' },
              { id: 'pixel-window', label: 'PCウィンドウ' },
              { id: 'cathedral', label: '尖塔窓' },
              { id: 'leaf-window', label: '木の葉' },
            ] as { id: ImageFrameStyle; label: string }[]
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => onChange({ frameStyle: f.id }, true)}
              title={f.label}
              className={`truncate whitespace-nowrap rounded-lg border px-1 py-1.5 text-[10px] font-bold transition ${
                el.frameStyle === f.id
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {(el.frameStyle === 'polaroid' || el.frameStyle === 'taped-photo') && (
          <label className="block pt-1">
            <span className="mb-1 block text-xs font-bold text-slate-700">
              ポラロイド下のメモ文字
            </span>
            <input
              type="text"
              value={el.caption || ''}
              onChange={(e) => onChange({ caption: e.target.value }, false)}
              placeholder="例: みんなでSS撮影会♪"
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            />
          </label>
        )}

        {el.frameStyle !== 'none' && (
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">枠の色</span>
              <input
                type="color"
                value={el.borderColor}
                onChange={(e) => onChange({ borderColor: e.target.value }, false)}
                className="h-7 w-14 cursor-pointer rounded border border-slate-300"
              />
            </div>
            <PropSlider
              label="枠の太さ"
              value={el.borderWidth}
              min={0}
              max={24}
              unit="px"
              onChange={(v) => onChange({ borderWidth: v }, false)}
            />
          </div>
        )}
      </div>

      {/* かんたん補正（明るさ・コントラスト・ぼかし） */}
      <div className="space-y-2.5 border-t border-slate-200 pt-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-extrabold text-slate-800">明るさ・演出</p>
          {hasCustomRetouch && (
            <button
              type="button"
              onClick={() =>
                onChange(
                  {
                    photoFilter: 'none',
                    filterIntensity: 100,
                    brightness: 100,
                    contrast: 100,
                    saturation: 100,
                    warmth: 0,
                    bloom: 0,
                    vignette: 0,
                    grain: 0,
                    halation: 0,
                    splitStrength: 0,
                    selectiveColor: undefined,
                    blur: 0,
                  },
                  true
                )
              }
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-600 hover:bg-slate-100"
            >
              <RotateCcw className="h-3 w-3" />
              補正リセット
            </button>
          )}
        </div>
        <PropSlider
          label="明るさ"
          value={el.brightness}
          min={50}
          max={150}
          unit="%"
          onChange={(v) => onChange({ brightness: v }, false)}
        />
        <PropSlider
          label="くっきり（コントラスト）"
          value={el.contrast}
          min={60}
          max={150}
          unit="%"
          onChange={(v) => onChange({ contrast: v }, false)}
        />
        <PropSlider
          label="ぼかし"
          value={el.blur}
          min={0}
          max={12}
          unit="px"
          onChange={(v) => onChange({ blur: v }, false)}
        />
        <label className="flex items-center justify-between text-xs font-bold text-slate-700">
          <span>立体的な影をつける</span>
          <input
            type="checkbox"
            checked={el.shadowEnabled}
            onChange={(e) => onChange({ shadowEnabled: e.target.checked }, true)}
          />
        </label>
      </div>

      {/* プロ仕上げ微調整（折りたたみで通常時はスッキリ） */}
      <div className="border-t border-slate-200 pt-3">
        <button
          type="button"
          onClick={() => setShowProRetouch(!showProRetouch)}
          className="flex w-full items-center justify-between text-xs font-extrabold text-indigo-800"
        >
          <span>✨ 細かい色味・光のにじみ・粒子を調整</span>
          {showProRetouch ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </button>
        {showProRetouch && (
          <div className="mt-3 space-y-2.5 rounded-xl bg-indigo-50/40 p-2.5">
            <PropSlider
              label="鮮やかさ（色の濃さ）"
              value={el.saturation ?? 100}
              min={0}
              max={200}
              unit="%"
              onChange={(v) => onChange({ saturation: v }, false)}
            />
            <PropSlider
              label="色温度（青み ↔ 暖かみ）"
              value={el.warmth ?? 0}
              min={-50}
              max={50}
              unit=""
              onChange={(v) => onChange({ warmth: v }, false)}
            />
            <PropSlider
              label="光のにじみ（ふんわり発光）"
              value={el.bloom ?? 0}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => onChange({ bloom: v }, false)}
            />
            <PropSlider
              label="周辺を暗く（主役強調）"
              value={el.vignette ?? 0}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => onChange({ vignette: v }, false)}
            />
            <PropSlider
              label="フィルム粒子（エモ質感）"
              value={el.grain ?? 0}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => onChange({ grain: v }, false)}
            />
            <PropSlider
              label="ハレーション（フィルム赤にじみ）"
              value={el.halation ?? 0}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => onChange({ halation: v }, false)}
            />

            {/* スプリットトーン（ハイライト色 × シャドウ色 独立補正） */}
            <div className="space-y-1.5 border-t border-indigo-200/70 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold text-indigo-900">
                  🎨 スプリットトーン（明暗2色仕上げ）
                </span>
                {(el.splitStrength ?? 0) > 0 && (
                  <button
                    type="button"
                    onClick={() => onChange({ splitStrength: 0 }, true)}
                    className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-600 hover:bg-slate-100"
                  >
                    解除
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { label: '映画シネマ', hi: '#fb923c', sh: '#0ea5e9', s: 65 },
                    { label: '甘辛ピンク青', hi: '#f472b6', sh: '#38bdf8', s: 60 },
                    { label: '黄昏金×紫', hi: '#fde047', sh: '#7c3aed', s: 65 },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() =>
                      onChange(
                        {
                          splitHighlightColor: p.hi,
                          splitShadowColor: p.sh,
                          splitStrength: p.s,
                        },
                        true
                      )
                    }
                    className="rounded-md border border-indigo-200 bg-white px-1.5 py-1 text-[10px] font-bold text-slate-700 hover:border-indigo-400"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <label className="text-[10px] font-bold text-slate-600">
                  明るい部分の色
                  <input
                    type="color"
                    value={el.splitHighlightColor || '#fb923c'}
                    onChange={(e) =>
                      onChange(
                        {
                          splitHighlightColor: e.target.value,
                          splitStrength: (el.splitStrength ?? 0) || 55,
                        },
                        false
                      )
                    }
                    className="mt-0.5 h-7 w-full cursor-pointer rounded border border-slate-300"
                  />
                </label>
                <label className="text-[10px] font-bold text-slate-600">
                  暗い部分の色
                  <input
                    type="color"
                    value={el.splitShadowColor || '#0ea5e9'}
                    onChange={(e) =>
                      onChange(
                        {
                          splitShadowColor: e.target.value,
                          splitStrength: (el.splitStrength ?? 0) || 55,
                        },
                        false
                      )
                    }
                    className="mt-0.5 h-7 w-full cursor-pointer rounded border border-slate-300"
                  />
                </label>
              </div>
              <PropSlider
                label="スプリットトーンの強さ"
                value={el.splitStrength ?? 0}
                min={0}
                max={100}
                unit="%"
                onChange={(v) =>
                  onChange(
                    {
                      splitStrength: v,
                      splitHighlightColor: el.splitHighlightColor || '#fb923c',
                      splitShadowColor: el.splitShadowColor || '#0ea5e9',
                    },
                    false
                  )
                }
              />
            </div>

            {/* パートカラー（指定した1色だけ鮮やかに残して他をモノクロ化） */}
            <div className="space-y-1.5 border-t border-indigo-200/70 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold text-indigo-900">
                  ✨ パートカラー（1色だけ残す）
                </span>
                {el.selectiveColor && (
                  <button
                    type="button"
                    onClick={() => onChange({ selectiveColor: undefined }, true)}
                    className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-600 hover:bg-slate-100"
                  >
                    解除
                  </button>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { label: 'ピンク', hex: '#f472b6' },
                    { label: '赤', hex: '#ef4444' },
                    { label: '青', hex: '#38bdf8' },
                    { label: '金', hex: '#facc15' },
                    { label: '緑', hex: '#34d399' },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() =>
                      onChange(
                        {
                          selectiveColor: c.hex,
                          selectiveTolerance: el.selectiveTolerance ?? 42,
                        },
                        true
                      )
                    }
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                      el.selectiveColor === c.hex
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-400'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-slate-300"
                      style={{ backgroundColor: c.hex }}
                    />
                    {c.label}
                  </button>
                ))}
                <input
                  type="color"
                  aria-label="パートカラーの残す色を選ぶ"
                  value={el.selectiveColor || '#f472b6'}
                  onChange={(e) =>
                    onChange(
                      {
                        selectiveColor: e.target.value,
                        selectiveTolerance: el.selectiveTolerance ?? 42,
                      },
                      false
                    )
                  }
                  className="h-6 w-8 cursor-pointer rounded border border-slate-300"
                />
              </div>
              {el.selectiveColor && (
                <PropSlider
                  label="残す色の広さ"
                  value={el.selectiveTolerance ?? 42}
                  min={15}
                  max={80}
                  unit=""
                  onChange={(v) => onChange({ selectiveTolerance: v }, false)}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* 枠内トリミング（折りたたみでスッキリ） */}
      <div className="border-t border-slate-200 pt-3">
        <button
          type="button"
          onClick={() => setShowCropControls(!showCropControls)}
          className="flex w-full items-center justify-between text-xs font-extrabold text-slate-700"
        >
          <span>写真の拡大・位置調整</span>
          {showCropControls ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </button>
        {showCropControls && (
          <div className="mt-3 space-y-2.5">
            <PropSlider
              label="拡大（ズーム）"
              value={Math.round(el.cropZoom * 100)}
              min={100}
              max={250}
              unit="%"
              onChange={(v) => onChange({ cropZoom: v / 100 }, false)}
            />
            <PropSlider
              label="左右のずらし"
              value={Math.round(el.cropX * 100)}
              min={-100}
              max={100}
              unit="%"
              onChange={(v) => onChange({ cropX: v / 100 }, false)}
            />
            <PropSlider
              label="上下のずらし"
              value={Math.round(el.cropY * 100)}
              min={-100}
              max={100}
              unit="%"
              onChange={(v) => onChange({ cropY: v / 100 }, false)}
            />
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------------- 募集要項／SS集会カードインスペクタ ---------------- */
const InfoCardInspector: React.FC<{
  el: InfoCardElement;
  onJumpGuildForm: () => void;
  onChange: (patch: Partial<InfoCardElement>, history?: boolean) => void;
}> = ({ el, onJumpGuildForm, onChange }) => {
  const mode = el.cardMode ?? 'guild';
  const [cardThemeTab, setCardThemeTab] = useState<'all' | 'classic' | 'theme'>('all');
  const [cardThemeSearch, setCardThemeSearch] = useState('');
  const designThemeIds = new Set(DESIGN_THEMES.map((t) => t.id));
  const themeQuery = cardThemeSearch.trim().toLowerCase();
  const visibleCardThemes = INFO_CARD_THEME_PRESETS.filter((p) => {
    const matchesTab =
      cardThemeTab === 'all'
        ? true
        : cardThemeTab === 'theme'
          ? designThemeIds.has(p.id)
          : !designThemeIds.has(p.id);
    if (!matchesTab) return false;
    if (!themeQuery) return true;
    return `${p.name} ${p.vibe} ${p.description}`.toLowerCase().includes(themeQuery);
  });
  return (
    <div className="space-y-4">
      <h3 className="text-sm font-extrabold text-slate-900">
        要項カードのデザイン（{INFO_CARD_THEME_PRESETS.length}種類・透過対応）
      </h3>

      <button
        onClick={onJumpGuildForm}
        className="w-full whitespace-nowrap rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-blue-700"
      >
        📋 表示内容（ギルド / SS集会）を編集 →
      </button>

      {/* カード内容モード切替 */}
      <div>
        <span className="mb-1 block text-xs font-bold text-slate-700">表示する情報の種別</span>
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-0.5">
          <button
            onClick={() => onChange({ cardMode: 'guild' }, true)}
            className={`rounded-md py-1.5 text-xs font-bold ${
              mode === 'guild' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            ギルド募集要項
          </button>
          <button
            onClick={() => onChange({ cardMode: 'ss-event' }, true)}
            className={`rounded-md py-1.5 text-xs font-bold ${
              mode === 'ss-event' ? 'bg-white text-pink-600 shadow-xs' : 'text-slate-600'
            }`}
          >
            SS集会・撮影会
          </button>
        </div>
      </div>

      {/* 14種のデザインプリセットギャラリー（分類切替＋スクロール枠でスッキリ表示） */}
      <div className="space-y-2">
        <p className="text-xs font-extrabold text-slate-800">
          ワンクリック デザイン切替（かわいい〜和風・テーマ別）
        </p>
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-0.5 text-[10px] font-bold">
          {(
            [
              { id: 'all', label: `すべて(${INFO_CARD_THEME_PRESETS.length})` },
              { id: 'classic', label: '定番・透過(9)' },
              { id: 'theme', label: `テーマ別(${DESIGN_THEMES.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setCardThemeTab(t.id)}
              className={`whitespace-nowrap rounded-md py-1 transition ${
                cardThemeTab === t.id ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={cardThemeSearch}
            onChange={(e) => setCardThemeSearch(e.target.value)}
            placeholder="デザイン名・雰囲気でさがす"
            aria-label="要項カードデザインを検索"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1 pl-7 pr-2 text-[11px] text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>
        <div className="max-h-[236px] overflow-y-auto pr-1">
          <div className="grid grid-cols-2 gap-1.5">
            {visibleCardThemes.map((preset) => {
              const active = el.theme === preset.id;
              return (
                <button
                  key={preset.id}
                  onClick={() => onChange(preset.patch, true)}
                  className={`flex flex-col rounded-xl border p-2 text-left transition ${
                    active
                      ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-500'
                      : 'border-slate-200 bg-white hover:border-blue-400 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border border-slate-300"
                      style={{
                        background: `linear-gradient(135deg, ${preset.swatchBg} 50%, ${preset.swatchAccent} 50%)`,
                      }}
                    />
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                      {preset.vibe}
                    </span>
                  </div>
                  <span className="mt-1 truncate text-[11px] font-extrabold text-slate-900">
                    {preset.name}
                  </span>
                  <span className="mt-0.5 line-clamp-1 text-[10px] text-slate-500">
                    {preset.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4色の自由カスタマイズ（デザイン選択のすぐ下に配置） */}
      <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/80 p-2.5">
        <p className="text-xs font-extrabold text-slate-800">
          色を自由にカスタマイズ（4色独立）
        </p>
        <div className="grid grid-cols-4 gap-1.5">
          <label className="text-center text-[10px] font-bold text-slate-600">
            背景色
            <input
              type="color"
              value={el.bgColor}
              onChange={(e) => onChange({ bgColor: e.target.value }, false)}
              className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-300"
            />
          </label>
          <label className="text-center text-[10px] font-bold text-slate-600">
            文字色
            <input
              type="color"
              value={el.textColor}
              onChange={(e) => onChange({ textColor: e.target.value }, false)}
              className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-300"
            />
          </label>
          <label className="text-center text-[10px] font-bold text-slate-600">
            飾り色
            <input
              type="color"
              value={el.accentColor}
              onChange={(e) => onChange({ accentColor: e.target.value }, false)}
              className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-300"
            />
          </label>
          <label className="text-center text-[10px] font-bold text-slate-600">
            枠線色
            <input
              type="color"
              value={el.borderColor}
              onChange={(e) => onChange({ borderColor: e.target.value }, false)}
              className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-300"
            />
          </label>
        </div>
      </div>

      <label className="block">
        <span className="mb-1 block text-xs font-bold text-slate-700">カード上部の見出し</span>
        <input
          type="text"
          value={el.title}
          onChange={(e) => onChange({ title: e.target.value }, false)}
          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-xs font-bold text-slate-700">フォント</span>
        <select
          value={el.fontFamily}
          onChange={(e) => onChange({ fontFamily: e.target.value }, true)}
          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold"
        >
          {FONT_OPTIONS.map((f) => (
            <option key={f.family} value={f.family}>
              {f.label}
            </option>
          ))}
        </select>
      </label>

      <PropSlider
        label="文字の大きさ"
        value={el.fontSize}
        min={18}
        max={42}
        unit="px"
        onChange={(v) => onChange({ fontSize: v }, false)}
      />

      <div className="space-y-1.5">
        <PropSlider
          label="箱の透け具合（背景の濃さ）"
          value={Math.round(el.bgOpacity * 100)}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onChange({ bgOpacity: v / 100 }, false)}
        />
        <div className="grid grid-cols-4 gap-1">
          {[
            { label: 'くっきり', val: 0.92 },
            { label: '半透明', val: 0.55 },
            { label: '透過', val: 0.32 },
            { label: '透明0%', val: 0 },
          ].map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => onChange({ bgOpacity: opt.val }, true)}
              className={`rounded border py-1 text-[10px] font-bold transition ${
                Math.abs(el.bgOpacity - opt.val) < 0.08
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2 border-t border-slate-200 pt-3">
        <label className="flex items-center justify-between text-xs font-bold text-slate-700">
          <span>{mode === 'ss-event' ? '注意事項だけを大きく表示' : '活動だけを大きく表示'}</span>
          <input
            type="checkbox"
            checked={el.tagsOnly ?? false}
            onChange={(e) => onChange({ tagsOnly: e.target.checked }, true)}
          />
        </label>
        {el.tagsOnly ? (
          <p className="text-xs text-slate-600">募集要項で選択した項目が並びます。</p>
        ) : (
          <>
            <label className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span>{mode === 'ss-event' ? '注意事項タグを表示' : '活動タグ（ギルドハント等）を表示'}</span>
              <input
                type="checkbox"
                checked={el.showActivities}
                onChange={(e) => onChange({ showActivities: e.target.checked }, true)}
              />
            </label>
            <label className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span>ひとことPR枠を表示</span>
              <input
                type="checkbox"
                checked={el.showMessage}
                onChange={(e) => onChange({ showMessage: e.target.checked }, true)}
              />
            </label>
          </>
        )}
      </div>
    </div>
  );
};

/* ---------------- バッジインスペクタ ---------------- */
const BadgeInspector: React.FC<{
  el: BadgeElement;
  onChange: (patch: Partial<BadgeElement>, history?: boolean) => void;
}> = ({ el, onChange }) => {
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback((cur) => (cur === msg ? null : cur)), 3000);
  };

  const handleSaveToMyBadges = async () => {
    const existing = await loadMyCustomBadges();
    const item = badgeElementToCustomItem(el);
    await saveMyCustomBadges([item, ...existing]);
    showFeedback(`「${item.name}」をマイバッジに保存しました！`);
  };

  const handleCopyShareCode = async () => {
    const item = badgeElementToCustomItem(el);
    const code = encodeBadgeShareCode([item]);
    setCopiedCode(code);
    try {
      await navigator.clipboard.writeText(code);
      showFeedback('共有コードをコピーしました！DiscordやXで送れます');
    } catch {
      showFeedback('共有コードを生成しました（下の欄からコピーできます）');
    }
  };

  const handleDownloadPng = () => {
    const dataUrl = renderBadgeToTransparentPngDataUrl(el);
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    const safeName = (el.text || 'badge').replace(/[\\/:*?"<>|\n]/g, '_').slice(0, 20);
    a.download = `badge_${safeName}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showFeedback('透過PNGスタンプとして保存しました！');
  };

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-extrabold text-slate-900">バッジ・スタンプの編集</h3>
      <label className="block">
        <span className="mb-1 block text-xs font-bold text-slate-700">表示する文字（改行もOK）</span>
        <textarea
          rows={2}
          value={el.text}
          onChange={(e) => onChange({ text: e.target.value }, false)}
          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-bold"
        />
      </label>
      <div>
        <span className="mb-1 block text-xs font-bold text-slate-700">図形の形（10種類）</span>
        <div className="grid grid-cols-3 gap-1.5">
          {BADGE_SHAPE_OPTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onChange({ shape: s.id as BadgeShape }, true)}
              className={`rounded-lg border py-1.5 text-[11px] font-bold ${
                el.shape === s.id
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="mb-1 block text-xs font-bold text-slate-700">フォント</label>
        <select
          value={el.fontFamily}
          onChange={(e) => onChange({ fontFamily: e.target.value }, true)}
          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold"
        >
          {FONT_OPTIONS.map((f) => (
            <option key={f.family} value={f.family}>
              {f.label}
            </option>
          ))}
        </select>
      </div>
      <PropSlider
        label="文字サイズ"
        value={el.fontSize}
        min={16}
        max={64}
        unit="px"
        onChange={(v) => onChange({ fontSize: v }, false)}
      />

      <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
        <label className="flex items-center justify-between text-xs font-bold text-slate-700">
          <span>背景を2色グラデーションにする</span>
          <input
            type="checkbox"
            checked={Boolean(el.bgColor2)}
            onChange={(e) =>
              onChange({ bgColor2: e.target.checked ? '#7c3aed' : undefined }, true)
            }
          />
        </label>
        <div className={`grid gap-2 ${el.bgColor2 ? 'grid-cols-4' : 'grid-cols-3'}`}>
          <label className="text-[11px] font-bold text-slate-600">
            {el.bgColor2 ? '背景1' : '背景色'}
            <input
              type="color"
              value={el.bgColor}
              onChange={(e) => onChange({ bgColor: e.target.value }, false)}
              className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-300"
            />
          </label>
          {el.bgColor2 && (
            <label className="text-[11px] font-bold text-slate-600">
              背景2
              <input
                type="color"
                value={el.bgColor2}
                onChange={(e) => onChange({ bgColor2: e.target.value }, false)}
                className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-300"
              />
            </label>
          )}
          <label className="text-[11px] font-bold text-slate-600">
            文字色
            <input
              type="color"
              value={el.textColor}
              onChange={(e) => onChange({ textColor: e.target.value }, false)}
              className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-300"
            />
          </label>
          <label className="text-[11px] font-bold text-slate-600">
            枠色
            <input
              type="color"
              value={el.borderColor}
              onChange={(e) => onChange({ borderColor: e.target.value }, false)}
              className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-300"
            />
          </label>
        </div>
        <PropSlider
          label="枠線の太さ"
          value={el.borderWidth}
          min={0}
          max={10}
          unit="px"
          onChange={(v) => onChange({ borderWidth: v }, false)}
        />
      </div>

      {/* マイバッジ保存＆共有アクション */}
      <div className="space-y-2 border-t border-slate-200 pt-3">
        <p className="text-xs font-extrabold text-slate-800">このバッジを保存・共有</p>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={handleSaveToMyBadges}
            className="rounded-lg border border-amber-300 bg-amber-50 px-2 py-2 text-[11px] font-extrabold text-amber-900 hover:bg-amber-100"
          >
            ⭐ マイバッジ保存
          </button>
          <button
            type="button"
            onClick={handleCopyShareCode}
            className="rounded-lg border border-blue-200 bg-blue-50 px-2 py-2 text-[11px] font-extrabold text-blue-700 hover:bg-blue-100"
          >
            🔗 共有コードコピー
          </button>
        </div>
        <button
          type="button"
          onClick={handleDownloadPng}
          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
        >
          🖼️ このバッジだけ透過PNGで保存
        </button>
        {feedback && (
          <p className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700">
            ✅ {feedback}
          </p>
        )}
        {copiedCode && (
          <input
            type="text"
            readOnly
            value={copiedCode}
            onFocus={(e) => e.currentTarget.select()}
            className="w-full rounded border border-blue-200 bg-white px-2 py-1 font-mono text-[10px] text-slate-700"
          />
        )}
      </div>
    </div>
  );
};

/* ---------------- 装飾図形インスペクタ ---------------- */
const ShapeInspector: React.FC<{
  el: ShapeElement;
  onChange: (patch: Partial<ShapeElement>, history?: boolean) => void;
}> = ({ el, onChange }) => (
  <div className="space-y-4">
    <h3 className="text-sm font-extrabold text-slate-900">装飾パーツの編集</h3>
    {el.shapeKind === 'gradient-fade' && (
      <div>
        <span className="mb-1 block text-xs font-bold text-slate-700">霧フェードの向き</span>
        <div className="grid grid-cols-4 gap-1">
          {(
            [
              { id: 'bottom', label: '下から' },
              { id: 'top', label: '上から' },
              { id: 'left', label: '左から' },
              { id: 'right', label: '右から' },
            ] as const
          ).map((d) => (
            <button
              key={d.id}
              onClick={() => onChange({ fadeDirection: d.id }, true)}
              className={`rounded-lg border py-1.5 text-xs font-bold ${
                (el.fadeDirection || 'bottom') === d.id
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>
    )}
    <div className="grid grid-cols-2 gap-2">
      <label className="text-xs font-bold text-slate-700">
        塗りつぶし色
        <input
          type="color"
          value={el.fillColor}
          onChange={(e) => onChange({ fillColor: e.target.value }, false)}
          className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-300"
        />
      </label>
      <label className="text-xs font-bold text-slate-700">
        線の色
        <input
          type="color"
          value={el.strokeColor}
          onChange={(e) => onChange({ strokeColor: e.target.value }, false)}
          className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-300"
        />
      </label>
    </div>
    <PropSlider
      label="塗りの濃さ"
      value={Math.round(el.fillOpacity * 100)}
      min={0}
      max={100}
      unit="%"
      onChange={(v) => onChange({ fillOpacity: v / 100 }, false)}
    />
    <PropSlider
      label="線の太さ"
      value={el.strokeWidth}
      min={0}
      max={16}
      unit="px"
      onChange={(v) => onChange({ strokeWidth: v }, false)}
    />
    <PropSlider
      label="全体の濃さ"
      value={Math.round(el.opacity * 100)}
      min={10}
      max={100}
      unit="%"
      onChange={(v) => onChange({ opacity: v / 100 }, false)}
    />
  </div>
);

const PropSlider: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  unit?: string;
  onChange: (v: number) => void;
}> = ({ label, value, min, max, unit = '', onChange }) => (
  <div>
    <div className="mb-1 flex items-center justify-between text-xs font-bold text-slate-700">
      <span>{label}</span>
      <span className="tabular-nums text-slate-500">
        {value}
        {unit}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full"
    />
  </div>
);
