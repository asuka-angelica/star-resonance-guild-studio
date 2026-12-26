import React, { useState } from 'react';
import { Sliders, Wrench } from 'lucide-react';
import { TopBar } from './TopBar';
import { LeftTabId, LeftToolRail } from './LeftToolRail';
import { CanvasStage } from './CanvasStage';
import { RightInspector } from './RightInspector';
import { ExportModal } from './ExportModal';

interface EditorViewProps {
  onBackHome: () => void;
}

export const EditorView: React.FC<EditorViewProps> = ({ onBackHome }) => {
  const [activeLeftTab, setActiveLeftTab] = useState<LeftTabId>('photo');
  const [showExport, setShowExport] = useState(false);
  const [mobileSheet, setMobileSheet] = useState<'none' | 'left' | 'right'>('none');

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F5F7FB]">
      <TopBar onBackHome={onBackHome} onOpenExport={() => setShowExport(true)} />

      {/* メイン編集レイアウト（デスクトップは3カラム、スマホは上部にキャンバスライブ表示＋下部ドロワー） */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* デスクトップ左パネル */}
        <div className="hidden h-full md:flex">
          <LeftToolRail activeTab={activeLeftTab} onChangeTab={setActiveLeftTab} />
        </div>

        {/* 中央自由編集キャンバス（スマホでドロワーが開いている間は上半分にぴったり収めてライブ確認できる） */}
        <CanvasStage compactTop={mobileSheet !== 'none'} />

        {/* デスクトップ右インスペクタ */}
        <div className="hidden h-full lg:flex">
          <RightInspector
            onJumpLeftTab={(tab) => {
              setActiveLeftTab(tab);
            }}
          />
        </div>

        {/* スマホ・タブレット用ボトムドロワー（最大48vhにして上部のキャンバス変更をリアルタイム確認可能に） */}
        {mobileSheet !== 'none' && (
          <div className="fixed inset-x-0 bottom-14 z-40 flex h-[48vh] flex-col rounded-t-2xl border-t border-slate-300 bg-white shadow-2xl lg:hidden">
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-2">
              <span className="text-xs font-extrabold text-slate-700">
                {mobileSheet === 'left' ? '要素を追加・背景設定' : '選んだパーツの詳細編集'}
              </span>
              <button
                onClick={() => setMobileSheet('none')}
                className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700"
              >
                とじる
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              {mobileSheet === 'left' ? (
                <LeftToolRail
                  activeTab={activeLeftTab}
                  onChangeTab={setActiveLeftTab}
                  layout="horizontal"
                />
              ) : (
                <RightInspector
                  fullWidth
                  onJumpLeftTab={(tab) => {
                    setActiveLeftTab(tab);
                    setMobileSheet('left');
                  }}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* スマホ・タブレット下部切替バー */}
      <div className="flex h-14 shrink-0 items-center justify-around border-t border-slate-200 bg-white px-2 lg:hidden">
        <button
          onClick={() => setMobileSheet(mobileSheet === 'left' ? 'none' : 'left')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold ${
            mobileSheet === 'left' ? 'bg-blue-600 text-white' : 'text-slate-700'
          }`}
        >
          <Wrench className="h-4 w-4" />
          写真・文字を追加
        </button>
        <div className="mx-2 h-6 w-px bg-slate-200" />
        <button
          onClick={() => setMobileSheet(mobileSheet === 'right' ? 'none' : 'right')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold ${
            mobileSheet === 'right' ? 'bg-blue-600 text-white' : 'text-slate-700'
          }`}
        >
          <Sliders className="h-4 w-4" />
          選んだパーツを編集
        </button>
      </div>

      {showExport && <ExportModal onClose={() => setShowExport(false)} />}
    </div>
  );
};
