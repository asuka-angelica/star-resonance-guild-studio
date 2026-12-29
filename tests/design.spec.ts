import { test, expect, Page, Locator } from '@playwright/test';
import fs from 'node:fs';

/**
 * Design-Specification-Based Black-Box Playwright Test Suite
 *
 * Strictly derived from Sections 3 (Screen Design) and 4 (System Design)
 * of design_specification.md. Zero reliance on implementation internals.
 */

const DESIGN_FONTS: ReadonlyArray<{ en: string; ja: string; category: string }> = [
  // RPG・上品・ファンタジー
  { en: 'Shippori Mincho', ja: 'しっぽり明朝', category: 'RPG・上品・ファンタジー' },
  { en: 'Kaisei Decol', ja: '解星デコール', category: 'RPG・上品・ファンタジー' },
  { en: 'Yuji Syuku', ja: '佑字', category: 'RPG・上品・ファンタジー' },
  { en: 'Cinzel', ja: 'Cinzel', category: 'RPG・上品・ファンタジー' },
  // 力強い・ポスター見出し
  { en: 'Dela Gothic One', ja: 'Dela Gothic', category: '力強い・ポスター見出し' },
  { en: 'RocknRoll One', ja: 'RocknRoll', category: '力強い・ポスター見出し' },
  { en: 'Rampart One', ja: 'Rampart', category: '力強い・ポスター見出し' },
  { en: 'Orbitron', ja: 'Orbitron', category: '力強い・ポスター見出し' },
  // かわいい・親しみやすい
  { en: 'M PLUS Rounded 1c', ja: 'M PLUS Rounded', category: 'かわいい・親しみやすい' },
  { en: 'Kiwi Maru', ja: 'キウイ丸', category: 'かわいい・親しみやすい' },
  { en: 'Mochiy Pop One', ja: 'Mochiy Pop', category: 'かわいい・親しみやすい' },
  { en: 'Yomogi', ja: 'よもぎ', category: 'かわいい・親しみやすい' },
  // きれい・高視認性（本文）
  { en: 'Zen Kaku Gothic New', ja: 'Zen Kaku', category: 'きれい・高視認性（本文）' },
  { en: 'Noto Sans JP', ja: 'Noto Sans', category: 'きれい・高視認性（本文）' },
  { en: 'Montserrat', ja: 'Montserrat', category: 'きれい・高視認性（本文）' },
  // 個性派・ゲーム系
  { en: 'DotGothic16', ja: 'DotGothic16', category: '個性派・ゲーム系' },
];

const VALID_ELEMENT_TYPES = new Set(['text', 'image', 'infocard', 'badge', 'shape']);

function getTargetUrl(): string {
  const url = process.env.TEST_TARGET_URL;
  expect(url, 'Environment variable TEST_TARGET_URL must be set').toBeTruthy();
  return url!;
}

/**
 * Parses PNG width and height directly from the PNG IHDR header (bytes 16..24).
 */
