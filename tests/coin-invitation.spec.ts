import { expect, test } from '@playwright/test';
import { TEMPLATES } from '../src/constants/templates';
import { hitTestElement } from '../src/engine/canvasRenderer';
import { DEFAULT_GUILD_INFO } from '../src/types/editor';

for (const style of ['coin', 'cover', 'seat']) {
  const template = TEMPLATES.find(t => t.id === 'recruit-' + style + '-invitation')!;

  test(template.name + 'は素材なしで保存でき、ギルド情報と連動する', () => {
    const project = template.buildProject({
      ...DEFAULT_GUILD_INFO, guildName: 'テスト用ギルド', guildId: '004275', message: '写真を撮ろう',
    });
    expect(JSON.parse(JSON.stringify(project))).toEqual(project);
    const photos = project.elements.filter(e => e.type === 'image');
    expect(photos).toHaveLength(style === 'cover' ? 2 : 1);
    expect(photos.every(e => e.assetId === '')).toBe(true);
    expect(hitTestElement(project.elements, project.width / 2, project.height * 0.32)?.type).toBe('image');
    const lines = project.elements.filter(e => e.type === 'text');
    expect(lines.map(e => e.text)).toEqual(expect.arrayContaining(['テスト用ギルド', expect.stringMatching(/^ID +004275$/), '写真を撮ろう']));
    expect(lines.filter(e => e.textTemplate)).toHaveLength(6);
    expect(lines.every(e => !e.locked && (e.fitSingleLine || e.writingMode === 'vertical'))).toBe(true);
    for (const e of project.elements) {
      expect(Math.min(e.x, e.y)).toBeGreaterThanOrEqual(0);
      expect(e.x + e.width).toBeLessThanOrEqual(project.width);
      expect(e.y + e.height).toBeLessThanOrEqual(project.height);
    }
  });

  test('スマホ幅でメンバー募集から' + template.name + 'を開ける', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(process.env.TEST_TARGET_URL!, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'メンバー募集', exact: true }).click();
    await page.getByRole('heading', { name: template.name, exact: true }).click();
    const canvas = page.locator('canvas').first();
    await expect(canvas).toHaveAttribute('height', String(template.buildProject().height));
    await expect(canvas).toHaveAttribute('width', String(template.buildProject().width));
    expect(errors).toEqual([]);
  });
}

test('写真2枚は独立した等倍枠と手描きスタンプを使う', () => {
  const project = TEMPLATES.find(t => t.id === 'recruit-cover-duo')!.buildProject();
  const photos = project.elements.filter(e => e.type === 'image');
  expect(photos).toHaveLength(2);
  for (const [i, photo] of photos.entries()) {
    expect(photo).toMatchObject({ rotation: 0, cropZoom: 1, cropX: 0, cropY: 0, assetId: '' });
    expect(photo.width / photo.height).toBeCloseTo(16 / 9);
    expect(hitTestElement(project.elements, 520, i ? 930 : 320)?.id).toBe(photo.id);
  }
  const heart = hitTestElement(project.elements, 883, 536)!;
  expect(heart).toMatchObject({ shapeKind: 'cover-heart', locked: false });
  heart.x -= 300;
  expect(hitTestElement(project.elements, 583, 536)?.id).toBe(heart.id);
  expect(hitTestElement(project.elements, 883, 536)?.id).toBe(photos[0].id);
});

test('スマホで写真2枚版を開いてハートを選択できる', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(process.env.TEST_TARGET_URL!, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'メンバー募集', exact: true }).click();
  await page.getByRole('heading', { name: '次の一枚は、君も一緒に。（写真2枚）', exact: true }).click();
  const canvas = page.locator('canvas').first();
  await expect(canvas).toHaveAttribute('height', '1350');
  const rect = (await canvas.boundingBox())!;
  await page.mouse.click(rect.x + 883 * rect.width / 1080, rect.y + 536 * rect.height / 1350);
  await expect(page.locator('[title*="削除"]:visible').first()).toBeVisible();
});
