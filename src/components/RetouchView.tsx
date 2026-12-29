import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Download, Eye, Hand, Minus, Plus, Redo2, Undo2 } from 'lucide-react';
import { defaults, Edit, Point, renderRetouch, Settings, Stroke, Tool } from '../engine/retouch';
import { MAX_EDITOR_DIMENSION, readUploadedImageWithMeta } from '../storage/projectDb';
import './retouch.css';

const tabs = ['基本', '色別', '光', '瞳', '背景', 'ブラシ', '署名', 'レシピ'] as const;
type Tab = typeof tabs[number];
const initial: Edit = { settings: defaults, strokes: [] };
const origin = { x: 0, y: 0, zoom: 1 };
const recipeKey = 'srgs_retouch_recipes_v1';
const logoKey = 'srgs_retouch_logo_v1';
interface Recipe { name: string; settings: Settings }
type Numeric = Exclude<keyof Settings, 'rimColor'>;
type Props = { file: File; onExit: () => void; onEdit: (file: File) => Promise<void> };

function loadRecipes(): Recipe[] {
  try {
    const saved = JSON.parse(localStorage.getItem(recipeKey) || '[]');
    return Array.isArray(saved) ? saved.filter((r) => r?.settings && typeof r.name === 'string') : [];
  } catch { return []; }
}

function range(name: string, value: number, change: (n: number) => void, min = 0, max = 100, step = 1) {
  return (
    <label className="rt-range">
      {name}
      <input type="range" min={min} max={max} step={step} value={value}
        aria-label={name} onChange={(e) => change(Number(e.target.value))} />
      <output>{value}</output>
    </label>
  );
}