function parsePngDimensions(buffer: Buffer): { width: number; height: number } {
  expect(buffer.length, 'Downloaded PNG file must be non-empty').toBeGreaterThan(24);
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  expect(buffer.subarray(0, 8).equals(pngMagic), 'Downloaded file must have valid PNG signature').toBe(true);
  const ihdrTag = buffer.subarray(12, 16).toString('ascii');
  expect(ihdrTag, 'PNG must contain IHDR chunk').toBe('IHDR');
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

/**
 * Fast non-blocking probe across candidate locators (no multi-second stalls inside loops).
 */
async function findFirstVisible(candidates: Locator[], waitMs = 300): Promise<Locator | null> {
  for (const loc of candidates) {
    const count = await loc.count().catch(() => 0);
    if (count === 0) continue;
    const first = loc.first();
    if (await first.isVisible().catch(() => false)) {
      return first;
    }
  }
  if (waitMs > 0 && candidates.length > 0) {
    for (const loc of candidates) {
      try {
        await loc.first().waitFor({ state: 'visible', timeout: Math.min(waitMs, 300) });
        return loc.first();
      } catch {
        // continue quickly
      }
    }
  }
  return null;
}

async function gotoHome(page: Page): Promise<void> {
  await page.goto(getTargetUrl(), { waitUntil: 'domcontentloaded' });
  await expect(page.locator('body')).toContainText(/スタレゾ|ギルド/, { timeout: 10_000 });
}

/**
 * Opens the Editor screen from Home by clicking a template or entry CTA.
 */
async function openEditorFromHome(page: Page, templatePattern?: RegExp): Promise<void> {
  // Ensure "すべて" filter is selected when probing specific templates
  if (templatePattern) {
    const allFilter = page.getByRole('button', { name: /^すべて$/ });
    if (await allFilter.first().isVisible().catch(() => false)) {
      await allFilter.first().click();
    }
  }

  const pattern = templatePattern ?? /星空|この用途で作る|白紙ではじめる|RPG|ポスター/;
  const target = await findFirstVisible([
    page.getByRole('button', { name: pattern }),
    page.locator('[role="button"]').filter({ hasText: pattern }),
    page.locator('article, section div').filter({ hasText: pattern }).locator('button'),
    page.getByText(pattern),
  ], 500);

  expect(target, `Expected a clickable Home card/template matching ${pattern}`).not.toBeNull();
  await target!.click();
  await expect(page.locator('canvas').first()).toBeVisible({ timeout: 10_000 });
}

/**
 * Opens the Export Modal from the Editor screen.
 */
async function openExportModal(page: Page): Promise<void> {
  const exportBtn = await findFirstVisible([
    page.getByRole('button', { name: /画像保存|画像を保存|書き出し/ }),
    page.locator('header button, nav button').filter({ hasText: /画像|書き出し/ }),
  ], 500);
  expect(exportBtn, 'Editor must provide an Image Export (画像保存) button').not.toBeNull();
  await exportBtn!.click();

  await expect(
    page.getByText(/PNG|JPG|ダウンロード|完成画像|X（Twitter）|投稿/i).first()
  ).toBeVisible({ timeout: 5_000 });
}

/**
 * Captures an observable fingerprint of the canvas rendering output.
 */
async function getCanvasVisualHash(page: Page): Promise<string> {
  const canvas = page.locator('canvas').first();
  try {
    return await canvas.evaluate((el: HTMLCanvasElement) => el.toDataURL('image/png'));
  } catch {
    const buf = await canvas.screenshot();
    return buf.toString('base64');
  }
}

/**
 * Ensures a text element is selected in the Editor so the text inspector is visible.
 */
async function ensureTextElementSelected(page: Page): Promise<void> {
  const alreadyVisible = await findFirstVisible([
    page.getByText(/縦書き|横書き|フォント|書体/),
    page.locator('textarea'),
  ], 250);
  if (alreadyVisible) return;

  // Click the Text Add button on the left rail / bottom bar
  const textToolBtn = await findFirstVisible([
    page.getByRole('button', { name: /文字追加|テキスト追加|文字|テキスト/ }),
    page.locator('aside button, nav button').filter({ hasText: /文字|テキスト/ }),
  ], 300);

  if (textToolBtn) {
    await textToolBtn.click();
    // If clicking opened a sub-menu with preset "add" buttons, click one to actually insert text
    const addPresetBtn = await findFirstVisible([
      page.getByRole('button', { name: /見出し.*追加|テキストを追加|文字を追加|タイトル|見出し/ }),
    ], 300);
    if (addPresetBtn) {
      const hasInspectorNow = await page.getByText(/縦書き|横書き|フォント|書体/).first().isVisible().catch(() => false);
      if (!hasInspectorNow) {
        await addPresetBtn.click();
      }
    }
  }
}

/**
 * Evaluates horizontal overflow and light-theme color contrast in the browser.
 */
async function assertNoHorizontalOverflow(page: Page, contextLabel: string): Promise<void> {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    metrics.scrollWidth,
    `${contextLabel}: horizontal overflow detected (scrollWidth=${metrics.scrollWidth}, innerWidth=${metrics.innerWidth})`
  ).toBeLessThanOrEqual(metrics.innerWidth + 2);
}

