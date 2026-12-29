import { expect, test } from '@playwright/test';
import { TEMPLATES } from '../src/constants/templates';
import { DESIGN_THEMES } from '../src/constants/designThemes';
import { INFO_CARD_THEME_PRESETS } from '../src/constants/infoCardThemes';
import { PHOTO_FILTER_OPTIONS } from '../src/constants/photoFilters';
import { THEME_FILTERS } from '../src/constants/themeFilters';
import { FONT_OPTIONS } from '../src/constants/fonts';
import { DEFAULT_GUILD_INFO, DEFAULT_SS_EVENT_INFO } from '../src/types/editor';

test('世界観テーマ別の30テンプレートに素材や固定の活動条件を含めない', () => {
  expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length);
  expect(TEMPLATES.at(-1)?.id).toBe('blank-free');
  expect(new Set(FONT_OPTIONS.map((f) => f.family)).size).toBe(39);
  expect(new Set(PHOTO_FILTER_OPTIONS.map((f) => f.id)).size).toBe(28);
  expect(new Set(INFO_CARD_THEME_PRESETS.map((p) => p.id)).size).toBe(19);
  const guild = { ...DEFAULT_GUILD_INFO, guildName: '動作確認', activities: [] };
  const ss = { ...DEFAULT_SS_EVENT_INFO, eventTitle: '夜の撮影会' };
  const collection = TEMPLATES.filter((t) => t.designTheme);
  expect(collection).toHaveLength(30);
  for (const theme of DESIGN_THEMES) {
    const variants = collection.filter((t) => t.designTheme === theme.id);
    expect(variants.map((t) => t.category)).toEqual(['recruit', 'ss-event', 'free']);
    for (const tpl of variants) {
      const project = tpl.buildProject(guild, ss);
      const card = project.elements.find((el) => el.type === 'infocard');
      const title = project.elements.find((el) => el.type === 'text');
      const photos = project.elements.filter((el) => el.type === 'image');
      expect(photos.length).toBeGreaterThan(0);
      for (const photo of photos) {
        expect(photo.assetId).toBe('');
        expect(THEME_FILTERS[photo.photoFilter!]).toBeDefined();
      }
      expect(project.guildInfo.activities).toEqual([]);
      if (tpl.category === 'free') {
        expect(card).toBeUndefined();
        expect(title).toBeUndefined();
      } else {
        expect(card?.theme).toBe(theme.id);
        expect(card?.cardMode).toBe(project.purpose);
        expect(title?.text).toBe(tpl.category === 'ss-event' ? ss.eventTitle : guild.guildName);
      }
    }
  }
});

test('テーマ別だけに絞り込み、自由加工から専用枠とフィルターを選択できる', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(process.env.TEST_TARGET_URL!, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'テーマ別（10種）' }).click();
  await expect(page.locator('h3').filter({ hasText: /・(自由加工|SS集会|ギルド募集)$/ })).toHaveCount(30);
  await page.getByText('ふわもこシュガー・自由加工', { exact: true }).click();
  const canvas = page.locator('canvas').first();
  await canvas.click();
  await expect(page.getByText('スクショの編集')).toBeVisible();
  const before = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL());
  await page.getByRole('button', { name: '尖塔窓', exact: true }).click();
  await expect.poll(() => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL())).not.toBe(before);
  await page.getByRole('button', { name: '深紅の夜', exact: true }).click();
  await expect(page.getByText('フィルターの効き具合')).toBeVisible();
  expect(errors).toEqual([]);
});

test('スマホでシール帳の３用途を絞り込み、募集を開ける', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(process.env.TEST_TARGET_URL!, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'テーマ別（10種）' }).click();
  await page.getByRole('button', { name: '放課後シール帳', exact: true }).click();
  await expect(page.locator('h3').filter({ hasText: /^放課後シール帳・/ })).toHaveCount(3);
  await expect(page.getByText('染色見本室・自由加工', { exact: true })).toHaveCount(0);
  await page.getByRole('heading', { name: '放課後シール帳・ギルド募集' }).click();
  await expect(page.locator('canvas').first()).toHaveAttribute('width', '1080');
  await expect(page.locator('canvas').first()).toHaveAttribute('height', '1350');
});

test('染色見本室は写真の色を変えず、独立した３色の見本を編集できる', () => {
  const variants = TEMPLATES.filter((template) => template.designTheme === 'dye-sample');
  expect(variants).toHaveLength(3);
  for (const template of variants) {
    const project = template.buildProject();
    expect(project.elements.find((item) => item.type === 'image')?.filterIntensity).toBe(0);
    const samples = project.elements.filter((item) => item.type === 'shape' && item.shapeKind === 'rect');
    expect(samples).toHaveLength(3);
    expect(samples.every((item) => !item.locked && item.x + item.width <= project.width)).toBe(true);
    expect(new Set(project.elements.map((item) => item.id)).size).toBe(project.elements.length);
  }
});
