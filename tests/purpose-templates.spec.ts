import { expect, test } from '@playwright/test';
import { TEMPLATES, createBaseText } from '../src/constants/templates';
import { fashionPortraits } from '../src/constants/fashionPortraits';
import { fashionEditorials } from '../src/constants/fashionEditorials';
import { newYearGreetings } from '../src/constants/newYearGreetings';
import { guildInvites } from '../src/constants/guildInvites';
import { DEFAULT_GUILD_INFO } from '../src/types/editor';

const groups = [fashionPortraits, fashionEditorials, newYearGreetings, guildInvites].map(fn => fn(createBaseText));

test('用途別の25作品を空の写真枠と編集できる文字で登録する', () => {
  expect(groups.map(group => group.length)).toEqual([5, 5, 5, 10]);
  for (const [i, group] of groups.entries()) {
    for (const item of group) {
      expect(TEMPLATES.filter(t => t.id === item.id)).toHaveLength(1);
      const p = item.buildProject({ ...DEFAULT_GUILD_INFO, guildId: '123456789012', guildName: '検証用の名前' });
      expect(JSON.parse(JSON.stringify(p))).toEqual(p);
      const photos = p.elements.filter(e => e.type === 'image');
      expect(photos.length).toBeGreaterThanOrEqual(i === 1 ? 2 : 1);
      expect(photos.every(e => e.assetId === '')).toBe(true);
      const fields = p.elements.filter(e => e.type === 'text' || e.type === 'badge');
      expect(fields.length).toBeGreaterThan(0);
      if (i < 2) expect(item.collectionGroup).toBe('magazine');
      if (i === 2) {
        expect(item.category).toBe('new-year');
        expect(fields.map(e => e.textTemplate)).toEqual(expect.arrayContaining([
          '{{nyYear}}', '{{nyGreeting}}', '{{nyMessage}}', '{{nySender}}', '{{nyStamp}}',
        ]));
      }
      if (i === 3) {
        expect(item.category).toBe('recruit');
        expect(fields.map(e => e.text)).toContain('検証用の名前');
        expect(fields.some(e => e.text.includes('123456789012'))).toBe(true);
        expect(fields.some(e => e.textTemplate === '{{contact}}')).toBe(true);
      }
    }
  }
});

test('スマホ幅で雑誌、年賀、ギルド募集の新作を開ける', async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const group of groups) {
    await page.goto(process.env.TEST_TARGET_URL!, { waitUntil: 'domcontentloaded' });
    const item = group[0];
    await page.getByRole('heading', { name: item.name, exact: true }).click();
    await expect(page.locator('canvas').first()).toHaveAttribute('width', String(item.buildProject().width));
  }
});
