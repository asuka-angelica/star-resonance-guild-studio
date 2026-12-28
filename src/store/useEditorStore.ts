import { create } from 'zustand';
import {
  ASPECT_CONFIG,
  AspectRatio,
  AssetMap,
  BackgroundConfig,
  CanvasElement,
  DEFAULT_NEW_YEAR_INFO,
  DEFAULT_SS_EVENT_INFO,
  GuildInfo,
  NewYearInfo,
  Project,
  SsEventInfo,
} from '../types/editor';
import { saveAssetToDb, saveProjectToDb } from '../storage/projectDb';
import { loadImagesFromAssets } from '../engine/exporter';
import { renderThumbnailDataUrl } from '../engine/canvasRenderer';

const MAX_HISTORY = 50;

interface EditorState {
  project: Project | null;
  assets: AssetMap;
  selectedId: string | null;
  zoom: number;
  snapEnabled: boolean;
  saveStatus: 'idle' | 'saving' | 'saved';
  historyPast: Project[];
  historyFuture: Project[];

  openProject: (project: Project, assets: AssetMap) => void;
  closeProject: () => void;
  selectElement: (id: string | null) => void;
  setZoom: (zoom: number) => void;
  setSnapEnabled: (enabled: boolean) => void;
  setProjectName: (name: string) => void;
  setAspectRatio: (ratio: AspectRatio) => void;
  setCanvasSize: (
    width: number,
    height: number,
    aspectRatio?: AspectRatio,
    fitImageElementId?: string
  ) => void;

  addElement: (el: CanvasElement) => void;
  updateElement: (id: string, patch: Partial<CanvasElement>, recordHistory?: boolean) => void;
  commitHistoryCheckpoint: (beforeProject: Project) => void;
  deleteElement: (id: string) => void;
  duplicateElement: (id: string) => void;
  moveLayer: (id: string, direction: 'top' | 'up' | 'down' | 'bottom') => void;
  toggleLock: (id: string) => void;
  toggleVisible: (id: string) => void;

  updateBackground: (patch: Partial<BackgroundConfig>, recordHistory?: boolean) => void;
  updateGuildInfo: (patch: Partial<GuildInfo>, syncTextElements?: boolean) => void;
  updateSsEventInfo: (patch: Partial<SsEventInfo>, syncTextElements?: boolean) => void;
  updateNewYearInfo: (patch: Partial<NewYearInfo>, syncTextElements?: boolean) => void;
  registerAsset: (dataUrl: string) => Promise<string>;

  undo: () => void;
  redo: () => void;
  saveNow: () => Promise<void>;
}

let autoSaveTimer: number | null = null;

function scheduleAutoSave(get: () => EditorState, set: (partial: Partial<EditorState>) => void) {
  set({ saveStatus: 'saving' });
  if (autoSaveTimer !== null) window.clearTimeout(autoSaveTimer);
  autoSaveTimer = window.setTimeout(async () => {
    await get().saveNow();
  }, 650);
}

function renderTemplateText(
  template: string,
  info: GuildInfo,
  ssInfo?: SsEventInfo,
  nyInfo?: NewYearInfo
): string {
  const ss = ssInfo ?? DEFAULT_SS_EVENT_INFO;
  const ny = nyInfo ?? DEFAULT_NEW_YEAR_INFO;
  return template
    .replaceAll('{{guildName}}', info.guildName)
    .replaceAll('{{guildId}}', info.guildId)
    .replaceAll('{{guildLevel}}', info.guildLevel)
    .replaceAll('{{memberCount}}', info.memberCount)
    .replaceAll('{{activeHours}}', info.activeHours)
    .replaceAll('{{playstyle}}', info.playstyle)
    .replaceAll('{{vcPolicy}}', info.vcPolicy)
    .replaceAll('{{quota}}', info.quota)
    .replaceAll('{{contact}}', info.contact)
    .replaceAll('{{eventTitle}}', ss.eventTitle)
    .replaceAll('{{eventDate}}', ss.eventDate)
    .replaceAll('{{location}}', ss.location)
    .replaceAll('{{channel}}', ss.channel)
    .replaceAll('{{dressCode}}', ss.dressCode)
    .replaceAll('{{host}}', ss.host)
    .replaceAll('{{hashtag}}', ss.hashtag)
    .replaceAll('{{nyYear}}', ny.year)
    .replaceAll('{{nyGreeting}}', ny.greeting)
    .replaceAll('{{nyMessage}}', ny.message)
    .replaceAll('{{nySender}}', ny.sender)
    .replaceAll('{{nyStamp}}', ny.stamp);
}

