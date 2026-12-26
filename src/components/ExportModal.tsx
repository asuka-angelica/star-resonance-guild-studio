import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, FileDown, Loader2, X } from 'lucide-react';
import { useEditorStore } from '../store/useEditorStore';
import {
  generateNewYearXPostText,
  generateSsEventXPostText,
  generateXPostText,
  renderExportDataUrl,
  triggerDownloadDataUrl,
} from '../engine/exporter';
import { DEFAULT_NEW_YEAR_INFO, DEFAULT_SS_EVENT_INFO } from '../types/editor';
import { exportProjectFile } from '../storage/projectFile';

interface ExportModalProps {
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({ onClose }) => {
  const { project, assets, saveNow } = useEditorStore();
  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [rendering, setRendering] = useState(true);
  const [postMode, setPostMode] = useState<'guild' | 'ss-event' | 'new-year'>(
    project?.purpose === 'new-year'
      ? 'new-year'
      : project?.purpose === 'ss-event'
        ? 'ss-event'
        : 'guild'
  );
  const [postText, setPostText] = useState('');
  const [copied, setCopied] = useState(false);
  const [savedFileName, setSavedFileName] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!project) return;
    if (postMode === 'new-year') {
      setPostText(generateNewYearXPostText(project.newYearInfo ?? DEFAULT_NEW_YEAR_INFO));
    } else if (postMode === 'ss-event') {
      setPostText(generateSsEventXPostText(project.ssEventInfo ?? DEFAULT_SS_EVENT_INFO));
    } else {
      setPostText(generateXPostText(project.guildInfo));
    }
  }, [project, postMode]);

  useEffect(() => {
    if (!project) return;
    let cancelled = false;
    setRendering(true);
    renderExportDataUrl(project, assets, format)
      .then((url) => {
        if (!cancelled) {
          setPreviewUrl(url);
          setRendering(false);
        }
      })
      .catch(() => {
        if (!cancelled) setRendering(false);
      });
    return () => {
      cancelled = true;
    };
  }, [project, assets, format]);

  if (!project) return null;

  const handleDownloadImage = async () => {
    await saveNow();
    const url = previewUrl || (await renderExportDataUrl(project, assets, format));
    const safeName = (project.name || 'star_resonance_guild').replace(/[\\/:*?"<>|]/g, '_');
    const ext = format === 'png' ? 'png' : 'jpg';
    const fileName = `${safeName}.${ext}`;
    triggerDownloadDataUrl(url, fileName);
    setSavedFileName(fileName);
  };

  const handleCopyPostText = async () => {
    try {
      await navigator.clipboard.writeText(postText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // fallback
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="完成画像の保存・投稿準備"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-3 backdrop-blur-xs sm:p-6"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* ヘッダー */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">完成画像の保存・投稿準備</h2>
            <p className="text-xs text-slate-500">
              出力サイズ：{project.width} × {project.height} px（高解像度）
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="閉じる"
            title="閉じる"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
            <span>閉じる</span>
          </button>
        </div>

        {/* コンテンツ */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <div className="grid gap-5 md:grid-cols-5">
            {/* プレビュー */}
            <div className="flex items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-900 p-2 md:col-span-3">
              {rendering ? (
                <div className="flex h-48 items-center gap-2 text-sm font-bold text-slate-300">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  高画質プレビューを作成中...
                </div>
              ) : (
                <img
                  src={previewUrl}
                  alt="完成プレビュー"
                  className="max-h-72 w-full object-contain"
                />
              )}
            </div>

            {/* ダウンロード設定 */}
            <div className="flex flex-col justify-between space-y-4 md:col-span-2">
              <div className="space-y-2.5">
                <p className="text-xs font-extrabold text-slate-700">画像ファイル形式</p>
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
                  <input
                    type="radio"
                    name="format"
                    checked={format === 'png'}
                    onChange={() => setFormat('png')}
                    className="mt-0.5"
                  />
                  <div>
                    <div className="text-sm font-bold text-slate-900">PNG（くっきり高画質）</div>
                    <div className="text-[11px] text-slate-500">文字の輪郭が一番きれい・おすすめ</div>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
                  <input
                    type="radio"
                    name="format"
                    checked={format === 'jpeg'}
                    onChange={() => setFormat('jpeg')}
                    className="mt-0.5"
                  />
                  <div>
                    <div className="text-sm font-bold text-slate-900">JPG（容量軽め）</div>
                    <div className="text-[11px] text-slate-500">ファイルサイズを小さくしたい時に</div>
                  </div>
                </label>
              </div>

              <div className="space-y-2">
                <button
                  onClick={handleDownloadImage}
                  disabled={rendering}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  {format === 'png' ? 'PNG画像をダウンロード' : 'JPG画像をダウンロード'}
                </button>

                <button
                  onClick={() => exportProjectFile(project, assets)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <FileDown className="h-4 w-4" />
                  次回使いまわし用に編集ファイルも保存
                </button>

                {savedFileName && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-[11px] leading-relaxed text-emerald-900">
                    <p className="font-extrabold">✅ 「{savedFileName}」を保存しました！</p>
                    <p className="mt-0.5 text-emerald-800">
                      ブラウザの「ダウンロード」フォルダに入ります（iPhoneは「ファイル」アプリ→ダウンロードから写真へ保存できます）。
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* X投稿サポート */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  X（旧Twitter）投稿用テキスト（自動作成）
                </h3>
                <p className="text-[11px] text-slate-500">
                  ギルド募集用・SS集会告知用をワンタッチで切り替えてコピーできます。
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex rounded-lg bg-slate-200/80 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setPostMode('guild')}
                    className={`rounded-md px-2.5 py-1 ${
                      postMode === 'guild' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    ギルド募集用
                  </button>
                  <button
                    type="button"
                    onClick={() => setPostMode('ss-event')}
                    className={`rounded-md px-2.5 py-1 ${
                      postMode === 'ss-event' ? 'bg-white text-pink-600 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    SS集会告知用
                  </button>
                  <button
                    type="button"
                    onClick={() => setPostMode('new-year')}
                    className={`rounded-md px-2.5 py-1 ${
                      postMode === 'new-year' ? 'bg-white text-red-700 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    🎍 年賀状用
                  </button>
                </div>
                <button
                  onClick={handleCopyPostText}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-blue-600"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                  {copied ? 'コピーしました！' : '投稿文をコピー'}
                </button>
              </div>
            </div>
            <textarea
              rows={6}
              value={postText}
              onChange={(e) => setPostText(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white p-3 text-xs leading-relaxed text-slate-800 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <p className="text-[11px] leading-relaxed text-slate-500">
            ※スクショの加工・SNS投稿は、公式の利用規約・ガイドラインに沿って非営利の範囲でお楽しみください（元のSSに公式表記がある場合は消さないようご注意いただき、他プレイヤーの名前・UID保護にはモザイク機能をご活用ください）。
          </p>
        </div>
      </div>
    </div>
  );
};