export function RetouchView({ file, onExit, onEdit }: Props) {
  const [image, setImage] = useState<HTMLImageElement>();
  const [edit, setEdit] = useState(initial);
  const [past, setPast] = useState<Edit[]>([]);
  const [future, setFuture] = useState<Edit[]>([]);
  const [tab, setTab] = useState<Tab>('基本');
  const [tool, setTool] = useState<Tool>('bright');
  const [hand, setHand] = useState(false);
  const [compare, setCompare] = useState(false);
  const [mask, setMask] = useState(true);
  const [star, setStar] = useState(true);
  const [color, setColor] = useState('#ffffff');
  const [size, setSize] = useState(10);
  const [opacity, setOpacity] = useState(70);
  const [view, setView] = useState(origin);
  const [recipes, setRecipes] = useState(loadRecipes);
  const [recipeName, setRecipeName] = useState('');
  const [savedLogo, setSavedLogo] = useState<HTMLImageElement>();
  const [busy, setBusy] = useState(false);
  const [downloadName, setDownloadName] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const canvas = useRef<HTMLCanvasElement>(null);
  const loupe = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const logoInput = useRef<HTMLInputElement>(null);
  const stroke = useRef<Stroke | undefined>(undefined);
  const pointers = useRef(new Map<number, Point>());
  const lastChange = useRef({ key: '', time: 0 });
  const moving = useRef(false);
  const drawing = ['光', '瞳', '背景', 'ブラシ'].includes(tab) && !hand;
  const scale = image ? Math.min(1, 1440 / Math.max(image.naturalWidth, image.naturalHeight)) : 1;
  const w = image ? Math.max(1, Math.round(image.naturalWidth * scale)) : 1;
  const h = image ? Math.max(1, Math.round(image.naturalHeight * scale)) : 1;
  // 縮小は画像の読み込み時に一度だけ行い、比較・取り消しも同じ画素を使う。
  const preview = useMemo(() => {
    if (!image || scale === 1) return image;
    const source = document.createElement('canvas');
    source.width = w;
    source.height = h;
    const context = source.getContext('2d');
    if (!context) return image;
    context.drawImage(image, 0, 0, w, h);
    return source;
  }, [image, scale, w, h]);
  const s = edit.settings;
  const protectedArea = edit.strokes.some((item) => item.tool === 'protect');

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => setImage(img);
    img.onerror = () => setError('画像を開けませんでした。PNGやJPEGをお試しください。');
    img.src = url;
    try {
      const src = localStorage.getItem(logoKey);
      if (src?.startsWith('data:image/')) {
        const logo = new Image();
        logo.onload = () => setSavedLogo(logo);
        logo.src = src;
      }
    } catch { /* 保存不可の環境でも加工可能 */ }
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(''), 3500);
    return () => clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    if (!preview) return;
    const id = requestAnimationFrame(() => {
      if (!canvas.current) return;
      try {
        renderRetouch(canvas.current, preview, compare ? initial : edit, !compare && tab === '背景' && mask);
      } catch { setError('プレビューを作成できません。画像サイズをご確認ください。'); }
    });
    return () => cancelAnimationFrame(id);
  }, [preview, edit, compare, tab, mask]);

  function commit(next: Edit, key = '') {
    const now = Date.now();
    const last = lastChange.current;
    if (!key || key !== last.key || now - last.time > 600) {
      setPast((items) => [...items.slice(-39), edit]);
    }
    lastChange.current = { key, time: now };
    setEdit(next);
    setFuture([]);
  }

  function undo(redo = false) {
    const from = redo ? future : past;
    if (!from.length) return;
    lastChange.current.key = '';
    setEdit(from[from.length - 1]);
    (redo ? setFuture : setPast)(from.slice(0, -1));
    (redo ? setPast : setFuture)((items) => [...items, edit]);
  }

  useEffect(() => {
    const target = stage.current!;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      if (!image || busy || stroke.current) return;
      const delta = event.deltaY * (event.deltaMode === 0 ? 1 : 16);
      zoomBy(Math.exp(-Math.max(-300, Math.min(300, delta)) / 500), 0, 0,
        { x: event.clientX, y: event.clientY });
    };
    const onKey = (event: KeyboardEvent) => {
      if (busy || stroke.current || event.isComposing || event.altKey || !(event.ctrlKey || event.metaKey)) return;
      if (event.target instanceof HTMLElement &&
        (event.target.isContentEditable || event.target.matches('textarea, input[type=text]'))) return;
      const key = event.key.toLowerCase();
      if (key !== 'z' && key !== 'y') return;
      event.preventDefault();
      undo(key === 'y' || event.shiftKey);
    };
    target.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKey);
    return () => {
      target.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
    };
  }, [busy, image, edit, past, future]);

  function choose(next: Tab) {
    setTab(next);
    setHand(false);
    setMask(true);
    const options: Partial<Record<Tab, [Tool, number, number]>> = {
      光: ['light', 65, 38], 瞳: ['eye', 2, 100], 背景: ['protect', 12, 100], ブラシ: ['bright', 8, 40],
    };
    const option = options[next];
    if (option) {
      setTool(option[0]);
      setSize(option[1]);
      setOpacity(option[2]);
    }
  }

  function zoomBy(factor: number, dx = 0, dy = 0, focus?: Point) {
    const rect = stage.current!.getBoundingClientRect();
    const photo = canvas.current?.parentElement;
    const baseW = photo?.clientWidth || rect.width;
    const baseH = photo?.clientHeight || rect.height;
    setView((v) => {
      const zoom = Math.max(1, Math.min(12, v.zoom * factor));
      if (zoom === 1) return origin;
      const limit = (n: number, width: number) => Math.max(-Math.max(0, width), Math.min(Math.max(0, width), n));
      const k = zoom / v.zoom;
      const fx = focus ? focus.x - rect.left - rect.width / 2 : 0;
      const fy = focus ? focus.y - rect.top - rect.height / 2 : 0;
      return {
        zoom,
        x: limit(v.x * k + dx + fx * (1 - k), (baseW * zoom - rect.width) / 2),
        y: limit(v.y * k + dy + fy * (1 - k), (baseH * zoom - rect.height) / 2),
      };
    });
  }

  useEffect(() => {
    const reset = () => setView(origin);
    window.addEventListener('orientationchange', reset);
    return () => window.removeEventListener('orientationchange', reset);
  }, []);

  function point(e: React.PointerEvent): Point {
    const box = canvas.current!.getBoundingClientRect();
    return { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height };
  }

  function clearGuide() {
    if (loupe.current) loupe.current.hidden = true;
    const guide = overlay.current!;
    guide.getContext('2d')?.clearRect(0, 0, w, h);
  }

  function guide(p: Point) {
    const path = stroke.current!;
    const ctx = overlay.current!.getContext('2d')!;
    const last = path.points.at(-1) ?? p;
    const tap = tool === 'eye' || tool === 'light';
    if (tap) clearGuide();
    ctx.strokeStyle = tool === 'erase' ? '#f43f5e' : tool === 'protect' ? '#2dd4bf' : color;
    ctx.lineCap = 'round';
    ctx.lineWidth = size * Math.min(w, h) / 100;
    ctx.beginPath();
    ctx.moveTo((tap ? p : last).x * w, (tap ? p : last).y * h);
    ctx.lineTo(p.x * w + 0.001, p.y * h);
    ctx.stroke();
    // 指で隠れる位置を反対側の拡大鏡で確認する。
    const lens = loupe.current!;
    const glass = lens.getContext('2d')!;
    const bounds = canvas.current!.getBoundingClientRect();
    const stageRect = stage.current!.getBoundingClientRect();
    const side = Math.max(12, 40 * w / bounds.width);
    lens.hidden = false;
    lens.style.left = bounds.left + p.x * bounds.width < stageRect.left + stageRect.width / 2
      ? 'calc(100% - 104px)' : '8px';
    glass.clearRect(0, 0, 192, 192);
    glass.drawImage(canvas.current!, p.x * w - side / 2, p.y * h - side / 2, side, side, 0, 0, 192, 192);
    glass.strokeStyle = '#111827';
    glass.beginPath();
    glass.arc(96, 96, Math.min(93, Math.max(4, ctx.lineWidth * 96 / side)), 0, Math.PI * 2);
    glass.lineWidth = 5;
    glass.stroke();
    glass.lineWidth = 2;
    glass.strokeStyle = 'white';
    glass.stroke();
    glass.fillStyle = '#ff4466';
    glass.fillRect(94, 94, 4, 4);
    if (tap) path.points = [p];
    else path.points.push(p);
  }

  function down(e: React.PointerEvent<HTMLDivElement>) {
    if (!image || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moving.current = !drawing || pointers.current.size > 1;
    if (moving.current) {
      stroke.current = undefined;
      clearGuide();
      return;
    }
    const p = point(e);
    if (p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1) return;
    stroke.current = { tool, color, size, opacity, star, points: [] };
    guide(p);
  }

  function move(e: React.PointerEvent) {
    const active = pointers.current;
    const prev = active.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    active.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (active.size === 2) {
      const other = [...active.entries()].find(([id]) => id !== e.pointerId)![1];
      const old = Math.hypot(prev.x - other.x, prev.y - other.y);
      if (old > 1) zoomBy(Math.hypot(e.clientX - other.x, e.clientY - other.y) / old, dx / 2, dy / 2,
        { x: (prev.x + other.x) / 2, y: (prev.y + other.y) / 2 });
    } else if (moving.current) zoomBy(1, dx, dy);
    else if (stroke.current) guide(point(e));
  }

  function finish(e: React.PointerEvent) {
    if (!pointers.current.delete(e.pointerId)) return;
    clearGuide();
    if (stroke.current && e.type === 'pointerup') {
      commit({ ...edit, strokes: [...edit.strokes, stroke.current] });
    }
    stroke.current = undefined;
  }

  async function output(editor = false) {
    if (!image || busy) return;
    setBusy(true);
    const full = document.createElement('canvas');
    try {
      await new Promise((resolve) => setTimeout(resolve, 40));
      // 通常編集ではPNG化の前に縮小し、原寸の作業面と中間画像の確保を避ける。
      const ratio = editor
        ? Math.min(1, MAX_EDITOR_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight))
        : 1;
      full.width = Math.max(1, Math.round(image.naturalWidth * ratio));
      full.height = Math.max(1, Math.round(image.naturalHeight * ratio));
      renderRetouch(full, image, edit);
      const blob = await new Promise<Blob | null>((resolve) => full.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error();
      const name = file.name.replace(/\.[^.]+$/, '') + '-retouch.png';
      if (editor) await onEdit(new File([blob], name, { type: 'image/png' }));
      else {
        const a = document.createElement('a');
        a.download = name;
        a.href = URL.createObjectURL(blob);
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        setDownloadName(name);
      }
    } catch { setMessage('書き出せませんでした。画像サイズや空き容量をご確認ください。'); }
    finally { full.width = 0; setBusy(false); }
  }

  async function registerLogo(f?: File) {
    if (!f) return;
    try {
      const meta = await readUploadedImageWithMeta(f, 640);
      const logo = new Image();
      logo.src = meta.dataUrl;
      await logo.decode();
      setSavedLogo(logo);
      commit({ ...edit, logo: { image: logo, width: 18, opacity: 85, left: false } });
      try {
        localStorage.setItem(logoKey, meta.dataUrl);
        setMessage('署名をこの端末に登録しました');
      } catch { setMessage('署名は今回の編集のみ有効です'); }
    } catch { setMessage('署名画像を読み込めませんでした'); }
  }

  function saveRecipes(next: Recipe[]) {
    try {
      localStorage.setItem(recipeKey, JSON.stringify(next));
      setRecipes(next);
      setRecipeName('');
      setMessage('レシピを更新しました');
    } catch { setMessage('端末に保存できませんでした'); }
  }

  const clearTools: Partial<Record<Tab, Tool[]>> = {
    光: ['light'], 瞳: ['eye'], ブラシ: ['bright', 'dark', 'pen'], 背景: ['protect', 'erase'],
  };
  const group = clearTools[tab];
  const toEditor = (
    <button disabled={!image || busy} onClick={() => output(true)}>文字入れ（通常編集）へ</button>
  );

  const slider = (name: string, key: Numeric, min = 0) =>
    range(name, s[key], (n) => commit({ ...edit, settings: { ...s, [key]: n } }, key), min);
  const option = (name: string, value: Tool) =>
    <button aria-pressed={tool === value && !hand} onClick={() => { setTool(value); setHand(false); }}>{name}</button>;
  const brush = (
    <>
      {range('太さ', size, setSize, 0.1, tab === '瞳' ? 12 : tab === '光' ? 150 : 50, 0.1)}
      {tab !== '背景' && range('濃さ', opacity, setOpacity, 1)}
      {['eye', 'light', 'pen'].includes(tool) && (
        <label className="rt-row">色<input type="color" value={color} onChange={(e) => setColor(e.target.value)} /></label>
      )}
    </>
  );

  return (
    <div className="rt">
      <header>
        <button aria-label="ホームに戻る" onClick={() => {
          if (edit === initial || confirm('レタッチを終了しますか？ 編集中の内容は失われます。')) onExit();
        }}><ArrowLeft /></button>
        <h1>SSレタッチ</h1>
        <button aria-label="取り消す" disabled={!past.length} onClick={() => undo()}><Undo2 /></button>
        <button aria-label="やり直す" disabled={!future.length} onClick={() => undo(true)}><Redo2 /></button>
        <button className="rt-primary" disabled={!image || busy} onClick={() => output()}><Download />PNG保存</button>
      </header>
      <main>
        <div className="rt-stage" ref={stage} onPointerDown={down} onPointerMove={move}
          onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}>
          {image ? (
            <div className="rt-photo" style={{
              aspectRatio: w / h, width: 'min(100cqw, ' + (w / h * 100) + 'cqh)',
              transform: 'translate(' + view.x + 'px,' + view.y + 'px) scale(' + view.zoom + ')',
              cursor: drawing ? 'crosshair' : 'grab',
            }}>
              <canvas ref={canvas} width={w} height={h} aria-label="レタッチプレビュー" />
              <canvas ref={overlay} width={w} height={h} aria-hidden="true" />
            </div>
          ) : <span>{error || '読み込み中…'}</span>}
          <canvas className="rt-loupe" aria-hidden="true" ref={loupe} width={192} height={192} hidden />
          {compare && <span className="rt-before">加工前</span>}
        </div>
        <div className="rt-bar">
          <button aria-label="縮小" onClick={() => zoomBy(0.67)}><Minus /></button>
          <button aria-label="全体表示" onClick={() => setView(origin)}>{Math.round(view.zoom * 100)}%</button>
          <button aria-label="拡大" onClick={() => zoomBy(1.5)}><Plus /></button>
          <button aria-label="移動モード" aria-pressed={hand} onClick={() => setHand(!hand)}><Hand /></button>
          <button className="rt-compare" onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setCompare(true); }}
            onLostPointerCapture={() => setCompare(false)} onPointerUp={() => setCompare(false)}
            onPointerCancel={() => setCompare(false)} onBlur={() => setCompare(false)}
            onKeyDown={(e) => { if (e.key === ' ') setCompare(true); }} onKeyUp={() => setCompare(false)}>
            <Eye />長押し比較
          </button>
        </div>
      </main>
      <aside>
        <nav aria-label="加工ツール">
          {tabs.map((name) => <button key={name} aria-pressed={tab === name}
            onClick={(e) => {
              choose(name);
              e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            }}>{name}</button>)}
        </nav>
        <section key={tab}>
          {hand && <p>移動中です。手のボタンをもう一度押すと描けます。</p>}
          {tab === '基本' && <>
            <p>{image && image.naturalWidth + ' × ' + image.naturalHeight}　ピンチで拡大・２本指で移動</p>
            <div className="rt-row">{toEditor}</div>
            <p>通常編集へは１枚の画像にまとめて渡します（長辺最大{MAX_EDITOR_DIMENSION}px）。レタッチ中の自動保存はありません。</p>
            {slider('明るさ', 'exposure', -100)}
            {slider('暗い部分', 'shadows', -100)}
            {slider('コントラスト', 'contrast', -100)}
            {slider('鮮やかさ', 'saturation', -100)}
            {slider('色温度', 'temperature', -100)}
            {slider('粒子', 'grain')}
            <button onClick={() => commit(initial)}>すべてリセット</button>
          </>}
          {tab === '色別' && <>
            <p>色ごとに鮮やかさを調整します。</p>
            {slider('赤系', 'red', -100)}{slider('緑系', 'green', -100)}{slider('青系', 'blue', -100)}
          </>}
          {tab === '光' && <>
            {slider('ふんわり発光', 'bloom')}
            {slider('光る明るさ', 'threshold')}
            {slider('広がり', 'spread')}
            <p>光を足す場所をタップ。太さと色は次の光源に反映されます。</p>
            {brush}
          </>}
          {tab === '瞳' && <>
            <p>ピンチで拡大し、瞳をタップ。指を離すまで位置を調整できます。</p>
            <div className="rt-row">
              <button aria-pressed={star} onClick={() => setStar(true)}>十字の光</button>
              <button aria-pressed={!star} onClick={() => setStar(false)}>丸い光</button>
            </div>
            {brush}
          </>}
          {tab === '背景' && <>
            <p>{protectedArea ? '緑の保護色は保存されません。' : 'ぼかしたくない人物を指で塗ってください。'}</p>
            <div className="rt-row">
              {option('人物を保護', 'protect')}{option('消す', 'erase')}
              <button aria-pressed={mask} onClick={() => setMask(!mask)}>保護色</button>
            </div>
            {brush}
            {slider('背景ぼかし', 'blur')}
            {slider('輪郭発光', 'rim')}
            <label className="rt-row">輪郭の色<input type="color" value={s.rimColor}
              onChange={(e) => commit({ ...edit, settings: { ...s, rimColor: e.target.value } }, 'rimColor')} /></label>
          </>}
          {tab === 'ブラシ' && <>
            <p>加工したい部分だけをなぞります。太さと濃さは次の一筆に反映されます。</p>
            <div className="rt-row">{option('明るく', 'bright')}{option('暗く', 'dark')}{option('加筆', 'pen')}</div>
            {brush}
          </>}
          {tab === '署名' && <>
            <p>自作の透過PNGなどを１枚、このブラウザに登録できます。</p>
            <input hidden ref={logoInput} type="file" accept="image/png,image/webp,image/jpeg"
              onChange={(e) => { registerLogo(e.target.files?.[0]); e.target.value = ''; }} />
            <div className="rt-row">
              <button onClick={() => logoInput.current?.click()}>署名を登録</button>
              {savedLogo && <button onClick={() => commit({ ...edit, logo: edit.logo ? undefined :
                { image: savedLogo, width: 18, left: false, opacity: 85 } })}>{edit.logo ? '非表示' : '署名を表示'}</button>}
            </div>
            {edit.logo && <>
              {range('横幅', edit.logo.width, (width) => commit({ ...edit, logo: { ...edit.logo!, width } }, 'width'), 3, 60)}
              {range('濃さ', edit.logo.opacity, (opacity) => commit({ ...edit, logo: { ...edit.logo!, opacity } }, 'opacity'))}
              <button onClick={() => commit({ ...edit, logo: { ...edit.logo!, left: !edit.logo!.left } })}>
                {edit.logo.left ? '右下へ' : '左下へ'}
              </button>
            </>}
            {savedLogo && <button onClick={() => {
              try { localStorage.removeItem(logoKey); } catch { setMessage('登録を解除できませんでした'); return; }
              setSavedLogo(undefined);
              commit({ ...edit, logo: undefined });
            }}>登録解除</button>}
          </>}
          {tab === 'レシピ' && <>
            <p>補正の数値と輪郭色をこのブラウザに保存。写真・署名・筆跡・保護範囲は含みません。</p>
            <div className="rt-row">
              <input type="text" aria-label="レシピ名" placeholder="レシピ名" maxLength={32}
                value={recipeName} onChange={(e) => setRecipeName(e.target.value)} />
              <button disabled={!recipeName.trim()} onClick={() => {
                const name = recipeName.trim();
                if (recipes.some((r) => r.name === name) && !confirm('同名のレシピを上書きしますか？')) return;
                saveRecipes([{ name, settings: s }, ...recipes.filter((r) => r.name !== name)]);
              }}>保存</button>
            </div>
            {recipes.map((r) => <div className="rt-row" key={r.name}>
              <button className="rt-recipe" onClick={() => {
                commit({ ...edit, settings: { ...defaults, ...r.settings } });
                setMessage('レシピを適用しました');
              }}>{r.name}</button>
              <button onClick={() => { if (confirm('レシピを削除しますか？')) saveRecipes(recipes.filter((item) => item !== r)); }}>削除</button>
            </div>)}
          </>}
          {group && (
            <button disabled={!edit.strokes.some((item) => group.includes(item.tool))}
              onClick={() => commit({ ...edit, strokes: edit.strokes.filter((item) => !group.includes(item.tool)) })}>
              {tab === '背景' ? '保護範囲' : tab === '光' ? '追加した光' : tab === '瞳' ? '瞳の光' : 'ブラシの筆跡'}をクリア
            </button>
          )}
        </section>
      </aside>
      {message && <div role="status">{message}</div>}
      {downloadName && (
        <div className="rt-download" role="status">
          <strong>原寸PNGのダウンロードを開始しました</strong>
          <p>{downloadName}</p>
          <p>ブラウザの「ダウンロード」をご確認ください。スマホでは「ファイル」や、保存方法によっては「写真」に入ります。</p>
          <div className="rt-row">
            {toEditor}
            <button onClick={() => setDownloadName('')}>閉じる</button>
          </div>
        </div>
      )}
      {busy && <div className="rt-busy">書き出し中…</div>}
    </div>
  );
}
