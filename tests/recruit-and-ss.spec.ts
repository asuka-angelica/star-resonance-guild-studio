import { expect, test } from '@playwright/test';
import { TEMPLATES } from '../src/constants/templates';

const RECRUIT_IDS = [
  ['recruit-mint-berry-duo-45', '4:5'],
  ['recruit-mint-trio-45', '4:5'],
  ['recruit-spread-editorial-169', '16:9'],
  ['recruit-sweet-rose-trio-45', '4:5'],
  ['recruit-mint-pop-magazine', '4:5'],
  ['recruit-conversion-45', '4:5'],
  ['recruit-checklist-169', '16:9'],
  ['recruit-beginner-welcome', '16:9'],
  ['editorial-recruit-gallery', '16:9'],
  ['editorial-swiss-recruit', '4:5'],
] as const;

const EDITORIAL_ART_IDS = [
  ['editorial-keyvisual-45', '4:5'],
  ['editorial-duotone-art', '4:5'],
] as const;

test('高応募率＆高デザイン性ギルド募集・アートテンプレートに個人素材がなく、全要素がキャンバス内に収まる', () => {
  for (const [id, ratio] of [...RECRUIT_IDS, ...EDITORIAL_ART_IDS]) {
    const tpl = TEMPLATES.find((t) => t.id === id);
    expect(tpl, `Template ${id} should exist`).toBeDefined();
    const project = tpl!.buildProject();
    expect(project.aspectRatio).toBe(ratio);
    const photos = project.elements.filter((el) => el.type === 'image');
    expect(photos.length).toBeGreaterThanOrEqual(1);
    expect(photos.every((p) => p.assetId === '')).toBe(true);
    for (const el of project.elements) {
      expect(el.x).toBeGreaterThanOrEqual(0);
      expect(el.y).toBeGreaterThanOrEqual(0);
      expect(el.x + el.width).toBeLessThanOrEqual(project.width);
      expect(el.y + el.height).toBeLessThanOrEqual(project.height);
    }
  }
});

test('メンバー募集タブから高応募率テンプレを開き、活動グラフ＆スプリットトーン/パートカラーが動作する', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(process.env.TEST_TARGET_URL!, { waitUntil: 'domcontentloaded' });

  await page.getByRole('button', { name: 'メンバー募集', exact: true }).click();
  await expect(page.getByRole('heading', { name: '🍓 ミント＆ストロベリー・2枚スナップ雑誌表紙（4:5）' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '🎀 爽やかミント＆3枚スナップ・雑誌風ギルド募集（4:5）' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '📖 巻頭カラー見開き・3枚ギルド特集マガジン（16:9）' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '🌹 大人可愛いシャンパンローズ・3枚雑誌表紙（4:5）' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '🎀 爽やかミント＆斜め帯・雑誌風ギルド募集（4:5）' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '🎯 応募率UP！体験入団＆活動グラフ募集（4:5）' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '✅ こんな人におすすめ！チェックリスト型募集（16:9）' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '🌱 初心者・復帰者あんしんウェルカム募集（16:9）' })).toBeVisible();

  await page.getByRole('heading', { name: '🎯 応募率UP！体験入団＆活動グラフ募集（4:5）' }).click();
  const canvas = page.locator('canvas').first();
  await expect(canvas).toBeVisible();

  // バッジ→枠・便利タブに活動時間グラフ・体験入団3ステップ・雰囲気バランスがあること
  await page.getByRole('tab', { name: 'バッジ', exact: true }).click();
  await page.getByRole('button', { name: '枠・便利' }).click();
  await expect(page.getByRole('button', { name: /活動時間グラフ/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /体験入団3ステップ/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /雰囲気バランス/ })).toBeVisible();

  // 重なり順からメインSSを選択し、上級SS加工（スプリットトーン＆パートカラー）がエラーなく開くこと
  await page.getByRole('tab', { name: '重なり順', exact: true }).click();
  await page.getByText('ギルド集合・雰囲気SS').first().click();
  await page.getByRole('button', { name: /細かい色味・光のにじみ・粒子を調整/ }).click();
  await expect(page.getByText(/ハレーション/).first()).toBeVisible();
  await expect(page.getByText(/スプリットトーン/).first()).toBeVisible();
  await expect(page.getByText(/パートカラー/).first()).toBeVisible();

  await page.getByRole('button', { name: '映画シネマ', exact: true }).click();
  await page.getByRole('button', { name: 'ピンク', exact: true }).click();
  await page.waitForTimeout(120);

  expect(errors).toEqual([]);
});
