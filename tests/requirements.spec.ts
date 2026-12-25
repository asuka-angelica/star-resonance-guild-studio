import { test, expect, type Page, type Locator, type Request } from '@playwright/test';
import * as zlib from 'node:zlib';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';

/**
 * 要件定義ベース ブラックボックス受入テストスイート
 * 対象：スタレゾ ギルドスタジオ（単一HTMLファイル / file:// ローカル実行）
 *
 * 厳守事項：
 * - 実装ソースコードに一切依存せず、要件定義書（第1章・第2章）から導出される
 *   ユーザー可視UI・セマンティック要素・操作結果・出力ファイルのみで検証する。
 * - すべてのテスト開始時に `process.env.TEST_TARGET_URL!` を開く。
 */

function getTargetUrl(): string {
  const url = process.env.TEST_TARGET_URL;
  if (!url) {
    throw new Error(
      '環境変数 TEST_TARGET_URL が未設定です。file:///.../スタレゾ_ギルドスタジオ.html 等を指定してください。'
    );
  }
  return url;
}

// ============================================================================
// Pure-Node PNG 生成・画像ヘッダ検証ユーティリティ（外部依存なし）
// ============================================================================

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC32_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(type: string, data: Buffer): Buffer {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

/**
 * 任意の解像度・配色で有効なバイナリPNGを生成する（中央に別色の矩形模様を描画し視認性を確保）
 */
function createValidPngBuffer(
  width: number,
  height: number,
  bgRgb: [number, number, number] = [20, 140, 220],
  accentRgb: [number, number, number] = [250, 200, 40]
): Buffer {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const rowStride = 1 + width * 3;
  const raw = Buffer.alloc(rowStride * height);
  const xMin = Math.floor(width * 0.25);
  const xMax = Math.floor(width * 0.75);
  const yMin = Math.floor(height * 0.25);
  const yMax = Math.floor(height * 0.75);

  for (let y = 0; y < height; y++) {
    const rowStart = y * rowStride;
    raw[rowStart] = 0; // filter: None
    for (let x = 0; x < width; x++) {
      const isAccent = x >= xMin && x <= xMax && y >= yMin && y <= yMax;
      const [r, g, b] = isAccent ? accentRgb : bgRgb;
      const offset = rowStart + 1 + x * 3;
      raw[offset] = r;
      raw[offset + 1] = g;
      raw[offset + 2] = b;
    }
  }

  const compressed = zlib.deflateSync(raw);
  return Buffer.concat([
    signature,
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', compressed),
    makePngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function parsePngDimensions(buf: Buffer): { width: number; height: number } | null {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buf.length < 24 || !buf.subarray(0, 8).equals(sig)) {
    return null;
  }
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

function isJpegBuffer(buf: Buffer): boolean {
  return buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

// ============================================================================
// ブラックボックスUI操作ヘルパー
// ============================================================================

async function isVisibleSafe(locator: Locator, timeout = 1200): Promise<boolean> {
  try {
    await locator.first().waitFor({ state: 'visible', timeout });
    return true;
  } catch {
    return false;
  }
}

async function clickFirstVisible(candidates: Locator[], timeout = 2500): Promise<boolean> {
  for (const loc of candidates) {
    const count = await loc.count();
    for (let i = 0; i < count; i++) {
      const item = loc.nth(i);
      if (await isVisibleSafe(item, timeout)) {
        try {
          if (await item.isEnabled()) {
            await item.click();
            return true;
          }
        } catch {
          // 次の候補へフォールバック
        }
      }
    }
  }
  return false;
}

/**
 * ページ上で面積最大の可視 <canvas> をメイン編集キャンバスとして取得する
 */
async function getMainCanvas(page: Page, timeout = 8000): Promise<Locator> {
  await page.locator('canvas').first().waitFor({ state: 'visible', timeout });
  const canvases = page.locator('canvas');
  const count = await canvases.count();
  let bestIndex = 0;
  let bestArea = -1;

  for (let i = 0; i < count; i++) {
    const c = canvases.nth(i);
    if (await c.isVisible()) {
      const box = await c.boundingBox();
      if (box) {
        const area = box.width * box.height;
        if (area > bestArea) {
          bestArea = area;
          bestIndex = i;
        }
      }
    }
  }
  return canvases.nth(bestIndex);
}

async function hasMainEditorCanvas(page: Page): Promise<boolean> {
  const canvases = page.locator('canvas');
  const count = await canvases.count();
  for (let i = 0; i < count; i++) {
    const c = canvases.nth(i);
    if (await c.isVisible()) {
      const box = await c.boundingBox();
      if (box && box.width >= 180 && box.height >= 150) {
        return true;
      }
    }
  }
  return false;
}

/**
 * ホーム画面から指定の目的モードで編集画面（メインキャンバス表示）へ遷移する
 */
async function openEditorFromHome(
  page: Page,
  mode: 'poster' | 'recruit' | 'blank' = 'recruit'
): Promise<Locator> {
  await page.goto(getTargetUrl(), { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(400);

  if (await hasMainEditorCanvas(page)) {
    return getMainCanvas(page);
  }

  const patternMap: Record<'poster' | 'recruit' | 'blank', RegExp> = {
    poster: /宣伝ポスター|ポスター/,
    recruit: /メンバー募集|募集カード/,
    blank: /白紙|自由に作る|新規作成/,
  };
  const pattern = patternMap[mode];

  const clicked = await clickFirstVisible([
    page.getByRole('button', { name: pattern }),
    page.getByRole('tab', { name: pattern }),
    page.getByText(pattern),
  ]);

  expect(clicked, `ホーム画面で「${mode}」開始導線が見つかりませんでした`).toBe(true);
  await page.waitForTimeout(350);

  // 目的ボタンクリック後にテンプレート一覧の選択が必要な場合は最初のテンプレカードを開く
  if (!(await hasMainEditorCanvas(page))) {
    await clickFirstVisible([
      page.getByRole('button', { name: /このテンプレ|使う|作成|編集|開く|始める/ }),
      page.getByRole('button', { name: /スタイリッシュ|RPG|ポラロイド|ポップ|シンプル|王道|募集|ポスター/ }),
    ]);
    await page.waitForTimeout(350);
  }

  const canvas = await getMainCanvas(page);
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeGreaterThanOrEqual(180);
  expect(box!.height).toBeGreaterThanOrEqual(150);
  return canvas;
}

/**
 * サイドバーやツールタブの切替（存在するタブ・ボタンを優先クリック）
 */
async function openPanelIfPresent(page: Page, tabPattern: RegExp): Promise<boolean> {
  const clicked = await clickFirstVisible(
    [
      page.getByRole('tab', { name: tabPattern }),
      page.getByRole('button', { name: tabPattern }),
    ],
    900
  );
  if (clicked) {
    await page.waitForTimeout(200);
  }
  return clicked;
}

/**
 * 編集画面からホーム画面へ戻る
 */
async function returnToHome(page: Page): Promise<boolean> {
  const clicked = await clickFirstVisible(
    [
      page.getByRole('button', { name: /ホーム|トップ|作品一覧|一覧へ|戻る/ }),
      page.getByRole('link', { name: /ホーム|トップ|作品一覧/ }),
    ],
    1500
  );
  if (clicked) {
    await page.waitForTimeout(400);
  }
  return clicked;
}

/**
 * ボタン経由（filechooser）またはDOM上の <input type="file"> へファイルを投入する
 */
async function uploadFileViaUi(
  page: Page,
  triggerPattern: RegExp,
  filePayload: { name: string; mimeType: string; buffer: Buffer },
  acceptKeyword: 'image' | 'json'
): Promise<boolean> {
  const matchingInput =
    acceptKeyword === 'image'
      ? page.locator('input[type="file"][accept*="image"], input[type="file"]:not([accept*="json"])')
      : page.locator('input[type="file"][accept*="json"], input[type="file"][accept*="srguild"]');

  const triggerBtn = page.getByRole('button', { name: triggerPattern });
  if (await isVisibleSafe(triggerBtn, 1000)) {
    const fileChooserPromise = page.waitForEvent('filechooser', { timeout: 2000 }).catch(() => null);
    await triggerBtn.first().click();
    const chooser = await fileChooserPromise;
    if (chooser) {
      await chooser.setFiles(filePayload);
      await page.waitForTimeout(400);
      return true;
    }
  }

  if ((await matchingInput.count()) > 0) {
    await matchingInput.first().setInputFiles(filePayload);
    await page.waitForTimeout(400);
    return true;
  }

  const anyFileInput = page.locator('input[type="file"]');
  if ((await anyFileInput.count()) > 0) {
    await anyFileInput.first().setInputFiles(filePayload);
    await page.waitForTimeout(400);
    return true;
  }

  return false;
}

/**
 * 日本語ラベル・プレースホルダ・近接テキストから入力欄を特定して値を入力する
 */
async function fillByJapaneseLabel(
  page: Page,
  labelPattern: RegExp,
  value: string
): Promise<boolean> {
  const byLabel = page.getByLabel(labelPattern);
  if (await isVisibleSafe(byLabel, 700)) {
    const el = byLabel.first();
    const tag = await el.evaluate((n) => n.tagName.toLowerCase());
    if (tag === 'input' || tag === 'textarea') {
      await el.fill(value);
      return true;
    }
  }

  const byPlaceholder = page.getByPlaceholder(labelPattern);
  if (await isVisibleSafe(byPlaceholder, 700)) {
    await byPlaceholder.first().fill(value);
    return true;
  }

  // 近接するラベル要素の親コンテナ内にある input / textarea を探索
  const labelText = page.locator('label, span, div, p').filter({ hasText: labelPattern });
  const count = Math.min(await labelText.count(), 12);
  for (let i = 0; i < count; i++) {
    const container = labelText.nth(i).locator('xpath=..');
    const field = container.locator('input:not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="color"]):not([type="range"]), textarea');
    if ((await field.count()) > 0 && (await field.first().isVisible())) {
      await field.first().fill(value);
      return true;
    }
  }
  return false;
}

/**
 * ダウンロードファイルのバイナリを一時ファイル経由で読み出す
 */
async function readDownloadedBuffer(
  page: Page,
  trigger: () => Promise<void>
): Promise<{ filename: string; buffer: Buffer }> {
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 10000 }),
    trigger(),
  ]);
  const filename = download.suggestedFilename();
  const tmpPath = path.join(
    os.tmpdir(),
    `sr-test-${Date.now()}-${Math.random().toString(36).slice(2)}-${filename}`
  );
  await download.saveAs(tmpPath);
  const buffer = fs.readFileSync(tmpPath);
  fs.rmSync(tmpPath, { force: true });
  return { filename, buffer };
}

/**
 * 書き出し（画像保存・投稿サポート）モーダルまたは画面を開く
 */
async function openExportView(page: Page): Promise<boolean> {
  return clickFirstVisible(
    [
      page.getByRole('button', { name: /画像.*保存|書き出し|出力|保存する|ダウンロード|投稿/ }),
      page.getByRole('tab', { name: /書き出し|出力|保存/ }),
    ],
    2000
  );
}

/**
 * ローカルブラウザの永続領域（localStorage / IndexedDB）を初期化する
 */
async function clearBrowserPersistence(page: Page): Promise<void> {
  await page.evaluate(async () => {
    try {
      window.localStorage.clear();
    } catch {
      // file:// 環境制限時は無視
    }
    try {
      if (window.indexedDB && typeof window.indexedDB.databases === 'function') {
        const dbs = await window.indexedDB.databases();
        for (const db of dbs) {
          if (db.name) {
            window.indexedDB.deleteDatabase(db.name);
          }
        }
      }
    } catch {
      // 未対応環境は無視
    }
  });
}

// ============================================================================
// テストスイート本体
// ============================================================================

test.describe('NFR-01 / NFR-03: ローカル単独起動とプライバシー保護', () => {
  test('TC-NFR-01 & TC-NFR-03: file:// 直開きでエラー0件、スクショ読込・編集・書出まで外部アップロードが一切発生しない', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const forbiddenRequests: { method: string; url: string }[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(String(err));
    });
    page.on('request', (req: Request) => {
      const url = req.url();
      const method = req.method().toUpperCase();
      if (/^https?:\/\//i.test(url)) {
        // オンライン時の公開Webフォント取得(GET)のみ許容。外部への送信・画像アップロード・API通信は全面禁止。
        const isPublicFontGet =
          method === 'GET' &&
          /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com)\//i.test(url);
        if (!isPublicFontGet) {
          forbiddenRequests.push({ method, url });
        }
      }
    });

    const canvas = await openEditorFromHome(page, 'recruit');
    expect(await canvas.isVisible()).toBe(true);

    // スクショ画像をアップロードしても外部送信されないことを検証
    await openPanelIfPresent(page, /スクショ|写真|画像|背景/);
    const pngBuf = createValidPngBuffer(64, 36, [30, 120, 210], [255, 220, 80]);
    await uploadFileViaUi(
      page,
      /スクショ|写真|画像.*追加|画像.*選択|読み込|アップロード/,
      { name: 'privacy-check.png', mimeType: 'image/png', buffer: pngBuf },
      'image'
    );

    // ギルド名入力
    await openPanelIfPresent(page, /募集|かんたん入力|ギルド|基本/);
    await fillByJapaneseLabel(page, /ギルド名/, 'プライバシー保護確認団');

    expect(pageErrors, `未処理例外が発生しました: ${pageErrors.join('\n')}`).toEqual([]);
    expect(consoleErrors, `コンソールエラーが発生しました: ${consoleErrors.join('\n')}`).toEqual([]);
    expect(
      forbiddenRequests,
      `外部サーバーへの不正通信／アップロードが検出されました: ${JSON.stringify(forbiddenRequests)}`
    ).toEqual([]);
  });
});

