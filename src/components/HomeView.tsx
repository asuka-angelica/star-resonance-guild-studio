import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Copy,
  Download,
  FileUp,
  FolderOpen,
  HelpCircle,
  Image as ImageIcon,
  LayoutGrid,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  ASPECT_CONFIG,
  AspectRatio,
  DEFAULT_GUILD_INFO,
  DEFAULT_NEW_YEAR_INFO,
  DEFAULT_SS_EVENT_INFO,
  GuildInfo,
  InfoCardTheme,
  Project,
  ProjectSummary,
} from '../types/editor';
import { RetouchView } from './RetouchView';
import { TEMPLATES, TemplateDefinition } from '../constants/templates';
import { DESIGN_THEMES } from '../constants/designThemes';
import { INFO_CARD_THEME_PRESETS } from '../constants/infoCardThemes';
import {
  deleteProjectFromDb,
  getAssetsForProject,
  getProjectFromDb,
  listProjectsFromDb,
  loadMyGuildPreset,
  readUploadedImageWithMeta,
  saveAssetToDb,
  saveProjectToDb,
} from '../storage/projectDb';
import { exportProjectFile, importProjectFile } from '../storage/projectFile';
import { renderThumbnailDataUrl } from '../engine/canvasRenderer';

interface HomeViewProps {
  onOpenProject: (project: Project, assets: Record<string, string>) => void;
}

// モジュールキャッシュ（編集画面からホームに戻った際に0msでテンプレートサムネを表示）
let cachedTemplateThumbs: Record<string, string> = {};
let cachedThumbsWithFonts = false;

