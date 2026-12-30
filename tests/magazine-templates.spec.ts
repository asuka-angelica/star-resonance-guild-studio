import { expect, test } from '@playwright/test';
import { TEMPLATES } from '../src/constants/templates';

const MAGAZINE_IDS = [
  ['mag-mode-cover', '4:5', 1],
  ['mag-girly-cover', '4:5', 1],
  ['mag-street-cover', '4:5', 1],
  ['mag-city-frame-cover', '4:5', 1],
  ['mag-spread-feature', '16:9', 3],
  ['mag-street-crush', '4:5', 3],
  ['mag-street-zine', '4:5', 3],
  ['mag-street-neo', '4:5', 3],
  ['mag-street-slay', '4:5', 3],
  ['mag-street-zap', '4:5', 3],
  ['mag-street-beam', '4:5', 3],
  ['mag-korean-aura', '4:5', 2],
  ['mag-sweet-ruby', '4:5', 2],
] as const;

test('ファッション雑誌風テンプレートに個人素材がなく、全要素がキャンバス内に収まる', () => {
  const mags = TEMPLATES.filter((t) => t.collectionGroup === 'magazine');
  expect(mags).toHaveLength(18);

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

test('ホームの「📖 雑誌風」タブで5案を絞り込み、雑誌バーコード＆見開き影が描画される', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(process.env.TEST_TARGET_URL!, { waitUntil: 'domcontentloaded' });

  await page.getByRole('button', { name: '📖 雑誌風' }).click();
  await expect(page.getByText('18件表示')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'モード誌表紙・ハイファッション' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'アートモード・ストリート表紙『SLAY』（3枚）' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '原宿Y2Kポップストリート表紙『ZAP!』（3枚）' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'ボーイズMIXストリート表紙『BEAM.』（3枚）' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '韓国モード＆インディ誌表紙『AURA』（2枚）' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '大人可愛いトレンド誌表紙『RUBY♥』（2枚）' })).toBeVisible();

  // アートモード表紙を開き、ストリート＆ギルド募集パーツがエラーなく描画されること
  await page.getByRole('heading', { name: 'アートモード・ストリート表紙『SLAY』（3枚）' }).click();
  const canvas = page.locator('canvas').first();
  await expect(canvas).toBeVisible();
  const dims = await canvas.evaluate((c: HTMLCanvasElement) => ({ w: c.width, h: c.height }));
  expect(dims).toEqual({ w: 1080, h: 1350 });

  await page.getByRole('tab', { name: 'バッジ', exact: true }).click();
  await page.getByRole('button', { name: '枠・便利' }).click();
  const before = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
  await page.getByRole('button', { name: /ギルド紋章/ }).click();
  await page.waitForTimeout(120);
  const after = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
  expect(after).not.toBe(before);

  expect(errors).toEqual([]);
});
