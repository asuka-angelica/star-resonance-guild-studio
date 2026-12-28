import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpToLine,
  Copy,
  ImagePlus,
  Lock,
  Magnet,
  Maximize2,
  RotateCw,
  Trash2,
  Unlock,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CanvasElement, Project, TextElement } from '../types/editor';
import { useEditorStore } from '../store/useEditorStore';
import {
  hitTestElement,
  LoadedImageMap,
  renderProjectToCanvas,
} from '../engine/canvasRenderer';
import { clearTexturedGlyphCache } from '../engine/textLayout';
import { computeSnappedPosition, SnapGuide } from '../engine/snapEngine';
import { optimizeUploadedImageFile, readUploadedImageWithMeta } from '../storage/projectDb';

type DragMode =
  | null
  | {
      kind: 'move';
      elId: string;
      startClientX: number;
      startClientY: number;
      originX: number;
      originY: number;
      beforeProject: Project;
      moved: boolean;
    }
  | {
      kind: 'resize';
      elId: string;
      handle: 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';
      startClientX: number;
      startClientY: number;
      originX: number;
      originY: number;
      originW: number;
      originH: number;
      rotation: number;
      beforeProject: Project;
      moved: boolean;
    }
  | {
      kind: 'rotate';
      elId: string;
      centerClientX: number;
      centerClientY: number;
      startAngle: number;
      originRotation: number;
      beforeProject: Project;
      moved: boolean;
    };

interface CanvasStageProps {
  compactTop?: boolean;
}

