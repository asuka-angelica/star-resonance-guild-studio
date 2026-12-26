import React, { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ChevronDown,
  ChevronRight,
  ImagePlus,
  Sparkles,
} from 'lucide-react';
import { useEditorStore } from '../store/useEditorStore';
import {
  BadgeElement,
  BadgeShape,
  ImageElement,
  ImageFrameStyle,
  InfoCardElement,
  PhotoFilterPreset,
  ShapeElement,
  TextElement,
  TextTextureType,
} from '../types/editor';
import { INFO_CARD_THEME_PRESETS } from '../constants/infoCardThemes';
import {
  FONT_CATEGORY_LABELS,
  FONT_OPTIONS,
  FontCategory,
} from '../constants/fonts';
import { TEXT_STYLE_PRESETS } from '../constants/textPresets';
import { optimizeUploadedImageFile } from '../storage/projectDb';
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
                ・画面上の<strong>文字やスクショをクリック</strong>すると、ここにフォントや色の設定が表示されます。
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
              📋 ギルド名・ID・募集要項をまとめて入力 →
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
  const fonts = FONT_OPTIONS.filter((f) => fontCategory === 'all' || f.category === fontCategory);

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-extrabold text-slate-900">文字のデザイン編集</h3>

      {/* テキスト入力 */}
      <label className="block">
        <span className="mb-1 block text-xs font-bold text-slate-700">表示する文章</span>
        <textarea
          rows={3}
          value={el.text}
          onChange={(e) => onChange({ text: e.target.value }, false)}
          className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-medium text-slate-900 focus:border-blue-500 focus:outline-none"
        />
      </label>

      {/* 文字色（単色／グラデーション）を上部に配置してすぐ変更できるように */}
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
          </div>
        </div>

        {el.fillMode === 'solid' ? (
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
      </div>

      {/* 文字内部の質感テクスチャ＆立体3Dベベル（独自描画・権利フリー） */}
      <div className="space-y-2 rounded-xl border border-indigo-100 bg-indigo-50/50 p-2.5">
        <span className="block text-xs font-extrabold text-indigo-900">
          文字の質感テクスチャ＆立体3D
        </span>
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { id: 'none', label: '標準' },
              { id: 'frost-snow', label: '❄ 積雪＆氷結' },
              { id: 'gold-foil', label: '✨ 金箔ラメ' },
              { id: 'galaxy', label: '🌌 星空内蔵' },
              { id: 'hologram', label: '🌈 プリズム' },
              { id: 'metallic-bevel', label: '💎 立体ツヤ' },
            ] as { id: TextTextureType; label: string }[]
          ).map((tx) => (
            <button
              key={tx.id}
              onClick={() => onChange({ textTexture: tx.id }, true)}
              className={`whitespace-nowrap rounded-lg border px-1.5 py-1.5 text-[10.5px] font-bold transition ${
                (el.textTexture ?? 'none') === tx.id
                  ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {tx.label}
            </button>
          ))}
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

      {/* ワンクリック文字デザイン */}
      <div>
        <div className="mb-1.5 flex items-center gap-1 text-xs font-extrabold text-slate-800">
          <Sparkles className="h-3.5 w-3.5 text-blue-600" />
          ワンクリック文字加工
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {TEXT_STYLE_PRESETS.map((preset) => (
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

      {/* デザインフォント選択（実物プレビュー付き） */}
      <div className="space-y-2 border-t border-slate-200 pt-3">
        <label className="block text-xs font-extrabold text-slate-800">
          フォント（16種類のデザイン書体）
        </label>
        <div className="flex flex-wrap gap-1">
          <button
            onClick={() => setFontCategory('all')}
            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
              fontCategory === 'all' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            すべて
          </button>
          {(Object.keys(FONT_CATEGORY_LABELS) as FontCategory[]).map((cat) => (
            <button
              key={cat}
              onClick={() => setFontCategory(cat)}
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                fontCategory === cat ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {FONT_CATEGORY_LABELS[cat].split('・')[0]}
            </button>
          ))}
        </div>

        <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-1.5">
          {fonts.map((f) => {
            const active = el.fontFamily === f.family;
            return (
              <button
                key={f.family}
                onClick={() => onChange({ fontFamily: f.family, fontWeight: f.defaultWeight }, true)}
                className={`flex w-full flex-col rounded-lg px-2.5 py-2 text-left transition ${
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
          })}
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

      {/* 細かい調整（折りたたみ） */}
      <div className="border-t border-slate-200 pt-3">
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="flex w-full items-center justify-between text-xs font-extrabold text-slate-700"
        >
          <span>詳しい調整（字間・行間・傾き）</span>
          {showAdvanced ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </button>
        {showAdvanced && (
          <div className="mt-3 space-y-2.5">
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
}> = ({ el, onPickImage, onChange }) => (
  <div className="space-y-4">
    <h3 className="text-sm font-extrabold text-slate-900">スクショの編集</h3>

    <button
      onClick={onPickImage}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-3 text-sm font-extrabold text-white shadow-xs hover:bg-blue-700"
    >
      <ImagePlus className="h-4 w-4" />
      {el.assetId ? '別のスクショに差し替える' : 'スクショを選ぶ'}
    </button>

    <div className="space-y-2 border-t border-slate-200 pt-3">
      <p className="text-xs font-extrabold text-slate-800">写真のフレーム（枠）</p>
      <div className="grid grid-cols-2 gap-1.5">
        {(
          [
            { id: 'none', label: '枠なし' },
            { id: 'rounded', label: '角丸フレーム' },
            { id: 'rpg', label: 'RPG風枠' },
            { id: 'polaroid', label: 'ポラロイド風' },
            { id: 'diagonal', label: '斜めカット' },
          ] as { id: ImageFrameStyle; label: string }[]
        ).map((f) => (
          <button
            key={f.id}
            onClick={() => onChange({ frameStyle: f.id }, true)}
            className={`rounded-lg border px-2 py-2 text-xs font-bold ${
              el.frameStyle === f.id
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {el.frameStyle === 'polaroid' && (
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

    {/* ワンクリック写真フィルター */}
    <div className="space-y-2 border-t border-slate-200 pt-3">
      <p className="text-xs font-extrabold text-slate-800">ワンクリック写真フィルター（ポスター仕上げ）</p>
      <div className="grid grid-cols-3 gap-1.5">
        {(
          [
            { id: 'none', label: 'オリジナル' },
            { id: 'dreamy-glow', label: '✨ 発光グロー' },
            { id: 'anime-poster', label: '🎬 ポスター' },
            { id: 'cinematic', label: 'シネマ' },
            { id: 'pastel', label: 'ふんわり' },
            { id: 'starlight', label: '星空クール' },
            { id: 'warm', label: 'あったか' },
            { id: 'vivid', label: '鮮やか' },
            { id: 'mono', label: 'モノクロ' },
          ] as { id: PhotoFilterPreset; label: string }[]
        ).map((pf) => (
          <button
            key={pf.id}
            onClick={() => onChange({ photoFilter: pf.id }, true)}
            className={`rounded-lg border px-1.5 py-1.5 text-[11px] font-bold transition ${
              (el.photoFilter ?? 'none') === pf.id
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {pf.label}
          </button>
        ))}
      </div>
    </div>

    {/* 枠内トリミング */}
    <div className="space-y-2.5 border-t border-slate-200 pt-3">
      <p className="text-xs font-extrabold text-slate-800">写真の拡大・位置調整</p>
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

    {/* かんたん補正 */}
    <div className="space-y-2.5 border-t border-slate-200 pt-3">
      <p className="text-xs font-extrabold text-slate-800">明るさ・演出</p>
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
  </div>
);

/* ---------------- 募集要項／SS集会カードインスペクタ ---------------- */
const InfoCardInspector: React.FC<{
  el: InfoCardElement;
  onJumpGuildForm: () => void;
  onChange: (patch: Partial<InfoCardElement>, history?: boolean) => void;
}> = ({ el, onJumpGuildForm, onChange }) => {
  const mode = el.cardMode ?? 'guild';
  return (
    <div className="space-y-4">
      <h3 className="text-sm font-extrabold text-slate-900">要項カードのデザイン（9種類・透過対応）</h3>

      <button
        onClick={onJumpGuildForm}
        className="w-full rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-blue-700"
      >
        📋 表示する内容（ギルド / SS集会）を編集 →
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

      {/* 8種のデザインプリセットギャラリー */}
      <div>
        <p className="mb-1.5 text-xs font-extrabold text-slate-800">
          ワンクリック デザイン切替（かわいい〜和風・雑誌風まで）
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {INFO_CARD_THEME_PRESETS.map((preset) => {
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
      </div>
    </div>
  );
};

/* ---------------- バッジインスペクタ ---------------- */
const BadgeInspector: React.FC<{
  el: BadgeElement;
  onChange: (patch: Partial<BadgeElement>, history?: boolean) => void;
}> = ({ el, onChange }) => (
  <div className="space-y-4">
    <h3 className="text-sm font-extrabold text-slate-900">バッジ・スタンプの編集</h3>
    <label className="block">
      <span className="mb-1 block text-xs font-bold text-slate-700">表示する文字</span>
      <input
        type="text"
        value={el.text}
        onChange={(e) => onChange({ text: e.target.value }, false)}
        className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm font-bold"
      />
    </label>
    <div>
      <span className="mb-1 block text-xs font-bold text-slate-700">形</span>
      <div className="grid grid-cols-2 gap-1.5">
        {(
          [
            { id: 'pill', label: '丸カプセル' },
            { id: 'ribbon', label: 'リボン' },
            { id: 'tag', label: 'タグ型' },
            { id: 'diamond', label: 'ダイヤ型' },
          ] as { id: BadgeShape; label: string }[]
        ).map((s) => (
          <button
            key={s.id}
            onClick={() => onChange({ shape: s.id }, true)}
            className={`rounded-lg border py-1.5 text-xs font-bold ${
              el.shape === s.id
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-white text-slate-700'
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
    <div className="grid grid-cols-3 gap-2">
      <label className="text-[11px] font-bold text-slate-600">
        背景色
        <input
          type="color"
          value={el.bgColor}
          onChange={(e) => onChange({ bgColor: e.target.value }, false)}
          className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-300"
        />
      </label>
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
  </div>
);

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
