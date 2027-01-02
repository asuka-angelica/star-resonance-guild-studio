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