// ============================================================================
// Test 1: Standalone Single-File HTML Architecture Verification
// ============================================================================
test('DT-01: Standalone Single-File HTML Architecture Verification', async () => {
  const htmlPath = process.env.STANDALONE_HTML_PATH;
  expect(htmlPath, 'STANDALONE_HTML_PATH must be provided for single-file build verification').toBeTruthy();
  expect(fs.existsSync(htmlPath!), `Standalone HTML must exist at ${htmlPath}`).toBe(true);

  const html = fs.readFileSync(htmlPath!, 'utf-8');
  expect(html.length, 'Standalone HTML must be non-empty').toBeGreaterThan(1024);

  // Must embed inline JS and inline CSS
  expect(html, 'Standalone HTML must contain inline <script> bundle').toMatch(
    /<script\b(?![^>]*\bsrc=)[^>]*>[\s\S]+?<\/script>/i
  );
  expect(html, 'Standalone HTML must contain inline <style> bundle').toMatch(
    /<style\b[^>]*>[\s\S]+?<\/style>/i
  );

  // Must NOT reference relative external ./ assets
  expect(html, 'Standalone HTML must not contain relative src="./" references').not.toMatch(
    /\bsrc\s*=\s*["']\.\//i
  );
  expect(html, 'Standalone HTML must not contain relative href="./" references').not.toMatch(
    /\bhref\s*=\s*["']\.\//i
  );

  // Must include Google Fonts declaration and all 16 specified design fonts
  expect(html, 'Standalone HTML must declare Google Fonts stylesheet link').toMatch(
    /https:\/\/fonts\.googleapis\.com\/css2?/i
  );

  const normalizedHtml = html.replace(/\+|%20/g, ' ').toLowerCase();
  const missingFonts = DESIGN_FONTS.filter(
    (f) => !normalizedHtml.includes(f.en.toLowerCase())
  ).map((f) => f.en);

  expect(
    missingFonts,
    `All 16 design fonts must be declared in standalone HTML. Missing: ${missingFonts.join(', ')}`
  ).toEqual([]);
});

// ============================================================================
// Test 2: Screen Transitions (Home -> Editor -> Export Modal -> Editor -> Home) & Visual Design
// ============================================================================
test('DT-02: Screen Transitions & Light Base Visual Design / Contrast', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoHome(page);

  // Verify light base visual theme and high-contrast readable text on Home
  const themeCheck = await page.evaluate(() => {
    const parseRgb = (color: string): [number, number, number, number] | null => {
      const m = color.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/i);
      if (!m) return null;
      return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
    };
    const relLuminance = (r: number, g: number, b: number): number => {
      const srgb = [r, g, b].map((v) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
    };
    const effectiveBg = (el: Element | null): [number, number, number] => {
      let cur: Element | null = el;
      while (cur) {
        const rgb = parseRgb(getComputedStyle(cur).backgroundColor);
        if (rgb && rgb[3] > 0.1) return [rgb[0], rgb[1], rgb[2]];
        cur = cur.parentElement;
      }
      return [255, 255, 255];
    };
    const contrast = (l1: number, l2: number): number =>
      (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);

    const bodyBg = effectiveBg(document.body);
    const rootBg = effectiveBg(document.querySelector('main') || document.body.firstElementChild || document.body);
    const baseLuminance = Math.max(relLuminance(...bodyBg), relLuminance(...rootBg));

    const heading = document.querySelector('h1, h2');
    let headingContrast = 21;
    if (heading) {
      const fg = parseRgb(getComputedStyle(heading).color) || [15, 23, 42, 1];
      const bg = effectiveBg(heading);
      headingContrast = contrast(relLuminance(fg[0], fg[1], fg[2]), relLuminance(bg[0], bg[1], bg[2]));
    }
    return { baseLuminance, headingContrast };
  });

  expect(themeCheck.baseLuminance, 'Home screen must use a light base visual theme').toBeGreaterThan(0.55);
  expect(themeCheck.headingContrast, 'Primary heading must have high contrast (>= 4.5:1)').toBeGreaterThanOrEqual(4.5);
  await assertNoHorizontalOverflow(page, 'Home (1440x900)');

  // Transition: Home -> Editor
  await openEditorFromHome(page);
  await assertNoHorizontalOverflow(page, 'Editor (1440x900)');

  // Verify PC 3-column structure cues (canvas + toolbar + side controls)
  const canvasBox = await page.locator('canvas').first().boundingBox();
  expect(canvasBox, 'Canvas must have visible dimensions in PC Editor').not.toBeNull();
  expect(canvasBox!.width).toBeGreaterThan(200);
  expect(canvasBox!.height).toBeGreaterThan(120);

  // Transition: Editor -> Export Modal
  await openExportModal(page);
  await expect(page.getByText(/PNG/i).first()).toBeVisible({ timeout: 3_000 });
  await expect(page.getByText(/JPG|JPEG/i).first()).toBeVisible({ timeout: 3_000 });
  const copyPostBtn = await findFirstVisible([
    page.getByRole('button', { name: /コピー|投稿文/ }),
  ], 500);
  expect(copyPostBtn, 'Export modal must include X post text copy control').not.toBeNull();

  // Transition: Export Modal -> Editor
  const closeModalBtn = await findFirstVisible([
    page.getByRole('button', { name: /閉じる|✕|×|close|キャンセル/i }),
    page.locator('[role="dialog"] button').filter({ hasText: /✕|×|閉じる/ }),
  ], 400);
  if (closeModalBtn) {
    await closeModalBtn.click();
  } else {
    await page.keyboard.press('Escape');
  }
  await expect(page.locator('canvas').first()).toBeVisible({ timeout: 3_000 });

  // Transition: Editor -> Home
  const backBtn = await findFirstVisible([
    page.getByRole('button', { name: /戻る|ホーム/ }),
    page.locator('header button').first(),
  ], 400);
  expect(backBtn, 'Editor must have a Back (戻る) button to return Home').not.toBeNull();
  await backBtn!.click();
  await expect(page.getByText(/テンプレート|白紙|ギルド宣伝ポスター|メンバー募集/).first()).toBeVisible({
    timeout: 5_000,
  });

  // Mobile viewport overflow check on Home (390x844)
  await page.setViewportSize({ width: 390, height: 844 });
  await assertNoHorizontalOverflow(page, 'Home (390x844)');
});

// ============================================================================
// Test 3: 6+1 Initial Templates & Exact Pixel Export Resolutions
// ============================================================================
test('DT-03: 6+1 Templates & Exact Canvas/PNG Aspect Ratios (16:9, 4:5, 1:1)', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoHome(page);

  // Ensure "すべて" filter is active if filter bar exists
  const allTab = page.getByRole('button', { name: /^すべて$/ });
  if (await allTab.first().isVisible().catch(() => false)) {
    await allTab.first().click();
  }

  // Verify all 6+1 specified initial templates are visible on Home
  const expectedTemplates: ReadonlyArray<{ label: string; pattern: RegExp }> = [
    { label: '星空シネマ', pattern: /星空/ },
    { label: '王道RPG', pattern: /王道|RPG/i },
    { label: 'ポラロイド', pattern: /ポラロイド/ },
    { label: 'ポップ', pattern: /ポップ/ },
    { label: '縦長 (4:5)', pattern: /縦長|4:5/ },
    { label: 'スクエア (1:1)', pattern: /スクエア|1:1|正方形/ },
    { label: '白紙', pattern: /白紙/ },
  ];

  const homeText = await page.locator('body').innerText();
  const missingTemplates = expectedTemplates
    .filter((t) => !t.pattern.test(homeText))
    .map((t) => t.label);
  expect(
    missingTemplates,
    `Home must display all 6+1 initial templates. Missing: ${missingTemplates.join(', ')}`
  ).toEqual([]);

  // Verify exact exported PNG pixel dimensions and canvas aspect ratios for 16:9, 4:5, 1:1
  const ratioChecks: ReadonlyArray<{
    ratioLabel: string;
    templatePattern: RegExp;
    expectedWidth: number;
    expectedHeight: number;
  }> = [
    { ratioLabel: '16:9', templatePattern: /星空/, expectedWidth: 1920, expectedHeight: 1080 },
    { ratioLabel: '4:5', templatePattern: /縦長|4:5/, expectedWidth: 1080, expectedHeight: 1350 },
    { ratioLabel: '1:1', templatePattern: /スクエア|1:1/, expectedWidth: 1080, expectedHeight: 1080 },
  ];

  for (const check of ratioChecks) {
    await gotoHome(page);
    await openEditorFromHome(page, check.templatePattern);

    // Check <canvas> intrinsic aspect ratio matches design specification
    const canvasDims = await page.locator('canvas').first().evaluate((c: HTMLCanvasElement) => ({
      width: c.width,
      height: c.height,
    }));
    expect(canvasDims.width).toBeGreaterThan(0);
    expect(canvasDims.height).toBeGreaterThan(0);
    const actualRatio = canvasDims.width / canvasDims.height;
    const expectedRatio = check.expectedWidth / check.expectedHeight;
    expect(
      Math.abs(actualRatio - expectedRatio),
      `Canvas aspect ratio for ${check.ratioLabel} (${canvasDims.width}x${canvasDims.height}) should match ${check.expectedWidth}x${check.expectedHeight}`
    ).toBeLessThan(0.03);

    // Export PNG and verify exact pixel resolution from PNG IHDR header
    await openExportModal(page);

    const pngOption = await findFirstVisible([
      page.getByRole('radio', { name: /PNG/i }),
      page.getByRole('button', { name: /PNG/i }),
      page.getByLabel(/PNG/i),
    ], 300);
    if (pngOption) {
      await pngOption.click();
    }

    const downloadBtn = await findFirstVisible([
      page.getByRole('button', { name: /画像をダウンロード|ダウンロード/ }),
    ], 500);
    expect(downloadBtn, `Export modal must show download button for ${check.ratioLabel}`).not.toBeNull();

    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 10_000 }),
      downloadBtn!.click(),
    ]);

    const filePath = await download.path();
    expect(filePath, `PNG download must produce a readable file for ${check.ratioLabel}`).toBeTruthy();
    const pngDims = parsePngDimensions(fs.readFileSync(filePath!));

    expect(
      pngDims,
      `Exported PNG for ${check.ratioLabel} must be exact ${check.expectedWidth}x${check.expectedHeight}px`
    ).toEqual({ width: check.expectedWidth, height: check.expectedHeight });
  }
});

