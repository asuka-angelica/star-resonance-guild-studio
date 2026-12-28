import React from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  FileDown,
  Loader2,
  Redo2,
  Undo2,
} from 'lucide-react';
import { ASPECT_CONFIG, AspectRatio } from '../types/editor';
import { useEditorStore } from '../store/useEditorStore';
import { exportProjectFile } from '../storage/projectFile';

interface TopBarProps {
  onBackHome: () => void;
  onOpenExport: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onBackHome, onOpenExport }) => {
  const {
    project,
    assets,
    saveStatus,
    historyPast,
    historyFuture,
    setProjectName,
    setAspectRatio,
    undo,
    redo,
    saveNow,
  } = useEditorStore();

  if (!project) return null;

  const handleBack = async () => {
    await saveNow();
    onBackHome();
  };

  const handleSaveProjectFile = async () => {
    await saveNow();
    exportProjectFile(project, assets);
  };

  return (
    <header className="shrink-0 border-b border-slate-200 bg-white px-2.5 py-2 sm:flex sm:h-14 sm:items-center sm:justify-between sm:gap-2 sm:px-4 sm:py-0">
      {/* 1段目（PCでは左側）：戻る・作品名・スマホ用保存ボタン */}
      <div className="flex min-w-0 items-center justify-between gap-2 sm:justify-start">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
          <button
            onClick={handleBack}
            aria-label="ホームへ戻る"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">ホーム</span>
          </button>

          <input
            type="text"
            value={project.name}
            onChange={(e) => setProjectName(e.target.value)}
            aria-label="作品名"
            className="min-w-0 flex-1 truncate rounded-lg border border-slate-200 bg-slate-50/70 px-2 py-1 text-xs font-extrabold text-slate-900 hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none sm:w-52 sm:flex-none sm:border-transparent sm:bg-transparent sm:text-sm"
          />

          <span className="hidden shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600 lg:inline-flex">
            {saveStatus === 'saving' ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin text-blue-600" />
                保存中...
              </>
            ) : (
              <>
                <Check className="h-3 w-3 text-emerald-600" />
                自動保存済
              </>
            )}
          </span>
        </div>

        {/* スマホ時のみ1段目右端に「画像を保存」を配置 */}
        <button
          onClick={onOpenExport}
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-extrabold text-white shadow-sm hover:bg-blue-700 sm:hidden"
        >
          <Download className="h-3.5 w-3.5" />
          <span>保存</span>
        </button>
      </div>

      {/* 2段目（PCでは中央＋右側）：元に戻す・比率切替・途中ファイル保存・画像保存 */}
      <div className="mt-1.5 flex items-center justify-between gap-2 sm:mt-0 sm:justify-end">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              onClick={undo}
              disabled={historyPast.length === 0}
              aria-label="ひとつ前に戻す"
              title="ひとつ前に戻す (Ctrl+Z)"
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold text-slate-700 hover:bg-white disabled:opacity-35"
            >
              <Undo2 className="h-4 w-4" />
              <span className="hidden lg:inline">戻す</span>
            </button>
            <button
              onClick={redo}
              disabled={historyFuture.length === 0}
              aria-label="やり直す"
              title="やり直す (Ctrl+Y)"
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold text-slate-700 hover:bg-white disabled:opacity-35"
            >
              <Redo2 className="h-4 w-4" />
              <span className="hidden lg:inline">やり直す</span>
            </button>
          </div>

          <select
            value={project.aspectRatio}
            onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
            aria-label="画像の縦横比"
            className="shrink-0 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-bold text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            {project.aspectRatio === 'original' && (
              <option value="original">
                元画像 ({project.width}×{project.height})
              </option>
            )}
            {(['16:9', '4:5', '9:16', '1:1'] as AspectRatio[]).map((ratio) => (
              <option key={ratio} value={ratio}>
                {ASPECT_CONFIG[ratio].shortLabel}
              </option>
            ))}
          </select>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            onClick={handleSaveProjectFile}
            aria-label="途中ファイル保存"
            title="編集途中のデータをPCにファイル(.srguild.json)で保存（バックアップや次回使いまわし用）"
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 sm:px-3 sm:text-sm"
          >
            <FileDown className="h-4 w-4 text-slate-600" />
            <span className="hidden md:inline">途中ファイル保存</span>
            <span className="sm:hidden">途中保存</span>
          </button>

          <button
            onClick={onOpenExport}
            className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-extrabold text-white shadow-sm hover:bg-blue-700 sm:inline-flex sm:px-4 sm:py-2 sm:text-sm"
          >
            <Download className="h-4 w-4" />
            <span>画像を保存</span>
          </button>
        </div>
      </div>
    </header>
  );
};