test.describe('F-01 / F-02: 目的別スタート・テンプレート・キャンバス比率切替', () => {
  test('TC-F01-01 & TC-F01-02: 3つの目的別スタートと6種以上のテンプレートから編集画面を開ける', async ({
    page,
  }) => {
    await page.goto(getTargetUrl(), { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);

    // ホーム画面に3つの目的別導線が存在すること
    await expect(page.getByText(/宣伝ポスター/).first()).toBeVisible();
    await expect(page.getByText(/メンバー募集/).first()).toBeVisible();
    await expect(page.getByText(/白紙/).first()).toBeVisible();

    // テンプレート選択肢（6種以上）が存在することを確認
    // ホーム画面上に直接表示されるか、テンプレタブ・一覧に表示されるケースの両方に対応
    const templateCandidates = page
      .locator('button, [role="button"], article, li')
      .filter({
        hasText:
          /スタイリッシュ|RPG|ポラロイド|雑誌|ポップ|エンジョイ|ポスター|募集カード|カード|星空|シアン|まったり|ガチ|SNS|テンプレート/,
      });
    const visibleTemplateCount = await templateCandidates.count();
    expect(
      visibleTemplateCount,
      '完成見本テンプレート（6種以上）が確認できませんでした'
    ).toBeGreaterThanOrEqual(6);

    // 「宣伝ポスター」から開始
    const posterCanvas = await openEditorFromHome(page, 'poster');
    const posterShot = await posterCanvas.screenshot();
    expect(posterShot.length).toBeGreaterThan(0);

    // 「メンバー募集」から開始
    const recruitCanvas = await openEditorFromHome(page, 'recruit');
    const recruitShot = await recruitCanvas.screenshot();
    expect(recruitShot.length).toBeGreaterThan(0);

    // 「白紙」から開始
    const blankCanvas = await openEditorFromHome(page, 'blank');
    const blankShot = await blankCanvas.screenshot();
    expect(blankShot.length).toBeGreaterThan(0);

    // 宣伝ポスターまたは募集カードと白紙で初期描画が異なること
    expect(
      Buffer.compare(posterShot, blankShot) !== 0 || Buffer.compare(recruitShot, blankShot) !== 0
    ).toBe(true);
  });

  test('TC-F02-01: キャンバス比率を 16:9 / 4:5 / 1:1 へワンクリック切替できる', async ({
    page,
  }) => {
    await openEditorFromHome(page, 'poster');

    const switchRatio = async (ratioText: '16:9' | '4:5' | '1:1') => {
      const regex = new RegExp(ratioText.replace(':', '\\s*[:：]\\s*'));
      const switched = await clickFirstVisible([
        page.getByRole('button', { name: regex }),
        page.getByRole('radio', { name: regex }),
        page.getByText(regex),
      ]);
      if (!switched) {
        // <select> 実装へのフォールバック
        const select = page.locator('select').filter({ hasText: /16:9/ });
        if ((await select.count()) > 0) {
          const optVal = await select.first().evaluate((el, target) => {
            const s = el as HTMLSelectElement;
            const found = Array.from(s.options).find((o) => o.text.includes(target));
            return found ? found.value : null;
          }, ratioText);
          if (optVal !== null) {
            await select.first().selectOption(optVal);
            return true;
          }
        }
      }
      return switched;
    };

    const getCanvasAspectRatio = async () => {
      await page.waitForTimeout(250);
      const c = await getMainCanvas(page);
      const box = await c.boundingBox();
      expect(box).not.toBeNull();
      return box!.width / box!.height;
    };

    // 16:9 (約 1.78)
    expect(await switchRatio('16:9'), '16:9 切替コントロールが見つかりません').toBe(true);
    const ratio169 = await getCanvasAspectRatio();
    expect(ratio169).toBeGreaterThan(1.45);
    expect(ratio169).toBeLessThan(2.05);

    // 4:5 (約 0.80)
    expect(await switchRatio('4:5'), '4:5 切替コントロールが見つかりません').toBe(true);
    const ratio45 = await getCanvasAspectRatio();
    expect(ratio45).toBeGreaterThan(0.65);
    expect(ratio45).toBeLessThan(0.95);

    // 1:1 (約 1.00)
    expect(await switchRatio('1:1'), '1:1 切替コントロールが見つかりません').toBe(true);
    const ratio11 = await getCanvasAspectRatio();
    expect(ratio11).toBeGreaterThan(0.9);
    expect(ratio11).toBeLessThan(1.1);
  });
});

test.describe('F-03 / F-04: スクショ読み込み・フレーム枠・かんたん補正', () => {
  test('TC-F03-01 & TC-F03-02 & TC-F04-01 & TC-F04-02: 複数スクショ読込とフレーム枠・補正（明るさ/ぼかし/暗幕）が機能する', async ({
    page,
  }) => {
    const canvas = await openEditorFromHome(page, 'blank');
    const beforeUpload = await canvas.screenshot();

    await openPanelIfPresent(page, /スクショ|写真|画像|背景/);

    // 1枚目のスクショ（背景または写真）をメモリ生成PNGで読み込み
    const ss1 = createValidPngBuffer(64, 36, [15, 160, 230], [255, 240, 120]);
    const uploaded1 = await uploadFileViaUi(
      page,
      /背景.*スクショ|背景.*画像|スクショ.*追加|写真.*追加|画像.*追加|読み込/,
      { name: 'regnas-bg.png', mimeType: 'image/png', buffer: ss1 },
      'image'
    );
    expect(uploaded1, '1枚目のスクショ画像を読み込めませんでした').toBe(true);

    const afterFirstUpload = await canvas.screenshot();
    expect(
      Buffer.compare(beforeUpload, afterFirstUpload) !== 0,
      'スクショ読込後にキャンバス描画が更新されませんでした'
    ).toBe(true);

    // 2枚目のスクショ（フレーム付き写真追加）
    const ss2 = createValidPngBuffer(48, 48, [220, 60, 140], [255, 255, 255]);
    const uploaded2 = await uploadFileViaUi(
      page,
      /写真.*追加|フレーム.*追加|スクショ.*追加|画像.*追加|追加/,
      { name: 'guild-member-ss.png', mimeType: 'image/png', buffer: ss2 },
      'image'
    );
    expect(uploaded2, '2枚目のスクショ画像を読み込めませんでした').toBe(true);

    // フレーム枠（角丸・ポラロイド風・RPG細枠・斜めカット）のいずれかが選択可能であること
    const frameControl = page.getByText(/ポラロイド|角丸|RPG|細枠|斜め|フレーム|写真枠/);
    expect(
      await frameControl.count(),
      '写真フレーム枠のコントロールが見つかりませんでした'
    ).toBeGreaterThan(0);

    await clickFirstVisible(
      [
        page.getByRole('button', { name: /ポラロイド|RPG|斜め|角丸/ }),
        page.getByText(/ポラロイド|RPG細枠|斜めカット/),
      ],
      800
    );

    // かんたん補正（明るさ・ぼかし・暗幕オーバーレイ・拡大/位置トリミング）の存在確認と操作
    const adjustmentLabels = page.getByText(/明るさ|ぼかし|暗幕|オーバーレイ|拡大|ズーム|トリミング/);
    expect(
      await adjustmentLabels.count(),
      '明るさ・ぼかし・暗幕オーバーレイ等の補正UIが見つかりませんでした'
    ).toBeGreaterThan(0);

    // 可視レンジスライダーを操作して描画変化またはエラーなし動作を確認
    const sliders = page.locator('input[type="range"]');
    const sliderCount = await sliders.count();
    let adjustedSlider = false;
    for (let i = 0; i < sliderCount; i++) {
      const s = sliders.nth(i);
      if (await s.isVisible()) {
        const min = Number((await s.getAttribute('min')) ?? '0');
        const max = Number((await s.getAttribute('max')) ?? '100');
        const targetVal = String(Math.round((min + max) * 0.75));
        await s.fill(targetVal);
        adjustedSlider = true;
        break;
      }
    }
    expect(adjustedSlider, '操作可能な画像補正スライダーが見つかりませんでした').toBe(true);
  });
});

test.describe('F-05 / F-06 / F-07 / UX-03: 自由配置・スナップ・レイヤー・ロック・元に戻す/やり直す', () => {
  test('TC-F05-01 & TC-F06-01 & TC-F07-01 & TC-F07-02 & TC-UX-03: キャンバス要素の選択・ドラッグ・スナップ・レイヤー操作・ロック・Undo/Redoが動作する', async ({
    page,
  }) => {
    const canvas = await openEditorFromHome(page, 'poster');

    // 新規テキストまたはバッジを追加し、中央付近に確実に操作可能な要素を置く
    await openPanelIfPresent(page, /文字|テキスト/);
    const addedText = await clickFirstVisible(
      [
        page.getByRole('button', { name: /文字.*追加|テキスト.*追加|見出し.*追加|新しい文字/ }),
      ],
      1200
    );
    if (!addedText) {
      await openPanelIfPresent(page, /バッジ|スタンプ/);
      await clickFirstVisible([page.getByRole('button', { name: /初心者歓迎|ノルマなし|まったり/ })], 1200);
    }
    await page.waitForTimeout(250);

    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();

    // キャンバス上の要素を選択して自由ドラッグ移動
    const startX = box!.x + box!.width * 0.5;
    const startY = box!.y + box!.height * 0.5;
    const endX = box!.x + box!.width * 0.68;
    const endY = box!.y + box!.height * 0.62;

    await page.mouse.click(startX, startY);
    await page.waitForTimeout(150);
    const beforeDrag = await canvas.screenshot();

    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(endX, endY, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(250);

    const afterDrag = await canvas.screenshot();
    // 中央に要素が無いテンプレートに備え、上段(0.3)でもドラッグ再試行
    let moved = Buffer.compare(beforeDrag, afterDrag) !== 0;
    if (!moved) {
      const altStartY = box!.y + box!.height * 0.3;
      await page.mouse.click(startX, altStartY);
      await page.waitForTimeout(150);
      const beforeAlt = await canvas.screenshot();
      await page.mouse.move(startX, altStartY);
      await page.mouse.down();
      await page.mouse.move(endX, altStartY + 60, { steps: 10 });
      await page.mouse.up();
      await page.waitForTimeout(250);
      const afterAlt = await canvas.screenshot();
      moved = Buffer.compare(beforeAlt, afterAlt) !== 0;
    }
    expect(moved, 'キャンバス上で要素をドラッグ移動しても描画が変化しませんでした').toBe(true);

    // F-06: スナップ／整列ガイド切替コントロールの確認
    const snapControl = page
      .getByRole('button', { name: /スナップ|ガイド|吸着|整列/ })
      .or(page.getByLabel(/スナップ|ガイド|吸着|整列/))
      .or(page.getByText(/スナップ|整列ガイド|吸着/));
    expect(await snapControl.count(), '磁気スナップ／整列ガイドのUIが見つかりませんでした').toBeGreaterThan(0);

    // UX-03: 「元に戻す」「やり直す」ボタンが常設され機能すること
    const undoBtn = page.getByRole('button', { name: /元に戻す|戻す/ }).first();
    const redoBtn = page.getByRole('button', { name: /やり直す|やり直し/ }).first();
    await expect(undoBtn).toBeVisible();
    await expect(redoBtn).toBeVisible();

    const beforeUndo = await canvas.screenshot();
    await undoBtn.click();
    await page.waitForTimeout(250);
    const afterUndo = await canvas.screenshot();
    expect(
      Buffer.compare(beforeUndo, afterUndo) !== 0,
      '「元に戻す」を実行してもキャンバス状態が戻りませんでした'
    ).toBe(true);

    await redoBtn.click();
    await page.waitForTimeout(250);
    const afterRedo = await canvas.screenshot();
    expect(
      Buffer.compare(afterUndo, afterRedo) !== 0,
      '「やり直す」を実行してもキャンバス状態が再適用されませんでした'
    ).toBe(true);

    // F-07: レイヤー順（最前面/一つ前/一つ後ろ/最背面 または 前へ/後ろへ）とロック・表示切替の確認
    await openPanelIfPresent(page, /レイヤー|重なり|要素一覧|配置/);
    const layerOrderUi = page.getByText(/最前面|最背面|一つ前|一つ後ろ|前へ|後ろへ/);
    expect(
      await layerOrderUi.count(),
      'レイヤー順操作（前へ／後ろへ／最前面／最背面）のUIが見つかりませんでした'
    ).toBeGreaterThan(0);

    const lockUi = page
      .getByRole('button', { name: /固定|ロック/ })
      .or(page.getByLabel(/固定|ロック/))
      .or(page.getByText(/固定|ロック/));
    expect(await lockUi.count(), '誤操作防止の「固定（ロック）」UIが見つかりませんでした').toBeGreaterThan(0);

    // F-05: 複製・削除コントロールの存在確認
    const dupOrDelUi = page
      .getByRole('button', { name: /複製|コピー|削除/ })
      .or(page.getByText(/複製|削除/));
    expect(await dupOrDelUi.count(), '要素の複製・削除コントロールが見つかりませんでした').toBeGreaterThan(0);
  });
});

test.describe('F-08 / F-09 / F-10: デザインフォント・ワンクリック文字スタイル・詳細文字加工', () => {
  test('TC-F08-01 & TC-F09-01 & TC-F10-01 & TC-F10-02: 16種以上のフォント・文字スタイル・フチ/影/グラデ/縦書きが操作できる', async ({
    page,
  }) => {
    const canvas = await openEditorFromHome(page, 'blank');

    // 文字パネルを開き、新規文字要素を追加
    await openPanelIfPresent(page, /文字|テキスト/);
    const added = await clickFirstVisible([
      page.getByRole('button', { name: /文字.*追加|テキスト.*追加|見出し.*追加|新しい文字|追加/ }),
    ]);
    expect(added, '文字追加ボタンが見つかりませんでした').toBe(true);
    await page.waitForTimeout(250);

    // テキスト内容を入力
    await fillByJapaneseLabel(page, /文字内容|テキスト|本文|内容/, '星共鳴ギルド');
    await page.waitForTimeout(200);

    // F-08: 16種類以上の厳選デザインフォントが選択可能であること
    let fontOptionCount = 0;
    const fontSelect = page.locator('select').filter({
      hasText: /ゴシック|明朝|丸|Noto|Zen|M PLUS|Reggae|Dela|Yusei|Cinzel|Orbitron|フォント/i,
    });
    if ((await fontSelect.count()) > 0) {
      fontOptionCount = await fontSelect.first().locator('option').count();
    } else {
      // カスタムフォントピッカー（ボタン一覧等）を開く
      await clickFirstVisible([page.getByRole('button', { name: /フォント|書体/ })], 1000);
      await page.waitForTimeout(200);
      const fontButtons = page.locator('button, [role="option"], [role="menuitem"]').filter({
        hasText:
          /ゴシック|明朝|丸|手書き|ポップ|筆|デザイン|見出し|スタイリッシュ|Noto|Zen|M PLUS|Reggae|Dela|Cinzel|Orbitron|Kiwi|Hachi|RocknRoll|Rampart|Kaisei|Shippori|DotGothic|Montserrat|Playfair/i,
      });
      fontOptionCount = await fontButtons.count();
    }
    expect(
      fontOptionCount,
      `収録デザインフォント数が16種類未満です（検出数: ${fontOptionCount}）`
    ).toBeGreaterThanOrEqual(16);

    // F-09: ワンクリック文字スタイル（「星空グロー」「王道白フチ黒影」「ゴールド高級感」「ポップ二重フチ」「帯見出し」等）
    const styleBtn = page.getByRole('button', {
      name: /星空グロー|王道白フチ|白フチ黒影|ゴールド|ポップ二重フチ|帯見出し|ネオン|スタイル/,
    });
    expect(await styleBtn.count(), 'ワンクリック文字スタイルが見つかりませんでした').toBeGreaterThan(0);

    const beforeStyle = await canvas.screenshot();
    await styleBtn.first().click();
    await page.waitForTimeout(250);
    const afterStyle = await canvas.screenshot();
    expect(
      Buffer.compare(beforeStyle, afterStyle) !== 0,
      'ワンクリック文字スタイル適用後にキャンバスが変化しませんでした'
    ).toBe(true);

    // F-10: 詳細文字加工（フチ・影/発光・グラデーション・背景プレート・縦書き）の存在と縦書き切替
    await expect(page.getByText(/フチ|縁取り|ふち/).first()).toBeVisible();
    await expect(page.getByText(/影|発光|グロー/).first()).toBeVisible();
    expect(await page.getByText(/グラデ/).count(), '2色グラデーション設定が見つかりません').toBeGreaterThan(0);

    const beforeVertical = await canvas.screenshot();
    const switchedVertical = await clickFirstVisible([
      page.getByRole('button', { name: /縦書き|たて書き/ }),
      page.getByRole('radio', { name: /縦書き|たて書き/ }),
      page.getByLabel(/縦書き|たて書き/),
      page.getByText(/縦書き/),
    ]);
    expect(switchedVertical, '横書き／縦書き切替コントロールが見つかりませんでした').toBe(true);
    await page.waitForTimeout(250);

    const afterVertical = await canvas.screenshot();
    expect(
      Buffer.compare(beforeVertical, afterVertical) !== 0,
      '縦書きへ切り替えてもキャンバス描画が変化しませんでした'
    ).toBe(true);
  });
});

test.describe('F-11 / F-12: スタレゾ特化（募集要項かんたん入力・ワンタッチ募集バッジ）', () => {
  test('TC-F11-01 & TC-F12-01: スタレゾ募集要項入力と募集バッジ追加がキャンバスへ即時反映される', async ({
    page,
  }) => {
    const canvas = await openEditorFromHome(page, 'recruit');

    // F-11: 募集要項かんたん入力パネルを開く
    await openPanelIfPresent(page, /募集要項|かんたん入力|ギルド情報|募集情報|基本情報/);
    const beforeForm = await canvas.screenshot();

    const filledGuildName = await fillByJapaneseLabel(page, /ギルド名/, 'アストラル共鳴団');
    expect(filledGuildName, 'ギルド名の入力欄が見つかりませんでした').toBe(true);

    const filledGuildId = await fillByJapaneseLabel(page, /ギルドID|ギルドＩＤ|\bID\b/i, 'SR-774920');
    expect(filledGuildId, 'ギルドIDの入力欄が見つかりませんでした').toBe(true);

    await fillByJapaneseLabel(page, /活動時間|時間帯/, '21:00〜24:00');
    await fillByJapaneseLabel(page, /連絡先|応募方法|Discord|Xアカウント/i, '@astral_sr');

    // スタレゾ固有の活動（ギルドハント / ギルドダンス / ギルド輸送）が選択可能であること
    const srActivities = page.getByText(/ギルドハント|ギルドダンス|ギルド輸送/);
    expect(
      await srActivities.count(),
      'スタレゾ固有の活動項目（ギルドハント／ギルドダンス／ギルド輸送）が見つかりませんでした'
    ).toBeGreaterThan(0);

    await clickFirstVisible([
      page.getByRole('button', { name: /ギルドハント/ }),
      page.getByLabel(/ギルドハント/),
      page.getByText(/ギルドハント/),
    ]);
    await clickFirstVisible([
      page.getByRole('button', { name: /ギルドダンス/ }),
      page.getByLabel(/ギルドダンス/),
      page.getByText(/ギルドダンス/),
    ]);
    await page.waitForTimeout(300);

    const afterForm = await canvas.screenshot();
    expect(
      Buffer.compare(beforeForm, afterForm) !== 0,
      '募集要項かんたん入力後にキャンバス上の募集カードが更新されませんでした'
    ).toBe(true);

    // F-12: ワンタッチ募集バッジ（初心者歓迎 / ノルマなし 等）の追加
    await openPanelIfPresent(page, /バッジ|スタンプ|タグ|装飾/);
    const beforeBadge = await canvas.screenshot();

    const addedBeginner = await clickFirstVisible([
      page.getByRole('button', { name: /初心者歓迎/ }),
      page.getByText(/初心者歓迎/),
    ]);
    expect(addedBeginner, '「初心者歓迎」ワンタッチ募集バッジが見つかりませんでした').toBe(true);

    await clickFirstVisible([
      page.getByRole('button', { name: /ノルマなし/ }),
      page.getByText(/ノルマなし/),
    ]);
    await page.waitForTimeout(250);

    const afterBadge = await canvas.screenshot();
    expect(
      Buffer.compare(beforeBadge, afterBadge) !== 0,
      '募集バッジ追加後にキャンバスが更新されませんでした'
    ).toBe(true);
  });
});

test.describe('F-13 / F-16: 高解像度画像保存（PNG/JPG）とX投稿テキスト自動生成', () => {
  test('TC-F13-01 & TC-F13-02 & TC-F16-01: 高精細PNG/JPGを書き出せ、ギルド情報と #スタレゾ 入りX投稿文が自動生成される', async ({
    page,
  }) => {
    await openEditorFromHome(page, 'recruit');

    // ギルド情報を入力
    await openPanelIfPresent(page, /募集要項|かんたん入力|ギルド/);
    await fillByJapaneseLabel(page, /ギルド名/, '星影の旅団');
    await fillByJapaneseLabel(page, /ギルドID|ギルドＩＤ|\bID\b/i, 'SR-123456');
    await page.waitForTimeout(250);

    // 書き出し・投稿サポート画面を開く
    const openedExport = await openExportView(page);
    expect(openedExport, '画像保存／書き出しボタンが見つかりませんでした').toBe(true);
    await page.waitForTimeout(300);

    // F-13: PNG ダウンロード検証
    const pngDownload = await readDownloadedBuffer(page, async () => {
      const clicked = await clickFirstVisible([
        page.getByRole('button', { name: /PNG.*保存|PNG.*ダウンロード|PNG.*書き出|PNG形式|PNG/i }),
      ]);
      expect(clicked, 'PNG保存ボタンが見つかりませんでした').toBe(true);
    });
    expect(pngDownload.filename.toLowerCase()).toMatch(/\.png$/);
    const pngDims = parsePngDimensions(pngDownload.buffer);
    expect(pngDims, 'ダウンロードされたファイルが有効なPNG画像ではありません').not.toBeNull();
    expect(pngDims!.width).toBeGreaterThanOrEqual(1080);
    expect(pngDims!.width).toBeLessThanOrEqual(1920);
    expect(pngDims!.height).toBeGreaterThanOrEqual(1080);

    // F-13: JPG ダウンロード検証（JPGボタンが独立している場合、または形式切替後に保存する場合の両対応）
    const jpgDirectBtn = page.getByRole('button', { name: /JPG|JPEG/i });
    if (await isVisibleSafe(jpgDirectBtn, 1500)) {
      const jpgResult = await Promise.race([
        readDownloadedBuffer(page, async () => {
          await jpgDirectBtn.first().click();
        }).catch(() => null),
        page.waitForTimeout(2000).then(() => null),
      ]);

      if (jpgResult) {
        expect(jpgResult.filename.toLowerCase()).toMatch(/\.jpe?g$/);
        expect(isJpegBuffer(jpgResult.buffer), '有効なJPEGヘッダではありません').toBe(true);
      } else {
        // ラジオ/タブ形式でJPGを選択した後に「保存/ダウンロード」を押すUIパターン
        const jpgDownload = await readDownloadedBuffer(page, async () => {
          const clickedSave = await clickFirstVisible([
            page.getByRole('button', { name: /画像を保存|ダウンロード|書き出す|保存する/ }),
          ]);
          expect(clickedSave, 'JPG選択後の保存ボタンが見つかりませんでした').toBe(true);
        });
        expect(jpgDownload.filename.toLowerCase()).toMatch(/\.jpe?g$/);
        expect(isJpegBuffer(jpgDownload.buffer), '有効なJPEGヘッダではありません').toBe(true);
      }
    }

    // F-16: X投稿テキスト＆ハッシュタグ（#スタレゾ）自動生成と1クリックコピー確認
    const postTextArea = page.locator('textarea').filter({ hasText: /#スタレゾ/ });
    let generatedText = '';
    if ((await postTextArea.count()) > 0) {
      generatedText = await postTextArea.first().inputValue();
    } else {
      const textBlock = page.getByText(/#スタレゾ/).first();
      await expect(textBlock).toBeVisible();
      generatedText = (await textBlock.innerText()) || '';
    }

    expect(generatedText).toContain('#スタレゾ');
    expect(generatedText).toContain('星影の旅団');
    expect(generatedText).toContain('SR-123456');

    const copyBtn = page.getByRole('button', { name: /コピー|投稿文.*コピー/ });
    await expect(copyBtn.first()).toBeVisible();
    await copyBtn.first().click();
  });
});

test.describe('F-14 / F-15: 自動保存・複製使いまわし・マイギルド記憶・.srguild.json 入出力', () => {
  test('TC-F14-01 & TC-F14-02: 自動保存がリロード後も復元され、過去作品を複製して使いまわせる', async ({
    page,
  }) => {
    await openEditorFromHome(page, 'recruit');

    await openPanelIfPresent(page, /募集要項|かんたん入力|ギルド/);
    const uniqueGuildName = '自動保存テスト団';
    await fillByJapaneseLabel(page, /ギルド名/, uniqueGuildName);
    await fillByJapaneseLabel(page, /ギルドID|ギルドＩＤ|\bID\b/i, 'AUTO-555');
    // 自動保存のデバウンス完了を待機
    await page.waitForTimeout(1200);

    // ブラウザ再読み込み（F-14① 自動保存の復元確認）
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(600);

    // 再読み込み後にホームまたは復元ダイアログ／編集画面に保存済み作品が残っていること
    const bodyTextAfterReload = await page.locator('body').innerText();
    const persistedDirectly = bodyTextAfterReload.includes(uniqueGuildName);

    if (!persistedDirectly) {
      // 「前回の続きから再開」や履歴カードを開いて確認
      await clickFirstVisible(
        [
          page.getByRole('button', { name: /続きから|再開|開く|編集/ }),
          page.getByText(/最近の作品|保存済み|履歴|前回の続き/),
        ],
        1500
      );
      await page.waitForTimeout(500);
    }

    // 編集画面上またはホーム一覧上のどちらかで固有ギルド名が保持されていること
    const restored = await page.evaluate((expected) => {
      if (document.body.innerText.includes(expected)) return true;
      const inputs = Array.from(document.querySelectorAll('input, textarea'));
      return inputs.some((el) => (el as HTMLInputElement).value.includes(expected));
    }, uniqueGuildName);
    expect(restored, 'リロード後に自動保存された作品データ（ギルド名）が復元されませんでした').toBe(true);

    // F-14② 過去作品の複製して使いまわし
    await returnToHome(page);
    const duplicateBtn = page.getByRole('button', { name: /複製|使いまわし|コピーして作る/ });
    expect(
      await duplicateBtn.count(),
      '過去作品を複製して使いまわすボタンが見つかりませんでした'
    ).toBeGreaterThan(0);

    const beforeCardCount = await duplicateBtn.count();
    await duplicateBtn.first().click();
    await page.waitForTimeout(400);

    // 複製ボタン押下で履歴件数が増えるか、複製された編集画面へ遷移すること
    const transitionedToEditor = await hasMainEditorCanvas(page);
    const afterCardCount = await duplicateBtn.count();
    expect(
      transitionedToEditor || afterCardCount > beforeCardCount,
      '過去作品の複製操作が反映されませんでした'
    ).toBe(true);
  });

  test('TC-F14-03: マイギルド情報を記憶し、別テンプレートへ即流し込みできる', async ({ page }) => {
    await openEditorFromHome(page, 'recruit');

    await openPanelIfPresent(page, /募集要項|かんたん入力|ギルド/);
    const myGuildName = 'マイギルド記憶団';
    const myGuildId = 'MG-998877';
    await fillByJapaneseLabel(page, /ギルド名/, myGuildName);
    await fillByJapaneseLabel(page, /ギルドID|ギルドＩＤ|\bID\b/i, myGuildId);

    // マイギルド情報を保存／記憶
    const savedPreset = await clickFirstVisible([
      page.getByRole('button', { name: /マイギルド.*保存|マイギルド.*記憶|マイギルド.*登録|ギルド情報.*記憶/ }),
      page.getByRole('button', { name: /マイギルド/ }),
    ]);
    expect(savedPreset, 'マイギルド情報の記憶／保存ボタンが見つかりませんでした').toBe(true);
    await page.waitForTimeout(300);

    // 別テンプレート（宣伝ポスター等）を新規に開く
    await openEditorFromHome(page, 'poster');
    await openPanelIfPresent(page, /募集要項|かんたん入力|ギルド/);

    // マイギルド情報を呼び出し／適用
    await clickFirstVisible([
      page.getByRole('button', { name: /マイギルド.*読込|マイギルド.*適用|マイギルド.*流し込|マイギルド.*呼出|マイギルドを使う/ }),
      page.getByRole('button', { name: /マイギルド/ }),
    ]);
    await page.waitForTimeout(300);

    const applied = await page.evaluate(
      ({ gName, gId }) => {
        if (document.body.innerText.includes(gName) || document.body.innerText.includes(gId)) {
          return true;
        }
        const inputs = Array.from(document.querySelectorAll('input, textarea'));
        return inputs.some((el) => {
          const v = (el as HTMLInputElement).value;
          return v.includes(gName) || v.includes(gId);
        });
      },
      { gName: myGuildName, gId: myGuildId }
    );
    expect(applied, '記憶したマイギルド情報が別テンプレートへ反映されませんでした').toBe(true);
  });

  test('TC-F15-01 & TC-F15-02: .srguild.json の書き出し・ローカル消去後の再読み込み・不正JSON耐性', async ({
    page,
  }) => {
    await openEditorFromHome(page, 'recruit');

    // スクショと固有ギルド名を含む作品を作成
    await openPanelIfPresent(page, /募集要項|かんたん入力|ギルド/);
    const projectGuildName = 'JSON引継テストギルド';
    await fillByJapaneseLabel(page, /ギルド名/, projectGuildName);
    await fillByJapaneseLabel(page, /ギルドID|ギルドＩＤ|\bID\b/i, 'JSON-2026');

    await openPanelIfPresent(page, /スクショ|写真|画像|背景/);
    await uploadFileViaUi(
      page,
      /スクショ|写真.*追加|画像.*追加|読み込/,
      {
        name: 'embed-test.png',
        mimeType: 'image/png',
        buffer: createValidPngBuffer(32, 32, [60, 200, 140], [255, 255, 255]),
      },
      'image'
    );

    // プロジェクトファイル (.srguild.json) を書き出し
    // エディタ上部・設定・書き出しモーダル内のいずれかに配置されている想定で探索
    const jsonExportTrigger = page.getByRole('button', {
      name: /srguild|プロジェクト.*保存|プロジェクト.*書出|バックアップ.*保存|ファイル.*保存|JSON/i,
    });
    if (!(await isVisibleSafe(jsonExportTrigger, 1200))) {
      await openExportView(page);
      await page.waitForTimeout(250);
    }

    const exported = await readDownloadedBuffer(page, async () => {
      const clicked = await clickFirstVisible([
        page.getByRole('button', {
          name: /srguild|プロジェクト.*保存|プロジェクト.*書出|バックアップ|ファイル.*保存|JSON/i,
        }),
      ]);
      expect(clicked, '.srguild.json プロジェクト保存ボタンが見つかりませんでした').toBe(true);
    });

    expect(exported.filename.toLowerCase()).toMatch(/\.srguild\.json$|\.json$/);
    const jsonText = exported.buffer.toString('utf-8');
    const parsed = JSON.parse(jsonText) as unknown;
    expect(parsed).toBeTruthy();
    expect(jsonText).toContain(projectGuildName);

    // ブラウザ保存データを消去して再読み込みしたまっさらな状態から .srguild.json を再インポート
    await clearBrowserPersistence(page);
    await page.goto(getTargetUrl(), { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);

    const imported = await uploadFileViaUi(
      page,
      /srguild|プロジェクト.*読込|ファイル.*読込|バックアップ.*読込|インポート|開く/i,
      {
        name: 'restore.srguild.json',
        mimeType: 'application/json',
        buffer: exported.buffer,
      },
      'json'
    );
    expect(imported, '.srguild.json プロジェクト読み込み導線が見つかりませんでした').toBe(true);
    await page.waitForTimeout(500);

    // 読み込み後に作品（ギルド名）が復元されること
    await openPanelIfPresent(page, /募集要項|かんたん入力|ギルド/);
    const restoredFromJson = await page.evaluate((expected) => {
      if (document.body.innerText.includes(expected)) return true;
      const inputs = Array.from(document.querySelectorAll('input, textarea'));
      return inputs.some((el) => (el as HTMLInputElement).value.includes(expected));
    }, projectGuildName);
    expect(restoredFromJson, '.srguild.json の再読み込み後にギルド情報が復元されませんでした').toBe(true);

    // TC-F15-02: 破損JSON読み込み時にクラッシュ（未処理例外）しないこと
    const pageErrors: string[] = [];
    page.on('pageerror', (e) => pageErrors.push(String(e)));
    page.on('dialog', (d) => d.accept().catch(() => {}));

    await uploadFileViaUi(
      page,
      /srguild|プロジェクト.*読込|ファイル.*読込|インポート/i,
      {
        name: 'corrupted.srguild.json',
        mimeType: 'application/json',
        buffer: Buffer.from('{ invalid json !!!', 'utf-8'),
      },
      'json'
    );
    await page.waitForTimeout(300);
    expect(pageErrors, '不正な .srguild.json 読込時に未処理例外が発生しました').toEqual([]);
  });
});

test.describe('UX-01 / UX-02: 平易な日本語UI（専門用語排除・ラベル明示）', () => {
  test('TC-UX-01 & TC-UX-02: 画面全体に専門用語（Z-index/ストローク/アルファチャンネル/不透明度/クリッピング）が表示されず、分かりやすい日本語UIである', async ({
    page,
  }) => {
    const prohibitedTerms: { label: string; regex: RegExp }[] = [
      { label: 'Z-index', regex: /z-index/i },
      { label: 'ストローク', regex: /ストローク/ },
      { label: 'アルファチャンネル', regex: /アルファチャンネル/ },
      { label: '不透明度', regex: /不透明度/ },
      { label: 'クリッピング', regex: /クリッピング/ },
    ];

    const assertNoJargon = async (screenName: string) => {
      const visibleText = await page.evaluate(() => document.body.innerText || '');
      for (const term of prohibitedTerms) {
        expect(
          term.regex.test(visibleText),
          `${screenName} に禁止専門用語「${term.label}」が表示されています`
        ).toBe(false);
      }
    };

    // 1. ホーム画面検査
    await page.goto(getTargetUrl(), { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(350);
    await assertNoJargon('ホーム画面');

    // 2. 編集画面および主要タブを巡回して検査
    await openEditorFromHome(page, 'recruit');
    await assertNoJargon('編集画面（初期）');

    const tabsToInspect = [
      /スクショ|写真|画像|背景/,
      /文字|テキスト/,
      /募集要項|かんたん入力|ギルド/,
      /バッジ|スタンプ/,
      /レイヤー|重なり/,
    ];
    for (const tabRegex of tabsToInspect) {
      if (await openPanelIfPresent(page, tabRegex)) {
        await assertNoJargon(`編集画面タブ(${tabRegex.source})`);
      }
    }

    // UX-02: 主要可視ボタンに日本語ラベル（テキストまたはaria-label）が付与されていること
    const buttonStats = await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button')).filter((b) => {
        const rect = b.getBoundingClientRect();
        const style = window.getComputedStyle(b);
        return (
          rect.width > 0 &&
          rect.height > 0 &&
          style.visibility !== 'hidden' &&
          style.display !== 'none'
        );
      });
      const withReadableText = buttons.filter((b) => {
        const text = (b.innerText || b.getAttribute('aria-label') || '').trim();
        return text.length > 0;
      });
      return { total: buttons.length, labeled: withReadableText.length };
    });

    expect(buttonStats.total).toBeGreaterThan(0);
    // ほとんどの可視ボタンに日本語等の明確なラベルが付与されていること（90%以上）
    expect(buttonStats.labeled / buttonStats.total).toBeGreaterThanOrEqual(0.9);

    // 3. 書き出し画面検査
    if (await openExportView(page)) {
      await page.waitForTimeout(250);
      await assertNoJargon('書き出し画面');
    }
  });
});