// ============================================================================
// Test 4: 16 Design Fonts Catalog & Text Effect Pipeline
// ============================================================================
test('DT-04: 16 Design Fonts Catalog & Text Effect Pipeline Controls', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoHome(page);
  await openEditorFromHome(page, /星空|白紙/);
  await ensureTextElementSelected(page);

  // Collect font picker options (supports both native <select> and custom font dropdown/list)
  let collectedFontCatalog = await page.evaluate(() => {
    const options = Array.from(document.querySelectorAll('select option'));
    return options.map((o) => `${o.textContent || ''} ${(o as HTMLOptionElement).value || ''}`).join('\n');
  });

  const countMatchedFonts = (haystack: string): string[] => {
    const lower = haystack.toLowerCase();
    return DESIGN_FONTS.filter(
      (f) => !lower.includes(f.en.toLowerCase()) && !lower.includes(f.ja.toLowerCase())
    ).map((f) => `${f.en} (${f.ja})`);
  };

  let missingFonts = countMatchedFonts(collectedFontCatalog);

  // If not all 16 are in a native <select>, probe custom dropdown/modal font picker
  if (missingFonts.length > 0) {
    const fontPickerTrigger = await findFirstVisible([
      page.getByRole('combobox', { name: /フォント|書体/ }),
      page.getByRole('button', { name: /しっぽり明朝|Shippori|Zen Kaku|Noto Sans|フォント|書体/i }),
    ], 300);

    if (fontPickerTrigger) {
      await fontPickerTrigger.click();
      await page.waitForTimeout(200);
      const bodyTextWithPicker = await page.locator('body').innerText();
      collectedFontCatalog += '\n' + bodyTextWithPicker;
      missingFonts = countMatchedFonts(collectedFontCatalog);
      // Close custom picker if opened
      await page.keyboard.press('Escape').catch(() => {});
    }
  }

  expect(
    missingFonts,
    `Font picker UI must include all 16 design fonts. Missing: ${missingFonts.join(', ')}`
  ).toEqual([]);

  // Verify Text Effect Pipeline controls (Horizontal/Vertical, Gradient, Stroke, Shadow/Glow, Plate/Presets)
  const inspectorText = await page.locator('body').innerText();
  expect(inspectorText, 'Text inspector must expose Horizontal/Vertical writing mode').toMatch(/横書き/);
  expect(inspectorText, 'Text inspector must expose Vertical writing mode').toMatch(/縦書き|縦書/);
  expect(inspectorText, 'Text inspector must expose Gradient fill option').toMatch(/グラデ/);
  expect(inspectorText, 'Text inspector must expose Stroke (フチ) control').toMatch(/フチ|縁取り|アウトライン/);
  expect(inspectorText, 'Text inspector must expose Shadow/Glow (影/光) control').toMatch(/影|光|シャドウ|ネオン|発光/);
  expect(inspectorText, 'Text inspector must expose Plate/Ribbon or One-click text effect presets').toMatch(
    /帯|プレート|背景|ワンクリック|星空光|白フチ|ポップ/
  );

  // Verify editing text & switching writing mode visibly updates canvas rendering
  const beforeCanvas = await getCanvasVisualHash(page);

  const textArea = await findFirstVisible([
    page.locator('textarea'),
    page.locator('input[type="text"]').filter({ hasNotText: /検索/ }),
  ], 300);
  if (textArea) {
    await textArea.fill('星彩ギルド募集中');
  }

  const verticalBtn = await findFirstVisible([
    page.getByRole('button', { name: /縦書き|縦書/ }),
    page.getByText(/縦書き|縦書/),
  ], 300);
  if (verticalBtn) {
    await verticalBtn.click();
  }

  const gradientBtn = await findFirstVisible([
    page.getByRole('button', { name: /グラデ/ }),
    page.getByText(/グラデ/),
  ], 300);
  if (gradientBtn) {
    await gradientBtn.click();
  }

  await page.waitForTimeout(250);
  const afterCanvas = await getCanvasVisualHash(page);
  expect(afterCanvas, 'Canvas pixels must update after text content & writing-mode/gradient edits').not.toBe(
    beforeCanvas
  );
});

