import { BadgeElement, BadgeShape, CustomBadgeItem } from '../types/editor';

const SHARE_PREFIX = 'RESOPALE-BADGE-v1:';
const VALID_SHAPES = new Set<BadgeShape>([
  'pill',
  'ribbon',
  'tag',
  'diamond',
  'circle',
  'star',
  'shield',
  'heart',
  'speech',
]);

interface BadgeSharePayload {
  format: 'resopale-badges';
  version: 1;
  badges: CustomBadgeItem[];
}

function utf8ToBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToUtf8(b64url: string): string {
  const clean = b64url.trim().replace(/-/g, '+').replace(/_/g, '/');
  const pad = clean.length % 4 === 0 ? '' : '='.repeat(4 - (clean.length % 4));
  const bin = atob(clean + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function badgeElementToCustomItem(el: BadgeElement, name?: string): CustomBadgeItem {
  return {
    id: `cbadge_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: (name || el.text || el.label || 'マイバッジ').slice(0, 28),
    text: el.text,
    shape: el.shape,
    width: Math.max(60, Math.round(el.width)),
    height: Math.max(44, Math.round(el.height)),
    bgColor: el.bgColor,
    bgColor2: el.bgColor2,
    textColor: el.textColor,
    borderColor: el.borderColor,
    borderWidth: el.borderWidth,
    fontFamily: el.fontFamily,
    fontSize: el.fontSize,
    createdAt: Date.now(),
  };
}

export function customItemToBadgeElement(
  item: CustomBadgeItem,
  canvasWidth: number,
  canvasHeight: number
): BadgeElement {
  return {
    id: `bdg_${Math.random().toString(36).slice(2, 9)}`,
    type: 'badge',
    label: item.name || item.text || 'マイバッジ',
    x: Math.max(16, Math.round((canvasWidth - item.width) / 2)),
    y: Math.max(16, Math.round((canvasHeight - item.height) / 2)),
    width: item.width,
    height: item.height,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    text: item.text,
    shape: VALID_SHAPES.has(item.shape) ? item.shape : 'pill',
    bgColor: item.bgColor || '#2563eb',
    bgColor2: item.bgColor2,
    textColor: item.textColor || '#ffffff',
    borderColor: item.borderColor || '#93c5fd',
    borderWidth: typeof item.borderWidth === 'number' ? item.borderWidth : 2,
    fontFamily: item.fontFamily || 'M PLUS Rounded 1c',
    fontSize: typeof item.fontSize === 'number' ? item.fontSize : 28,
    shadowEnabled: true,
  };
}

/**
 * 1個または複数個の自作バッジを Discord / X のDMへそのまま貼れる共有コードに変換
 */
export function encodeBadgeShareCode(badges: CustomBadgeItem[]): string {
  const payload: BadgeSharePayload = {
    format: 'resopale-badges',
    version: 1,
    badges,
  };
  return `${SHARE_PREFIX}${utf8ToBase64Url(JSON.stringify(payload))}`;
}

function sanitizeImportedBadge(raw: Partial<CustomBadgeItem>): CustomBadgeItem {
  const shape = raw.shape && VALID_SHAPES.has(raw.shape) ? raw.shape : 'pill';
  const text = typeof raw.text === 'string' && raw.text.trim() ? raw.text : 'バッジ';
  return {
    id: `cbadge_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.slice(0, 28) : text.slice(0, 28),
    text,
    shape,
    width: Math.max(60, Math.min(900, Math.round(Number(raw.width) || 300))),
    height: Math.max(44, Math.min(900, Math.round(Number(raw.height) || 74))),
    bgColor: typeof raw.bgColor === 'string' ? raw.bgColor : '#2563eb',
    bgColor2: typeof raw.bgColor2 === 'string' && raw.bgColor2 ? raw.bgColor2 : undefined,
    textColor: typeof raw.textColor === 'string' ? raw.textColor : '#ffffff',
    borderColor: typeof raw.borderColor === 'string' ? raw.borderColor : '#ffffff',
    borderWidth: Math.max(0, Math.min(20, Number(raw.borderWidth ?? 2))),
    fontFamily: typeof raw.fontFamily === 'string' ? raw.fontFamily : 'M PLUS Rounded 1c',
    fontSize: Math.max(14, Math.min(96, Math.round(Number(raw.fontSize) || 28))),
    createdAt: Date.now(),
  };
}

/**
 * 共有コード（RESOPALE-BADGE-v1:...）または JSON ファイル文字列からバッジ一覧を復元
 */
export function decodeBadgeShareInput(input: string): CustomBadgeItem[] {
  const trimmed = input.trim();
  if (!trimmed) {
    throw new Error('共有コードを入力してください');
  }
  let jsonStr = trimmed;
  if (trimmed.startsWith(SHARE_PREFIX)) {
    try {
      jsonStr = base64UrlToUtf8(trimmed.slice(SHARE_PREFIX.length));
    } catch {
      throw new Error('共有コードの形式が正しくありません（途中が切れていないかご確認ください）');
    }
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonStr);
  } catch {
    throw new Error('レゾぱれのバッジ共有データとして読み込めませんでした');
  }

  if (
    parsed &&
    typeof parsed === 'object' &&
    'badges' in parsed &&
    Array.isArray((parsed as BadgeSharePayload).badges)
  ) {
    const items = (parsed as BadgeSharePayload).badges.map((b) => sanitizeImportedBadge(b));
    if (items.length === 0) throw new Error('バッジデータが空です');
    return items;
  }

  if (Array.isArray(parsed)) {
    const items = parsed.map((b) => sanitizeImportedBadge(b as Partial<CustomBadgeItem>));
    if (items.length === 0) throw new Error('バッジデータが空です');
    return items;
  }

  if (parsed && typeof parsed === 'object' && 'text' in parsed) {
    return [sanitizeImportedBadge(parsed as Partial<CustomBadgeItem>)];
  }

  throw new Error('バッジ共有データの形式が正しくありません');
}

export function exportBadgesToJsonFile(badges: CustomBadgeItem[], filename?: string) {
  const payload: BadgeSharePayload = {
    format: 'resopale-badges',
    version: 1,
    badges,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const safe = (filename || (badges.length === 1 ? badges[0].name : 'resopale_badges')).replace(
    /[\\/:*?"<>|]/g,
    '_'
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safe}.resopale-badge.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