export const CanvasStage: React.FC<CanvasStageProps> = ({ compactTop = false }) => {
  const {
    project,
    assets,
    selectedId,
    zoom,
    snapEnabled,
    selectElement,
    setZoom,
    setSnapEnabled,
    updateElement,
    commitHistoryCheckpoint,
    deleteElement,
    duplicateElement,
    moveLayer,
    toggleLock,
    registerAsset,
    addElement,
    undo,
    redo,
  } = useEditorStore();

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const replaceImageInputRef = useRef<HTMLInputElement>(null);
  const [loadedImages, setLoadedImages] = useState<LoadedImageMap>({});
  const [guides, setGuides] = useState<SnapGuide[]>([]);
  const [dragState, setDragState] = useState<DragMode>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const editingBeforeRef = useRef<Project | null>(null);
  const [isDragOverFile, setIsDragOverFile] = useState(false);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const [fontTick, setFontTick] = useState(0);

  // フォント読み込み完了＆文字変更時に日本語サブセットを含めて確実にロード＆キャッシュ更新
  const usedFontRequests = useMemo(() => {
    if (!project) return '';
    return project.elements
      .map((e) => {
        if (e.type === 'text') {
          const sample = (e.text || 'あA').replace(/\s+/g, '').slice(0, 32) || 'A';
          return `${e.fontFamily}::${e.fontWeight}::${sample}`;
        }
        if (e.type === 'badge') return `${e.fontFamily}::700::${e.text || 'A'}`;
        if (e.type === 'infocard') return `${e.fontFamily}::700::募集要項あA`;
        return '';
      })
      .filter(Boolean)
      .sort()
      .join('|');
  }, [project]);

  useEffect(() => {
    if (!document.fonts) return;
    let active = true;
    const reqs = usedFontRequests.split('|').filter(Boolean);
    Promise.all([
      document.fonts.ready,
      ...reqs.map((item) => {
        const [fam, weight, sample] = item.split('::');
        return document.fonts.load(`${weight || 700} 48px "${fam}"`, sample || 'あA').catch(() => []);
      }),
    ]).then(() => {
      if (active) {
        clearTexturedGlyphCache();
        setFontTick((t) => t + 1);
      }
    });
    const handler = () => {
      clearTexturedGlyphCache();
      setFontTick((t) => t + 1);
    };
    document.fonts.addEventListener?.('loadingdone', handler);
    return () => {
      active = false;
      document.fonts.removeEventListener?.('loadingdone', handler);
    };
  }, [usedFontRequests]);

  // アセット画像を HTMLImageElement へ読み込み
  useEffect(() => {
    let cancelled = false;
    const entries = Object.entries(assets);
    if (entries.length === 0) {
      setLoadedImages({});
      return;
    }
    const nextMap: LoadedImageMap = {};
    Promise.all(
      entries.map(
        ([id, dataUrl]) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.onload = () => {
              nextMap[id] = img;
              resolve();
            };
            img.onerror = () => resolve();
            img.src = dataUrl;
          })
      )
    ).then(() => {
      if (!cancelled) setLoadedImages(nextMap);
    });
    return () => {
      cancelled = true;
    };
  }, [assets]);

  // 初回フィット表示（PCではズームバー＆下部ヒントと見切れないよう十分な余白を確保、スマホのドロワー展開時は上半分へ収める）
  const fitToViewport = useCallback(() => {
    if (!containerRef.current || !project) return;
    const rect = containerRef.current.getBoundingClientRect();
    const isNarrow = rect.width < 520;
    const padX = isNarrow ? 28 : 48;
    const effectiveH = compactTop && rect.width < 1024 ? rect.height * 0.44 : rect.height;
    const padY = isNarrow ? 104 : 164;
    const availW = Math.max(150, rect.width - padX);
    const availH = Math.max(110, effectiveH - padY);
    const nextZoom = Math.min(availW / project.width, availH / project.height, 1);
    setZoom(Math.max(0.08, Number(nextZoom.toFixed(3))));
  }, [project?.width, project?.height, compactTop, setZoom]);

  useEffect(() => {
    fitToViewport();
    const onResize = () => fitToViewport();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [fitToViewport]);

  // Canvas 描画
  useEffect(() => {
    if (!project || !canvasRef.current) return;
    const canvas = canvasRef.current;
    if (canvas.width !== project.width || canvas.height !== project.height) {
      canvas.width = project.width;
      canvas.height = project.height;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderProjectToCanvas(ctx, project, loadedImages, { isExport: false });
  }, [project, loadedImages, fontTick]);

  const selectedElement = useMemo(
    () => project?.elements.find((e) => e.id === selectedId) ?? null,
    [project, selectedId]
  );

  // キーボードショートカット（矢印微調整・Undo/Redo・削除・複製）
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (inInput) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && selectedId) {
        e.preventDefault();
        duplicateElement(selectedId);
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        deleteElement(selectedId);
        return;
      }
      if (selectedElement && !selectedElement.locked) {
        const step = e.shiftKey ? 10 : 1;
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          updateElement(selectedElement.id, { x: selectedElement.x - step }, true);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          updateElement(selectedElement.id, { x: selectedElement.x + step }, true);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          updateElement(selectedElement.id, { y: selectedElement.y - step }, true);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          updateElement(selectedElement.id, { y: selectedElement.y + step }, true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId, selectedElement, undo, redo, deleteElement, duplicateElement, updateElement]);

  // Ctrl+V（クリップボード）から自前画像・透過PNG・スクショをそのまま貼り付け
  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      if (!project) return;
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (inInput) return;

      const items = Array.from(e.clipboardData?.items ?? []);
      const imgItem = items.find((it) => it.type.startsWith('image/'));
      if (!imgItem) return;
      const file = imgItem.getAsFile();
      if (!file) return;

      e.preventDefault();
      try {
        const meta = await readUploadedImageWithMeta(file, 2560);
        const assetId = await registerAsset(meta.dataUrl);
        const maxW = Math.round(project.width * 0.45);
        const maxH = Math.round(project.height * 0.45);
        const fitScale = Math.min(1, maxW / meta.width, maxH / meta.height);
        const w = Math.max(64, Math.round(meta.width * fitScale));
        const h = Math.max(64, Math.round(meta.height * fitScale));
        addElement({
          id: `img_${Math.random().toString(36).slice(2, 9)}`,
          type: 'image',
          label: '貼り付け画像',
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
        setPasteNotice('📋 クリップボードの画像を貼り付けました！');
        window.setTimeout(() => setPasteNotice(null), 2600);
      } catch {
        // ignore paste errors
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [project, registerAsset, addElement]);

  // ドラッグ・リサイズ・回転のグローバル Pointer 監視
  useEffect(() => {
    if (!dragState || !project) return;

    const onPointerMove = (e: PointerEvent) => {
      if (dragState.kind === 'move') {
        const dx = (e.clientX - dragState.startClientX) / zoom;
        const dy = (e.clientY - dragState.startClientY) / zoom;
        if (!dragState.moved && Math.hypot(dx, dy) < 2) return;
        dragState.moved = true;

        const targetEl = project.elements.find((el) => el.id === dragState.elId);
        if (!targetEl) return;

        let nextX = Math.round(dragState.originX + dx);
        let nextY = Math.round(dragState.originY + dy);

        if (snapEnabled) {
          const snapped = computeSnappedPosition(
            targetEl.id,
            nextX,
            nextY,
            targetEl.width,
            targetEl.height,
            project.width,
            project.height,
            project.elements
          );
          nextX = snapped.x;
          nextY = snapped.y;
          setGuides(snapped.guides);
        } else {
          setGuides([]);
        }
        updateElement(dragState.elId, { x: nextX, y: nextY }, false);
      } else if (dragState.kind === 'resize') {
        const dxScreen = (e.clientX - dragState.startClientX) / zoom;
        const dyScreen = (e.clientY - dragState.startClientY) / zoom;
        const rad = (-dragState.rotation * Math.PI) / 180;
        const dx = dxScreen * Math.cos(rad) - dyScreen * Math.sin(rad);
        const dy = dxScreen * Math.sin(rad) + dyScreen * Math.cos(rad);
        dragState.moved = true;

        let nextX = dragState.originX;
        let nextY = dragState.originY;
        let nextW = dragState.originW;
        let nextH = dragState.originH;
        const minSize = 36;

        if (dragState.handle.includes('e')) {
          nextW = Math.max(minSize, dragState.originW + dx);
        }
        if (dragState.handle.includes('s')) {
          nextH = Math.max(minSize, dragState.originH + dy);
        }
        if (dragState.handle.includes('w')) {
          const clampedW = Math.max(minSize, dragState.originW - dx);
          nextX = dragState.originX + (dragState.originW - clampedW);
          nextW = clampedW;
        }
        if (dragState.handle.includes('n')) {
          const clampedH = Math.max(minSize, dragState.originH - dy);
          nextY = dragState.originY + (dragState.originH - clampedH);
          nextH = clampedH;
        }

        updateElement(
          dragState.elId,
          {
            x: Math.round(nextX),
            y: Math.round(nextY),
            width: Math.round(nextW),
            height: Math.round(nextH),
          },
          false
        );
      } else if (dragState.kind === 'rotate') {
        dragState.moved = true;
        const angle = Math.atan2(
          e.clientY - dragState.centerClientY,
          e.clientX - dragState.centerClientX
        );
        let deg = dragState.originRotation + ((angle - dragState.startAngle) * 180) / Math.PI;
        // 0度・90度・180度・-90度付近で軽く吸着
        for (const snapDeg of [-180, -90, 0, 90, 180]) {
          if (Math.abs(deg - snapDeg) < 4) {
            deg = snapDeg;
            break;
          }
        }
        updateElement(dragState.elId, { rotation: Math.round(deg) }, false);
      }
    };

    const onPointerUp = () => {
      if (dragState.moved) {
        commitHistoryCheckpoint(dragState.beforeProject);
      }
      setGuides([]);
      setDragState(null);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [dragState, project, zoom, snapEnabled, updateElement, commitHistoryCheckpoint]);

  if (!project) return null;

  const clientToCanvas = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left) / zoom,
      y: (clientY - rect.top) / zoom,
    };
  };

  const finishInlineTextEdit = useCallback(() => {
    if (editingBeforeRef.current && project && editingTextId) {
      const beforeEl = editingBeforeRef.current.elements.find((e) => e.id === editingTextId);
      const afterEl = project.elements.find((e) => e.id === editingTextId);
      if (
        beforeEl &&
        afterEl &&
        beforeEl.type === 'text' &&
        afterEl.type === 'text' &&
        beforeEl.text !== afterEl.text
      ) {
        commitHistoryCheckpoint(editingBeforeRef.current);
      }
    }
    editingBeforeRef.current = null;
    setEditingTextId(null);
  }, [project, editingTextId, commitHistoryCheckpoint]);

  const handleStagePointerDown = (e: React.PointerEvent) => {
    if (editingTextId) finishInlineTextEdit();
    const { x, y } = clientToCanvas(e.clientX, e.clientY);
    const hit = hitTestElement(project.elements, x, y);
    if (!hit) {
      selectElement(null);
      return;
    }
    selectElement(hit.id);
    if (hit.locked) return;
    setDragState({
      kind: 'move',
      elId: hit.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: hit.x,
      originY: hit.y,
      beforeProject: JSON.parse(JSON.stringify(project)) as Project,
      moved: false,
    });
  };

  const handleStageDoubleClick = (e: React.MouseEvent) => {
    const { x, y } = clientToCanvas(e.clientX, e.clientY);
    const hit = hitTestElement(project.elements, x, y);
    if (!hit) return;
    selectElement(hit.id);
    if (hit.type === 'text' && !hit.locked) {
      editingBeforeRef.current = JSON.parse(JSON.stringify(project)) as Project;
      setEditingTextId(hit.id);
    } else if (hit.type === 'image') {
      replaceImageInputRef.current?.click();
    }
  };

  const startResize = (
    e: React.PointerEvent,
    el: CanvasElement,
    handle: 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w'
  ) => {
    e.stopPropagation();
    if (el.locked) return;
    setDragState({
      kind: 'resize',
      elId: el.id,
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: el.x,
      originY: el.y,
      originW: el.width,
      originH: el.height,
      rotation: el.rotation,
      beforeProject: JSON.parse(JSON.stringify(project)) as Project,
      moved: false,
    });
  };

  const startRotate = (e: React.PointerEvent, el: CanvasElement) => {
    e.stopPropagation();
    if (el.locked || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const centerClientX = rect.left + (el.x + el.width / 2) * zoom;
    const centerClientY = rect.top + (el.y + el.height / 2) * zoom;
    const startAngle = Math.atan2(e.clientY - centerClientY, e.clientX - centerClientX);
    setDragState({
      kind: 'rotate',
      elId: el.id,
      centerClientX,
      centerClientY,
      startAngle,
      originRotation: el.rotation,
      beforeProject: JSON.parse(JSON.stringify(project)) as Project,
      moved: false,
    });
  };

  const handleReplaceSelectedImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedElement || selectedElement.type !== 'image') return;
    const optimized = await optimizeUploadedImageFile(file);
    const assetId = await registerAsset(optimized);
    updateElement(selectedElement.id, { assetId }, true);
  };

  // キャンバスへの画像ドラッグ＆ドロップ
  const handleDropFile = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOverFile(false);
    const file = Array.from(e.dataTransfer.files).find((f) => f.type.startsWith('image/'));
    if (!file) return;
    const { x, y } = clientToCanvas(e.clientX, e.clientY);
    const meta = await readUploadedImageWithMeta(file, 2560);
    const assetId = await registerAsset(meta.dataUrl);

    // 未設定の画像枠の上ならそこに差し込む
    const hit = hitTestElement(project.elements, x, y);
    if (hit && hit.type === 'image') {
      updateElement(hit.id, { assetId }, true);
      selectElement(hit.id);
      return;
    }

    // 空の画像枠があれば最初の空き枠へ、なければ元比率を保って新規追加（透過PNGも枠なしでそのまま貼れる）
    const emptySlot = project.elements.find((el) => el.type === 'image' && !el.assetId);
    if (emptySlot) {
      updateElement(emptySlot.id, { assetId }, true);
      selectElement(emptySlot.id);
      return;
    }

    const maxW = Math.round(project.width * 0.46);
    const maxH = Math.round(project.height * 0.46);
    const fitScale = Math.min(1, maxW / meta.width, maxH / meta.height);
    const w = Math.max(64, Math.round(meta.width * fitScale));
    const h = Math.max(64, Math.round(meta.height * fitScale));
    const isTransparent = meta.hasTransparency;
    addElement({
      id: `img_${Math.random().toString(36).slice(2, 9)}`,
      type: 'image',
      label: isTransparent ? '透過画像・スタンプ' : 'スクショ',
      x: Math.max(10, Math.min(project.width - w - 10, Math.round(x - w / 2))),
      y: Math.max(10, Math.min(project.height - h - 10, Math.round(y - h / 2))),
      width: w,
      height: h,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      assetId,
      frameStyle: isTransparent ? 'none' : 'rounded',
      borderRadius: isTransparent ? 0 : 16,
      borderColor: '#ffffff',
      borderWidth: isTransparent ? 0 : 4,
      shadowEnabled: !isTransparent,
      cropX: 0,
      cropY: 0,
      cropZoom: 1,
      brightness: 100,
      contrast: 100,
      blur: 0,
    });
  };

  const editingTextEl =
    editingTextId
      ? (project.elements.find((e) => e.id === editingTextId && e.type === 'text') as
          | TextElement
          | undefined)
      : undefined;

  const handleStageWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.08 : -0.08;
      setZoom(Number(Math.min(2, Math.max(0.08, zoom + delta)).toFixed(3)));
    },
    [zoom, setZoom]
  );

  const displayW = Math.round(project.width * zoom);
  const displayH = Math.round(project.height * zoom);
  const toolbarInsideTop = selectedElement ? selectedElement.y * zoom < 52 : false;

  return (
    <div
      ref={containerRef}
      onWheel={handleStageWheel}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOverFile(true);
      }}
      onDragLeave={() => setIsDragOverFile(false)}
      onDrop={handleDropFile}
      className="relative flex flex-1 flex-col items-center overflow-auto bg-[#DDE4EE] p-3 select-none sm:p-4"
    >
      <div
        className={`flex flex-col items-center ${
          compactTop ? 'mt-0 lg:my-auto' : 'my-auto'
        }`}
      >
      {/* 上部ミニ操作バー（ズーム・スナップ切替） */}
      <div className="mb-3 flex flex-wrap items-center justify-center gap-2 rounded-full border border-slate-300/80 bg-white/95 px-3 py-1.5 text-xs font-bold text-slate-700 shadow-xs backdrop-blur">
        <button
          onClick={() => setZoom(zoom - 0.1)}
          title="縮小"
          className="rounded-full p-1 hover:bg-slate-100"
        >
          <ZoomOut className="h-4 w-4" />
        </button>
        <span className="w-11 text-center tabular-nums">{Math.round(zoom * 100)}%</span>
        <button
          onClick={() => setZoom(zoom + 0.1)}
          title="拡大"
          className="rounded-full p-1 hover:bg-slate-100"
        >
          <ZoomIn className="h-4 w-4" />
        </button>
        <button
          onClick={fitToViewport}
          title="画面いっぱいに合わせる"
          className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 hover:bg-slate-200"
        >
          <Maximize2 className="h-3.5 w-3.5" />
          全体表示
        </button>
        <span className="h-4 w-px bg-slate-200" />
        <button
          onClick={() => setSnapEnabled(!snapEnabled)}
          aria-label={`ピタッと整列ガイド ${snapEnabled ? 'ON' : 'OFF'}`}
          title="ピタッと整列ガイドのON/OFF"
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
            snapEnabled
              ? 'bg-blue-100 text-blue-700'
              : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
          }`}
        >
          <Magnet className="h-3.5 w-3.5" />
          ピタッと整列 {snapEnabled ? 'ON' : 'OFF'}
        </button>
      </div>

      {/* キャンバス本体 + インタラクティブ操作層 */}
      <div
        className="relative shrink-0 shadow-2xl ring-1 ring-slate-900/15"
        style={{ width: displayW, height: displayH }}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handleStagePointerDown}
          onDoubleClick={handleStageDoubleClick}
          style={{ width: displayW, height: displayH, touchAction: 'none' }}
          className="block cursor-grab active:cursor-grabbing"
        />

        {/* スナップガイド線 */}
        {guides.map((g, idx) =>
          g.orientation === 'vertical' ? (
            <div
              key={`v-${idx}`}
              className="pointer-events-none absolute top-0 bottom-0 w-[1.5px] bg-pink-500 shadow-[0_0_6px_rgba(236,72,153,0.9)]"
              style={{ left: g.position * zoom }}
            />
          ) : (
            <div
              key={`h-${idx}`}
              className="pointer-events-none absolute left-0 right-0 h-[1.5px] bg-pink-500 shadow-[0_0_6px_rgba(236,72,153,0.9)]"
              style={{ top: g.position * zoom }}
            />
          )
        )}

        {/* 選択枠・ハンドル・クイックアクションバー */}
        {selectedElement && selectedElement.visible && (
          <div
            style={{
              left: selectedElement.x * zoom,
              top: selectedElement.y * zoom,
              width: selectedElement.width * zoom,
              height: selectedElement.height * zoom,
              transform: `rotate(${selectedElement.rotation}deg)`,
              transformOrigin: 'center center',
            }}
            className="pointer-events-none absolute"
          >
            {/* 枠線 */}
            <div
              className={`h-full w-full border-2 ${
                selectedElement.locked
                  ? 'border-amber-500 border-dashed'
                  : 'border-blue-500 shadow-[0_0_0_1px_rgba(255,255,255,0.85)]'
              }`}
            />

            {/* フローティング クイック操作バー（上端付近ではズームバーと重ならないよう内側上部へ自動切替） */}
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className={`pointer-events-auto absolute left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-700 shadow-lg ${
                toolbarInsideTop ? 'top-2' : '-top-11'
              }`}
            >
              {selectedElement.type === 'image' && (
                <button
                  onClick={() => replaceImageInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-2.5 py-1 text-white hover:bg-blue-700"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  写真を選ぶ
                </button>
              )}
              <button
                onClick={() => duplicateElement(selectedElement.id)}
                title="複製"
                className="rounded-full p-1.5 hover:bg-slate-100"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => moveLayer(selectedElement.id, 'top')}
                title="いちばん前へ"
                className="rounded-full p-1.5 hover:bg-slate-100"
              >
                <ArrowUpToLine className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => toggleLock(selectedElement.id)}
                title={selectedElement.locked ? '固定を解除' : 'うっかり動かないよう固定'}
                className={`rounded-full p-1.5 ${
                  selectedElement.locked ? 'bg-amber-100 text-amber-700' : 'hover:bg-slate-100'
                }`}
              >
                {selectedElement.locked ? (
                  <Lock className="h-3.5 w-3.5" />
                ) : (
                  <Unlock className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                onClick={() => deleteElement(selectedElement.id)}
                title="削除"
                className="rounded-full p-1.5 text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* リサイズ＆回転ハンドル（ロック解除時のみ） */}
            {!selectedElement.locked && (
              <>
                {(
                  [
                    { h: 'nw', cls: '-left-2 -top-2 cursor-nwse-resize' },
                    { h: 'n', cls: 'left-1/2 -top-2 -translate-x-1/2 cursor-ns-resize' },
                    { h: 'ne', cls: '-right-2 -top-2 cursor-nesw-resize' },
                    { h: 'e', cls: '-right-2 top-1/2 -translate-y-1/2 cursor-ew-resize' },
                    { h: 'se', cls: '-right-2 -bottom-2 cursor-nwse-resize' },
                    { h: 's', cls: 'left-1/2 -bottom-2 -translate-x-1/2 cursor-ns-resize' },
                    { h: 'sw', cls: '-left-2 -bottom-2 cursor-nesw-resize' },
                    { h: 'w', cls: '-left-2 top-1/2 -translate-y-1/2 cursor-ew-resize' },
                  ] as const
                ).map(({ h, cls }) => (
                  <div
                    key={h}
                    onPointerDown={(e) => startResize(e, selectedElement, h)}
                    className={`pointer-events-auto absolute h-4 w-4 rounded-full border-2 border-blue-600 bg-white shadow-sm transition hover:scale-125 ${cls}`}
                    style={{ touchAction: 'none' }}
                  />
                ))}

                {/* 回転ハンドル */}
                <div
                  onPointerDown={(e) => startRotate(e, selectedElement)}
                  title="ドラッグで回転"
                  className="pointer-events-auto absolute -bottom-9 left-1/2 flex h-7 w-7 -translate-x-1/2 cursor-grab items-center justify-center rounded-full border-2 border-blue-600 bg-white text-blue-600 shadow-md hover:scale-110 active:cursor-grabbing"
                  style={{ touchAction: 'none' }}
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </div>
              </>
            )}
          </div>
        )}

        {/* ダブルクリック直接文字編集オーバーレイ（Escapeで確定・Undo履歴対応） */}
        {editingTextEl && (
          <textarea
            autoFocus
            value={editingTextEl.text}
            onChange={(e) => updateElement(editingTextEl.id, { text: e.target.value }, false)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                finishInlineTextEdit();
              }
            }}
            onBlur={finishInlineTextEdit}
            style={{
              left: editingTextEl.x * zoom,
              top: editingTextEl.y * zoom,
              width: Math.max(180, editingTextEl.width * zoom),
              height: Math.max(70, editingTextEl.height * zoom),
              fontFamily: `"${editingTextEl.fontFamily}", sans-serif`,
              fontSize: Math.max(14, Math.round(editingTextEl.fontSize * zoom * 0.72)),
            }}
            className="absolute z-40 resize-none rounded-lg border-2 border-blue-600 bg-white/95 p-2 text-slate-900 shadow-xl focus:outline-none"
          />
        )}

        {/* ファイルドラッグオーバー時の案内 */}
        {isDragOverFile && (
          <div className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center rounded-lg border-4 border-dashed border-blue-500 bg-blue-600/20 backdrop-blur-[2px]">
            <div className="rounded-2xl bg-white px-6 py-4 text-center shadow-xl">
              <p className="text-base font-extrabold text-blue-700">
                ここにスクショをドロップして配置！
              </p>
            </div>
          </div>
        )}
      </div>

      {/* クリップボード貼り付け完了トースト */}
      {pasteNotice && (
        <div className="pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900/95 px-4 py-2 text-xs font-extrabold text-white shadow-xl">
          {pasteNotice}
        </div>
      )}

      {/* 下部ワンポイント操作ヒント（回転ハンドルと重ならないよう余白を確保） */}
      <p className="mt-10 hidden text-center text-[11px] font-medium text-slate-600 sm:block">
        💡 ドラッグで自由移動・四隅で大きさ変更・下の丸で回転・Ctrl＋Vで自前画像や透過PNGを直接貼り付け・Ctrl＋ホイールで拡大縮小OK
      </p>
      <p className="mt-6 text-center text-[11px] font-medium text-slate-600 sm:hidden">
        💡 タップで選択・指ドラッグで移動・下のメニューから写真や文字を編集できます
      </p>
      </div>

      <input
        ref={replaceImageInputRef}
        type="file"
        accept="image/*"
        onChange={handleReplaceSelectedImage}
        className="hidden"
      />
    </div>
  );
};
