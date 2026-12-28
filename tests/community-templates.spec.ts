import { expect, test } from '@playwright/test';
import { TEMPLATES } from '../src/constants/templates';
import { DEFAULT_GUILD_INFO, DEFAULT_SS_EVENT_INFO } from '../src/types/editor';

const layouts = [
  ['guild-play-menu', '4:5'],
  ['event-courtesy', '4:5'],
  ['friend-namecard', '16:9'],
  ['anniversary-orbit', '1:1'],
  ['sideways-portrait', '9:16'],
] as const;

test('交流向け5案は写真を同梱せず、回転後の写真と各要素が画面に収まる', () => {
  for (const [id, ratio] of layouts) {
    const tpl = TEMPLATES.find((t) => t.id === id)!;
    const p = tpl.buildProject(
      { ...DEFAULT_GUILD_INFO, activities: ['SS撮影会'] },
      { ...DEFAULT_SS_EVENT_INFO, notes: ['見学のみOK'] }
    );
    expect(p.aspectRatio).toBe(ratio);
    expect(JSON.parse(JSON.stringify(p))).toEqual(p);
    const images = p.elements.filter((el) => el.type === 'image');
    expect(images).toHaveLength(1);
    expect(images[0].assetId).toBe('');
    if (id === 'sideways-portrait') {
      expect(images[0].rotation).toBe(-90);
      expect(images[0].width / images[0].height).toBeCloseTo(16 / 9);
    }
    for (const el of p.elements) {
      const angle = el.rotation * Math.PI / 180;
      const w = Math.abs(el.width * Math.cos(angle)) + Math.abs(el.height * Math.sin(angle));
      const h = Math.abs(el.width * Math.sin(angle)) + Math.abs(el.height * Math.cos(angle));
      const cx = el.x + el.width / 2;
      const cy = el.y + el.height / 2;
      expect(cx - w / 2).toBeGreaterThanOrEqual(0);
      expect(cy - h / 2).toBeGreaterThanOrEqual(0);
      expect(cx + w / 2).toBeLessThanOrEqual(p.width);
      expect(cy + h / 2).toBeLessThanOrEqual(p.height);
    }
  }
  expect(TEMPLATES.at(-1)?.id).toBe('blank-free');
});

for (const [name, choice] of [
  ['今日は何する？・活動メニュー募集', 'ギルドハント'],
  ['撮影のしおり・参加前のお願い', '見学のみOK'],
]) {
  test(`スマホで「${name}」の選択を切り替えると表示が変わる`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(process.env.TEST_TARGET_URL!, { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name, exact: true }).click();
    await page.getByRole('button', { name: '写真・文字を追加' }).click();
    await page.getByRole('tab', { name: '募集要項', exact: true }).click();
    const button = page.getByRole('button', { name: new RegExp(choice) }).first();
    await expect(button).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const canvas = page.locator('canvas').first();
    const snapshot = () => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL());
    const before = await snapshot();
    await button.click();
    await expect.poll(snapshot).not.toBe(before);
  });
}

test('全身ポスターを選ぶと逆向きの横撮りにも切り替えられる', async ({ page }) => {
  await page.goto(process.env.TEST_TARGET_URL!, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: '横撮りを縦に・全身ポスター' }).click();
  const canvas = page.locator('canvas').first();
  await canvas.click();
  const flip = page.getByRole('button', { name: /逆さのときは180度回転/ });
  const snapshot = () => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL());
  await expect(flip).toBeVisible();
  const before = await snapshot();
  await flip.click();
  await expect.poll(snapshot).not.toBe(before);
});