function cloneProject(p: Project): Project {
  return JSON.parse(JSON.stringify(p)) as Project;
}

export const useEditorStore = create<EditorState>((set, get) => ({
  project: null,
  assets: {},
  selectedId: null,
  zoom: 0.55,
  snapEnabled: true,
  saveStatus: 'idle',
  historyPast: [],
  historyFuture: [],

  openProject: (project, assets) => {
    const cloned = cloneProject(project);
    const firstEditableText = cloned.elements.find(
      (e) => e.type === 'text' && e.visible && !e.locked
    );
    set({
      project: cloned,
      assets: { ...assets },
      selectedId: firstEditableText ? firstEditableText.id : null,
      historyPast: [],
      historyFuture: [],
      saveStatus: 'saved',
    });
  },

  closeProject: () => {
    if (autoSaveTimer !== null) {
      window.clearTimeout(autoSaveTimer);
      autoSaveTimer = null;
    }
    set({
      project: null,
      assets: {},
      selectedId: null,
      historyPast: [],
      historyFuture: [],
      saveStatus: 'idle',
    });
  },

  selectElement: (id) => set({ selectedId: id }),
  setZoom: (zoom) => set({ zoom: Math.max(0.1, Math.min(2, zoom)) }),
  setSnapEnabled: (enabled) => set({ snapEnabled: enabled }),

  setProjectName: (name) => {
    const { project } = get();
    if (!project) return;
    set({
      project: { ...project, name, updatedAt: Date.now() },
    });
    scheduleAutoSave(get, set);
  },

  setAspectRatio: (ratio) => {
    const { project, historyPast } = get();
    if (!project || project.aspectRatio === ratio) return;
    if (ratio === 'original') {
      set({
        project: { ...project, aspectRatio: 'original', updatedAt: Date.now() },
      });
      scheduleAutoSave(get, set);
      return;
    }
    const prev = cloneProject(project);
    const dim = ASPECT_CONFIG[ratio];
    const scaleX = dim.width / project.width;
    const scaleY = dim.height / project.height;
    const uniformScale = Math.min(scaleX, scaleY);

    const nextElements = project.elements.map((el) => {
      const nextW = Math.round(el.width * scaleX);
      const nextH = Math.round(el.height * scaleY);
      const nextX = Math.round(el.x * scaleX);
      const nextY = Math.round(el.y * scaleY);
      if (el.type === 'text') {
        return {
          ...el,
          x: nextX,
          y: nextY,
          width: Math.max(80, nextW),
          height: Math.max(40, nextH),
          fontSize: Math.max(16, Math.round(el.fontSize * uniformScale)),
        };
      }
      return {
        ...el,
        x: nextX,
        y: nextY,
        width: Math.max(40, nextW),
        height: Math.max(30, nextH),
      };
    });

    set({
      project: {
        ...project,
        aspectRatio: ratio,
        width: dim.width,
        height: dim.height,
        elements: nextElements,
        updatedAt: Date.now(),
      },
      historyPast: [...historyPast.slice(-(MAX_HISTORY - 1)), prev],
      historyFuture: [],
    });
    scheduleAutoSave(get, set);
  },

  setCanvasSize: (rawWidth, rawHeight, aspectRatio = 'original', fitImageElementId) => {
    const { project, historyPast } = get();
    if (!project) return;
    const nextWidth = Math.max(200, Math.min(2560, Math.round(rawWidth)));
    const nextHeight = Math.max(200, Math.min(2560, Math.round(rawHeight)));
    if (
      project.width === nextWidth &&
      project.height === nextHeight &&
      project.aspectRatio === aspectRatio &&
      !fitImageElementId
    ) {
      return;
    }
    const prev = cloneProject(project);
    const scaleX = nextWidth / project.width;
    const scaleY = nextHeight / project.height;
    const uniformScale = Math.min(scaleX, scaleY);

    const nextElements = project.elements.map((el) => {
      if (fitImageElementId && el.id === fitImageElementId && el.type === 'image') {
        return {
          ...el,
          x: 0,
          y: 0,
          width: nextWidth,
          height: nextHeight,
          rotation: 0,
          frameStyle: 'none' as const,
          borderRadius: 0,
          borderWidth: 0,
          shadowEnabled: false,
          cropX: 0,
          cropY: 0,
          cropZoom: 1,
        };
      }
      const nextW = Math.round(el.width * scaleX);
      const nextH = Math.round(el.height * scaleY);
      const nextX = Math.round(el.x * scaleX);
      const nextY = Math.round(el.y * scaleY);
      if (el.type === 'text') {
        return {
          ...el,
          x: nextX,
          y: nextY,
          width: Math.max(80, nextW),
          height: Math.max(40, nextH),
          fontSize: Math.max(16, Math.round(el.fontSize * uniformScale)),
        };
      }
      return {
        ...el,
        x: nextX,
        y: nextY,
        width: Math.max(40, nextW),
        height: Math.max(30, nextH),
      };
    });

    set({
      project: {
        ...project,
        aspectRatio,
        width: nextWidth,
        height: nextHeight,
        elements: nextElements,
        updatedAt: Date.now(),
      },
      historyPast: [...historyPast.slice(-(MAX_HISTORY - 1)), prev],
      historyFuture: [],
    });
    scheduleAutoSave(get, set);
  },

  addElement: (el) => {
    const { project, historyPast } = get();
    if (!project) return;
    const prev = cloneProject(project);
    set({
      project: {
        ...project,
        elements: [...project.elements, el],
        updatedAt: Date.now(),
      },
      selectedId: el.id,
      historyPast: [...historyPast.slice(-(MAX_HISTORY - 1)), prev],
      historyFuture: [],
    });
    scheduleAutoSave(get, set);
  },

  updateElement: (id, patch, recordHistory = true) => {
    const { project, historyPast } = get();
    if (!project) return;
    const prev = recordHistory ? cloneProject(project) : null;
    const nextElements = project.elements.map((el) => {
      if (el.id !== id) return el;
      const merged = { ...el, ...patch } as CanvasElement;
      // ユーザーが文字を手動編集したらテンプレート自動上書きを解除して手入力を優先
      if ((merged.type === 'text' || merged.type === 'badge') && 'text' in patch && !('textTemplate' in patch)) {
        merged.textTemplate = undefined;
      }
      return merged;
    });
    set({
      project: { ...project, elements: nextElements, updatedAt: Date.now() },
      ...(prev
        ? {
            historyPast: [...historyPast.slice(-(MAX_HISTORY - 1)), prev],
            historyFuture: [],
          }
        : {}),
    });
    scheduleAutoSave(get, set);
  },

  commitHistoryCheckpoint: (beforeProject) => {
    const { historyPast } = get();
    set({
      historyPast: [...historyPast.slice(-(MAX_HISTORY - 1)), beforeProject],
      historyFuture: [],
    });
    scheduleAutoSave(get, set);
  },

  deleteElement: (id) => {
    const { project, selectedId, historyPast } = get();
    if (!project) return;
    const prev = cloneProject(project);
    set({
      project: {
        ...project,
        elements: project.elements.filter((el) => el.id !== id),
        updatedAt: Date.now(),
      },
      selectedId: selectedId === id ? null : selectedId,
      historyPast: [...historyPast.slice(-(MAX_HISTORY - 1)), prev],
      historyFuture: [],
    });
    scheduleAutoSave(get, set);
  },

  duplicateElement: (id) => {
    const { project, historyPast } = get();
    if (!project) return;
    const target = project.elements.find((el) => el.id === id);
    if (!target) return;
    const prev = cloneProject(project);
    const copy: CanvasElement = {
      ...(JSON.parse(JSON.stringify(target)) as CanvasElement),
      id: `${target.type}_${Math.random().toString(36).slice(2, 9)}`,
      label: `${target.label} (コピー)`,
      x: Math.min(project.width - 60, target.x + 32),
      y: Math.min(project.height - 60, target.y + 32),
      locked: false,
    };
    set({
      project: {
        ...project,
        elements: [...project.elements, copy],
        updatedAt: Date.now(),
      },
      selectedId: copy.id,
      historyPast: [...historyPast.slice(-(MAX_HISTORY - 1)), prev],
      historyFuture: [],
    });
    scheduleAutoSave(get, set);
  },

  moveLayer: (id, direction) => {
    const { project, historyPast } = get();
    if (!project) return;
    const idx = project.elements.findIndex((el) => el.id === id);
    if (idx === -1) return;
    const prev = cloneProject(project);
    const arr = [...project.elements];
    const [item] = arr.splice(idx, 1);
    if (direction === 'top') arr.push(item);
    else if (direction === 'bottom') arr.unshift(item);
    else if (direction === 'up') arr.splice(Math.min(arr.length, idx + 1), 0, item);
    else if (direction === 'down') arr.splice(Math.max(0, idx - 1), 0, item);

    set({
      project: { ...project, elements: arr, updatedAt: Date.now() },
      historyPast: [...historyPast.slice(-(MAX_HISTORY - 1)), prev],
      historyFuture: [],
    });
    scheduleAutoSave(get, set);
  },

  toggleLock: (id) => {
    const { project } = get();
    if (!project) return;
    const target = project.elements.find((el) => el.id === id);
    if (!target) return;
    get().updateElement(id, { locked: !target.locked }, true);
  },

  toggleVisible: (id) => {
    const { project } = get();
    if (!project) return;
    const target = project.elements.find((el) => el.id === id);
    if (!target) return;
    get().updateElement(id, { visible: !target.visible }, true);
  },

  updateBackground: (patch, recordHistory = true) => {
    const { project, historyPast } = get();
    if (!project) return;
    const prev = recordHistory ? cloneProject(project) : null;
    set({
      project: {
        ...project,
        background: { ...project.background, ...patch },
        updatedAt: Date.now(),
      },
      ...(prev
        ? {
            historyPast: [...historyPast.slice(-(MAX_HISTORY - 1)), prev],
            historyFuture: [],
          }
        : {}),
    });
    scheduleAutoSave(get, set);
  },

  updateGuildInfo: (patch, syncTextElements = true) => {
    const { project, historyPast } = get();
    if (!project) return;
    const prev = cloneProject(project);
    const oldInfo = project.guildInfo;
    const nextInfo: GuildInfo = { ...oldInfo, ...patch };

    // テンプレート連動テキスト・バッジを確実に最新ギルド情報へ反映
    const nextElements = syncTextElements
      ? project.elements.map((el) => {
          if (el.type === 'text' && el.textTemplate) {
            return {
              ...el,
              text: renderTemplateText(
                el.textTemplate,
                nextInfo,
                project.ssEventInfo,
                project.newYearInfo
              ),
            };
          }
          if (el.type === 'badge' && el.textTemplate) {
            return {
              ...el,
              text: renderTemplateText(
                el.textTemplate,
                nextInfo,
                project.ssEventInfo,
                project.newYearInfo
              ),
            };
          }
          return el;
        })
      : project.elements;

    // 作品名に旧ギルド名が含まれていれば新しいギルド名へ自動追従
    let nextProjectName = project.name;
    if (
      oldInfo.guildName &&
      patch.guildName !== undefined &&
      patch.guildName.trim() !== '' &&
      nextProjectName.includes(oldInfo.guildName)
    ) {
      nextProjectName = nextProjectName.split(oldInfo.guildName).join(patch.guildName);
    }

    set({
      project: {
        ...project,
        name: nextProjectName,
        guildInfo: nextInfo,
        elements: nextElements,
        updatedAt: Date.now(),
      },
      historyPast: [...historyPast.slice(-(MAX_HISTORY - 1)), prev],
      historyFuture: [],
    });
    scheduleAutoSave(get, set);
  },

  updateSsEventInfo: (patch, syncTextElements = true) => {
    const { project, historyPast } = get();
    if (!project) return;
    const prev = cloneProject(project);
    const oldSs = project.ssEventInfo ?? DEFAULT_SS_EVENT_INFO;
    const nextSs: SsEventInfo = { ...oldSs, ...patch };

    const nextElements = syncTextElements
      ? project.elements.map((el) => {
          if (el.type === 'text' && el.textTemplate) {
            return {
              ...el,
              text: renderTemplateText(
                el.textTemplate,
                project.guildInfo,
                nextSs,
                project.newYearInfo
              ),
            };
          }
          if (el.type === 'badge' && el.textTemplate) {
            return {
              ...el,
              text: renderTemplateText(
                el.textTemplate,
                project.guildInfo,
                nextSs,
                project.newYearInfo
              ),
            };
          }
          return el;
        })
      : project.elements;

    let nextProjectName = project.name;
    if (
      oldSs.eventTitle &&
      patch.eventTitle !== undefined &&
      patch.eventTitle.trim() !== '' &&
      nextProjectName.includes(oldSs.eventTitle)
    ) {
      nextProjectName = nextProjectName.split(oldSs.eventTitle).join(patch.eventTitle);
    }

    set({
      project: {
        ...project,
        name: nextProjectName,
        ssEventInfo: nextSs,
        elements: nextElements,
        updatedAt: Date.now(),
      },
      historyPast: [...historyPast.slice(-(MAX_HISTORY - 1)), prev],
      historyFuture: [],
    });
    scheduleAutoSave(get, set);
  },

  updateNewYearInfo: (patch, syncTextElements = true) => {
    const { project, historyPast } = get();
    if (!project) return;
    const prev = cloneProject(project);
    const oldNy = project.newYearInfo ?? DEFAULT_NEW_YEAR_INFO;
    const nextNy: NewYearInfo = { ...oldNy, ...patch };

    const nextElements = syncTextElements
      ? project.elements.map((el) => {
          if (el.type === 'text' && el.textTemplate) {
            return {
              ...el,
              text: renderTemplateText(
                el.textTemplate,
                project.guildInfo,
                project.ssEventInfo,
                nextNy
              ),
            };
          }
          if (el.type === 'badge' && el.textTemplate) {
            return {
              ...el,
              text: renderTemplateText(
                el.textTemplate,
                project.guildInfo,
                project.ssEventInfo,
                nextNy
              ),
            };
          }
          return el;
        })
      : project.elements;

    set({
      project: {
        ...project,
        newYearInfo: nextNy,
        elements: nextElements,
        updatedAt: Date.now(),
      },
      historyPast: [...historyPast.slice(-(MAX_HISTORY - 1)), prev],
      historyFuture: [],
    });
    scheduleAutoSave(get, set);
  },

  registerAsset: async (dataUrl: string) => {
    const id = `asset_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    await saveAssetToDb(id, dataUrl);
    set((state) => ({
      assets: { ...state.assets, [id]: dataUrl },
    }));
    return id;
  },

  undo: () => {
    const { project, historyPast, historyFuture } = get();
    if (!project || historyPast.length === 0) return;
    const previous = historyPast[historyPast.length - 1];
    set({
      project: previous,
      historyPast: historyPast.slice(0, -1),
      historyFuture: [cloneProject(project), ...historyFuture.slice(0, MAX_HISTORY - 1)],
    });
    scheduleAutoSave(get, set);
  },

  redo: () => {
    const { project, historyPast, historyFuture } = get();
    if (!project || historyFuture.length === 0) return;
    const next = historyFuture[0];
    set({
      project: next,
      historyPast: [...historyPast.slice(-(MAX_HISTORY - 1)), cloneProject(project)],
      historyFuture: historyFuture.slice(1),
    });
    scheduleAutoSave(get, set);
  },

  saveNow: async () => {
    const { project, assets } = get();
    if (!project) return;
    set({ saveStatus: 'saving' });
    try {
      const loaded = await loadImagesFromAssets(assets);
      const thumb = renderThumbnailDataUrl(project, loaded);
      await saveProjectToDb(project, thumb);
      set({ saveStatus: 'saved' });
    } catch {
      set({ saveStatus: 'idle' });
    }
  },
}));
