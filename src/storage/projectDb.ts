import { AssetMap, GuildInfo, Project, ProjectSummary } from '../types/editor';

const DB_NAME = 'StarResonanceGuildStudioDB';
const DB_VERSION = 1;
const STORE_PROJECTS = 'projects';
const STORE_ASSETS = 'assets';
const STORE_SETTINGS = 'settings';

const LS_PROJECTS_KEY = 'srgs_projects_v1';
const LS_ASSETS_KEY = 'srgs_assets_v1';
const LS_PRESET_KEY = 'srgs_my_guild_v1';

interface StoredProjectRecord {
  id: string;
  project: Project;
  thumbnailDataUrl?: string;
  updatedAt: number;
  createdAt: number;
}

// IndexedDB が file:// 環境やプライベートモードで制限される場合のためのフォールバック状態
let useFallbackStorage = false;
const memoryProjects = new Map<string, StoredProjectRecord>();
const memoryAssets = new Map<string, string>();
let memoryPreset: GuildInfo | null = null;

function openDb(): Promise<IDBDatabase> {
  if (useFallbackStorage || typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB unavailable'));
  }
  return new Promise((resolve, reject) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
          db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_ASSETS)) {
          db.createObjectStore(STORE_ASSETS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
          db.createObjectStore(STORE_SETTINGS, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        useFallbackStorage = true;
        reject(req.error);
      };
    } catch (err) {
      useFallbackStorage = true;
      reject(err);
    }
  });
}

function readLsMap<T>(key: string): Record<string, T> {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Record<string, T>) : {};
  } catch {
    return {};
  }
}

function writeLsMap<T>(key: string, data: Record<string, T>) {
  try {
    window.localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // 容量超過時はメモリ保存のみで継続（.srguild.json保存は常に利用可能）
  }
}

export async function saveProjectToDb(project: Project, thumbnailDataUrl?: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite');
      const store = tx.objectStore(STORE_PROJECTS);
      const getReq = store.get(project.id);
      getReq.onsuccess = () => {
        const existing = getReq.result as StoredProjectRecord | undefined;
        const record: StoredProjectRecord = {
          id: project.id,
          project,
          thumbnailDataUrl: thumbnailDataUrl ?? existing?.thumbnailDataUrl,
          updatedAt: project.updatedAt,
          createdAt: project.createdAt,
        };
        store.put(record);
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const existing = memoryProjects.get(project.id) ?? readLsMap<StoredProjectRecord>(LS_PROJECTS_KEY)[project.id];
    const record: StoredProjectRecord = {
      id: project.id,
      project,
      thumbnailDataUrl: thumbnailDataUrl ?? existing?.thumbnailDataUrl,
      updatedAt: project.updatedAt,
      createdAt: project.createdAt,
    };
    memoryProjects.set(project.id, record);
    const all = readLsMap<StoredProjectRecord>(LS_PROJECTS_KEY);
    all[project.id] = record;
    writeLsMap(LS_PROJECTS_KEY, all);
  }
}

