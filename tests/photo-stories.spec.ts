import { test, expect } from '@playwright/test';
import { TEMPLATES } from '../src/constants/templates';
import { DEFAULT_GUILD_INFO, DEFAULT_SS_EVENT_INFO } from '../src/types/editor';

const layouts = [
  ['panorama-roll-call', 1, '16:9'],
  ['double-exposure-club', 2, '4:5'],
  ['meeting-point', 1, '9:16'],
  ['sleeve-session', 1, '1:1'],
  ['quiet-triptych', 3, '4:5'],
] as const;

test('写真の用途別テンプレートに個人素材がなく、フォーム初期値が各項目に反映される', () => {
  const guild = { ...DEFAULT_GUILD_INFO, guildName: 'テストギルド', guildId: '9876543' };
  const event = { ...DEFAULT_SS_EVENT_INFO, dressCode: '青色', channel: 'Ch.12' };
  for (const [id, count, aspect] of layouts) {
    const template = TEMPLATES.find((t) => t.id === id)!;
    const project = template.buildProject(guild, event);
    expect(project.aspectRatio).toBe(aspect);
    const photos = project.elements.filter((el) => el.type === 'image');
    expect(photos).toHaveLength(count);
    expect(photos.every((el) => el.assetId === '')).toBe(true);
    expect(new Set(project.elements.map((el) => el.id)).size).toBe(project.elements.length);
    for (const el of project.elements) {
      expect(el.x).toBeGreaterThanOrEqual(0);
      expect(el.y).toBeGreaterThanOrEqual(0);
      expect(el.x + el.width).toBeLessThanOrEqual(project.width);
      expect(el.y + el.height).toBeLessThanOrEqual(project.height);
    }
    const values = project.elements.filter((el) => el.type === 'badge').map((el) => el.text).join(' ');
    if (project.purpose === 'ss-event') {
      expect(values).toContain(event.channel);
      expect(values).toContain(event.dressCode);
    } else if (template.category !== 'free') {
      expect(values).toContain(guild.guildName);
      expect(values).toContain(guild.guildId);
    }
  }
  expect(TEMPLATES.at(-1)?.id).toBe('blank-free');
});

test('スマホで集合ガイドを開き、Ch変更をキャンバスと投稿文に反映できる', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(process.env.TEST_TARGET_URL!, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: '待ち合わせ・集合ガイド' }).click();
  const canvas = page.locator('canvas').first();
  await expect(canvas).toBeVisible();
  await page.getByRole('button', { name: '写真・文字を追加' }).click();
  await page.getByRole('tab', { name: '募集要項', exact: true }).click();
  const input = page.getByLabel('指定チャンネル（Ch）').filter({ visible: true });
  await expect(input).toBeVisible();
  const snapshot = () => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL());
  const before = await snapshot();
  await input.fill('Ch.12');
  await expect.poll(snapshot).not.toBe(before);
  await page.getByRole('button', { name: '保存', exact: true }).click();
  await expect(page.locator('textarea').last()).toHaveValue(/Ch\.12/);
});
