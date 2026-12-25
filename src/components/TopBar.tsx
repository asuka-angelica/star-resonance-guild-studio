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
    <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-2.5 sm:px-4">
      {/* 左：戻る・作品名・自動保存状態 */}
      <div className="flex min-w-0 items-center gap-2">
        <button
          onClick={handleBack}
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
          className="w-32 truncate rounded-lg border border-transparent bg-transparent px-2 py-1 text-sm font-extrabold text-slate-900 hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none sm:w-52"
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

      {/* 中央：元に戻す・やり直す・比率切替 */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          <button
            onClick={undo}
            disabled={historyPast.length === 0}
            title="ひとつ前に戻す (Ctrl+Z)"
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold text-slate-700 hover:bg-white disabled:opacity-35"
          >
            <Undo2 className="h-4 w-4" />
            <span className="hidden lg:inline">戻す</span>
          </button>
          <button
            onClick={redo}
            disabled={historyFuture.length === 0}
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
          {(Object.keys(ASPECT_CONFIG) as AspectRatio[]).map((ratio) => (
            <option key={ratio} value={ratio}>
              {ASPECT_CONFIG[ratio].shortLabel}
            </option>
          ))}
        </select>
      </div>

      {/* 右：途中ファイル保存・完成画像保存 */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <button
          onClick={handleSaveProjectFile}
          title="編集途中のデータをPCにファイル(.srguild.json)で保存（バックアップや次回使いまわし用）"
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 sm:px-3 sm:text-sm"
        >
          <FileDown className="h-4 w-4 text-slate-600" />
          <span className="hidden md:inline">途中ファイル保存</span>
        </button>

        <button
          onClick={onOpenExport}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-extrabold text-white shadow-sm hover:bg-blue-700 sm:px-4 sm:py-2 sm:text-sm"
        >
          <Download className="h-4 w-4" />
          <span>画像を保存</span>
        </button>
      </div>
    </header>
  );
};
