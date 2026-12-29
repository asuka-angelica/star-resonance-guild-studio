import { expect, test } from '@playwright/test';
import { TEMPLATES } from '../src/constants/templates';
import { FONT_OPTIONS } from '../src/constants/fonts';

const covers = TEMPLATES.filter((item) => item.id.startsWith('cover-'));

test('雑誌表紙5種は空の写真枠1枚と編集可能な文字を持つ', () => {
  expect(covers).toHaveLength(5);
  for (const template of covers) {
    expect(template.category).toBe('free');
    const project = template.buildProject();
    expect(project.aspectRatio).toBe('4:5');
    expect(JSON.parse(JSON.stringify(project))).toEqual(project);
    const images = project.elements.filter((el) => el.type === 'image');
    expect(images).toHaveLength(1);
    expect(images[0].assetId).toBe('');
    const titles = project.elements.filter((el) => el.type === 'text');
    expect(titles.length).toBeGreaterThanOrEqual(4);
    for (const title of titles) {
      expect(title.locked).toBe(false);
      expect(FONT_OPTIONS.some((font) => font.family === title.fontFamily)).toBe(true);
    }
    for (const el of project.elements) {
      expect(el.x).toBeGreaterThanOrEqual(0);
      expect(el.y).toBeGreaterThanOrEqual(0);
      expect(el.x + el.width).toBeLessThanOrEqual(project.width);
      expect(el.y + el.height).toBeLessThanOrEqual(project.height);
    }
  }
  expect(TEMPLATES.at(-1)?.id).toBe('blank-free');
});

test('自由加工から表紙を選んで編集を開始できる', async ({ page }) => {
  await page.goto(process.env.TEST_TARGET_URL!, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: '自由加工・白紙', exact: true }).click();
  const cards = page.getByRole('heading', { name: /^雑誌表紙・/ });
  await expect(cards).toHaveCount(5);
  await cards.first().click();
  await expect(page.getByRole('textbox', { name: '作品名' })).toHaveValue(covers[0].name);
  await expect(page.getByRole('combobox', { name: '画像の縦横比' })).toHaveValue('4:5');
});
