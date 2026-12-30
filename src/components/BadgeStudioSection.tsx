import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Download, FileUp, Plus, Share2, Sparkles, Star, Trash2 } from 'lucide-react';
import { BadgeElement, BadgeShape, CustomBadgeItem } from '../types/editor';
import { FONT_OPTIONS } from '../constants/fonts';
import { useEditorStore } from '../store/useEditorStore';
import {
  drawBadgeElement,
  renderBadgeToTransparentPngDataUrl,
} from '../engine/canvasRenderer';
import { loadMyCustomBadges, saveMyCustomBadges } from '../storage/projectDb';
import {
  customItemToBadgeElement,
  decodeBadgeShareInput,
  encodeBadgeShareCode,
  exportBadgesToJsonFile,
} from '../storage/badgeShare';

export const BADGE_SHAPE_OPTIONS: { id: BadgeShape; label: string; squareDefault?: boolean }[] = [
  { id: 'pill', label: '丸カプセル' },
  { id: 'ribbon', label: 'リボン' },
  { id: 'tag', label: 'タグ型' },
  { id: 'diamond', label: 'ダイヤ', squareDefault: true },
  { id: 'circle', label: '丸シール', squareDefault: true },
  { id: 'star', label: '星シール', squareDefault: true },
  { id: 'shield', label: 'ギルド盾', squareDefault: true },
  { id: 'heart', label: 'ハート', squareDefault: true },
  { id: 'speech', label: 'ふきだし' },
  { id: 'starburst', label: 'ギザギザ爆弾', squareDefault: true },
];

type SizePreset = 'wide' | 'square' | 'large';

const SIZE_PRESETS: Record<SizePreset, { label: string; width: number; height: number }> = {
  wide: { label: '横長タグ', width: 320, height: 74 },
  square: { label: '正方形シール', width: 170, height: 170 },
  large: { label: '大きめ紋章', width: 240, height: 240 },
};