// ============================================================================
// Test 5: Canvas Interactive Manipulation Layer & Undo/Redo Stack
// ============================================================================
test('DT-05: Canvas Manipulation Layer, Snap Guide, Keyboard Nudge & Undo/Redo', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoHome(page);
  await openEditorFromHome(page, /星空|王道|RPG/);
  await ensureTextElementSelected(page);

  // 1. Verify floating quick-action bar controls when an element is selected
  const quickActionDuplicate = await findFirstVisible([
    page.getByRole('button', { name: /複製/ }),
    page.locator('button[title*="複製"], button[aria-label*="複製"]'),
  ], 400);
  const quickActionDelete = await findFirstVisible([
    page.getByRole('button', { name: /削除/ }),
    page.locator('button[title*="削除"], button[aria-label*="削除"]'),
  ], 400);
  expect(quickActionDuplicate, 'Selected element must expose Duplicate (複製) quick action').not.toBeNull();
  expect(quickActionDelete, 'Selected element must expose Delete (削除) quick action').not.toBeNull();

  // Check layer order (前へ/前面) or lock (固定/ロック) quick actions
  const hasOrderOrLock = await findFirstVisible([
    page.getByRole('button', { name: /前へ|前面|固定|ロック/ }),
    page.locator('button[title*="前"], button[title*="固定"], button[title*="ロック"]'),
  ], 300);
  expect(hasOrderOrLock, 'Selected element must expose Layer-order or Lock quick action').not.toBeNull();

  // 2. Verify selection bounding overlay + resize/rotate handles near canvas
  const overlayStats = await page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return { hasOverlay: false, handleCount: 0 };
    const cRect = canvas.getBoundingClientRect();
    const allEls = Array.from(document.querySelectorAll('*'));
    let handleCount = 0;
    let hasOverlay = false;

    for (const el of allEls) {
      if (el === canvas) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      // Check overlap with canvas bounding area
      const overlapsCanvas =
        rect.right >= cRect.left - 30 &&
        rect.left <= cRect.right + 30 &&
        rect.bottom >= cRect.top - 40 &&
        rect.top <= cRect.bottom + 30;
      if (!overlapsCanvas) continue;

      const style = getComputedStyle(el);
      const label = `${el.getAttribute('title') || ''} ${el.getAttribute('aria-label') || ''}`;
      if (
        /resize|grab/i.test(style.cursor) ||
        /リサイズ|回転|拡大|縮小|rotate|resize/i.test(label)
      ) {
        handleCount++;
      }
      if (
        rect.width > 20 &&
        rect.height > 12 &&
        rect.width < cRect.width &&
        (style.borderStyle === 'solid' || style.borderStyle === 'dashed' || style.outlineStyle !== 'none')
      ) {
        hasOverlay = true;
      }
    }
    return { hasOverlay, handleCount };
  });

  expect(
    overlayStats.hasOverlay || overlayStats.handleCount > 0,
    'Canvas stage must render interactive selection bounding overlay or resize/rotate handles'
  ).toBe(true);

  // 3. Verify Magnetic Snap Guide toggle
  const snapToggle = await findFirstVisible([
    page.getByRole('button', { name: /ガイド|スナップ/ }),
    page.getByLabel(/ガイド|スナップ/),
  ], 400);
  expect(snapToggle, 'Canvas stage must provide a Magnetic Snap Guide toggle (ガイド)').not.toBeNull();
  await snapToggle!.click();
  await snapToggle!.click();

  // 4. Verify Keyboard Nudge & Undo/Redo History Stack
  // Blur any text inputs so arrow keys and Undo/Redo target the canvas selection
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

  const beforeMutation = await getCanvasVisualHash(page);

  // Perform a clear undoable mutation: duplicate or nudge via keyboard
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(150);

  let afterMutation = await getCanvasVisualHash(page);
  if (afterMutation === beforeMutation) {
    // Fallback undoable mutation: click Duplicate (複製) on the selected element
    await quickActionDuplicate!.click();
    await page.waitForTimeout(200);
    afterMutation = await getCanvasVisualHash(page);
  }
  expect(afterMutation, 'Manipulation (nudge or duplicate) must visibly alter canvas').not.toBe(beforeMutation);

  // Trigger Undo
  const undoBtn = await findFirstVisible([
    page.getByRole('button', { name: /元に戻す|戻す|undo|↶|↩/i }),
    page.locator('button[title*="戻"], button[aria-label*="戻"], button[title*="Undo" i]'),
  ], 300);
  if (undoBtn && (await undoBtn.isEnabled().catch(() => false))) {
    await undoBtn.click();
  } else {
    await page.keyboard.press('Control+z');
  }
  await page.waitForTimeout(200);
  const afterUndo = await getCanvasVisualHash(page);
  expect(afterUndo, 'Undo must revert canvas state').not.toBe(afterMutation);

  // Trigger Redo
  const redoBtn = await findFirstVisible([
    page.getByRole('button', { name: /やり直す|進む|redo|↷|↪/i }),
    page.locator('button[title*="やり直"], button[aria-label*="やり直"], button[title*="Redo" i]'),
  ], 300);
  if (redoBtn && (await redoBtn.isEnabled().catch(() => false))) {
    await redoBtn.click();
  } else {
    await page.keyboard.press('Control+y');
  }
  await page.waitForTimeout(200);
  const afterRedo = await getCanvasVisualHash(page);
  expect(afterRedo, 'Redo must reapply the reverted canvas mutation').not.toBe(afterUndo);
});