export const HomeView: React.FC<HomeViewProps> = ({ onOpenProject }) => {
  const [savedProjects, setSavedProjects] = useState<ProjectSummary[]>([]);
  const [savedReady, setSavedReady] = useState(false);
  const [myGuildPreset, setMyGuildPreset] = useState<GuildInfo | null>(null);
  const [filter, setFilter] = useState<
    'all' | 'poster' | 'recruit' | 'ss-event' | 'new-year' | 'free' | 'collection' | 'scene' | 'magazine'
  >('all');
  const [themeSubFilter, setThemeSubFilter] = useState<'all' | InfoCardTheme>('all');
  const [showAllThemesInAllTab, setShowAllThemesInAllTab] = useState(false);
  const [ratioFilter, setRatioFilter] = useState<'all' | AspectRatio>('all');
  const [templateSearch, setTemplateSearch] = useState('');
  const [showGuide, setShowGuide] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [isDraggingProjectFile, setIsDraggingProjectFile] = useState(false);
  const [templateThumbs, setTemplateThumbs] =
    useState<Record<string, string>>(cachedTemplateThumbs);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [retouchFile, setRetouchFile] = useState<File>();
  const originalSsInputRef = useRef<HTMLInputElement>(null);

  // 現在表示中のテンプレートを優先して実物Canvas縮小プレビューを段階生成＆キャッシュ
  useEffect(() => {
    if (!savedReady) return;
    let cancelled = false;
    const timers: number[] = [];

    const displayedIds = new Set<string>();
    const activeFiltered = TEMPLATES.filter((t) => {
      const matchesCat =
        filter === 'collection'
          ? !!t.designTheme
          : filter === 'magazine'
            ? t.collectionGroup === 'magazine'
            : filter === 'scene'
              ? t.collectionGroup === 'scene'
              : filter === 'all' || t.category === filter;
      if (!matchesCat) return false;
      if (filter === 'collection' && themeSubFilter !== 'all' && t.designTheme !== themeSubFilter) {
        return false;
      }
      if (ratioFilter !== 'all' && t.aspectRatio !== ratioFilter) return false;
      const q = templateSearch.trim().toLowerCase();
      if (q) {
        const hay = `${t.name} ${t.description} ${t.tags.join(' ')} ${t.aspectRatio}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const visibleThemeIds =
      filter === 'all' && !showAllThemesInAllTab && !templateSearch.trim() && ratioFilter === 'all'
        ? new Set(DESIGN_THEMES.slice(0, 6).map((th) => th.id))
        : null;

    const priorityTemplates = activeFiltered.filter(
      (tpl) => !visibleThemeIds || !tpl.designTheme || visibleThemeIds.has(tpl.designTheme)
    );
    priorityTemplates.forEach((t) => displayedIds.add(t.id));

    const renderIncrementally = (forceAll: boolean) => {
      const queue = forceAll
        ? [...priorityTemplates]
        : priorityTemplates.filter((tpl) => !cachedTemplateThumbs[tpl.id]);
      if (queue.length === 0) return;

      let idx = 0;
      const step = () => {
        if (cancelled) return;
        const batchEnd = Math.min(queue.length, idx + 8);
        const nextMap: Record<string, string> = { ...cachedTemplateThumbs };
        for (; idx < batchEnd; idx++) {
          const tpl = queue[idx];
          try {
            nextMap[tpl.id] = renderThumbnailDataUrl(tpl.buildProject(), {});
          } catch {
            // ignore
          }
        }
        cachedTemplateThumbs = nextMap;
        setTemplateThumbs(nextMap);
        if (idx < queue.length) {
          const t = window.setTimeout(step, 10);
          timers.push(t);
        }
      };

      const startTimer = window.setTimeout(step, 8);
      timers.push(startTimer);
    };

    renderIncrementally(false);

    if (!cachedThumbsWithFonts && document.fonts && document.fonts.ready) {
      document.fonts.ready
        .then(() => {
          if (cancelled || cachedThumbsWithFonts) return;
          cachedThumbsWithFonts = true;
          renderIncrementally(true);
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [savedReady, filter, themeSubFilter, ratioFilter, templateSearch, showAllThemesInAllTab]);

  const refreshList = async () => {
    try {
      const [list, preset] = await Promise.all([listProjectsFromDb(), loadMyGuildPreset()]);
      setSavedProjects(list);
      setMyGuildPreset(preset);
    } catch (err) {
      console.error(err);
    } finally {
      setSavedReady(true);
    }
  };

  useEffect(() => {
    refreshList();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const handleStartTemplate = async (tpl: TemplateDefinition) => {
    const project = tpl.buildProject(myGuildPreset ?? undefined);
    await saveProjectToDb(project);
    onOpenProject(project, {});
  };

  const handleStartFromOriginalSs = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) await openOriginal(file);
  };

  const openOriginal = async (file: File) => {
    try {
      const meta = await readUploadedImageWithMeta(file);
      const assetId = `asset_${Math.random().toString(36).slice(2, 10)}`;
      await saveAssetToDb(assetId, meta.dataUrl);
      const now = Date.now();
      const baseName = file.name.replace(/\.[^.]+$/, '').slice(0, 28) || '元SS加工';
      const project: Project = {
        id: `proj_${Math.random().toString(36).slice(2, 9)}`,
        name: `${baseName} (${meta.width}×${meta.height})`,
        aspectRatio: 'original',
        width: meta.width,
        height: meta.height,
        createdAt: now,
        updatedAt: now,
        guildInfo: { ...DEFAULT_GUILD_INFO, ...(myGuildPreset ?? {}) },
        ssEventInfo: { ...DEFAULT_SS_EVENT_INFO },
        newYearInfo: { ...DEFAULT_NEW_YEAR_INFO },
        background: {
          type: 'solid',
          color: '#0f172a',
          gradientFrom: '#0f172a',
          gradientTo: '#1e293b',
          gradientAngle: 135,
          imageZoom: 1,
          imageOffsetX: 0,
          imageOffsetY: 0,
          imageBlur: 0,
          imageBrightness: 100,
          overlayType: 'none',
          overlayColor: '#020617',
          overlayOpacity: 0,
        },
        elements: [
          {
            id: `img_${Math.random().toString(36).slice(2, 9)}`,
            type: 'image',
            label: '元のスクショ',
            x: 0,
            y: 0,
            width: meta.width,
            height: meta.height,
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
          },
        ],
      };
      await saveProjectToDb(project);
      onOpenProject(project, { [assetId]: meta.dataUrl });
    } catch (err) {
      if (retouchFile) throw err;
      showToast(err instanceof Error ? err.message : '画像の読み込みに失敗しました');
    }
  };

  const handleResumeProject = async (id: string) => {
    const project = await getProjectFromDb(id);
    if (!project) {
      showToast('作品データが見つかりませんでした');
      return;
    }
    const assets = await getAssetsForProject(project);
    onOpenProject(project, assets);
  };

  const handleDuplicateAndOpen = async (id: string) => {
    const original = await getProjectFromDb(id);
    if (!original) return;
    const assets = await getAssetsForProject(original);
    const now = Date.now();
    const copy: Project = {
      ...(JSON.parse(JSON.stringify(original)) as Project),
      id: `proj_${Math.random().toString(36).slice(2, 9)}`,
      name: `${original.name} (使いまわし)`,
      createdAt: now,
      updatedAt: now,
    };
    await saveProjectToDb(copy);
    onOpenProject(copy, assets);
  };

  const handleExportSavedProject = async (id: string) => {
    const project = await getProjectFromDb(id);
    if (!project) return;
    const assets = await getAssetsForProject(project);
    exportProjectFile(project, assets);
    showToast('プロジェクトファイル（.srguild.json）を保存しました');
  };

  const handleDeleteProject = async (id: string, name: string) => {
    if (!window.confirm(`「${name}」を削除しますか？（元に戻せません）`)) return;
    await deleteProjectFromDb(id);
    await refreshList();
    showToast('作品を削除しました');
  };

  const handleImportFileObj = async (file: File) => {
    try {
      const { project, assets } = await importProjectFile(file);
      onOpenProject(project, assets);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'ファイルの読み込みに失敗しました');
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await handleImportFileObj(file);
  };

  const handleDropProjectFile = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingProjectFile(false);
    const file = Array.from(e.dataTransfer.files).find((f) => f.name.endsWith('.json'));
    if (!file) {
      showToast('.srguild.json ファイルをドロップしてください');
      return;
    }
    await handleImportFileObj(file);
  };

  const normalizedQuery = templateSearch.trim().toLowerCase();
  const filteredTemplates = TEMPLATES.filter((t) => {
    const matchesCat =
      filter === 'collection'
        ? !!t.designTheme
        : filter === 'magazine'
          ? t.collectionGroup === 'magazine'
          : filter === 'scene'
            ? t.collectionGroup === 'scene'
            : filter === 'all' || t.category === filter;
    if (!matchesCat) return false;
    if (filter === 'collection' && themeSubFilter !== 'all' && t.designTheme !== themeSubFilter) {
      return false;
    }
    if (ratioFilter !== 'all' && t.aspectRatio !== ratioFilter) return false;
    if (normalizedQuery) {
      const hay = `${t.name} ${t.description} ${t.tags.join(' ')} ${t.aspectRatio}`.toLowerCase();
      if (!hay.includes(normalizedQuery)) return false;
    }
    return true;
  });

  const themeGroups = DESIGN_THEMES.map((theme) => {
    const preset = INFO_CARD_THEME_PRESETS.find((p) => p.id === theme.id);
    return {
      id: theme.id,
      name: preset?.name ?? theme.label,
      vibe: preset?.vibe ?? '',
      description: preset?.description ?? '',
      swatchBg: preset?.swatchBg ?? theme.colors[0],
      swatchAccent: preset?.swatchAccent ?? theme.colors[2],
      templates: filteredTemplates.filter((t) => t.designTheme === theme.id),
    };
  }).filter((g) => g.templates.length > 0);

  const classicFilteredTemplates = filteredTemplates.filter(
    (t) => !t.designTheme && t.collectionGroup !== 'scene' && t.collectionGroup !== 'magazine'
  );
  const magazineFilteredTemplates = filteredTemplates.filter(
    (t) => t.collectionGroup === 'magazine'
  );
  const sceneFilteredTemplates = filteredTemplates.filter((t) => t.collectionGroup === 'scene');
  const useGroupedThemeView =
    (filter === 'collection' || (filter === 'all' && !normalizedQuery && ratioFilter === 'all')) &&
    themeGroups.length > 0;

  const renderTemplateCard = (tpl: TemplateDefinition) => {
    const thumb = templateThumbs[tpl.id];
    const cleanTags = tpl.tags.filter((tag) => !/^(16:9|4:5|9:16|1:1)(\s|$)/.test(tag));
    return (
      <div
        key={tpl.id}
        className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-blue-400 hover:shadow-md"
      >
        <div
          onClick={() => handleStartTemplate(tpl)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleStartTemplate(tpl);
            }
          }}
          className={`relative flex h-40 cursor-pointer items-center justify-center overflow-hidden p-2.5 ${
            thumb ? 'bg-slate-900' : `bg-gradient-to-br ${tpl.accentGradient}`
          }`}
        >
          {thumb ? (
            <img
              src={thumb}
              alt={tpl.name}
              className="max-h-full max-w-full rounded object-contain shadow-md"
            />
          ) : (
            <div className="rounded-lg bg-black/45 px-3 py-1.5 text-xs font-bold text-white">
              プレビュー準備中...
            </div>
          )}
          <span className="absolute left-2.5 top-2.5 rounded-full bg-slate-950/80 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-xs">
            {ASPECT_CONFIG[tpl.aspectRatio].shortLabel}
          </span>
          <div className="absolute right-2.5 top-2.5 flex gap-1">
            {cleanTags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-white/95 px-2 py-0.5 text-[10px] font-extrabold text-slate-800 shadow-xs"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between p-3.5">
          <div>
            <h3
              onClick={() => handleStartTemplate(tpl)}
              className="cursor-pointer text-sm font-extrabold text-slate-900 hover:text-blue-600"
            >
              {tpl.name}
            </h3>
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
              {tpl.description}
            </p>
          </div>
          <button
            onClick={() => handleStartTemplate(tpl)}
            className="mt-3 w-full rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-blue-600"
          >
            このテンプレートで作る
          </button>
        </div>
      </div>
    );
  };

  const formatDate = (ts: number) => {
    const d = new Date(ts);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  if (retouchFile) {
    return (
      <RetouchView
        file={retouchFile}
        onExit={() => setRetouchFile(undefined)}
        onEdit={openOriginal}
      />
    );
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingProjectFile(true);
      }}
      onDragLeave={() => setIsDraggingProjectFile(false)}
      onDrop={handleDropProjectFile}
      className="relative min-h-screen bg-[#F5F7FB] text-slate-800"
    >
      {isDraggingProjectFile && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-blue-600/20 backdrop-blur-[2px]">
          <div className="rounded-2xl border-4 border-dashed border-blue-500 bg-white px-8 py-6 text-center shadow-2xl">
            <p className="text-lg font-extrabold text-blue-700">
              ここに保存ファイル（.srguild.json）をドロップして再開！
            </p>
          </div>
        </div>
      )}
      {/* ヘッダー */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-sky-500 text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                  レゾぱれ
                </h1>
                <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-extrabold text-sky-700">
                  #レゾぱれ
                </span>
              </div>
              <p className="text-xs text-slate-500">
                スタレゾ向け非公式SS加工・ギルド募集＆イベントカードメーカー
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {myGuildPreset && (
              <span className="hidden items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 sm:inline-flex">
                <Users className="h-3.5 w-3.5" />
                記憶中: {myGuildPreset.guildName}
              </span>
            )}
            <button
              onClick={() => fileInputRef.current?.click()}
              aria-label="保存ファイル（.srguild.json）を読み込む"
              title="保存ファイル（.srguild.json）を読み込む"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              <FileUp className="h-4 w-4 text-blue-600" />
              <span className="hidden sm:inline">ファイル読込</span>
            </button>
            <button
              onClick={() => setShowGuide(true)}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-100 px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-200"
            >
              <HelpCircle className="h-4 w-4" />
              <span>使い方</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.srguild.json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6">
        {/* 3つの大きな目的スタートカード */}
        <section className="space-y-4">
          <div className="text-center sm:text-left">
            <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
              作りたい画像を選んでスタート
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              選んだあとも、文字・写真・募集要項はすべてマウスや指のドラッグで自由に配置できます。
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <button
              onClick={() => handleStartTemplate(TEMPLATES[0])}
              className="group flex flex-col justify-between rounded-2xl border-2 border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-blue-500 hover:shadow-md"
            >
              <div>
                <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition">
                  <ImageIcon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-extrabold text-slate-900">ギルド宣伝ポスター</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  スクショ全面に、おしゃれなフォントや発光・袋文字を自由に配置してギルドをアピール！
                </p>
              </div>
              <span className="mt-4 inline-flex items-center text-sm font-bold text-blue-600 group-hover:translate-x-1 transition">
                宣伝ポスターを作る →
              </span>
            </button>

            <button
              onClick={() => handleStartTemplate(TEMPLATES[1])}
              className="group flex flex-col justify-between rounded-2xl border-2 border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-blue-500 hover:shadow-md"
            >
              <div>
                <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition">
                  <Users className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-extrabold text-slate-900">メンバー募集カード</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  透過ガラス・かわいい・ポップ・和風・雑誌風など{INFO_CARD_THEME_PRESETS.length}種の要項デザインでギルドIDや活動内容を整理！
                </p>
              </div>
              <span className="mt-4 inline-flex items-center text-sm font-bold text-indigo-600 group-hover:translate-x-1 transition">
                募集カードを作る →
              </span>
            </button>

            <button
              onClick={() => {
                const ssTpl = TEMPLATES.find((t) => t.category === 'ss-event') ?? TEMPLATES[0];
                handleStartTemplate(ssTpl);
              }}
              className="group flex flex-col justify-between rounded-2xl border-2 border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-pink-500 hover:shadow-md"
            >
              <div>
                <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-pink-50 text-pink-600 group-hover:bg-pink-600 group-hover:text-white transition">
                  <Camera className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-extrabold text-slate-900">SS集会・撮影会告知</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  日時・集合場所・指定Ch・ドレスコード・タイムテーブルをまとめた撮影会フライヤー！
                </p>
              </div>
              <span className="mt-4 inline-flex items-center text-sm font-bold text-pink-600 group-hover:translate-x-1 transition">
                SS集会告知を作る →
              </span>
            </button>

            <button
              onClick={() => handleStartTemplate(TEMPLATES[TEMPLATES.length - 1])}
              className="group flex flex-col justify-between rounded-2xl border-2 border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-amber-500 hover:shadow-md"
            >
              <div>
                <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600 group-hover:bg-amber-500 group-hover:text-white transition">
                  <Plus className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-extrabold text-slate-900">白紙から自由に作る</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  枠にとらわれず、背景・複数スクショ・文字・バッジをゼロから思い通りに配置したい方に。
                </p>
              </div>
              <span className="mt-4 inline-flex items-center text-sm font-bold text-amber-600 group-hover:translate-x-1 transition">
                白紙ではじめる →
              </span>
            </button>
          </div>

          {/* 手元のSS1枚からすぐ開始（文字と飾り ／ SSレタッチ） */}
          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            <div className="flex flex-col gap-2 rounded-xl border border-sky-200 bg-sky-50 p-2.5 sm:p-4">
              <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-sky-900">
                <ImageIcon className="h-4 w-4 shrink-0" />文字と飾り
              </h2>
              <p className="flex-1 text-xs leading-relaxed text-slate-700">
                元の縦横比で文字やスタンプを追加。長辺は最大2560px。
              </p>
              <button
                type="button"
                onClick={() => originalSsInputRef.current?.click()}
                className="min-h-11 rounded-lg bg-blue-600 px-1 text-xs font-bold text-white hover:bg-blue-700"
              >
                <span className="max-sm:sr-only">元のSSサイズから始める</span>
                <span className="sm:hidden" aria-hidden="true">SSに文字を入れる</span>
              </button>
              <input
                ref={originalSsInputRef}
                type="file"
                accept="image/*"
                aria-label="元のSSサイズから始める画像を選択"
                onChange={handleStartFromOriginalSs}
                className="hidden"
              />
            </div>
            <div className="flex flex-col gap-2 rounded-xl border border-indigo-200 bg-indigo-50 p-2.5 sm:p-4">
              <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-indigo-900">
                <Sparkles className="h-4 w-4 shrink-0" />SSレタッチ
              </h2>
              <p className="flex-1 text-xs leading-relaxed text-slate-700">
                瞳の光や背景ぼかしで仕上げて、原寸PNGで保存。
              </p>
              <label className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg bg-indigo-600 px-1 text-xs font-bold text-white hover:bg-indigo-700 focus-within:ring-2">
                SSをレタッチ
                <input
                  className="sr-only"
                  aria-label="レタッチするSSを選択"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    setRetouchFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>

          {/* 小さく設置：季節の年賀状ポストモード */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-red-200/80 bg-gradient-to-r from-red-50/90 via-amber-50/80 to-red-50/70 px-4 py-2.5 shadow-2xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-red-700 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-100">
                🎍 年賀状ポストモード
              </span>
              <span className="text-xs font-bold text-slate-700">
                スクショ1枚でX向けの年賀状風カード（4:5）をサクッと作成
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => {
                  const tpl = TEMPLATES.find((t) => t.id === 'newyear-card-washi');
                  if (tpl) handleStartTemplate(tpl);
                }}
                className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-extrabold text-red-800 shadow-2xs transition hover:bg-red-700 hover:text-white"
              >
                紅白はがき風で作る →
              </button>
              <button
                onClick={() => {
                  const tpl = TEMPLATES.find((t) => t.id === 'newyear-card-fullbleed');
                  if (tpl) handleStartTemplate(tpl);
                }}
                className="rounded-lg border border-amber-400 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-900 shadow-2xs transition hover:bg-amber-600 hover:text-white"
              >
                全面SS金箔で作る →
              </button>
            </div>
          </div>
        </section>

        {/* 前回のつづき・使いまわし（自動保存済みの作品） */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                <FolderOpen className="h-5 w-5 text-blue-600" />
                前回のつづき・使いまわし（保存した作品）
              </h2>
              <p className="text-xs text-slate-500">
                完全ローカル完結・PC内に自動保存されます。保存ファイル（.srguild.json）はこの画面にドラッグ＆ドロップでも読み込めます。
              </p>
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-sm font-bold text-blue-700 hover:bg-blue-100"
            >
              <FileUp className="h-4 w-4" />
              保存ファイル（.srguild.json）を読み込む
            </button>
          </div>

          {savedProjects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <p className="text-sm font-bold text-slate-600">まだ保存された作品はありません</p>
              <p className="mt-1 text-xs text-slate-500">
                上のメニューや下のテンプレートから作成を始めると、ここに自動で保存されます。
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {savedProjects.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
                >
                  <button
                    onClick={() => handleResumeProject(item.id)}
                    className="relative flex aspect-video w-full items-center justify-center overflow-hidden bg-slate-900 text-left"
                  >
                    {item.thumbnailDataUrl ? (
                      <img
                        src={item.thumbnailDataUrl}
                        alt={item.name}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <div className="text-xs font-bold text-slate-400">プレビュー生成待ち</div>
                    )}
                    <span className="absolute right-2 top-2 rounded-md bg-black/70 px-2 py-0.5 text-[11px] font-bold text-white">
                      {ASPECT_CONFIG[item.aspectRatio].shortLabel}
                    </span>
                  </button>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <h3 className="truncate text-base font-extrabold text-slate-900">
                        {item.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        更新: {formatDate(item.updatedAt)}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        onClick={() => handleResumeProject(item.id)}
                        className="flex-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700"
                      >
                        つづきを編集
                      </button>
                      <button
                        onClick={() => handleDuplicateAndOpen(item.id)}
                        aria-label="複製して使いまわす"
                        title="元の作品を残したまま複製して使いまわす"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        複製して使う
                      </button>
                      <button
                        onClick={() => handleExportSavedProject(item.id)}
                        title="バックアップ・共有用ファイル(.srguild.json)として保存"
                        className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white p-2 text-slate-600 hover:bg-slate-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteProject(item.id, item.name)}
                        title="この作品を削除"
                        className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 p-2 text-rose-600 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* テンプレート一覧 */}
        <section className="space-y-4 pb-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                <LayoutGrid className="h-5 w-5 text-blue-600" />
                デザインテンプレートから選ぶ
              </h2>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-extrabold text-blue-700">
                {filteredTemplates.length}件表示 / 全{TEMPLATES.length}種
              </span>
            </div>

            <div className="flex flex-wrap gap-1 rounded-xl bg-slate-200/70 p-1">
              {(
                [
                  { id: 'all', label: 'すべて' },
                  { id: 'poster', label: '宣伝ポスター' },
                  { id: 'recruit', label: 'メンバー募集' },
                  { id: 'ss-event', label: 'SS集会・撮影会' },
                  { id: 'scene', label: 'シーン別・交流' },
                  { id: 'magazine', label: '📖 雑誌風' },
                  { id: 'collection', label: `テーマ別（${DESIGN_THEMES.length}種）` },
                  { id: 'new-year', label: '🎍 年賀状' },
                  { id: 'free', label: '自由加工・白紙' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setFilter(tab.id);
                    if (tab.id !== 'collection') setThemeSubFilter('all');
                  }}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                    filter === tab.id
                      ? tab.id === 'magazine'
                        ? 'bg-rose-600 text-white shadow-sm'
                        : tab.id === 'collection'
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : tab.id === 'scene'
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* キーワード検索＆サイズ（縦横比）クイック絞り込みバー */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-2xs">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={templateSearch}
                onChange={(e) => setTemplateSearch(e.target.value)}
                placeholder="テンプレートを雰囲気・用途でさがす（例：ゆめかわ、ゴシック、透過、和風）"
                aria-label="テンプレートを検索"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-7 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
              {templateSearch && (
                <button
                  type="button"
                  onClick={() => setTemplateSearch('')}
                  aria-label="検索をクリア"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <label htmlFor="home-ratio-filter" className="text-[11px] font-bold text-slate-500">
                サイズ:
              </label>
              <select
                id="home-ratio-filter"
                value={ratioFilter}
                onChange={(e) => setRatioFilter(e.target.value as 'all' | AspectRatio)}
                aria-label="サイズで絞り込む"
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-none"
              >
                <option value="all">すべてのサイズ</option>
                <option value="16:9">横長 16:9</option>
                <option value="4:5">縦長 4:5</option>
                <option value="9:16">スマホ縦 9:16</option>
                <option value="1:1">正方形 1:1</option>
              </select>
            </div>
          </div>

          {/* テーマ別選択時のクイック絞り込みピル（コンパクトスクロール枠） */}
          {filter === 'collection' && (
            <div className="space-y-2 rounded-2xl border border-indigo-200/80 bg-indigo-50/50 px-3.5 py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold text-indigo-900">
                  テーマで絞る（全{DESIGN_THEMES.length}テーマ・上の検索欄でも絞り込めます）
                </span>
                <button
                  type="button"
                  onClick={() => setThemeSubFilter('all')}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                    themeSubFilter === 'all'
                      ? 'bg-indigo-600 text-white shadow-2xs'
                      : 'bg-white text-slate-700 hover:bg-indigo-100'
                  }`}
                >
                  全{DESIGN_THEMES.length}テーマ ({DESIGN_THEMES.length * 3})
                </button>
              </div>
              <div className="flex max-h-[108px] flex-wrap items-center gap-1.5 overflow-y-auto pr-1">
                {DESIGN_THEMES.map((theme) => {
                  const preset = INFO_CARD_THEME_PRESETS.find((p) => p.id === theme.id);
                  const active = themeSubFilter === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => setThemeSubFilter(theme.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                        active
                          ? 'border-indigo-600 bg-indigo-600 text-white shadow-2xs'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-slate-300/80"
                        style={{
                          background: `linear-gradient(135deg, ${preset?.swatchBg ?? theme.colors[0]} 50%, ${preset?.swatchAccent ?? theme.colors[2]} 50%)`,
                        }}
                      />
                      {preset?.name ?? theme.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {filteredTemplates.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <p className="text-sm font-bold text-slate-700">
                条件に一致するテンプレートが見つかりませんでした
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setThemeSubFilter('all');
                  setRatioFilter('all');
                  setTemplateSearch('');
                }}
                className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-blue-700"
              >
                絞り込みをリセット
              </button>
            </div>
          ) : useGroupedThemeView ? (
            <div className="space-y-8">
              {/* すべてタブ時：1. 定番・イベント系テンプレート */}
              {filter === 'all' && classicFilteredTemplates.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-slate-800">
                      ⭐ 定番・イベントテンプレート（{classicFilteredTemplates.length}種）
                    </h3>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {classicFilteredTemplates.map(renderTemplateCard)}
                  </div>
                </div>
              )}

              {/* すべてタブ時：2. シーン別・交流レイアウト（20種） */}
              {filter === 'all' && sceneFilteredTemplates.length > 0 && (
                <div className="space-y-3 border-t border-slate-200 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold text-emerald-950">
                        📸 シーン別・交流レイアウト（全{sceneFilteredTemplates.length}種）
                      </h3>
                      <p className="text-xs text-slate-500">
                        入団前Q&amp;A・夜の進行表・撮影のしおり・フレンド名刺・周年記念・横撮り縦ポスター・コーデ解説など用途特化デザイン。
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFilter('scene')}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-800 hover:bg-emerald-100"
                    >
                      シーン別だけ表示 →
                    </button>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {sceneFilteredTemplates.map(renderTemplateCard)}
                  </div>
                </div>
              )}

              {/* すべてタブ時：3. ファッション雑誌風 */}
              {filter === 'all' && magazineFilteredTemplates.length > 0 && (
                <div className="space-y-3 border-t border-slate-200 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold text-rose-950">
                        📖 ファッション雑誌風（全{magazineFilteredTemplates.length}種：表紙{magazineFilteredTemplates.length - 1}種＋見開き1種）
                      </h3>
                      <p className="text-xs text-slate-500">
                        甘辛Y2Kストリート『CRUSH』・原宿ZINEスクラップ・クールアーバン『NEO VIBE』（各3枚入り）やモード・ガーリー表紙、本の綴じ目影付き見開きコーデ特集。
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFilter('magazine')}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-extrabold text-rose-800 hover:bg-rose-100"
                    >
                      雑誌風だけ表示 →
                    </button>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {magazineFilteredTemplates.map(renderTemplateCard)}
                  </div>
                </div>
              )}

              {/* 世界観テーマ別：テーマごとに「ギルド募集(4:5) / SS集会(9:16) / 自由加工(1:1)」の3枚1行でスッキリ整理 */}
              <div className="space-y-5">
                {filter === 'all' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-5">
                    <div>
                      <h3 className="text-base font-extrabold text-indigo-950">
                        🎨 世界観テーマ別コレクション（全{DESIGN_THEMES.length * 3}種：{DESIGN_THEMES.length}テーマ×3サイズ）
                      </h3>
                      <p className="text-xs text-slate-500">
                        テーマごとに「ギルド募集（4:5）」「SS集会（9:16）」「自由加工（1:1）」の3種類をそろえています。
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFilter('collection')}
                      className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-extrabold text-indigo-700 hover:bg-indigo-100"
                    >
                      テーマ別（{DESIGN_THEMES.length}種）で探す →
                    </button>
                  </div>
                )}

                {(filter === 'all' && !showAllThemesInAllTab ? themeGroups.slice(0, 6) : themeGroups).map((group) => (
                  <div
                    key={group.id}
                    className="space-y-3 rounded-2xl border border-slate-200/80 bg-white/75 p-4 shadow-2xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-5 w-5 shrink-0 rounded-full border border-slate-300 shadow-2xs"
                          style={{
                            background: `linear-gradient(135deg, ${group.swatchBg} 50%, ${group.swatchAccent} 50%)`,
                          }}
                        />
                        <span className="text-sm font-extrabold text-slate-900">{group.name}</span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold text-slate-600">
                          {group.vibe}
                        </span>
                        <span className="hidden text-xs text-slate-500 sm:inline">
                          — {group.description}
                        </span>
                      </div>
                      <span className="text-[11px] font-bold text-slate-400">
                        4:5 募集 ／ 9:16 SS集会 ／ 1:1 自由加工
                      </span>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {group.templates.map(renderTemplateCard)}
                    </div>
                  </div>
                ))}

                {filter === 'all' && !showAllThemesInAllTab && themeGroups.length > 6 && (
                  <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/40 p-5 text-center">
                    <button
                      type="button"
                      onClick={() => setShowAllThemesInAllTab(true)}
                      className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-indigo-700"
                    >
                      残り{themeGroups.length - 6}テーマ（{(themeGroups.length - 6) * 3}種）をすべて表示
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilter('collection')}
                      className="rounded-xl border border-indigo-300 bg-white px-4 py-2.5 text-xs font-extrabold text-indigo-700 transition hover:bg-indigo-50"
                    >
                      テーマ別タブでピルから探す →
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredTemplates.map(renderTemplateCard)}
            </div>
          )}
        </section>
      </main>

      {/* 非公式ファンツール免責フッター */}
      <footer className="mt-8 border-t border-slate-200 bg-white/80 px-4 py-6 text-center text-[11px] leading-relaxed text-slate-500">
        <p className="mx-auto max-w-3xl">
          ※本ツールは非公式のファンメイドツールであり、ゲーム運営・権利元とは一切関係ありません。
          『ブループロトコル：スターレゾナンス（BLUE PROTOCOL: STAR RESONANCE）』に関する著作権・商標権その他一切の権利は各権利者に帰属します。
        </p>
        <p className="mx-auto mt-1 max-w-3xl">
          スクリーンショットの加工・SNS投稿は、公式の利用規約・ガイドラインに従って非営利の範囲でお楽しみください（元のSSに公式表記がある場合は消さないようご注意ください）。
        </p>
      </footer>

      {/* 使い方モーダル */}
      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="かんたん3ステップの使い方"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-lg font-extrabold text-slate-900">かんたん3ステップの使い方</h3>
              <button
                onClick={() => setShowGuide(false)}
                aria-label="閉じる"
                title="閉じる"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
                <span>閉じる</span>
              </button>
            </div>
            <ol className="mt-4 space-y-3 text-sm text-slate-700">
              <li className="rounded-xl bg-blue-50/70 p-3">
                <strong className="text-blue-700">① 型（テンプレート）を選ぶ</strong>
                <p className="mt-0.5 text-xs text-slate-600">
                  「宣伝ポスター」や「メンバー募集カード」を選ぶだけで、すぐ使える配置が開きます。
                </p>
              </li>
              <li className="rounded-xl bg-indigo-50/70 p-3">
                <strong className="text-indigo-700">② スクショと文字を自由に編集</strong>
                <p className="mt-0.5 text-xs text-slate-600">
                  スクショ枠をクリックして画像を選び、文字はダブルクリックで書き換え可能。ドラッグで移動・拡大縮小・回転も自由自在です。
                </p>
              </li>
              <li className="rounded-xl bg-emerald-50/70 p-3">
                <strong className="text-emerald-700">③ 画像を保存＆前回の使いまわし</strong>
                <p className="mt-0.5 text-xs text-slate-600">
                  完成画像は高画質PNGで保存でき、X投稿用テキストも自動作成。作業内容は自動保存され、専用ファイル（.srguild.json）で別端末へも引き継げます。
                </p>
              </li>
            </ol>
            <div className="mt-5 flex justify-end">
              <button
                onClick={() => setShowGuide(false)}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
              >
                わかりました
              </button>
            </div>
          </div>
        </div>
      )}

      {/* トースト通知 */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
};
