import { AssetMap, GuildInfo, NewYearInfo, Project, SsEventInfo } from '../types/editor';
import { LoadedImageMap, renderProjectToCanvas } from './canvasRenderer';
import { clearTexturedGlyphCache } from './textLayout';

export async function loadImagesFromAssets(assets: AssetMap): Promise<LoadedImageMap> {
  const entries = Object.entries(assets);
  const map: LoadedImageMap = {};
  await Promise.all(
    entries.map(
      ([id, dataUrl]) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => {
            map[id] = img;
            resolve();
          };
          img.onerror = () => resolve();
          img.src = dataUrl;
        })
    )
  );
  return map;
}

export async function renderExportDataUrl(
  project: Project,
  assets: AssetMap,
  format: 'png' | 'jpeg',
  quality = 0.94
): Promise<string> {
  if (document.fonts) {
    const fontLoadTasks: Promise<unknown>[] = [];
    for (const el of project.elements) {
      if (el.type === 'text' && el.fontFamily) {
        const sample = (el.text || 'あA').replace(/\s+/g, '') || 'A';
        fontLoadTasks.push(
          document.fonts
            .load(`${el.fontWeight} ${el.fontSize}px "${el.fontFamily}"`, sample)
            .catch(() => [])
        );
      } else if (el.type === 'badge' && el.fontFamily) {
        fontLoadTasks.push(
          document.fonts.load(`700 ${el.fontSize}px "${el.fontFamily}"`, el.text || 'A').catch(() => [])
        );
      } else if (el.type === 'infocard' && el.fontFamily) {
        fontLoadTasks.push(
          document.fonts.load(`700 ${el.fontSize}px "${el.fontFamily}"`, '募集要項あA').catch(() => [])
        );
      }
    }
    await Promise.all([document.fonts.ready, ...fontLoadTasks]);
    clearTexturedGlyphCache();
  }
  const images = await loadImagesFromAssets(assets);
  const canvas = document.createElement('canvas');
  canvas.width = project.width;
  canvas.height = project.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvasの初期化に失敗しました');
  renderProjectToCanvas(ctx, project, images, { isExport: true });
  return format === 'png'
    ? canvas.toDataURL('image/png')
    : canvas.toDataURL('image/jpeg', quality);
}

export function triggerDownloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function generateXPostText(info: GuildInfo): string {
  const lines: string[] = [
    `【ブループロトコル：スターレゾナンス】ギルドメンバー募集中！✨`,
    '',
    `■ ギルド名：${info.guildName || '（ギルド名）'}`,
  ];
  if (info.guildId) lines.push(`■ ギルドID：${info.guildId}${info.guildLevel ? `（${info.guildLevel}）` : ''}`);
  if (info.activeHours) lines.push(`■ 活動時間：${info.activeHours}`);
  if (info.playstyle) lines.push(`■ 雰囲気：${info.playstyle}`);
  if (info.vcPolicy) lines.push(`■ VC：${info.vcPolicy}`);
  if (info.quota) lines.push(`■ ノルマ：${info.quota}`);
  if (info.activities.length > 0) lines.push(`■ 主な活動：${info.activities.join(' / ')}`);
  if (info.message) {
    lines.push('');
    lines.push(info.message);
  }
  lines.push('');
  lines.push(`詳細は画像をご覧ください！加入希望・質問は ${info.contact || 'リプ・DM'} までお気軽にどうぞ🙌`);
  lines.push('');
  lines.push('#スタレゾ #スタレゾギルド募集 #ブループロトコルスターレゾナンス #BPSR #レゾぱれ');
  return lines.join('\n');
}

export function generateSsEventXPostText(info: SsEventInfo): string {
  const lines: string[] = [
    `【#スタレゾ SS集会・撮影会のお知らせ📸】`,
    '',
    `✨ ${info.eventTitle || 'SS撮影会'}`,
  ];
  if (info.eventDate) lines.push(`🗓 日時：${info.eventDate}`);
  if (info.location) lines.push(`📍 場所：${info.location}`);
  if (info.channel) lines.push(`📡 チャンネル：${info.channel}`);
  if (info.dressCode) lines.push(`👗 ドレスコード：${info.dressCode}`);
  if (info.schedule) {
    lines.push('');
    lines.push('【タイムスケジュール】');
    lines.push(info.schedule);
  }
  if (info.notes.length > 0) {
    lines.push('');
    lines.push('【注意事項・マナー】');
    info.notes.forEach((n) => lines.push(`・${n}`));
  }
  if (info.message) {
    lines.push('');
    lines.push(info.message);
  }
  if (info.host) {
    lines.push('');
    lines.push(info.host);
  }
  lines.push('');
  const extraTags = info.hashtag ? `${info.hashtag} ` : '';
  lines.push(`${extraTags}#スタレゾ #スターレゾナンス #スタレゾSS部 #スタレゾ撮影会 #BPSR #レゾぱれ`.trim());
  return lines.join('\n');
}

export function generateNewYearXPostText(info: NewYearInfo): string {
  const lines: string[] = [
    `🎍 ${info.greeting || 'あけましておめでとうございます'}！`,
    '',
  ];
  if (info.message) {
    lines.push(info.message);
    lines.push('');
  }
  if (info.sender) {
    lines.push(`— ${info.sender}`);
    lines.push('');
  }
  const tags =
    info.hashtag?.trim() || '#スタレゾ #スターレゾナンス #スタレゾSS部 #年賀状 #BPSR #レゾぱれ';
  lines.push(tags.includes('#レゾぱれ') ? tags : `${tags} #レゾぱれ`);
  return lines.join('\n');
}