// ============================================================================
// Test 6: Data Model & .srguild.json Bundle Contract
// ============================================================================
test('DT-06: Data Model & .srguild.json Project Bundle Contract', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoHome(page);
  await openEditorFromHome(page, /王道|RPG|星空/);

  // Locate project file export button (途中保存 / ファイル保存 / JSON保存)
  const saveProjectBtn = await findFirstVisible([
    page.getByRole('button', { name: /途中保存|ファイル保存|プロジェクト保存|JSON|バックアップ/i }),
  ], 500);
  expect(saveProjectBtn, 'Editor must expose a project file save button (途中保存/ファイル保存)').not.toBeNull();

  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 10_000 }),
    saveProjectBtn!.click(),
  ]);

  const filename = download.suggestedFilename();
  expect(filename, 'Downloaded project file must use .srguild.json extension').toMatch(/\.srguild\.json$/i);

  const filePath = await download.path();
  expect(filePath, 'Downloaded .srguild.json must exist on disk').toBeTruthy();

  const rawJson = fs.readFileSync(filePath!, 'utf-8');
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    throw new Error(`.srguild.json must be valid JSON: ${(err as Error).message}`);
  }

  // Support either { project, assets } bundle or top-level project object
  const project = (
    parsed.project && typeof parsed.project === 'object' ? parsed.project : parsed
  ) as Record<string, unknown>;

  // Validate Project schema fields (Section 4.2)
  expect(typeof project.id, 'project.id must be a non-empty string').toBe('string');
  expect((project.id as string).length).toBeGreaterThan(0);
  expect(typeof project.name, 'project.name must be a string').toBe('string');
  expect(['16:9', '4:5', '1:1'], 'project.aspectRatio must be a supported aspect ratio').toContain(
    project.aspectRatio
  );
  expect(typeof project.width, 'project.width must be a positive number').toBe('number');
  expect(project.width as number).toBeGreaterThan(0);
  expect(typeof project.height, 'project.height must be a positive number').toBe('number');
  expect(project.height as number).toBeGreaterThan(0);

  expect(project.background, 'project.background must be an object').toBeTruthy();
  expect(typeof project.background).toBe('object');

  expect(project.guildInfo, 'project.guildInfo must be an object').toBeTruthy();
  expect(typeof project.guildInfo).toBe('object');

  expect(Array.isArray(project.elements), 'project.elements must be an array').toBe(true);
  const elements = project.elements as Array<Record<string, unknown>>;
  expect(elements.length, 'Template project must contain at least one CanvasElement').toBeGreaterThan(0);

  for (const el of elements) {
    expect(typeof el.id, 'element.id must be string').toBe('string');
    expect(
      VALID_ELEMENT_TYPES.has(String(el.type)),
      `element.type "${String(el.type)}" must be one of text/image/infocard/badge/shape`
    ).toBe(true);
    expect(typeof el.x, 'element.x must be number').toBe('number');
    expect(typeof el.y, 'element.y must be number').toBe('number');
    expect(typeof el.width, 'element.width must be number').toBe('number');
    expect(typeof el.height, 'element.height must be number').toBe('number');
  }

  // Verify assets bundle field if present
  if ('assets' in parsed && parsed.assets !== undefined) {
    expect(typeof parsed.assets, 'Bundle assets must be an object/map or array').toBe('object');
  }
});