export async function listProjectsFromDb(): Promise<ProjectSummary[]> {
  let records: StoredProjectRecord[] = [];
  try {
    const db = await openDb();
    records = await new Promise<StoredProjectRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readonly');
      const req = tx.objectStore(STORE_PROJECTS).getAll();
      req.onsuccess = () => resolve((req.result as StoredProjectRecord[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    const lsAll = readLsMap<StoredProjectRecord>(LS_PROJECTS_KEY);
    const merged = new Map<string, StoredProjectRecord>();
    Object.values(lsAll).forEach((r) => merged.set(r.id, r));
    memoryProjects.forEach((r) => merged.set(r.id, r));
    records = Array.from(merged.values());
  }

  records.sort((a, b) => b.updatedAt - a.updatedAt);
  return records.map((r) => ({
    id: r.id,
    name: r.project.name,
    aspectRatio: r.project.aspectRatio,
    thumbnailDataUrl: r.thumbnailDataUrl,
    updatedAt: r.updatedAt,
    createdAt: r.createdAt,
  }));
}

export async function getProjectFromDb(id: string): Promise<Project | null> {
  try {
    const db = await openDb();
    return await new Promise<Project | null>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readonly');
      const req = tx.objectStore(STORE_PROJECTS).get(id);
      req.onsuccess = () => {
        const record = req.result as StoredProjectRecord | undefined;
        resolve(record ? record.project : null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    const mem = memoryProjects.get(id);
    if (mem) return mem.project;
    const lsAll = readLsMap<StoredProjectRecord>(LS_PROJECTS_KEY);
    return lsAll[id]?.project ?? null;
  }
}

export async function deleteProjectFromDb(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite');
      tx.objectStore(STORE_PROJECTS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    memoryProjects.delete(id);
    const all = readLsMap<StoredProjectRecord>(LS_PROJECTS_KEY);
    delete all[id];
    writeLsMap(LS_PROJECTS_KEY, all);
  }
}

export async function saveAssetToDb(id: string, dataUrl: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_ASSETS, 'readwrite');
      tx.objectStore(STORE_ASSETS).put({ id, dataUrl });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    memoryAssets.set(id, dataUrl);
    const all = readLsMap<string>(LS_ASSETS_KEY);
    all[id] = dataUrl;
    writeLsMap(LS_ASSETS_KEY, all);
  }
}

export async function getAssetsForProject(project: Project): Promise<AssetMap> {
  const needed = collectReferencedAssetIds(project);
  if (needed.length === 0) return {};
  try {
    const db = await openDb();
    const result: AssetMap = {};
    await Promise.all(
      needed.map(
        (id) =>
          new Promise<void>((resolve) => {
            const tx = db.transaction(STORE_ASSETS, 'readonly');
            const req = tx.objectStore(STORE_ASSETS).get(id);
            req.onsuccess = () => {
              if (req.result?.dataUrl) {
                result[id] = req.result.dataUrl as string;
              }
              resolve();
            };
            req.onerror = () => resolve();
          })
      )
    );
    return result;
  } catch {
    const lsAll = readLsMap<string>(LS_ASSETS_KEY);
    const result: AssetMap = {};
    for (const id of needed) {
      const val = memoryAssets.get(id) ?? lsAll[id];
      if (val) result[id] = val;
    }
    return result;
  }
}

export function collectReferencedAssetIds(project: Project): string[] {
  const ids = new Set<string>();
  if (project.background.imageAssetId) ids.add(project.background.imageAssetId);
  for (const el of project.elements) {
    if (el.type === 'image' && el.assetId) ids.add(el.assetId);
  }
  return Array.from(ids);
}

export async function saveMyGuildPreset(info: GuildInfo): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SETTINGS, 'readwrite');
      tx.objectStore(STORE_SETTINGS).put({ key: 'myGuildInfo', value: info });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    memoryPreset = info;
    try {
      window.localStorage.setItem(LS_PRESET_KEY, JSON.stringify(info));
    } catch {
      // ignore
    }
  }
}

export async function loadMyGuildPreset(): Promise<GuildInfo | null> {
  try {
    const db = await openDb();
    return await new Promise<GuildInfo | null>((resolve, reject) => {
      const tx = db.transaction(STORE_SETTINGS, 'readonly');
      const req = tx.objectStore(STORE_SETTINGS).get('myGuildInfo');
      req.onsuccess = () => {
        resolve(req.result ? (req.result.value as GuildInfo) : null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    if (memoryPreset) return memoryPreset;
    try {
      const raw = window.localStorage.getItem(LS_PRESET_KEY);
      return raw ? (JSON.parse(raw) as GuildInfo) : null;
    } catch {
      return null;
    }
  }
}

/**
 * 4K等の大容量スクショを最大2200px幅に最適化して保存・描画を高速化
 */
export function optimizeUploadedImageFile(file: File, maxDimension = 2200): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('画像の読み込みに失敗しました'));
    reader.onload = () => {
      const rawUrl = reader.result as string;
      const img = new Image();
      img.onerror = () => reject(new Error('画像ファイルとして読み込めませんでした'));
      img.onload = () => {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (w <= maxDimension && h <= maxDimension) {
          resolve(rawUrl);
          return;
        }
        const scale = maxDimension / Math.max(w, h);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.92));
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}
