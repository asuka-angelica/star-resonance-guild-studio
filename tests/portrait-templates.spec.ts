import { expect, test } from '@playwright/test';
import { TEMPLATES } from '../src/constants/templates';
import { DEFAULT_GUILD_INFO, DEFAULT_SS_EVENT_INFO } from '../src/types/editor';

const variants = [
  ['guild-front-desk', 1, '4:5'],
  ['squad-lineup', 3, '16:9'],
  ['twin-arcades', 2, '4:5'],
  ['curtain-call', 1, '1:1'],
  ['evening-wallpaper', 1, '9:16'],
] as const;

test('人物向け5案の写真枠・比率・フォーム連動と保存形式', () => {
  const guild = { ...DEFAULT_GUILD_INFO, guildId: '300123', vcPolicy: '自由参加' };
  const event = { ...DEFAULT_SS_EVENT_INFO, channel: 'Ch.8', dressCode: '青い帽子' };
  for (const [id, count, ratio] of variants) {
    const template = TEMPLATES.find((item) => item.id === id)!;
    const project = template.buildProject(guild, event);
    expect(project.aspectRatio).toBe(ratio);
    expect(JSON.parse(JSON.stringify(project))).toEqual(project);
    const images = project.elements.filter((el) => el.type === 'image');
    expect(images).toHaveLength(count);
    expect(images.every((el) => !el.assetId)).toBe(true);
    const fields = project.elements.filter((el) => el.type === 'badge').map((el) => el.text);
    if (id === 'guild-front-desk') expect(fields).toContain(guild.vcPolicy);
    if (id === 'twin-arcades') {
      expect(fields).toContain(event.channel);
      expect(fields).toContain('服装　' + event.dressCode);
    }
    if (template.category === 'free') expect(fields).toHaveLength(0);
    for (const element of project.elements) {
      expect(element.x).toBeGreaterThanOrEqual(0);
      expect(element.y).toBeGreaterThanOrEqual(0);
      expect(element.x + element.width).toBeLessThanOrEqual(project.width);
      expect(element.y + element.height).toBeLessThanOrEqual(project.height);
    }
  }
  expect(TEMPLATES.at(-1)?.id).toBe('blank-free');
});

test('スマホでペア撮影会の服装を変更し、告知画像と投稿文に反映できる', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(process.env.TEST_TARGET_URL!, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: '双窓・ペアコーデ撮影会' }).click();
  await page.getByRole('button', { name: '写真・文字を追加' }).click();
  await page.getByRole('tab', { name: '募集要項', exact: true }).click();
  const canvas = page.locator('canvas').first();
  const snapshot = () => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL());
  const before = await snapshot();
  await page.getByLabel('ドレスコード・テーマ').filter({ visible: true }).fill('おそろいの帽子');
  await expect.poll(snapshot).not.toBe(before);
  await page.getByRole('button', { name: '保存', exact: true }).click();
  await expect(page.locator('textarea').last()).toHaveValue(/おそろいの帽子/);
});