// ============================================================================
// Test 7: Auto-Save + Thumbnail + Duplicate/Reuse Isolation
// ============================================================================
test('DT-07: Auto-Save Debounce, Thumbnail Generation & Duplicate Isolation', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoHome(page);
  await openEditorFromHome(page, /星空|王道|RPG/);

  const originalMarker = 'ORIGINAL_GUILD_ALPHA';
  const copiedMarker = 'COPIED_GUILD_BETA';

  // Edit project title or text content with original marker
  const setMarkerInEditor = async (marker: string): Promise<void> => {
    const titleInput = await findFirstVisible([
      page.locator('header input[type="text"], header input:not([type])'),
    ], 300);
    if (titleInput) {
      await titleInput.fill(marker);
      await titleInput.blur();
    }
    await ensureTextElementSelected(page);
    const textArea = await findFirstVisible([page.locator('textarea')], 300);
    if (textArea) {
      await textArea.fill(marker);
    }
  };

  await setMarkerInEditor(originalMarker);

  // Wait beyond 600ms auto-save debounce and verify Auto-Save indicator
  await page.waitForTimeout(1000);
  await expect(page.getByText(/自動保存済|保存済|自動保存/).first()).toBeVisible({ timeout: 5_000 });

  // Return to Home screen
  const goBackHome = async (): Promise<void> => {
    const backBtn = await findFirstVisible([
      page.getByRole('button', { name: /戻る|ホーム/ }),
      page.locator('header button').first(),
    ], 400);
    expect(backBtn, 'Back button must be visible in Editor').not.toBeNull();
    await backBtn!.click();
    await expect(page.getByText(/前回のつづき|つづき|コピーして使う|自動保存/).first()).toBeVisible({
      timeout: 5_000,
    });
  };

  await goBackHome();

  // Verify saved project card renders with a generated thumbnail image
  const resumeButtons = page.getByRole('button', { name: /つづき|開く|編集/ });
  await expect(resumeButtons.first()).toBeVisible();
  const initialSavedCount = await resumeButtons.count();
  expect(initialSavedCount, 'At least one auto-saved project card must appear on Home').toBeGreaterThanOrEqual(1);

  const hasValidThumbnail = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img'));
    const validImg = imgs.some(
      (img) =>
        img.src &&
        (img.src.startsWith('data:image/') || img.src.startsWith('blob:') || img.naturalWidth > 0)
    );
    return validImg;
  });
  expect(hasValidThumbnail, 'Saved project card on Home must display a generated thumbnail image').toBe(true);

  // Click Duplicate / Copy ("コピーして使う")
  const duplicateBtn = await findFirstVisible([
    page.getByRole('button', { name: /コピーして使う|コピー|複製/ }),
  ], 500);
  expect(duplicateBtn, 'Saved project card must expose a Duplicate/Copy button (コピーして使う)').not.toBeNull();
  await duplicateBtn!.click();

  // Handle either immediate navigation to Editor or adding a card on Home
  const openedEditorImmediately = await page
    .locator('canvas')
    .first()
    .waitFor({ state: 'visible', timeout: 1_500 })
    .then(() => true)
    .catch(() => false);

  if (!openedEditorImmediately) {
    await expect(resumeButtons).toHaveCount(initialSavedCount + 1, { timeout: 5_000 });
    // Open the newly duplicated project (first or last resume button; check for copy card)
    const copyCardResume = await findFirstVisible([
      page.locator('article, section div').filter({ hasText: /コピー/ }).getByRole('button', { name: /つづき|開く|編集/ }),
      resumeButtons.first(),
    ], 300);
    await copyCardResume!.click();
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 5_000 });
  }

  // Mutate the duplicated project with a distinct marker and auto-save
  await setMarkerInEditor(copiedMarker);
  await page.waitForTimeout(1000);
  await goBackHome();

  // Verify both original and copied cards exist independently
  const finalSavedCount = await resumeButtons.count();
  expect(finalSavedCount, 'Duplicating must result in two independent saved projects').toBeGreaterThanOrEqual(
    initialSavedCount + 1
  );

  const homeSummaryText = await page.locator('body').innerText();
  expect(
    homeSummaryText.includes(originalMarker) || finalSavedCount >= 2,
    'Original project must remain preserved alongside the edited copy'
  ).toBe(true);

  // Reopen the original project and verify the copy's edit did not overwrite it
  const originalCardBtn = await findFirstVisible([
    page
      .locator('article, section div')
      .filter({ hasText: originalMarker })
      .filter({ hasNotText: copiedMarker })
      .getByRole('button', { name: /つづき|開く|編集/ }),
    resumeButtons.last(),
  ], 400);

  if (originalCardBtn) {
    await originalCardBtn.click();
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 5_000 });
    const headerInputVal = await page
      .locator('header input[type="text"], header input:not([type])')
      .first()
      .inputValue()
      .catch(() => '');
    const pageBodyText = await page.locator('body').innerText();
    expect(
      headerInputVal.includes(copiedMarker) || pageBodyText.includes(copiedMarker),
      'Original project must be isolated from edits made to the duplicated copy'
    ).toBe(false);
  }
});

