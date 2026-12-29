import { test, expect, Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

async function openPhoto(page: Page) {
  await page.goto(process.env.TEST_TARGET_URL!, { waitUntil: 'domcontentloaded' });
  const url = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 2700;
    c.height = 1200;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#496288';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = 'white';
    ctx.fillRect(200, 200, 240, 180);
    return c.toDataURL();
  });
  const file = { name: 'test.png', mimeType: 'image/png', buffer: Buffer.from(url.split(',')[1], 'base64') };
  await page.getByLabel('レタッチするSSを選択').setInputFiles(file);
  await expect(page.getByLabel('レタッチプレビュー')).toHaveAttribute('width', '1440');
  return file;
}

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const snapshot = (page: Page) => page.getByLabel('レタッチプレビュー').evaluate((c: HTMLCanvasElement) => c.toDataURL());

test('スマホの瞳加筆・比較・取り消し・原寸PNG', async ({ page }) => {
  await openPhoto(page);
  await button(page, '瞳').tap();
  const before = await snapshot(page);
  await page.locator('.rt-stage').tap();
  await expect.poll(() => snapshot(page)).not.toBe(before);
  const after = await snapshot(page);
  await button(page, '取り消す').tap();
  await expect.poll(() => snapshot(page)).toBe(before);
  await button(page, 'やり直す').tap();
  await expect.poll(() => snapshot(page)).toBe(after);
  const box = (await button(page, '長押し比較').boundingBox())!;
  await page.mouse.move(box.x + 15, box.y + 15);
  await page.mouse.down();
  await expect.poll(() => snapshot(page)).toBe(before);
  await page.mouse.up();
  await expect.poll(() => snapshot(page)).toBe(after);
  await button(page, '拡大').tap();
  const save = page.waitForEvent('download');
  await button(page, 'PNG保存').tap();
  const data = await readFile(await (await save).path());
  expect(data.readUInt32BE(16)).toBe(2700);
  expect(data.readUInt32BE(20)).toBe(1200);
  const notice = page.locator('.rt-download');
  await expect(notice).toContainText('test-retouch.png');
  await expect(notice).toContainText('「ダウンロード」');
  await expect(notice.getByRole('button', { name: '文字入れ（通常編集）へ' })).toBeInViewport();
  await button(page, '閉じる').tap();
  await expect(notice).toHaveCount(0);
});

