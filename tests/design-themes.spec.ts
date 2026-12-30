import { expect, test } from '@playwright/test';
import { TEMPLATES } from '../src/constants/templates';
import { DESIGN_THEMES } from '../src/constants/designThemes';
import { INFO_CARD_THEME_PRESETS } from '../src/constants/infoCardThemes';
import { PHOTO_FILTER_OPTIONS } from '../src/constants/photoFilters';
import { THEME_FILTERS } from '../src/constants/themeFilters';
import { FONT_OPTIONS } from '../src/constants/fonts';
import { DEFAULT_GUILD_INFO, DEFAULT_SS_EVENT_INFO } from '../src/types/editor';

test('世界観テーマ別の全60テーマ（180テンプレート）に素材や固定の活動条件を含めない', () => {
  expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length);
  expect(TEMPLATES.at(-1)?.id).toBe('blank-free');
  expect(new Set(FONT_OPTIONS.map((f) => f.family)).size).toBe(39);
  expect(new Set(PHOTO_FILTER_OPTIONS.map((f) => f.id)).size).toBe(28);
  expect(DESIGN_THEMES).toHaveLength(60);
  expect(new Set(DESIGN_THEMES.map((t) => t.id)).size).toBe(60);
  expect(new Set(DESIGN_THEMES.map((t) => t.ornament)).size).toBe(60);
  expect(new Set(INFO_CARD_THEME_PRESETS.map((p) => p.id)).size).toBe(9 + DESIGN_THEMES.length);
  const guild = { ...DEFAULT_GUILD_INFO, guildName: '動作確認', activities: [] };
  const ss = { ...DEFAULT_SS_EVENT_INFO, eventTitle: '夜の撮影会' };
  const collection = TEMPLATES.filter((t) => t.designTheme);
  expect(collection).toHaveLength(DESIGN_THEMES.length * 3);
  for (const originalId of [
    'stained-chapel',
    'sakura-tea',
    'cyber-neon-hud',
    'tarot-arcana',
    'aquarium-prism',
  ] as const) {
    expect(DESIGN_THEMES.some((t) => t.id === originalId)).toBe(true);
  }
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
        if (['night-hour', 'voice-pair', 'step-line', 'fabric-invite', 'open-doorway'].includes(theme.id)) {
          expect(card).toBeUndefined();
          const tokens = project.elements.filter(el => el.type === 'text').map(el => el.textTemplate);
          expect(tokens).toEqual(expect.arrayContaining(tpl.category === 'ss-event'
            ? ['{{eventTitle}}', '{{eventDate}}', '{{location}}', '{{channel}}', '{{dressCode}}']
            : ['{{guildName}}', '{{contact}}', 'ID  {{guildId}}']));
          expect(title?.text).toBe(tpl.category === 'ss-event' ? ss.eventTitle : guild.guildName);
          expect(JSON.parse(JSON.stringify(project))).toEqual(project);
          continue;
        }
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
  await page.getByRole('button', { name: `テーマ別（${DESIGN_THEMES.length}種）`, exact: true }).click();
  await expect(page.locator('h3').filter({ hasText: /・(自由加工|SS集会|ギルド募集)$/ })).toHaveCount(
    DESIGN_THEMES.length * 3
  );
  // 独自追加テーマのピル絞り込みが機能すること
  await page.getByRole('button', { name: '星詠みタロット', exact: true }).click();
  await expect(page.locator('h3').filter({ hasText: /・(自由加工|SS集会|ギルド募集)$/ })).toHaveCount(3);
  await page.getByRole('button', { name: `全${DESIGN_THEMES.length}テーマ (${DESIGN_THEMES.length * 3})`, exact: true }).click();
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

test('スマホで案内テーマを絞り込み、SS集会を開ける', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(process.env.TEST_TARGET_URL!, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: `テーマ別（${DESIGN_THEMES.length}種）`, exact: true }).click();
  for (const name of ['夜更けの時報', 'ふたりの会話', 'ステップライン', '色合わせの招待状', '扉の向こう']) {
    await page.getByRole('button', { name, exact: true }).click();
    await expect(page.locator('h3').filter({ hasText: name + '・' })).toHaveCount(3);
  }
  await page.getByRole('heading', { name: '扉の向こう・SS集会' }).click();
  await expect(page.locator('canvas').first()).toHaveAttribute('height', '1920');
  await expect(page.locator('canvas').first()).toHaveAttribute('width', '1080');
});