// ============================================================================
// Test 8: Responsive Mobile/Tablet Layout (390x844)
// ============================================================================
test('DT-08: Responsive Mobile/Tablet Bottom Controls (390x844)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await gotoHome(page);
  await assertNoHorizontalOverflow(page, 'Mobile Home (390x844)');

  await openEditorFromHome(page, /星空|縦長|白紙/);
  await assertNoHorizontalOverflow(page, 'Mobile Editor (390x844)');

  // Verify <canvas> remains visible, well-sized, and within viewport width
  const canvasBox = await page.locator('canvas').first().boundingBox();
  expect(canvasBox, 'Canvas must remain visible on mobile viewport').not.toBeNull();
  expect(canvasBox!.width, 'Canvas must have usable width on mobile').toBeGreaterThan(120);
  expect(canvasBox!.height, 'Canvas must have usable height on mobile').toBeGreaterThan(60);
  expect(canvasBox!.x, 'Canvas must not overflow left edge').toBeGreaterThanOrEqual(-2);
  expect(canvasBox!.x + canvasBox!.width, 'Canvas must fit within 390px mobile width').toBeLessThanOrEqual(392);

  // Verify bottom sheet / bottom tab controls are rendered in the lower region of the screen
  const bottomControls = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const lowerButtons = buttons.filter((btn) => {
      const rect = btn.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && rect.top > window.innerHeight * 0.5;
    });
    return {
      count: lowerButtons.length,
      labels: lowerButtons.map((b) => (b.textContent || b.getAttribute('aria-label') || '').trim()),
    };
  });

  expect(
    bottomControls.count,
    'Mobile Editor (390x844) must render bottom controls/tabs in the lower half of the viewport'
  ).toBeGreaterThanOrEqual(2);

  // Tap a bottom control tab (e.g. 文字 / 編集 / テンプレ / バッジ) and verify canvas does not break
  const mobileTabBtn = await findFirstVisible([
    page.getByRole('button', { name: /文字|編集|設定|バッジ|テンプレ|募集/ }),
  ], 400);
  if (mobileTabBtn) {
    await mobileTabBtn.click();
    await page.waitForTimeout(200);
    await assertNoHorizontalOverflow(page, 'Mobile Editor after bottom tab interaction (390x844)');
    await expect(page.locator('canvas').first()).toBeVisible();
  }
});
