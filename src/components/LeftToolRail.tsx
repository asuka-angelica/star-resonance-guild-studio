import { coverStamps } from '../constants/coinInvitation';
import { DESIGN_THEMES, createThemeOrnament } from '../constants/designThemes';
import React, { useRef, useState } from 'react';
import {
  Award,
  ChevronDown,
  ChevronsDown,
  ChevronsUp,
  ChevronUp,
  ClipboardList,
  Eye,
  EyeOff,
  ImagePlus,
  Layers,
  Lock,
  Palette,
  Search,
  Trash2,
  Type,
  Unlock,
  Upload,
} from 'lucide-react';
import { useEditorStore } from '../store/useEditorStore';
import { optimizeUploadedImageFile, readUploadedImageWithMeta } from '../storage/projectDb';
import { createBaseText } from '../constants/templates';
import { TEXT_STYLE_PRESETS, TextPresetCategory } from '../constants/textPresets';
import { BADGE_PRESETS } from '../constants/badges';
import { GuildInfoForm } from './GuildInfoForm';
import { BadgeStudioSection } from './BadgeStudioSection';
import {
  DEFAULT_NEW_YEAR_INFO,
  EffectOverlayType,
  OverlayType,
  ShapeKind,
  WatermarkStyle,
} from '../types/editor';

export type LeftTabId = 'photo' | 'text' | 'guild' | 'badge' | 'bg' | 'layers';

interface LeftToolRailProps {
  activeTab: LeftTabId;
  onChangeTab: (tab: LeftTabId) => void;
  layout?: 'vertical' | 'horizontal';
}

const BG_PALETTES = [
  { name: 'スタレゾ星空', from: '#091128', to: '#1b3b6f', angle: 135 },
  { name: 'ディープサイバー', from: '#0f172a', to: '#3b0764', angle: 145 },
  { name: 'サンセット情熱', from: '#1e1b4b', to: '#be185d', angle: 130 },
  { name: 'ふんわりパステル', from: '#fff7ed', to: '#e0f2fe', angle: 125 },
  { name: 'さわやか青空', from: '#0284c7', to: '#38bdf8', angle: 160 },
  { name: 'ダークモノトーン', from: '#090d16', to: '#1e293b', angle: 180 },
];

