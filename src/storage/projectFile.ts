import { AssetMap, Project, ProjectFileBundle } from '../types/editor';
import { collectReferencedAssetIds, saveAssetToDb, saveProjectToDb } from './projectDb';

export function exportProjectFile(project: Project, assets: AssetMap) {
  const refIds = collectReferencedAssetIds(project);
  const bundledAssets: AssetMap = {};
  for (const id of refIds) {
    if (assets[id]) bundledAssets[id] = assets[id];
  }

  const bundle: ProjectFileBundle = {
    format: 'star-resonance-guild-studio',
    version: 1,
    exportedAt: Date.now(),
    project,
    assets: bundledAssets,
  };

  const blob = new Blob([JSON.stringify(bundle)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const safeName = (project.name || 'guild_project').replace(/[\\/:*?"<>|]/g, '_');
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}.srguild.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function importProjectFile(
  file: File
): Promise<{ project: Project; assets: AssetMap }> {
  const text = await file.text();
  let parsed: ProjectFileBundle;
  try {
    parsed = JSON.parse(text) as ProjectFileBundle;
  } catch {
    throw new Error('ファイル形式が正しくありません（.srguild.json を選んでください）');
  }

  if (parsed.format !== 'star-resonance-guild-studio' || !parsed.project) {
    throw new Error('スタレゾ ギルドスタジオのプロジェクトファイルではありません');
  }

  const now = Date.now();
  const importedProject: Project = {
    ...parsed.project,
    id: `proj_${Math.random().toString(36).slice(2, 9)}`,
    updatedAt: now,
  };

  const importedAssets: AssetMap = parsed.assets || {};
  for (const [assetId, dataUrl] of Object.entries(importedAssets)) {
    await saveAssetToDb(assetId, dataUrl);
  }
  await saveProjectToDb(importedProject);

  return { project: importedProject, assets: importedAssets };
}