async function copyTextWithFallback(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export const BadgeStudioSection: React.FC = () => {
  const { project, addElement } = useEditorStore();

  // バッジ作成フォーム状態
  const [text, setText] = useState('初心者歓迎！');
  const [shape, setShape] = useState<BadgeShape>('shield');
  const [sizePreset, setSizePreset] = useState<SizePreset>('square');
  const [fontFamily, setFontFamily] = useState('M PLUS Rounded 1c');
  const [fontSize, setFontSize] = useState(28);
  const [bgColor, setBgColor] = useState('#2563eb');
  const [useGradient, setUseGradient] = useState(true);
  const [bgColor2, setBgColor2] = useState('#7c3aed');
  const [textColor, setTextColor] = useState('#ffffff');
  const [borderColor, setBorderColor] = useState('#fde68a');
  const [borderWidth, setBorderWidth] = useState(3);

  // マイバッジ＆共有状態
  const [myBadges, setMyBadges] = useState<CustomBadgeItem[]>([]);
  const [shareInput, setShareInput] = useState('');
  const [lastShareCode, setLastShareCode] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const badgeImportFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadMyCustomBadges().then(setMyBadges).catch(() => {});
  }, []);

  const flashStatus = (msg: string, isError = false) => {
    if (isError) {
      setStatusError(msg);
      setStatusMsg(null);
    } else {
      setStatusMsg(msg);
      setStatusError(null);
    }
    window.setTimeout(() => {
      setStatusMsg((cur) => (cur === msg ? null : cur));
      setStatusError((cur) => (cur === msg ? null : cur));
    }, 3600);
  };

  const draftElement: BadgeElement = useMemo(() => {
    const dim = SIZE_PRESETS[sizePreset];
    return {
      id: 'preview_badge',
      type: 'badge',
      label: text.replace(/\n/g, ' ').trim() || '自作バッジ',
      x: 0,
      y: 0,
      width: dim.width,
      height: dim.height,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      text: text || 'バッジ',
      shape,
      bgColor,
      bgColor2: useGradient ? bgColor2 : undefined,
      textColor,
      borderColor,
      borderWidth,
      shadowEnabled: true,
      fontFamily,
      fontSize,
    };
  }, [
    text,
    shape,
    sizePreset,
    fontFamily,
    fontSize,
    bgColor,
    useGradient,
    bgColor2,
    textColor,
    borderColor,
    borderWidth,
  ]);

  // ライブプレビュー描画
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const cw = canvas.width;
    const ch = canvas.height;
    ctx.clearRect(0, 0, cw, ch);

    const pad = 16;
    const scale = Math.min(
      (cw - pad * 2) / draftElement.width,
      (ch - pad * 2) / draftElement.height
    );
    const drawW = draftElement.width * scale;
    const drawH = draftElement.height * scale;
    ctx.save();
    ctx.translate((cw - drawW) / 2, (ch - drawH) / 2);
    ctx.scale(scale, scale);
    drawBadgeElement(ctx, draftElement);
    ctx.restore();
  }, [draftElement]);

  if (!project) return null;

  const handleSelectShape = (nextShape: BadgeShape) => {
    setShape(nextShape);
    const opt = BADGE_SHAPE_OPTIONS.find((s) => s.id === nextShape);
    if (opt?.squareDefault && sizePreset === 'wide') {
      setSizePreset('square');
    } else if (!opt?.squareDefault && sizePreset === 'square') {
      setSizePreset('wide');
    }
  };

  const handleAddDraftToCanvas = () => {
    addElement({
      ...draftElement,
      id: `bdg_${Math.random().toString(36).slice(2, 9)}`,
      x: Math.round((project.width - draftElement.width) / 2),
      y: Math.round((project.height - draftElement.height) / 2),
    });
    flashStatus('キャンバスに自作バッジを配置しました！');
  };

  const handleSaveDraftToCollection = async () => {
    const item: CustomBadgeItem = {
      id: `mybdg_${Math.random().toString(36).slice(2, 9)}`,
      name: draftElement.text.replace(/\n/g, ' ').trim().slice(0, 24) || 'マイバッジ',
      text: draftElement.text,
      shape: draftElement.shape,
      bgColor: draftElement.bgColor,
      bgColor2: draftElement.bgColor2,
      textColor: draftElement.textColor,
      borderColor: draftElement.borderColor,
      borderWidth: draftElement.borderWidth,
      fontFamily: draftElement.fontFamily,
      fontSize: draftElement.fontSize,
      width: draftElement.width,
      height: draftElement.height,
      createdAt: Date.now(),
    };
    const next = [item, ...myBadges];
    setMyBadges(next);
    await saveMyCustomBadges(next);
    flashStatus(`「${item.name}」をマイバッジに保存しました！`);
  };

  const handlePlaceSavedBadge = (item: CustomBadgeItem) => {
    addElement(customItemToBadgeElement(item, project.width, project.height));
    flashStatus(`「${item.name}」をキャンバスに配置しました`);
  };

  const handleShareSingleBadge = async (item: CustomBadgeItem) => {
    const code = encodeBadgeShareCode([item]);
    setLastShareCode(code);
    const copied = await copyTextWithFallback(code);
    flashStatus(
      copied
        ? `「${item.name}」の共有コードをコピーしました！（DiscordやXでそのまま送れます）`
        : '共有コードを生成しました（下の欄からコピーできます）'
    );
  };

  const handleShareAllBadges = async () => {
    if (myBadges.length === 0) return;
    const code = encodeBadgeShareCode(myBadges);
    setLastShareCode(code);
    const copied = await copyTextWithFallback(code);
    flashStatus(
      copied
        ? `マイバッジ${myBadges.length}個の共有コードをコピーしました！`
        : '全マイバッジの共有コードを生成しました'
    );
  };

  const handleDownloadBadgePng = (item: CustomBadgeItem) => {
    const el = customItemToBadgeElement(item, project.width, project.height);
    const dataUrl = renderBadgeToTransparentPngDataUrl(el);
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    const safeName = item.name.replace(/[\\/:*?"<>|]/g, '_') || 'badge';
    a.download = `badge_${safeName}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    flashStatus(`「${item.name}」を背景透過PNGで保存しました`);
  };

  const handleDeleteSavedBadge = async (id: string) => {
    const next = myBadges.filter((b) => b.id !== id);
    setMyBadges(next);
    await saveMyCustomBadges(next);
  };

  const handleImportCode = async () => {
    if (!shareInput.trim()) {
      flashStatus('共有コードを貼り付けてから「取り込む」を押してください', true);
      return;
    }
    try {
      const imported = decodeBadgeShareInput(shareInput);
      const next = [...imported, ...myBadges];
      setMyBadges(next);
      await saveMyCustomBadges(next);
      // 取り込んだ先頭バッジをそのままキャンバスにも配置してすぐ確認できるようにする
      if (imported[0]) {
        addElement(customItemToBadgeElement(imported[0], project.width, project.height));
      }
      setShareInput('');
      flashStatus(
        `${imported.length}個のバッジを取り込み、マイバッジ保存＆キャンバスに配置しました！`
      );
    } catch (err) {
      flashStatus(
        err instanceof Error ? err.message : '共有コードの読み込みに失敗しました',
        true
      );
    }
  };

  const handleImportBadgeJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const textContent = await file.text();
      const imported = decodeBadgeShareInput(textContent);
      const next = [...imported, ...myBadges];
      setMyBadges(next);
      await saveMyCustomBadges(next);
      if (imported[0]) {
        addElement(customItemToBadgeElement(imported[0], project.width, project.height));
      }
      flashStatus(`ファイルから${imported.length}個のバッジを取り込みました！`);
    } catch (err) {
      flashStatus(
        err instanceof Error ? err.message : 'バッジファイルの読み込みに失敗しました',
        true
      );
    }
  };

  return (
    <div className="space-y-4">
      {/* 通知バナー */}
      {statusMsg && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-[11px] font-bold text-emerald-800"
        >
          ✅ {statusMsg}
        </div>
      )}
      {statusError && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-2 text-[11px] font-bold text-rose-700"
        >
          ⚠️ {statusError}
        </div>
      )}

      {/* 1. バッジ作成スタジオ（図形＋テキスト） */}
      <div className="space-y-3 rounded-xl border border-indigo-200 bg-gradient-to-b from-indigo-50/60 to-white p-3">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-1 text-xs font-extrabold text-indigo-900">
            <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
            オリジナルバッジを作る
          </p>
          <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
            図形9種＋文字
          </span>
        </div>

        {/* 透過チェッカーボード上のライブプレビュー */}
        <div
          className="flex items-center justify-center overflow-hidden rounded-xl border border-slate-200 py-1.5"
          style={{
            backgroundImage:
              'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)',
            backgroundSize: '14px 14px',
            backgroundPosition: '0 0, 0 7px, 7px -7px, -7px 0',
            backgroundColor: '#f8fafc',
          }}
        >
          <canvas ref={previewCanvasRef} width={220} height={110} className="h-[100px] w-[200px]" />
        </div>

        <label className="block">
          <span className="mb-1 block text-[11px] font-bold text-slate-700">
            バッジの文字（改行もOK）
          </span>
          <textarea
            rows={2}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="例：初心者歓迎！ / 体験OK"
            aria-label="自作バッジの文字"
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
        </label>

        {/* 9種の図形選択 */}
        <div>
          <span className="mb-1 block text-[11px] font-bold text-slate-700">図形の形（9種）</span>
          <div className="grid grid-cols-3 gap-1">
            {BADGE_SHAPE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectShape(opt.id)}
                className={`rounded-lg border py-1.5 text-[10.5px] font-bold transition ${
                  shape === opt.id
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-2xs'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* サイズ比率 */}
        <div>
          <span className="mb-1 block text-[11px] font-bold text-slate-700">形バランス</span>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-0.5 text-[10.5px] font-bold">
            {(Object.keys(SIZE_PRESETS) as SizePreset[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setSizePreset(k)}
                className={`rounded-md py-1 transition ${
                  sizePreset === k ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
                }`}
              >
                {SIZE_PRESETS[k].label}
              </button>
            ))}
          </div>
        </div>

        {/* フォント＆文字サイズ（1行スッキリ表示） */}
        <div className="space-y-2">
          <label className="block text-[11px] font-bold text-slate-700">
            フォント
            <select
              value={fontFamily}
              onChange={(e) => setFontFamily(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-bold"
            >
              {FONT_OPTIONS.map((f) => (
                <option key={f.family} value={f.family}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-700">
            <span className="shrink-0 whitespace-nowrap">文字サイズ ({fontSize}px)</span>
            <input
              type="range"
              min={18}
              max={52}
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              className="w-28"
            />
          </label>
        </div>

        {/* 色＆2色グラデ＆枠 */}
        <div className="space-y-2 rounded-lg bg-slate-50 p-2">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
            <span>2色グラデーション</span>
            <input
              type="checkbox"
              checked={useGradient}
              onChange={(e) => setUseGradient(e.target.checked)}
            />
          </div>
          <div className={`grid gap-1.5 ${useGradient ? 'grid-cols-4' : 'grid-cols-3'}`}>
            <label className="text-center text-[10px] font-bold text-slate-600">
              {useGradient ? '背景色1' : '背景色'}
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="mt-0.5 h-7 w-full cursor-pointer rounded border border-slate-300"
              />
            </label>
            {useGradient && (
              <label className="text-center text-[10px] font-bold text-slate-600">
                背景色2
                <input
                  type="color"
                  value={bgColor2}
                  onChange={(e) => setBgColor2(e.target.value)}
                  className="mt-0.5 h-7 w-full cursor-pointer rounded border border-slate-300"
                />
              </label>
            )}
            <label className="text-center text-[10px] font-bold text-slate-600">
              文字色
              <input
                type="color"
                value={textColor}
                onChange={(e) => setTextColor(e.target.value)}
                className="mt-0.5 h-7 w-full cursor-pointer rounded border border-slate-300"
              />
            </label>
            <label className="text-center text-[10px] font-bold text-slate-600">
              枠色
              <input
                type="color"
                value={borderColor}
                onChange={(e) => setBorderColor(e.target.value)}
                className="mt-0.5 h-7 w-full cursor-pointer rounded border border-slate-300"
              />
            </label>
          </div>
          <label className="flex items-center justify-between gap-2 text-[10.5px] font-bold text-slate-600">
            <span>枠線の太さ ({borderWidth}px)</span>
            <input
              type="range"
              min={0}
              max={8}
              value={borderWidth}
              onChange={(e) => setBorderWidth(Number(e.target.value))}
              className="w-28"
            />
          </label>
        </div>

        {/* 配置＆保存ボタン */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={handleAddDraftToCanvas}
            className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-indigo-600 px-1.5 py-2.5 text-[11px] font-extrabold text-white shadow-xs hover:bg-indigo-700"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" />
            キャンバスに配置
          </button>
          <button
            type="button"
            onClick={handleSaveDraftToCollection}
            className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-amber-400 bg-amber-50 px-1.5 py-2.5 text-[11px] font-extrabold text-amber-900 hover:bg-amber-100"
          >
            <Star className="h-3.5 w-3.5 shrink-0 text-amber-500" />
            マイバッジ保存
          </button>
        </div>
      </div>

      {/* 2. マイバッジ一覧（再利用＆共有） */}
      <div className="space-y-2 border-t border-slate-200 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <p className="whitespace-nowrap text-xs font-extrabold text-slate-800">
            ⭐ マイバッジ（{myBadges.length}個）
          </p>
          {myBadges.length > 0 && (
            <div className="flex shrink-0 gap-1">
              <button
                type="button"
                onClick={handleShareAllBadges}
                title="全マイバッジの共有コードをコピー"
                className="inline-flex items-center gap-0.5 whitespace-nowrap rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-[10px] font-extrabold text-blue-700 hover:bg-blue-100"
              >
                <Share2 className="h-3 w-3 shrink-0" />
                一括コード
              </button>
              <button
                type="button"
                onClick={() => {
                  exportBadgesToJsonFile(myBadges);
                  flashStatus('マイバッジをファイル（.resopale-badge.json）で保存しました');
                }}
                title="全マイバッジをファイル保存"
                className="inline-flex items-center gap-0.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-2 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3 w-3 shrink-0" />
                JSON
              </button>
            </div>
          )}
        </div>

        {myBadges.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-center text-[11px] text-slate-500">
            上の「マイバッジ保存」や下の「取り込む」で、自作・共有バッジをここに貯められます。
          </p>
        ) : (
          <div className="space-y-1.5">
            {myBadges.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-1.5 rounded-xl border border-slate-200 bg-white p-2 shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => handlePlaceSavedBadge(item)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  title="クリックしてキャンバスに配置"
                >
                  <span
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-[10px] font-black shadow-2xs"
                    style={{
                      background: item.bgColor2
                        ? `linear-gradient(135deg, ${item.bgColor}, ${item.bgColor2})`
                        : item.bgColor,
                      color: item.textColor,
                      borderColor: item.borderColor,
                    }}
                  >
                    {item.text.slice(0, 1)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-extrabold text-slate-900">
                      {item.name}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {BADGE_SHAPE_OPTIONS.find((s) => s.id === item.shape)?.label ?? item.shape}
                    </div>
                  </div>
                </button>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handlePlaceSavedBadge(item)}
                    className="rounded-md bg-blue-600 px-2 py-1 text-[10px] font-extrabold text-white hover:bg-blue-700"
                  >
                    ＋配置
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShareSingleBadge(item)}
                    title="共有コードをコピー"
                    aria-label={`${item.name}の共有コードをコピー`}
                    className="rounded-md border border-blue-200 bg-blue-50 p-1 text-blue-700 hover:bg-blue-100"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadBadgePng(item)}
                    title="透過PNGスタンプとして保存"
                    aria-label={`${item.name}を透過PNG保存`}
                    className="rounded-md border border-slate-200 bg-slate-50 p-1 text-slate-600 hover:bg-slate-100"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSavedBadge(item.id)}
                    title="削除"
                    aria-label={`${item.name}を削除`}
                    className="rounded-md border border-rose-200 bg-rose-50 p-1 text-rose-600 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 生成した直近の共有コード表示（スマホや手動コピー用） */}
        {lastShareCode && (
          <div className="space-y-1 rounded-lg border border-blue-200 bg-blue-50/70 p-2">
            <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold text-blue-800">
              <span className="truncate">🔗 共有コード（Discord/Xに貼れます）</span>
              <button
                type="button"
                onClick={() => setLastShareCode(null)}
                className="shrink-0 whitespace-nowrap text-slate-500 hover:text-slate-800"
              >
                閉じる
              </button>
            </div>
            <input
              type="text"
              readOnly
              value={lastShareCode}
              aria-label="生成されたバッジ共有コード"
              onFocus={(e) => e.currentTarget.select()}
              className="w-full rounded border border-blue-200 bg-white px-2 py-1 font-mono text-[10px] text-slate-700"
            />
          </div>
        )}
      </div>

      {/* 3. バッジ共有・取り込み（コード貼り付け / ファイル読込） */}
      <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
        <p className="whitespace-nowrap text-xs font-extrabold text-slate-800">
          📥 共有バッジを取り込む
        </p>
        <p className="text-[10.5px] leading-relaxed text-slate-500">
          共有コード（<code>RESOPALE-BADGE-v1:...</code>）を貼り付けるか、共有ファイル（<code>.resopale-badge.json</code>）を読み込めます。サーバー送信なし・完全ローカルです。
        </p>
        <textarea
          rows={2}
          value={shareInput}
          onChange={(e) => setShareInput(e.target.value)}
          placeholder="RESOPALE-BADGE-v1:... をここに貼り付け"
          aria-label="バッジ共有コードを入力"
          className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono text-[10.5px] text-slate-800 focus:border-blue-500 focus:outline-none"
        />
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={handleImportCode}
            className="inline-flex items-center justify-center gap-1 rounded-lg bg-blue-600 px-2.5 py-2 text-[11px] font-extrabold text-white hover:bg-blue-700"
          >
            コードを取り込む
          </button>
          <button
            type="button"
            onClick={() => badgeImportFileRef.current?.click()}
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
          >
            <FileUp className="h-3.5 w-3.5 text-blue-600" />
            ファイル読込
          </button>
        </div>
        <input
          ref={badgeImportFileRef}
          type="file"
          accept=".json,.resopale-badge.json"
          aria-label="バッジ共有ファイルを読み込む"
          onChange={handleImportBadgeJsonFile}
          className="hidden"
        />
      </div>
    </div>
  );
};