test('２本指で描画せず拡大、背景保護、画面回転、レシピと署名の再利用', async ({ page }) => {
  const file = await openPhoto(page);
  await button(page, '背景').tap();
  const client = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', xs: number[]) =>
    client.send('Input.dispatchTouchEvent', { type, touchPoints: xs.map((x, id) => ({ x, y: 240, id })) });
  await touch('touchStart', [150]);
  await expect(page.locator('.rt-loupe')).toBeVisible();
  await touch('touchStart', [150, 230]);
  await expect(page.locator('.rt-loupe')).toBeHidden();
  await touch('touchMove', [110, 270]);
  await touch('touchEnd', []);
  await expect(button(page, '全体表示')).not.toHaveText('100%');
  await expect(button(page, '取り消す')).toBeDisabled();
  await button(page, '全体表示').tap();
  const before = await snapshot(page);
  await page.locator('.rt-stage').tap();
  await expect.poll(() => snapshot(page)).not.toBe(before);
  await button(page, '保護色').tap();
  await expect.poll(() => snapshot(page)).toBe(before);
  await page.getByLabel('背景ぼかし').fill('70');
  await expect.poll(() => snapshot(page)).not.toBe(before);
  for (const [width, height] of [[844, 390], [320, 568]]) {
    await page.setViewportSize({ width, height });
    expect(await page.locator('.rt').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await expect(button(page, 'PNG保存')).toBeInViewport();
  }
  await button(page, '署名').tap();
  await page.locator('.rt input[type=file]').setInputFiles(file);
  await expect(button(page, '登録解除')).toBeVisible();
  await button(page, 'レシピ').tap();
  await page.getByLabel('レシピ名').fill('テスト用');
  await button(page, '保存').tap();
  await expect(button(page, 'テスト用')).toBeVisible();
  await openPhoto(page);
  await button(page, 'レシピ').tap();
  await button(page, 'テスト用').tap();
  await button(page, '背景').tap();
  await expect(page.getByLabel('背景ぼかし')).toHaveValue('70');
  await button(page, '署名').tap();
  await expect(button(page, '署名を表示')).toBeVisible();
});

test('光・部分補正と通常編集への受け渡し', async ({ page }) => {
  await openPhoto(page);
  await button(page, '光').tap();
  const before = await snapshot(page);
  await page.getByLabel('ふんわり発光', { exact: true }).fill('80');
  await expect.poll(() => snapshot(page)).not.toBe(before);
  await button(page, 'ブラシ').tap();
  const lit = await snapshot(page);
  await page.locator('.rt-stage').tap();
  await expect.poll(() => snapshot(page)).not.toBe(lit);
  await button(page, '基本').tap();
  await button(page, '文字入れ（通常編集）へ').tap();
  await expect(page.locator('.rt')).toHaveCount(0);
  await expect(page.locator('canvas').first()).toHaveAttribute('width', '2560');
  await expect(page.locator('canvas').first()).toHaveAttribute('height', '1138');
});

test('光・瞳・ブラシを個別に消しても他の補正は残る', async ({ page }) => {
  await openPhoto(page);
  await page.getByLabel('明るさ', { exact: true }).fill('20');
  await button(page, '光').tap();
  const corrected = await snapshot(page);
  const stage = page.locator('.rt-stage');
  await stage.tap();
  await expect.poll(() => snapshot(page)).not.toBe(corrected);
  const light = await snapshot(page);
  await button(page, '瞳').tap();
  await stage.tap();
  await expect.poll(() => snapshot(page)).not.toBe(light);
  const eyes = await snapshot(page);
  await button(page, 'ブラシ').tap();
  await stage.tap();
  await expect.poll(() => snapshot(page)).not.toBe(eyes);
  await button(page, 'ブラシの筆跡をクリア').tap();
  await expect.poll(() => snapshot(page)).toBe(eyes);
  await button(page, '瞳').tap();
  await button(page, '瞳の光をクリア').tap();
  await expect.poll(() => snapshot(page)).toBe(light);
  await button(page, '光').tap();
  await button(page, '追加した光をクリア').tap();
  await expect.poll(() => snapshot(page)).toBe(corrected);
  await button(page, '取り消す').tap();
  await expect.poll(() => snapshot(page)).toBe(light);
});

test.describe('PC操作', () => {
  test.use({ isMobile: false, hasTouch: false, viewport: { width: 1280, height: 800 } });

  test('キーボードの取り消し・やり直し、Ctrl＋ホイールと右クリック抑止', async ({ page }) => {
    await openPhoto(page);
    const stage = page.locator('.rt-stage');
    await button(page, '瞳').click();
    await stage.click({ button: 'right' });
    await expect(button(page, '取り消す')).toBeDisabled();
    await stage.click();
    await page.keyboard.press('Control+z');
    await expect(button(page, 'やり直す')).toBeEnabled();
    await page.keyboard.press('Control+y');
    await expect(button(page, 'やり直す')).toBeDisabled();
    await stage.hover();
    await page.keyboard.down('Control');
    await page.mouse.wheel(0, -120);
    await page.keyboard.up('Control');
    await expect(button(page, '全体表示')).not.toHaveText('100%');
    await button(page, 'レシピ').click();
    await page.getByLabel('レシピ名').fill('入力中');
    await page.keyboard.press('Control+z');
    await expect(button(page, 'やり直す')).toBeDisabled();
  });
});