export const LeftToolRail: React.FC<LeftToolRailProps> = ({
  activeTab,
  onChangeTab,
  layout = 'vertical',
}) => {
  const {
    project,
    assets,
    selectedId,
    selectElement,
    addElement,
    updateElement,
    deleteElement,
    moveLayer,
    toggleLock,
    toggleVisible,
    updateBackground,
    updateNewYearInfo,
    setCanvasSize,
    registerAsset,
  } = useEditorStore();

  const photoInputRef = useRef<HTMLInputElement>(null);
  const stickerImageInputRef = useRef<HTMLInputElement>(null);
  const bgPhotoInputRef = useRef<HTMLInputElement>(null);
  const [uploadMode, setUploadMode] = useState<'frame' | 'full'>('frame');
  const [textPresetTab, setTextPresetTab] = useState<'featured' | TextPresetCategory | 'all'>(
    'featured'
  );
  const [badgeFilter, setBadgeFilter] = useState<
    'all' | 'custom' | 'new-year' | 'guild' | 'decor'
  >('all');
  const [ornamentSearch, setOrnamentSearch] = useState('');

  if (!project) return null;

  const tabs: { id: LeftTabId; label: string; icon: React.ReactNode }[] = [
    { id: 'photo', label: 'スクショ', icon: <ImagePlus className="h-5 w-5" /> },
    { id: 'text', label: '文字', icon: <Type className="h-5 w-5" /> },
    {
      id: 'guild',
      label: project.purpose === 'new-year' ? '年賀状' : '募集要項',
      icon: <ClipboardList className="h-5 w-5" />,
    },
    { id: 'badge', label: 'バッジ', icon: <Award className="h-5 w-5" /> },
    { id: 'bg', label: '背景', icon: <Palette className="h-5 w-5" /> },
    { id: 'layers', label: '重なり順', icon: <Layers className="h-5 w-5" /> },
  ];

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const optimized = await optimizeUploadedImageFile(file);
    const assetId = await registerAsset(optimized);

    if (uploadMode === 'full') {
      updateBackground({ type: 'image', imageAssetId: assetId }, true);
      return;
    }

    // 空の画像枠があればそこへ差し込み
    const emptySlot = project.elements.find((el) => el.type === 'image' && !el.assetId);
    if (emptySlot) {
      updateElement(emptySlot.id, { assetId }, true);
      selectElement(emptySlot.id);
      return;
    }

    const w = Math.round(project.width * 0.46);
    const h = Math.round(w * 0.62);
    addElement({
      id: `img_${Math.random().toString(36).slice(2, 9)}`,
      type: 'image',
      label: '追加スクショ',
      x: Math.round((project.width - w) / 2),
      y: Math.round((project.height - h) / 2),
      width: w,
      height: h,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      assetId,
      frameStyle: 'rounded',
      borderRadius: 16,
      borderColor: '#ffffff',
      borderWidth: 4,
      shadowEnabled: true,
      cropX: 0,
      cropY: 0,
      cropZoom: 1,
      brightness: 100,
      contrast: 100,
      blur: 0,
    });
  };

  const handleStickerImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const meta = await readUploadedImageWithMeta(file, 2560);
    const assetId = await registerAsset(meta.dataUrl);
    const maxW = Math.round(project.width * 0.45);
    const maxH = Math.round(project.height * 0.45);
    const fitScale = Math.min(1, maxW / meta.width, maxH / meta.height);
    const w = Math.max(64, Math.round(meta.width * fitScale));
    const h = Math.max(64, Math.round(meta.height * fitScale));
    const labelBase = file.name.replace(/\.[^.]+$/, '').slice(0, 18) || '自前画像';
    addElement({
      id: `img_${Math.random().toString(36).slice(2, 9)}`,
      type: 'image',
      label: `貼付:${labelBase}`,
      x: Math.round((project.width - w) / 2),
      y: Math.round((project.height - h) / 2),
      width: w,
      height: h,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      assetId,
      frameStyle: 'none',
      borderRadius: 0,
      borderColor: '#ffffff',
      borderWidth: 0,
      shadowEnabled: false,
      cropX: 0,
      cropY: 0,
      cropZoom: 1,
      brightness: 100,
      contrast: 100,
      blur: 0,
    });
  };

  const handleFitCanvasToImage = () => {
    const selectedImg = project.elements.find(
      (el) => el.id === selectedId && el.type === 'image' && el.assetId
    );
    const firstImg =
      selectedImg ?? project.elements.find((el) => el.type === 'image' && el.assetId);
    const targetAssetId =
      (firstImg && firstImg.type === 'image' ? firstImg.assetId : undefined) ??
      (project.background.type === 'image' ? project.background.imageAssetId : undefined);
    if (!targetAssetId || !assets[targetAssetId]) return;

    const img = new Image();
    img.onload = () => {
      const nw = img.naturalWidth || img.width;
      const nh = img.naturalHeight || img.height;
      if (nw > 0 && nh > 0) {
        setCanvasSize(nw, nh, 'original', firstImg ? firstImg.id : undefined);
      }
    };
    img.src = assets[targetAssetId];
  };

  const handleBgPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const optimized = await optimizeUploadedImageFile(file);
    const assetId = await registerAsset(optimized);
    updateBackground(
      {
        type: 'image',
        imageAssetId: assetId,
        overlayType:
          project.background.overlayType === 'none'
            ? 'gradient-bottom'
            : project.background.overlayType,
        overlayOpacity:
          project.background.overlayOpacity === 0 ? 0.5 : project.background.overlayOpacity,
      },
      true
    );
  };

  const addQuickText = (kind: 'heading' | 'vertical' | 'body' | 'banner') => {
    const cx = Math.round(project.width / 2);
    const cy = Math.round(project.height / 2);
    if (kind === 'heading') {
      addElement(
        createBaseText({
          label: '大見出し',
          text: 'ギルドメンバー募集中！',
          x: Math.max(40, cx - 440),
          y: Math.max(40, cy - 80),
          width: 880,
          height: 140,
          fontFamily: 'Dela Gothic One',
          fontSize: 72,
          fontWeight: 400,
          fillMode: 'gradient',
          gradientFrom: '#ffffff',
          gradientTo: '#7dd3fc',
          innerStrokeEnabled: true,
          innerStrokeColor: '#0f172a',
          innerStrokeWidth: 10,
        })
      );
    } else if (kind === 'vertical') {
      addElement(
        createBaseText({
          label: '縦書きキャッチ',
          text: '星と共鳴する仲間へ。',
          x: Math.max(40, project.width - 200),
          y: 120,
          width: 110,
          height: 520,
          writingMode: 'vertical',
          fontFamily: 'Shippori Mincho',
          fontSize: 44,
          fontWeight: 700,
          color: '#ffffff',
          innerStrokeEnabled: true,
          innerStrokeColor: '#0f172a',
          innerStrokeWidth: 5,
          letterSpacing: 8,
        })
      );
    } else if (kind === 'banner') {
      addElement(
        createBaseText({
          label: '帯付き見出し',
          text: '初心者さん・体験入団も大歓迎！',
          x: Math.max(40, cx - 360),
          y: Math.max(40, cy - 45),
          width: 720,
          height: 90,
          fontFamily: 'M PLUS Rounded 1c',
          fontSize: 38,
          fontWeight: 700,
          color: '#ffffff',
          innerStrokeEnabled: false,
          plateEnabled: true,
          plateColor: '#0f172a',
          plateOpacity: 0.84,
          plateBorderColor: '#38bdf8',
          plateBorderWidth: 3,
          plateRadius: 16,
        })
      );
    } else {
      addElement(
        createBaseText({
          label: '本文テキスト',
          text: 'ここに自由なメッセージを入力できます',
          x: Math.max(40, cx - 340),
          y: Math.max(40, cy - 45),
          width: 680,
          height: 90,
          fontFamily: 'Zen Kaku Gothic New',
          fontSize: 34,
          fontWeight: 700,
          innerStrokeEnabled: true,
          innerStrokeColor: '#0f172a',
          innerStrokeWidth: 4,
        })
      );
    }
  };

  const assetEntries = Object.entries(assets);

  const isHorizontal = layout === 'horizontal';

  return (
    <aside
      className={`flex h-full shrink-0 bg-white ${
        isHorizontal ? 'w-full flex-col' : 'border-r border-slate-200'
      }`}
    >
      {/* アイコン＋日本語ラベルのタブバー（PCは縦レール、スマホドロワーは横スクロールバーで幅を広く確保） */}
      <nav
        role="tablist"
        aria-label="編集ツール切替"
        className={
          isHorizontal
            ? 'flex shrink-0 items-center gap-1 overflow-x-auto border-b border-slate-200 bg-slate-50 px-2 py-1.5'
            : 'flex w-[72px] shrink-0 flex-col items-center gap-1 border-r border-slate-200 bg-slate-50 py-2'
        }
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChangeTab(tab.id)}
              className={`flex shrink-0 items-center gap-1 rounded-xl font-bold transition ${
                isHorizontal ? 'px-2.5 py-1.5 text-xs' : 'w-[60px] flex-col px-1 py-2.5 text-[11px]'
              } ${
                isActive
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
              }`}
            >
              {tab.icon}
              <span className="whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* タブ詳細パネル */}
      <div className={isHorizontal ? 'min-h-0 flex-1 overflow-y-auto p-3.5' : 'w-[270px] overflow-y-auto p-3.5 lg:w-[290px]'}>
        {activeTab === 'photo' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">スクショを追加する</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                PCやスマホからスクショを選べます。キャンバスに直接ドラッグ＆ドロップしても追加できます。
              </p>
            </div>

            <div className="space-y-2">
              <button
                onClick={() => {
                  setUploadMode('frame');
                  photoInputRef.current?.click();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-3 text-sm font-extrabold text-white shadow-xs hover:bg-blue-700"
              >
                <Upload className="h-4 w-4" />
                写真枠としてスクショを追加
              </button>

              <button
                onClick={() => {
                  setUploadMode('full');
                  photoInputRef.current?.click();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <ImagePlus className="h-4 w-4 text-blue-600" />
                背景全面にスクショを敷く
              </button>

              <button
                type="button"
                onClick={() => stickerImageInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-indigo-200 bg-indigo-50/70 px-3 py-2.5 text-xs font-extrabold text-indigo-700 transition hover:border-indigo-400 hover:bg-indigo-100/70"
              >
                <span>🧩 自前画像・透過PNGをそのまま貼る</span>
              </button>
              <p className="text-[10.5px] leading-snug text-slate-500">
                💡 自作ロゴ・切り抜きキャラ・透過PNGスタンプは枠なし＆背景透過のまま貼れます。PCなら <strong>Ctrl+V</strong> でそのまま貼り付けもOK！
              </p>

              {(project.elements.some((el) => el.type === 'image' && el.assetId) ||
                (project.background.type === 'image' && project.background.imageAssetId)) && (
                <button
                  type="button"
                  onClick={handleFitCanvasToImage}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-extrabold text-sky-800 hover:bg-sky-100"
                >
                  📐 元のスクショサイズにキャンバスを合わせる
                </button>
              )}
            </div>

            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
            <input
              ref={stickerImageInputRef}
              type="file"
              accept="image/*"
              aria-label="自前画像・透過PNGをそのまま貼る"
              onChange={handleStickerImageUpload}
              className="hidden"
            />

            {/* プロジェクト内のスクショ枠ショートカット */}
            {project.elements.some((e) => e.type === 'image') && (
              <div className="space-y-2 border-t border-slate-200 pt-3">
                <p className="text-xs font-extrabold text-slate-700">配置中のスクショ枠</p>
                {project.elements
                  .filter((e) => e.type === 'image')
                  .map((slot) => (
                    <button
                      key={slot.id}
                      onClick={() => selectElement(slot.id)}
                      className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs font-bold transition ${
                        selectedId === slot.id
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate">{slot.label}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] ${
                          slot.assetId
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {slot.assetId ? '設定済' : '未設定'}
                      </span>
                    </button>
                  ))}
              </div>
            )}

            {/* アップロード済み画像ライブラリ */}
            {assetEntries.length > 0 && (
              <div className="space-y-2 border-t border-slate-200 pt-3">
                <p className="text-xs font-extrabold text-slate-700">
                  読み込み済みスクショ（クリックで追加）
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {assetEntries.map(([assetId, url]) => (
                    <button
                      key={assetId}
                      onClick={() => {
                        const sel = project.elements.find((e) => e.id === selectedId);
                        if (sel && sel.type === 'image') {
                          updateElement(sel.id, { assetId }, true);
                        } else {
                          const w = Math.round(project.width * 0.42);
                          const h = Math.round(w * 0.6);
                          addElement({
                            id: `img_${Math.random().toString(36).slice(2, 9)}`,
                            type: 'image',
                            label: 'スクショ',
                            x: Math.round((project.width - w) / 2),
                            y: Math.round((project.height - h) / 2),
                            width: w,
                            height: h,
                            rotation: 0,
                            opacity: 1,
                            visible: true,
                            locked: false,
                            assetId,
                            frameStyle: 'rounded',
                            borderRadius: 14,
                            borderColor: '#ffffff',
                            borderWidth: 4,
                            shadowEnabled: true,
                            cropX: 0,
                            cropY: 0,
                            cropZoom: 1,
                            brightness: 100,
                            contrast: 100,
                            blur: 0,
                          });
                        }
                      }}
                      className="overflow-hidden rounded-lg border border-slate-200 bg-slate-900 hover:ring-2 hover:ring-blue-500"
                    >
                      <img src={url} alt="読み込み済み" className="aspect-video w-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'text' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">文字を追加する</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                追加したあと、右側のパネルで39種類のデザイン書体や質感・フチ・光を自由に変えられます。
              </p>
            </div>

            <div className="grid gap-2">
              <button
                onClick={() => addQuickText('heading')}
                className="rounded-xl border-2 border-slate-200 bg-white px-3 py-3 text-left transition hover:border-blue-500 hover:bg-blue-50/40"
              >
                <div className="text-base font-black text-slate-900">＋ 大見出しを追加</div>
                <div className="text-[11px] text-slate-500">ギルド名や「メンバー募集！」に</div>
              </button>

              <button
                onClick={() => addQuickText('vertical')}
                className="rounded-xl border-2 border-slate-200 bg-white px-3 py-2.5 text-left transition hover:border-blue-500 hover:bg-blue-50/40"
              >
                <div className="text-sm font-extrabold text-slate-900">＋ 縦書きキャッチを追加</div>
                <div className="text-[11px] text-slate-500">映画ポスター風のおしゃれな縦文字</div>
              </button>

              <button
                onClick={() => addQuickText('banner')}
                className="rounded-xl border-2 border-slate-200 bg-white px-3 py-2.5 text-left transition hover:border-blue-500 hover:bg-blue-50/40"
              >
                <div className="text-sm font-extrabold text-slate-900">＋ 帯付き見出しを追加</div>
                <div className="text-[11px] text-slate-500">写真の上でもクッキリ読める背景帯付き</div>
              </button>

              <button
                onClick={() => addQuickText('body')}
                className="rounded-xl border-2 border-slate-200 bg-white px-3 py-2.5 text-left transition hover:border-blue-500 hover:bg-blue-50/40"
              >
                <div className="text-sm font-bold text-slate-900">＋ 自由テキストを追加</div>
                <div className="text-[11px] text-slate-500">ひとこと・連絡先・説明文に</div>
              </button>
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-3">
              <div className="flex items-center justify-between gap-1">
                <p className="text-xs font-extrabold text-slate-700">
                  デザイン済みスタイルから追加
                </p>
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
                      onClick={() => setTextPresetTab(t.id)}
                      className={`rounded px-1.5 py-0.5 ${
                        textPresetTab === t.id
                          ? 'bg-white text-blue-700 shadow-2xs'
                          : 'text-slate-600'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {TEXT_STYLE_PRESETS.filter((p) => {
                  if (textPresetTab === 'all') return true;
                  if (textPresetTab === 'featured') return Boolean(p.featured);
                  return p.category === textPresetTab;
                }).map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => {
                      addElement(
                        createBaseText({
                          label: preset.name,
                          text: preset.name,
                          x: Math.round(project.width / 2 - 300),
                          y: Math.round(project.height / 2 - 55),
                          width: 600,
                          height: 110,
                          fontSize: 56,
                          ...preset.patch,
                        })
                      );
                    }}
                    style={{ backgroundColor: preset.previewBg }}
                    className="rounded-lg border border-slate-300 px-2 py-2.5 text-center text-xs font-extrabold text-white shadow-xs transition hover:scale-[1.02]"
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
          </div>
        )}

        {activeTab === 'guild' &&
          (project.purpose === 'new-year' ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-red-200 bg-gradient-to-br from-red-50 to-amber-50 p-3">
                <h3 className="text-sm font-extrabold text-red-900">🎍 年賀状あいさつ一括編集</h3>
                <p className="mt-0.5 text-[11px] text-slate-600">
                  ここを書き換えるだけで、画像内の賀詞・あいさつ文・落款スタンプがまとめて更新されます。
                </p>
              </div>

              <div className="space-y-2.5">
                <div>
                  <span className="mb-1 block text-xs font-extrabold text-slate-700">
                    賀詞（縦書きタイトル）
                  </span>
                  <div className="mb-1.5 flex flex-wrap gap-1">
                    {['謹賀新年', '賀正', '迎春', 'あけおめ', '新春万福'].map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => updateNewYearInfo({ greeting: g })}
                        className={`rounded-md border px-2 py-1 text-[11px] font-bold transition ${
                          (project.newYearInfo ?? DEFAULT_NEW_YEAR_INFO).greeting === g
                            ? 'border-red-600 bg-red-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-red-50'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={(project.newYearInfo ?? DEFAULT_NEW_YEAR_INFO).greeting}
                    onChange={(e) => updateNewYearInfo({ greeting: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-bold text-slate-900 focus:border-red-500 focus:outline-none"
                  />
                </div>

                <label className="block">
                  <span className="mb-1 block text-xs font-extrabold text-slate-700">西暦</span>
                  <input
                    type="text"
                    value={(project.newYearInfo ?? DEFAULT_NEW_YEAR_INFO).year}
                    onChange={(e) => updateNewYearInfo({ year: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-bold text-slate-900 focus:border-red-500 focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs font-extrabold text-slate-700">
                    新年のあいさつ文
                  </span>
                  <textarea
                    rows={3}
                    value={(project.newYearInfo ?? DEFAULT_NEW_YEAR_INFO).message}
                    onChange={(e) => updateNewYearInfo({ message: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium leading-relaxed text-slate-900 focus:border-red-500 focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs font-extrabold text-slate-700">
                    差出人（キャラ名・ギルド名）
                  </span>
                  <input
                    type="text"
                    value={(project.newYearInfo ?? DEFAULT_NEW_YEAR_INFO).sender}
                    onChange={(e) => updateNewYearInfo({ sender: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-bold text-slate-900 focus:border-red-500 focus:outline-none"
                  />
                </label>

                <div>
                  <span className="mb-1 block text-xs font-extrabold text-slate-700">
                    赤い落款スタンプの文字
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {['賀正', '迎春', '寿', '福', '初春'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => updateNewYearInfo({ stamp: st })}
                        className={`rounded-md border px-2.5 py-1 text-xs font-extrabold transition ${
                          (project.newYearInfo ?? DEFAULT_NEW_YEAR_INFO).stamp === st
                            ? 'border-red-700 bg-red-700 text-white'
                            : 'border-red-200 bg-red-50 text-red-800 hover:bg-red-100'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setBadgeFilter('new-year');
                    onChangeTab('badge');
                  }}
                  className="w-full rounded-xl border border-red-300 bg-gradient-to-r from-red-50 to-amber-50 px-3 py-2.5 text-xs font-extrabold text-red-900 shadow-2xs transition hover:border-red-500 hover:from-red-100 hover:to-amber-100"
                >
                  🎍 水引・うめ・門松・鏡餅などの飾りパーツを追加 →
                </button>
              </div>
            </div>
          ) : (
            <GuildInfoForm />
          ))}

        {activeTab === 'badge' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">スタンプ・装飾パーツを追加</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                タップするだけで追加。色や大きさは右パネルやドラッグで自由に変更できます。
              </p>
            </div>

            {/* カテゴリ絞り込みタブ（増えてもスッキリ探せる） */}
            <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1 text-[10.5px] font-bold">
              {(
                [
                  { id: 'all', label: 'すべて' },
                  { id: 'custom', label: '✨自作・共有' },
                  { id: 'new-year', label: '🎍年末年始' },
                  { id: 'guild', label: '募集・SS' },
                  { id: 'decor', label: '枠・便利' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setBadgeFilter(tab.id)}
                  className={`flex-1 whitespace-nowrap rounded-lg px-2 py-1 transition ${
                    badgeFilter === tab.id
                      ? 'bg-white text-blue-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {badgeFilter === 'all' && (
              <button
                type="button"
                onClick={() => setBadgeFilter('custom')}
                className="w-full rounded-xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-sky-50 px-3 py-2 text-xs font-extrabold text-indigo-800 shadow-2xs transition hover:border-indigo-400 hover:from-indigo-100 hover:to-sky-100"
              >
                ✨ オリジナルバッジを作る・共有する（図形9種＋文字） →
              </button>
            )}

            {badgeFilter === 'custom' && <BadgeStudioSection />}

            {/* 年末年始・年賀状イラスト装飾パーツ（年賀状モード時または年末年始タブで最上部に表示） */}
            {(badgeFilter === 'new-year' ||
              (badgeFilter === 'all' && project.purpose === 'new-year')) && (
              <div className="space-y-3 rounded-xl border border-red-200/80 bg-gradient-to-br from-red-50/70 to-amber-50/70 p-2.5">
                <p className="text-xs font-extrabold text-red-900">
                  🎍 年末年始・年賀状の和風パーツ（10種）
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { kind: 'mizuhiki-knot', label: '🎀 水引あわじ結び', w: 540, h: 120, fill: '#dc2626', stroke: '#f59e0b' },
                      { kind: 'ume-blossom', label: '🌺 紅白うめ花', w: 240, h: 240, fill: '#e11d48', stroke: '#f59e0b' },
                      { kind: 'gold-cloud', label: '☁ 金の和雲・瑞雲', w: 380, h: 130, fill: '#fbbf24', stroke: '#d97706' },
                      { kind: 'hinode', label: '🌅 初日の出サンバースト', w: 420, h: 240, fill: '#dc2626', stroke: '#fbbf24' },
                      { kind: 'kadomatsu', label: '🎍 門松', w: 220, h: 280, fill: '#dc2626', stroke: '#f59e0b' },
                      { kind: 'kagami-mochi', label: '🍊 鏡餅', w: 230, h: 250, fill: '#dc2626', stroke: '#d97706' },
                      { kind: 'ema-plaque', label: '⛩ 絵馬プレート', w: 360, h: 270, fill: '#dc2626', stroke: '#b45309' },
                      { kind: 'ny-stamp-frame', label: '📮 年賀切手枠', w: 180, h: 230, fill: '#b91c1c', stroke: '#d97706' },
                      { kind: 'joya-bell', label: '🔔 除夜の鐘', w: 230, h: 270, fill: '#475569', stroke: '#f59e0b' },
                      { kind: 'kohaku-banner', label: '🎏 紅白お祝い帯', w: 680, h: 64, fill: '#dc2626', stroke: '#f59e0b' },
                    ] as { kind: ShapeKind; label: string; w: number; h: number; fill: string; stroke: string }[]
                  ).map((item) => (
                    <button
                      key={item.kind}
                      type="button"
                      onClick={() =>
                        addElement({
                          id: `shp_${Math.random().toString(36).slice(2, 9)}`,
                          type: 'shape',
                          label: item.label,
                          x: Math.round((project.width - item.w) / 2),
                          y: Math.round((project.height - item.h) / 2),
                          width: item.w,
                          height: item.h,
                          rotation: 0,
                          opacity: 1,
                          visible: true,
                          locked: false,
                          shapeKind: item.kind,
                          fillColor: item.fill,
                          fillOpacity: 1,
                          strokeColor: item.stroke,
                          strokeWidth: 3,
                          borderRadius: 8,
                        })
                      }
                      className="rounded-lg border border-red-200 bg-white px-2 py-2 text-left text-[11px] font-bold text-slate-800 shadow-2xs transition hover:border-red-400 hover:bg-red-50/50"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {(badgeFilter === 'all' || badgeFilter === 'guild') && (
              <>
                <div className="space-y-2">
                  <p className="text-xs font-extrabold text-slate-700">ギルド募集向けバッジ</p>
                  <div className="flex flex-wrap gap-2">
                    {BADGE_PRESETS.filter(
                      (bp) => bp.category !== 'ss-event' && bp.category !== 'new-year'
                    ).map((bp) => (
                      <button
                        key={bp.text}
                        onClick={() =>
                          addElement({
                            id: `bdg_${Math.random().toString(36).slice(2, 9)}`,
                            type: 'badge',
                            label: bp.text,
                            x: Math.round(project.width / 2 - 160),
                            y: Math.round(project.height / 2 - 35),
                            width: 320,
                            height: 68,
                            rotation: 0,
                            opacity: 1,
                            visible: true,
                            locked: false,
                            text: bp.text,
                            shape: bp.shape,
                            bgColor: bp.bgColor,
                            textColor: bp.textColor,
                            borderColor: bp.borderColor,
                            borderWidth: 2,
                            fontFamily: 'M PLUS Rounded 1c',
                            fontSize: 28,
                          })
                        }
                        style={{ backgroundColor: bp.bgColor, color: bp.textColor }}
                        className="rounded-full px-3 py-1.5 text-xs font-extrabold shadow-xs transition hover:scale-105"
                      >
                        ＋ {bp.text}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 border-t border-slate-200 pt-3">
                  <p className="text-xs font-extrabold text-pink-700">📸 SS集会・撮影会向けバッジ</p>
                  <div className="flex flex-wrap gap-2">
                    {BADGE_PRESETS.filter((bp) => bp.category === 'ss-event').map((bp) => (
                      <button
                        key={bp.text}
                        onClick={() =>
                          addElement({
                            id: `bdg_${Math.random().toString(36).slice(2, 9)}`,
                            type: 'badge',
                            label: bp.text,
                            x: Math.round(project.width / 2 - 160),
                            y: Math.round(project.height / 2 - 35),
                            width: 320,
                            height: 68,
                            rotation: 0,
                            opacity: 1,
                            visible: true,
                            locked: false,
                            text: bp.text,
                            shape: bp.shape,
                            bgColor: bp.bgColor,
                            textColor: bp.textColor,
                            borderColor: bp.borderColor,
                            borderWidth: 2,
                            fontFamily: 'M PLUS Rounded 1c',
                            fontSize: 28,
                          })
                        }
                        style={{ backgroundColor: bp.bgColor, color: bp.textColor }}
                        className="rounded-full px-3 py-1.5 text-xs font-extrabold shadow-xs transition hover:scale-105"
                      >
                        ＋ {bp.text}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {(badgeFilter === 'all' || badgeFilter === 'new-year') && (
              <div className="space-y-2.5 border-t border-slate-200 pt-3">
                <p className="text-xs font-extrabold text-red-800">🎍 年末年始・年賀状スタンプ</p>
                <div className="flex flex-wrap gap-2">
                  {BADGE_PRESETS.filter((bp) => bp.category === 'new-year').map((bp) => (
                    <button
                      key={bp.text}
                      onClick={() => {
                        const isSeal = bp.text.length <= 2;
                        addElement({
                          id: `bdg_${Math.random().toString(36).slice(2, 9)}`,
                          type: 'badge',
                          label: bp.text,
                          x: Math.round(project.width / 2 - (isSeal ? 50 : 150)),
                          y: Math.round(project.height / 2 - (isSeal ? 50 : 34)),
                          width: isSeal ? 100 : 300,
                          height: isSeal ? 100 : 68,
                          rotation: isSeal ? -3 : 0,
                          opacity: 0.95,
                          visible: true,
                          locked: false,
                          text: bp.text,
                          shape: bp.shape,
                          bgColor: bp.bgColor,
                          textColor: bp.textColor,
                          borderColor: bp.borderColor,
                          borderWidth: 3,
                          fontFamily: 'Yuji Syuku',
                          fontSize: isSeal ? 34 : 30,
                        });
                      }}
                      style={{ backgroundColor: bp.bgColor, color: bp.textColor }}
                      className="rounded-lg border border-amber-200/70 px-3 py-1.5 text-xs font-extrabold shadow-xs transition hover:scale-105"
                    >
                      ＋ {bp.text}
                    </button>
                  ))}
                </div>

                {/* 通常モードで「すべて」表示中も、ここから1タップで和風10パーツを表示可能 */}
                {badgeFilter === 'all' && project.purpose !== 'new-year' && (
                  <button
                    type="button"
                    onClick={() => setBadgeFilter('new-year')}
                    className="mt-1 w-full rounded-lg border border-red-200 bg-red-50/70 px-3 py-2 text-xs font-extrabold text-red-800 hover:bg-red-100"
                  >
                    🎍 水引・うめ・門松・鏡餅・絵馬・除夜の鐘など10種を見る →
                  </button>
                )}
              </div>
            )}

            {(badgeFilter === 'all' || badgeFilter === 'decor') && (
              <div className="space-y-3 border-t border-slate-200 pt-3">
                <div className="space-y-2 rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-2.5">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-xs font-extrabold text-indigo-900">
                      ✨ テーマ装飾パーツ（{DESIGN_THEMES.length}種）
                    </p>
                  </div>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={ornamentSearch}
                      onChange={(e) => setOrnamentSearch(e.target.value)}
                      placeholder="装飾名でさがす（例：リボン、桜、星）"
                      aria-label="テーマ装飾パーツを検索"
                      className="w-full rounded-lg border border-indigo-200/80 bg-white py-1 pl-7 pr-2 text-[11px] text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>
                  <div className="max-h-[188px] overflow-y-auto pr-1">
                    <div className="grid grid-cols-2 gap-1.5">
                      {DESIGN_THEMES.filter((theme) => {
                        const q = ornamentSearch.trim().toLowerCase();
                        return !q || theme.label.toLowerCase().includes(q) || theme.id.toLowerCase().includes(q);
                      }).map((theme) => {
                        const iconMap: Record<string, string> = {
                          'satin-bow': '🎀',
                          'wax-seal': '🕯',
                          'chrome-star': '✦',
                          'gothic-rose': '🥀',
                          'leaf-sprig': '🌿',
                          'stained-rosette': '⛪',
                          'sakura-wagashi': '🌸',
                          'cyber-prism': '🔷',
                          'arcana-star': '🔮',
                          'aqua-jelly': '🪼',
                        };
                        return (
                          <button
                            key={theme.id}
                            type="button"
                            onClick={() => {
                              const size = Math.round(Math.min(project.width, project.height) * 0.2);
                              addElement(
                                createThemeOrnament(
                                  theme,
                                  (project.width - size) / 2,
                                  (project.height - size) / 2,
                                  size
                                )
                              );
                            }}
                            className="flex items-center gap-1.5 rounded-lg border border-indigo-200/70 bg-white px-2 py-2 text-left text-[11px] font-bold text-slate-800 shadow-2xs transition hover:border-indigo-400 hover:bg-indigo-50/40"
                          >
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full border border-slate-300"
                              style={{ backgroundColor: theme.colors[2] }}
                            />
                            <span className="truncate">
                              {iconMap[theme.ornament] ?? '✨'} {theme.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 rounded-xl border border-amber-200/90 bg-amber-50/50 p-2.5">
                  <p className="text-xs font-extrabold text-amber-950">
                    🛡 ギルメン募集テーマパーツ（13種）
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        {
                          label: '📊 活動時間グラフ',
                          shapeKind: 'guild-activity-graph',
                          w: Math.round(project.width * 0.44),
                          h: 210,
                          fill: '#38bdf8',
                          stroke: '#fde68a',
                          sw: 2.5,
                        },
                        {
                          label: '👣 体験入団3ステップ',
                          shapeKind: 'guild-join-steps',
                          w: Math.round(project.width * 0.62),
                          h: 164,
                          fill: '#10b981',
                          stroke: '#fde68a',
                          sw: 2.5,
                        },
                        {
                          label: '⚖ 雰囲気バランス',
                          shapeKind: 'guild-vibe-meter',
                          w: Math.round(project.width * 0.44),
                          h: 204,
                          fill: '#38bdf8',
                          stroke: '#fde68a',
                          sw: 2.5,
                        },
                        {
                          label: '🛡 ギルド紋章',
                          shapeKind: 'guild-crest',
                          w: 170,
                          h: 170,
                          fill: '#2563eb',
                          stroke: '#fde68a',
                          sw: 3,
                        },
                        {
                          label: '🔮 魔法陣サークル',
                          shapeKind: 'guild-magic-circle',
                          w: 380,
                          h: 380,
                          fill: '#38bdf8',
                          stroke: '#7dd3fc',
                          sw: 2.5,
                          opacity: 0.45,
                        },
                        {
                          label: '⚔ アタッカー剣',
                          shapeKind: 'guild-sword-emblem',
                          w: 128,
                          h: 128,
                          fill: '#f43f5e',
                          stroke: '#fde68a',
                          sw: 3,
                        },
                        {
                          label: '🛡 タンク守護盾',
                          shapeKind: 'guild-shield-emblem',
                          w: 128,
                          h: 128,
                          fill: '#3b82f6',
                          stroke: '#fde68a',
                          sw: 3,
                        },
                        {
                          label: '🪄 ヒーラー杖',
                          shapeKind: 'guild-staff-emblem',
                          w: 128,
                          h: 128,
                          fill: '#10b981',
                          stroke: '#fde68a',
                          sw: 3,
                        },
                        {
                          label: '🎀 見出しリボン帯',
                          shapeKind: 'guild-ribbon-header',
                          w: Math.round(project.width * 0.62),
                          h: 92,
                          fill: '#1e3a8a',
                          stroke: '#fde68a',
                          sw: 3,
                        },
                        {
                          label: '🖼 ファンタジー金枠',
                          shapeKind: 'guild-gold-frame',
                          w: project.width - 48,
                          h: project.height - 48,
                          fill: '#1e293b',
                          stroke: '#f5d07a',
                          sw: 3,
                        },
                        {
                          label: '💠 サイバー角欠枠',
                          shapeKind: 'guild-neon-frame',
                          w: project.width - 52,
                          h: project.height - 52,
                          fill: '#38bdf8',
                          stroke: '#38bdf8',
                          sw: 3.5,
                        },
                        {
                          label: '🎧 VCアイコン飾り',
                          shapeKind: 'guild-vc-badge',
                          w: 116,
                          h: 116,
                          fill: '#4f46e5',
                          stroke: '#a5f3fc',
                          sw: 3,
                        },
                        {
                          label: '🪽 翼の区切り線',
                          shapeKind: 'guild-divider-wings',
                          w: Math.round(project.width * 0.64),
                          h: 44,
                          fill: '#7dd3fc',
                          stroke: '#fde68a',
                          sw: 2.5,
                        },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.shapeKind}
                        type="button"
                        onClick={() =>
                          addElement({
                            id: `shp_${Math.random().toString(36).slice(2, 9)}`,
                            type: 'shape',
                            label: item.label.replace(/^[^\s]+\s/, ''),
                            x: Math.max(0, Math.round((project.width - item.w) / 2)),
                            y: Math.max(0, Math.round((project.height - item.h) / 2)),
                            width: item.w,
                            height: item.h,
                            rotation: 0,
                            opacity: 'opacity' in item ? item.opacity : 1,
                            visible: true,
                            locked: false,
                            shapeKind: item.shapeKind,
                            fillColor: item.fill,
                            fillOpacity: 1,
                            strokeColor: item.stroke,
                            strokeWidth: item.sw,
                            borderRadius: 0,
                          })
                        }
                        className="truncate rounded-lg border border-amber-200/80 bg-white px-2 py-2 text-left text-[11px] font-bold text-slate-800 shadow-2xs transition hover:border-amber-400 hover:bg-amber-50/50"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 rounded-xl border border-pink-200/90 bg-pink-50/50 p-2.5">
                  <p className="text-xs font-extrabold text-pink-900">
                    ⚡ ストリート雑誌パーツ（10種）
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        {
                          label: '🏁 チェッカー帯',
                          shapeKind: 'checker-tape',
                          w: project.width,
                          h: 28,
                          fill: '#ff4da6',
                          stroke: '#0c0a14',
                          sw: 2,
                        },
                        {
                          label: '🚧 斜線ストライプ',
                          shapeKind: 'hazard-tape',
                          w: project.width,
                          h: 32,
                          fill: '#38bdf8',
                          stroke: '#090d1a',
                          sw: 2,
                        },
                        {
                          label: '📄 ちぎり紙帯',
                          shapeKind: 'ripped-tape',
                          w: Math.round(project.width * 0.92),
                          h: 136,
                          fill: '#fff4f8',
                          stroke: '#db2777',
                          sw: 0,
                        },
                        {
                          label: '💥 ギザギザ爆弾',
                          shapeKind: 'starburst-seal',
                          w: 184,
                          h: 184,
                          fill: '#ff4da6',
                          stroke: '#ffffff',
                          sw: 4,
                        },
                        {
                          label: '⚫ ハーフトーン網点',
                          shapeKind: 'halftone-dots',
                          w: project.width,
                          h: Math.round(project.height * 0.3),
                          fill: '#ff4da6',
                          stroke: '#ff4da6',
                          sw: 0,
                          opacity: 0.36,
                        },
                        ...coverStamps.map(({ label, kind, bounds, color }) => ({
                          label, shapeKind: kind, w: bounds[2], h: bounds[3],
                          fill: color, stroke: color, sw: 0,
                        })),
                        {
                          label: '💖 メタリックハート',
                          shapeKind: 'chrome-heart',
                          w: 120,
                          h: 120,
                          fill: '#f9a8d4',
                          stroke: '#0c0a14',
                          sw: 4,
                        },
                        {
                          label: '🧷 安全ピン',
                          shapeKind: 'safety-pin',
                          w: 84,
                          h: 112,
                          fill: '#f9a8d4',
                          stroke: '#0c0a14',
                          sw: 3,
                        },
                        {
                          label: '↪ 手描き矢印',
                          shapeKind: 'doodle-arrow',
                          w: 168,
                          h: 96,
                          fill: '#f9a8d4',
                          stroke: '#ff4da6',
                          sw: 5,
                        },
                        {
                          label: '🎨 ペイント飛沫',
                          shapeKind: 'paint-splatter',
                          w: 180,
                          h: 180,
                          fill: '#ff4da6',
                          stroke: '#ff4da6',
                          sw: 0,
                          opacity: 0.45,
                        },
                        {
                          label: '📷 ファインダー枠',
                          shapeKind: 'viewfinder-frame',
                          w: project.width - 52,
                          h: project.height - 52,
                          fill: '#ff4da6',
                          stroke: '#7dd3fc',
                          sw: 4,
                        },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.shapeKind}
                        type="button"
                        onClick={() =>
                          addElement({
                            id: `shp_${Math.random().toString(36).slice(2, 9)}`,
                            type: 'shape',
                            label: item.label.replace(/^[^\s]+\s/, ''),
                            x: Math.max(0, Math.round((project.width - item.w) / 2)),
                            y: Math.max(0, Math.round((project.height - item.h) / 2)),
                            width: item.w,
                            height: item.h,
                            rotation: 0,
                            opacity: 'opacity' in item ? item.opacity : 1,
                            visible: true,
                            locked: false,
                            shapeKind: item.shapeKind,
                            fillColor: item.fill,
                            fillOpacity: 1,
                            strokeColor: item.stroke,
                            strokeWidth: item.sw,
                            borderRadius: 0,
                            fadeDirection: 'bottom',
                          })
                        }
                        className="truncate rounded-lg border border-pink-200/80 bg-white px-2 py-2 text-left text-[11px] font-bold text-slate-800 shadow-2xs transition hover:border-pink-400 hover:bg-pink-50/40"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <p className="text-xs font-extrabold text-slate-700">装飾パーツ・枠線</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() =>
                    addElement({
                      id: `shp_${Math.random().toString(36).slice(2, 9)}`,
                      type: 'shape',
                      label: '星飾りライン',
                      x: Math.round(project.width * 0.2),
                      y: Math.round(project.height * 0.5),
                      width: Math.round(project.width * 0.6),
                      height: 40,
                      rotation: 0,
                      opacity: 1,
                      visible: true,
                      locked: false,
                      shapeKind: 'star-divider',
                      fillColor: '#fde68a',
                      fillOpacity: 1,
                      strokeColor: '#7dd3fc',
                      strokeWidth: 2,
                      borderRadius: 0,
                    })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  ✦ 星飾りライン
                </button>
                <button
                  onClick={() =>
                    addElement({
                      id: `shp_${Math.random().toString(36).slice(2, 9)}`,
                      type: 'shape',
                      label: 'RPG外枠',
                      x: 40,
                      y: 40,
                      width: project.width - 80,
                      height: project.height - 80,
                      rotation: 0,
                      opacity: 0.85,
                      visible: true,
                      locked: false,
                      shapeKind: 'corner-frame',
                      fillColor: '#ffffff',
                      fillOpacity: 0,
                      strokeColor: '#7dd3fc',
                      strokeWidth: 3,
                      borderRadius: 0,
                    })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  ⛶ RPG外枠
                </button>
                <button
                  onClick={() =>
                    addElement({
                      id: `shp_${Math.random().toString(36).slice(2, 9)}`,
                      type: 'shape',
                      label: '半透明パネル',
                      x: Math.round(project.width * 0.25),
                      y: Math.round(project.height * 0.35),
                      width: Math.round(project.width * 0.5),
                      height: 220,
                      rotation: 0,
                      opacity: 1,
                      visible: true,
                      locked: false,
                      shapeKind: 'rect',
                      fillColor: '#0f172a',
                      fillOpacity: 0.65,
                      strokeColor: '#38bdf8',
                      strokeWidth: 2,
                      borderRadius: 18,
                    })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  ▭ 半透明パネル
                </button>
                <button
                  onClick={() =>
                    addElement({
                      id: `shp_${Math.random().toString(36).slice(2, 9)}`,
                      type: 'shape',
                      label: '区切り線',
                      x: Math.round(project.width * 0.2),
                      y: Math.round(project.height * 0.5),
                      width: Math.round(project.width * 0.6),
                      height: 20,
                      rotation: 0,
                      opacity: 1,
                      visible: true,
                      locked: false,
                      shapeKind: 'line',
                      fillColor: '#ffffff',
                      fillOpacity: 0,
                      strokeColor: '#ffffff',
                      strokeWidth: 3,
                      borderRadius: 0,
                    })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  ─ 区切り線
                </button>
                <button
                  onClick={() =>
                    addElement({
                      id: `shp_${Math.random().toString(36).slice(2, 9)}`,
                      type: 'shape',
                      label: '繊細オーナメント線（✳）',
                      x: Math.round(project.width * 0.2),
                      y: Math.round(project.height * 0.5),
                      width: Math.round(project.width * 0.6),
                      height: 36,
                      rotation: 0,
                      opacity: 0.92,
                      visible: true,
                      locked: false,
                      shapeKind: 'asterisk-divider',
                      fillColor: '#ffffff',
                      fillOpacity: 1,
                      strokeColor: '#e2e8f0',
                      strokeWidth: 1.8,
                      borderRadius: 0,
                    })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  ✳ 細線オーナメント
                </button>
                <button
                  onClick={() =>
                    addElement({
                      id: `shp_${Math.random().toString(36).slice(2, 9)}`,
                      type: 'shape',
                      label: 'なめらか霧フェード',
                      x: 0,
                      y: Math.round(project.height * 0.52),
                      width: project.width,
                      height: Math.round(project.height * 0.48),
                      rotation: 0,
                      opacity: 1,
                      visible: true,
                      locked: false,
                      shapeKind: 'gradient-fade',
                      fadeDirection: 'bottom',
                      fillColor: '#0f172a',
                      fillOpacity: 0.85,
                      strokeColor: '#ffffff',
                      strokeWidth: 0,
                      borderRadius: 0,
                    })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  🌫 なめらか霧フェード
                </button>
                <button
                  onClick={() =>
                    addElement({
                      id: `shp_${Math.random().toString(36).slice(2, 9)}`,
                      type: 'shape',
                      label: '雑誌バーコード',
                      x: Math.max(24, project.width - 240),
                      y: Math.max(24, project.height - 150),
                      width: 200,
                      height: 112,
                      rotation: 0,
                      opacity: 1,
                      visible: true,
                      locked: false,
                      shapeKind: 'magazine-barcode',
                      fillColor: '#ffffff',
                      fillOpacity: 0.94,
                      strokeColor: '#0f172a',
                      strokeWidth: 1,
                      borderRadius: 4,
                    })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  📰 雑誌バーコード
                </button>
                <button
                  onClick={() =>
                    addElement({
                      id: `shp_${Math.random().toString(36).slice(2, 9)}`,
                      type: 'shape',
                      label: '見開き綴じ目影',
                      x: Math.round(project.width / 2 - 48),
                      y: 0,
                      width: 96,
                      height: project.height,
                      rotation: 0,
                      opacity: 1,
                      visible: true,
                      locked: false,
                      shapeKind: 'magazine-fold',
                      fillColor: '#0f172a',
                      fillOpacity: 0.72,
                      strokeColor: '#0f172a',
                      strokeWidth: 0,
                      borderRadius: 0,
                    })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  📖 見開き綴じ目影
                </button>
                <button
                  onClick={() =>
                    addElement({
                      id: `shp_${Math.random().toString(36).slice(2, 9)}`,
                      type: 'shape',
                      label: 'パステル紙吹雪＆光彩',
                      x: 0,
                      y: 0,
                      width: project.width,
                      height: Math.round(project.height * 0.34),
                      rotation: 0,
                      opacity: 1,
                      visible: true,
                      locked: false,
                      shapeKind: 'pastel-confetti',
                      fillColor: '#ff74a4',
                      fillOpacity: 1,
                      strokeColor: '#22c4b6',
                      strokeWidth: 0,
                      borderRadius: 0,
                    })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  🎊 パステル紙吹雪
                </button>
                <button
                  onClick={() =>
                    addElement({
                      id: `shp_${Math.random().toString(36).slice(2, 9)}`,
                      type: 'shape',
                      label: '映画シネスコ黒帯',
                      x: 0,
                      y: 0,
                      width: project.width,
                      height: project.height,
                      rotation: 0,
                      opacity: 1,
                      visible: true,
                      locked: false,
                      shapeKind: 'cinema-bars-overlay',
                      fillColor: '#05070d',
                      fillOpacity: 1,
                      strokeColor: '#05070d',
                      strokeWidth: 0,
                      borderRadius: 0,
                    })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  🎬 映画シネスコ黒帯
                </button>
                <button
                  onClick={() =>
                    addElement({
                      id: `shp_${Math.random().toString(36).slice(2, 9)}`,
                      type: 'shape',
                      label: '名前・ID隠しモザイク',
                      x: Math.round(project.width * 0.35),
                      y: Math.round(project.height * 0.45),
                      width: 260,
                      height: 54,
                      rotation: 0,
                      opacity: 0.94,
                      visible: true,
                      locked: false,
                      shapeKind: 'privacy-blur',
                      fillColor: '#cbd5e1',
                      fillOpacity: 0.95,
                      strokeColor: '#ffffff',
                      strokeWidth: 2,
                      borderRadius: 10,
                    })
                  }
                  className="col-span-2 rounded-lg border border-indigo-300 bg-indigo-50 px-2.5 py-2 text-xs font-extrabold text-indigo-700 hover:bg-indigo-100"
                >
                  🙈 名前・UID隠しモザイク枠を追加（スクショ配慮用）
                </button>
              </div>
            </div>
            )}
          </div>
        )}

        {activeTab === 'bg' && (
          <div className="space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900">背景と暗幕（文字の見やすさ）</h3>

            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
              {(
                [
                  { id: 'gradient', label: 'グラデ' },
                  { id: 'solid', label: '単色' },
                  { id: 'image', label: 'スクショ' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  onClick={() => updateBackground({ type: t.id })}
                  className={`rounded-lg py-1.5 text-xs font-bold ${
                    project.background.type === t.id
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {project.background.type === 'gradient' && (
              <div className="space-y-3">
                <p className="text-xs font-bold text-slate-600">おすすめ配色</p>
                <div className="grid grid-cols-2 gap-2">
                  {BG_PALETTES.map((pal) => (
                    <button
                      key={pal.name}
                      onClick={() =>
                        updateBackground({
                          type: 'gradient',
                          gradientFrom: pal.from,
                          gradientTo: pal.to,
                          gradientAngle: pal.angle,
                        })
                      }
                      style={{
                        background: `linear-gradient(${pal.angle}deg, ${pal.from}, ${pal.to})`,
                      }}
                      className="rounded-lg border border-slate-300 px-2 py-2.5 text-[11px] font-extrabold text-white shadow-xs"
                    >
                      <span className="rounded bg-black/45 px-1.5 py-0.5">{pal.name}</span>
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-bold text-slate-700">
                    色1
                    <input
                      type="color"
                      value={project.background.gradientFrom}
                      onChange={(e) => updateBackground({ gradientFrom: e.target.value }, false)}
                      className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                  </label>
                  <label className="text-xs font-bold text-slate-700">
                    色2
                    <input
                      type="color"
                      value={project.background.gradientTo}
                      onChange={(e) => updateBackground({ gradientTo: e.target.value }, false)}
                      className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                  </label>
                </div>
              </div>
            )}

            {project.background.type === 'solid' && (
              <label className="block text-xs font-bold text-slate-700">
                背景の色
                <input
                  type="color"
                  value={project.background.color}
                  onChange={(e) => updateBackground({ color: e.target.value }, false)}
                  className="mt-1 h-10 w-full cursor-pointer rounded-lg border border-slate-300"
                />
              </label>
            )}

            {project.background.type === 'image' && (
              <div className="space-y-3">
                <button
                  onClick={() => bgPhotoInputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
                >
                  <Upload className="h-4 w-4" />
                  背景用のスクショを選ぶ
                </button>
                <input
                  ref={bgPhotoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleBgPhotoUpload}
                  className="hidden"
                />
                <SliderRow
                  label="背景のぼかし"
                  value={project.background.imageBlur}
                  min={0}
                  max={20}
                  unit="px"
                  onChange={(v) => updateBackground({ imageBlur: v }, false)}
                />
                <SliderRow
                  label="背景の明るさ"
                  value={project.background.imageBrightness}
                  min={40}
                  max={140}
                  unit="%"
                  onChange={(v) => updateBackground({ imageBrightness: v }, false)}
                />
              </div>
            )}

            {/* 雰囲気エフェクト重ね掛け（10種・自然＆光演出でスッキリ2グループ分け） */}
            <div className="space-y-2.5 border-t border-slate-200 pt-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold text-slate-800">
                  雰囲気エフェクト（全面に重ね掛け）
                </p>
                {(project.background.effectOverlay ?? 'none') !== 'none' && (
                  <button
                    type="button"
                    onClick={() => updateBackground({ effectOverlay: 'none' }, true)}
                    className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-600 hover:bg-slate-100"
                  >
                    解除
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <div>
                  <p className="mb-1 text-[10.5px] font-bold text-slate-500">季節・自然</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'none', label: 'なし' },
                        { id: 'snow', label: '❄ リアル雪＆玉ボケ' },
                        { id: 'petals', label: '🌸 舞う桜＆光漏れ' },
                        { id: 'rain-drops', label: '🌧 しっとり雨粒' },
                        { id: 'gold-dust', label: '🎍 金粉＆お祝い' },
                      ] as { id: EffectOverlayType; label: string }[]
                    ).map((ef) => (
                      <button
                        key={ef.id}
                        onClick={() => updateBackground({ effectOverlay: ef.id }, true)}
                        className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition ${
                          (project.background.effectOverlay ?? 'none') === ef.id
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {ef.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-1 text-[10.5px] font-bold text-slate-500">光・エモ演出</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'sparkles', label: '✨ 星空＆光オーブ' },
                        { id: 'bokeh-glow', label: '💫 幻想オーロラ玉ボケ' },
                        { id: 'sunbeams', label: '☀ 木漏れ日・光の筋' },
                        { id: 'prism-leak', label: '🌈 光漏れ・プリズム' },
                        { id: 'light-leak', label: '🎞 レトロフィルム光漏れ' },
                        { id: 'lens-flare', label: '✴ 逆光レンズフレア' },
                        { id: 'heart-bokeh', label: '💕 ハート玉ボケ' },
                      ] as { id: EffectOverlayType; label: string }[]
                    ).map((ef) => (
                      <button
                        key={ef.id}
                        onClick={() => updateBackground({ effectOverlay: ef.id }, true)}
                        className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition ${
                          (project.background.effectOverlay ?? 'none') === ef.id
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {ef.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* AI学習対策・透過ウォーターマーク（画像の上に重ねる） */}
            <div className="space-y-2.5 border-t border-slate-200 pt-3">
              <p className="text-xs font-extrabold text-rose-700">
                🛡 透過ウォーターマーク（画像の上・AI対策）
              </p>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'none', label: 'なし' },
                    { id: 'diagonal-grid', label: '斜め全面' },
                    { id: 'bottom-bar', label: '下部透過帯' },
                  ] as { id: WatermarkStyle; label: string }[]
                ).map((wm) => {
                  const cur = project.background.watermark?.style ?? 'none';
                  return (
                    <button
                      key={wm.id}
                      onClick={() =>
                        updateBackground(
                          {
                            watermark: {
                              style: wm.id,
                              text:
                                project.background.watermark?.text ||
                                'NO AI / イベントSSの生成AI利用・AI学習禁止',
                              opacity: project.background.watermark?.opacity ?? 0.22,
                              color: project.background.watermark?.color || '#ffffff',
                            },
                          },
                          true
                        )
                      }
                      className={`rounded-lg border px-1.5 py-1.5 text-[11px] font-bold transition ${
                        cur === wm.id
                          ? 'border-rose-600 bg-rose-50 text-rose-700'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {wm.label}
                    </button>
                  );
                })}
              </div>

              {(project.background.watermark?.style ?? 'none') !== 'none' && (
                <div className="space-y-2 rounded-xl bg-slate-50 p-2.5">
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-bold text-slate-700">
                      透かし文字の内容
                    </span>
                    <input
                      type="text"
                      value={project.background.watermark?.text ?? ''}
                      onChange={(e) =>
                        updateBackground(
                          {
                            watermark: {
                              style: project.background.watermark?.style ?? 'diagonal-grid',
                              text: e.target.value,
                              opacity: project.background.watermark?.opacity ?? 0.22,
                              color: project.background.watermark?.color || '#ffffff',
                            },
                          },
                          false
                        )
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                    />
                  </label>
                  <SliderRow
                    label="透かしの濃さ"
                    value={Math.round((project.background.watermark?.opacity ?? 0.22) * 100)}
                    min={8}
                    max={60}
                    unit="%"
                    onChange={(v) =>
                      updateBackground(
                        {
                          watermark: {
                            style: project.background.watermark?.style ?? 'diagonal-grid',
                            text:
                              project.background.watermark?.text ||
                              'NO AI / イベントSSの生成AI利用・AI学習禁止',
                            opacity: v / 100,
                            color: project.background.watermark?.color || '#ffffff',
                          },
                        },
                        false
                      )
                    }
                  />
                  <label className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                    <span>透かしの色</span>
                    <input
                      type="color"
                      value={project.background.watermark?.color || '#ffffff'}
                      onChange={(e) =>
                        updateBackground(
                          {
                            watermark: {
                              style: project.background.watermark?.style ?? 'diagonal-grid',
                              text:
                                project.background.watermark?.text ||
                                'NO AI / イベントSSの生成AI利用・AI学習禁止',
                              opacity: project.background.watermark?.opacity ?? 0.22,
                              color: e.target.value,
                            },
                          },
                          false
                        )
                      }
                      className="h-7 w-14 cursor-pointer rounded border border-slate-300"
                    />
                  </label>
                </div>
              )}
            </div>

            {/* 文字を読みやすくする暗幕 */}
            <div className="space-y-2.5 border-t border-slate-200 pt-3">
              <p className="text-xs font-extrabold text-slate-800">
                暗幕フィルター（文字を見やすくする）
              </p>
              <select
                value={project.background.overlayType}
                onChange={(e) => updateBackground({ overlayType: e.target.value as OverlayType })}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-700"
              >
                <option value="none">なし</option>
                <option value="solid">全体をうっすら暗く</option>
                <option value="gradient-bottom">下側を暗く（下に文字を置く時）</option>
                <option value="gradient-left">左側を暗く（左に文字を置く時）</option>
                <option value="gradient-right">右側を暗く（右に文字を置く時）</option>
                <option value="vignette">まわりを暗く（中央を目立たせる）</option>
              </select>

              {project.background.overlayType !== 'none' && (
                <>
                  <SliderRow
                    label="暗幕の濃さ"
                    value={Math.round(project.background.overlayOpacity * 100)}
                    min={0}
                    max={90}
                    unit="%"
                    onChange={(v) => updateBackground({ overlayOpacity: v / 100 }, false)}
                  />
                  <label className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span>暗幕の色</span>
                    <input
                      type="color"
                      value={project.background.overlayColor}
                      onChange={(e) => updateBackground({ overlayColor: e.target.value }, false)}
                      className="h-7 w-14 cursor-pointer rounded border border-slate-300"
                    />
                  </label>
                </>
              )}
            </div>
          </div>
        )}

        {activeTab === 'layers' && (
          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">要素の重なり順（上ほど前面）</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                重なって選びにくいパーツも、ここから確実に選べます。
              </p>
            </div>

            <div className="space-y-1.5">
              {[...project.elements].reverse().map((el) => {
                const isSel = el.id === selectedId;
                return (
                  <div
                    key={el.id}
                    onClick={() => selectElement(el.id)}
                    className={`cursor-pointer rounded-xl border px-2.5 py-2 text-xs transition ${
                      isSel
                        ? 'border-blue-500 bg-blue-50 font-extrabold text-blue-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate">{el.label}</span>
                      <div
                        className="flex shrink-0 items-center gap-0.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => toggleVisible(el.id)}
                          aria-label={el.visible ? '隠す' : '表示する'}
                          title={el.visible ? '隠す' : '表示する'}
                          className="rounded p-1 hover:bg-slate-200"
                        >
                          {el.visible ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                          )}
                        </button>
                        <button
                          onClick={() => toggleLock(el.id)}
                          aria-label={el.locked ? '固定を解除' : '位置を固定'}
                          title={el.locked ? '固定を解除' : '位置を固定'}
                          className="rounded p-1 hover:bg-slate-200"
                        >
                          {el.locked ? (
                            <Lock className="h-3.5 w-3.5 text-amber-600" />
                          ) : (
                            <Unlock className="h-3.5 w-3.5 text-slate-400" />
                          )}
                        </button>
                        <button
                          onClick={() => deleteElement(el.id)}
                          aria-label="削除"
                          title="削除"
                          className="rounded p-1 text-rose-500 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div
                      className="mt-1.5 grid grid-cols-4 gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => moveLayer(el.id, 'top')}
                        aria-label="最前面へ"
                        title="最前面へ"
                        className="inline-flex items-center justify-center gap-0.5 rounded bg-slate-100 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-200"
                      >
                        <ChevronsUp className="h-3 w-3" />
                        最前面
                      </button>
                      <button
                        onClick={() => moveLayer(el.id, 'up')}
                        aria-label="一つ前へ"
                        title="一つ前へ"
                        className="inline-flex items-center justify-center gap-0.5 rounded bg-slate-100 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-200"
                      >
                        <ChevronUp className="h-3 w-3" />
                        前へ
                      </button>
                      <button
                        onClick={() => moveLayer(el.id, 'down')}
                        aria-label="一つ後ろへ"
                        title="一つ後ろへ"
                        className="inline-flex items-center justify-center gap-0.5 rounded bg-slate-100 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-200"
                      >
                        <ChevronDown className="h-3 w-3" />
                        後ろへ
                      </button>
                      <button
                        onClick={() => moveLayer(el.id, 'bottom')}
                        aria-label="最背面へ"
                        title="最背面へ"
                        className="inline-flex items-center justify-center gap-0.5 rounded bg-slate-100 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-200"
                      >
                        <ChevronsDown className="h-3 w-3" />
                        最背面
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

const SliderRow: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  unit?: string;
  onChange: (val: number) => void;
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
