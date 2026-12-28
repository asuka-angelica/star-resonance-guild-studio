import { expect, test } from '@playwright/test';
import { TEMPLATES } from '../src/constants/templates';
import { DEFAULT_GUILD_INFO, DEFAULT_NEW_YEAR_INFO, DEFAULT_SS_EVENT_INFO } from '../src/types/editor';

const variants = [
  ['guild-open-house', 1, '1:1'],
  ['event-running-order', 1, '9:16'],
  ['first-light-scroll', 1, '16:9'],
  ['wardrobe-details', 3, '4:5'],
  ['four-moments', 4, '4:5'],
] as const;

test('用途別5案の画像枠とフォームの初期値、保存データを確認する', () => {
  const guild = { ...DEFAULT_GUILD_INFO, memberCount: '25名' };
  const event = { ...DEFAULT_SS_EVENT_INFO, schedule: '19:00 集合\n20:00 解散' };
  const ny = { ...DEFAULT_NEW_YEAR_INFO, greeting: '迎春', year: '2030' };
  for (const [id, count, ratio] of variants) {
    const definition = TEMPLATES.find((item) => item.id === id)!;
    const project = definition.buildProject(guild, event, ny);
    expect(project.aspectRatio).toBe(ratio);
    expect(JSON.parse(JSON.stringify(project))).toEqual(project);
    const images = project.elements.filter((el) => el.type === 'image');
    expect(images).toHaveLength(count);
    expect(images.every((el) => !el.assetId)).toBe(true);
    const fields = project.elements.filter((el) => el.type === 'badge').map((el) => el.text);
    if (id === 'guild-open-house') expect(fields).toContain(guild.memberCount);
    if (id === 'event-running-order') expect(fields).toContain(event.schedule);
    if (id === 'first-light-scroll') {
      expect(fields).toContain(ny.year);
      expect(fields).toContain(ny.greeting);
    }
    if (definition.category === 'free') expect(fields).toHaveLength(0);
    for (const el of project.elements) {
      expect(el.x).toBeGreaterThanOrEqual(0);
      expect(el.y).toBeGreaterThanOrEqual(0);
      expect(el.x + el.width).toBeLessThanOrEqual(project.width);
      expect(el.y + el.height).toBeLessThanOrEqual(project.height);
    }
  }
  expect(TEMPLATES.at(-1)?.id).toBe('blank-free');
});

test('スマホで進行表の行数と時刻を編集し、別の項目を編集しても保持する', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(process.env.TEST_TARGET_URL!, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: '夜の撮影会・進行表' }).click();
  await page.getByRole('button', { name: '写真・文字を追加' }).click();
  await page.getByRole('tab', { name: '募集要項', exact: true }).click();
  const schedule = page.getByLabel('タイムスケジュール').filter({ visible: true });
  const canvas = page.locator('canvas').first();
  const snapshot = () => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL());
  const before = await snapshot();
  const program = '18:00 開場\n18:30 集合\n19:00 交流\n19:15 移動\n19:30 集合写真\n20:00 解散';
  await schedule.fill(program);
  await expect.poll(snapshot).not.toBe(before);
  await page.getByLabel('指定チャンネル（Ch）').filter({ visible: true }).fill('Ch.7');
  await expect(schedule).toHaveValue(program);
  await page.getByRole('button', { name: '保存', exact: true }).click();
  await expect(page.locator('textarea').last()).toHaveValue(/Ch\.7/);
});
