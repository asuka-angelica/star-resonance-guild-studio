import { expect, test } from '@playwright/test';
import { TEMPLATES } from '../src/constants/templates';

const MAGAZINE_IDS = [
  ['mag-mode-cover', '4:5', 1],
  ['mag-girly-cover', '4:5', 1],
  ['mag-street-cover', '4:5', 1],
  ['mag-city-frame-cover', '4:5', 1],
  ['mag-spread-feature', '16:9', 3],
] as const;

test('ファッション雑誌風テンプレートに個人素材がなく、全要素がキャンバス内に収まる', () => {
  const mags = TEMPLATES.filter((t) => t.collectionGroup === 'magazine');
  expect(mags).toHaveLength(20);

  for (const [id, ratio, photoCount] of MAGAZINE_IDS) {
    const tpl = TEMPLATES.find((t) => t.id === id);
    expect(tpl, `Template ${id} should exist`).toBeDefined();
    const project = tpl!.buildProject();
    expect(project.aspectRatio).toBe(ratio);
    expect(JSON.parse(JSON.stringify(project))).toEqual(project);

    const photos = project.elements.filter((el) => el.type === 'image');
    expect(photos).toHaveLength(photoCount);
    expect(photos.every((el) => el.assetId === '')).toBe(true);

    for (const el of project.elements) {
      expect(el.x).toBeGreaterThanOrEqual(0);
      expect(el.y).toBeGreaterThanOrEqual(0);
      expect(el.x + el.width).toBeLessThanOrEqual(project.width);
      expect(el.y + el.height).toBeLessThanOrEqual(project.height);
    }
  }
  expect(TEMPLATES.at(-1)?.id).toBe('blank-free');
});

test('ホームの「📖 雑誌風」タブで20案を絞り込み、雑誌バーコード＆見開き影が描画される', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(process.env.TEST_TARGET_URL!, { waitUntil: 'domcontentloaded' });

  await page.getByRole('button', { name: '📖 雑誌風' }).click();
  await expect(page.getByText('20件表示')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'モード誌表紙・ハイファッション' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'ガーリー＆フェミニン雑誌表紙' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'ストリート＆カルチャー雑誌表紙' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '白枠シティカジュアル表紙' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '雑誌見開き・コーデ特集ページ' })).toBeVisible();

  // 雑誌見開きを開き、Canvasがエラーなく描画され、装飾パーツから雑誌バーコードも追加できること
  await page.getByRole('heading', { name: '雑誌見開き・コーデ特集ページ' }).click();
  const canvas = page.locator('canvas').first();
  await expect(canvas).toBeVisible();
  const dims = await canvas.evaluate((c: HTMLCanvasElement) => ({ w: c.width, h: c.height }));
  expect(dims).toEqual({ w: 1920, h: 1080 });

  await page.getByRole('tab', { name: 'バッジ', exact: true }).click();
  await page.getByRole('button', { name: '枠・便利' }).click();
  const before = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
  await page.getByRole('button', { name: /雑誌バーコード/ }).click();
  await page.waitForTimeout(120);
  const after = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
  expect(after).not.toBe(before);

  expect(errors).toEqual([]);
});
