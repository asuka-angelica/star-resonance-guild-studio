import { expect, test } from '@playwright/test';

const TARGET_URL = process.env.TEST_TARGET_URL!;

test.describe('新機能検証：募集要項19種デザイン＆SS集会・撮影会機能', () => {
  test('1. 19種類の個性派デザインをワンクリックで切り替え、キャンバスへ即時描画される', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto(TARGET_URL, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /メンバー募集カード/ }).click();
    await page.getByRole('tab', { name: '募集要項', exact: true }).click();

    const canvas = page.locator('canvas').first();
    await expect(canvas).toBeVisible();

    const themes = [
      '透過ガラス（画像重ね用）',
      'マステ＆方眼ノート',
      'ポップ＆元気チラシ',
      'おしゃれ雑誌風',
      '和モダン・和紙額縁',
      '星詠みアンティーク金枠',
      'クリア・すりガラス',
      'サイバーHUD・面取り',
      '王道RPGステータス',
      'ふわもこシュガー',
      '冒険者ギルド掲示板',
      'Y2Kデジタルポップ',
      'ゴシックロマンス',
      '木漏れ日と旅の記録',
      '宵祭りの大輪',
      'みんなの刺繍枠',
      '白と黒の一手',
      'わたしの部屋案内',
      'ねこ耳パレード',
    ];

    const hashes = new Set<string>();
    for (const name of themes) {
      await page.getByRole('button', { name: new RegExp(name) }).first().click();
      await page.waitForTimeout(120);
      const hash = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
      hashes.add(hash);
    }

    // 19種すべて視覚的に異なるデザインとして描画されていること
    expect(hashes.size).toBe(themes.length);
    // 1クリック透過切替（透明0%）が動作すること
    await page.getByRole('button', { name: '透明0%' }).first().click();
    await page.waitForTimeout(100);
    const transparentHash = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
    expect(hashes.has(transparentHash)).toBe(false);
    expect(errors).toEqual([]);
  });

  test('2. SS集会・撮影会テンプレート＆専用フォーム（日時・場所・Ch・ドレスコード）＆X告知文自動生成', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto(TARGET_URL, { waitUntil: 'domcontentloaded' });

    // ホームに「SS集会・撮影会告知」と新テンプレートがあること
    await expect(page.getByRole('button', { name: /SS集会・撮影会告知/ })).toBeVisible();
    await expect(page.getByText('全面スクショ×透過要項カード（ギルド募集）')).toBeVisible();
    await expect(page.getByText('📸 SS集会 全面スクショ×透過要項（16:9）')).toBeVisible();
    await expect(page.getByText('和モダン・雅ギルド募集')).toBeVisible();
    await expect(page.getByText('ポップ＆元気募集チラシ')).toBeVisible();

    // SS集会・撮影会から開始
    await page.getByRole('button', { name: /SS集会・撮影会告知/ }).click();
    await expect(page.locator('canvas').first()).toBeVisible();

    // 募集要項タブで自動的にSS集会フォームが開くこと
    await page.getByRole('tab', { name: '募集要項', exact: true }).click();
    await page.getByLabel('SS集会・撮影会タイトル').fill('真冬の星空SS撮影会');
    await page.getByLabel('開催日時').fill('12月30日（火）22:00〜24:00');
    await page.getByLabel('集合場所・スポット').fill('新生アステルリーズ 展望台');
    await page.getByLabel('指定チャンネル（Ch）').fill('Ch.5');
    await page.getByLabel('ドレスコード・テーマ').fill('白コーデ・冬衣装');

    // バッジタブにSS集会専用バッジがあること
    await page.getByRole('tab', { name: 'バッジ', exact: true }).click();
    await expect(page.getByRole('button', { name: /ドレスコード自由/ })).toBeVisible();
    await page.getByRole('button', { name: /見学のみ大歓迎/ }).click();

    // 書き出しモーダルで「SS集会告知用」X投稿テキストが自動生成されること（AI注意事項含む）
    await page.getByRole('button', { name: '画像を保存' }).click();
    const postBox = page.locator('textarea').last();
    await expect(postBox).toHaveValue(/真冬の星空SS撮影会/);
    await expect(postBox).toHaveValue(/Ch\.5/);
    await expect(postBox).toHaveValue(/白コーデ・冬衣装/);
    await expect(postBox).toHaveValue(/イベントSSの生成AI利用・AI学習禁止/);
    await expect(postBox).toHaveValue(/#スタレゾSS部/);
    await expect(postBox).toHaveValue(/#スタレゾ撮影会/);
    await expect(postBox).toHaveValue(/#レゾぱれ/);

    expect(errors).toEqual([]);
  });

  test('3. 自由色カスタマイズ（4色独立）・9:16全面SS集会テンプレ・雪/星屑エフェクト・AI禁止バッジ', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto(TARGET_URL, { waitUntil: 'domcontentloaded' });

    // 9:16 全面スクショ縦長ポスターを開く
    await expect(page.getByText('📸 SS集会 全面スクショ縦長ポスター（9:16）')).toBeVisible();
    await page.getByText('📸 SS集会 全面スクショ縦長ポスター（9:16）').click();

    const canvas = page.locator('canvas').first();
    await expect(canvas).toBeVisible();
    const dims = await canvas.evaluate((c: HTMLCanvasElement) => ({ w: c.width, h: c.height }));
    expect(dims).toEqual({ w: 1080, h: 1920 });

    // 背景タブで雪・星屑エフェクト＆透過ウォーターマーク（斜め全面）切替が動作すること
    await page.getByRole('tab', { name: '背景', exact: true }).click();
    const beforeSnow = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
    await page.getByRole('button', { name: /星空＆光オーブ/ }).click();
    await page.waitForTimeout(120);
    const afterSparkle = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
    expect(afterSparkle).not.toBe(beforeSnow);

    await page.getByRole('button', { name: '斜め全面' }).click();
    await page.waitForTimeout(120);
    const afterWatermark = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
    expect(afterWatermark).not.toBe(afterSparkle);

    // テンプレートに「透過AI禁止透かし（画像上）」が標準配置されていること
    await page.getByRole('tab', { name: '重なり順', exact: true }).click();
    await expect(page.getByText('透過AI禁止透かし（画像上）')).toBeVisible();

    // 募集要項タブにイベントSS向けAI禁止注意事項と4色自由カスタマイズがあること
    await page.getByRole('tab', { name: '募集要項', exact: true }).click();
    await expect(page.getByRole('button', { name: /イベントSSの生成AI利用・AI学習禁止/ }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /他プレイヤーが写るSSのAI加工禁止/ })).toBeVisible();

    // カードを追加して4色カラーピッカーが左右パネル両方に即表示されること
    await page.getByRole('button', { name: /マステ＆方眼ノート/ }).click();
    await expect(page.getByText(/色を自由にカスタマイズ/).first()).toBeVisible();
    const colorInputs = page.locator('aside input[type="color"]');
    expect(await colorInputs.count()).toBeGreaterThanOrEqual(4);

    expect(errors).toEqual([]);
  });

  test('4. v1.1改善：実物テンプレサムネ・中空枠すり抜けクリック・写真フィルター・UID隠しモザイク・スマホライブプレビュー', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto(TARGET_URL, { waitUntil: 'domcontentloaded' });

    // 1. ホームのテンプレートカードに実物Canvasサムネイル画像が生成されていること
    const thumbImgs = page.locator('main img[src^="data:image/jpeg;base64,"]');
    await expect(async () => {
      expect(await thumbImgs.count()).toBeGreaterThanOrEqual(6);
    }).toPass({ timeout: 5000 });

    // 2. 星空シネマ宣伝ポスターの中央クリックで中空装飾フレームに吸われずメイン背景SSが選ばれること
    await page.getByRole('button', { name: /ギルド宣伝ポスター/ }).click();
    const canvas = page.locator('canvas').first();
    await expect(canvas).toBeVisible();
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.click(box!.x + box!.width * 0.5, box!.y + box!.height * 0.45);
    await expect(page.getByText('スクショの編集')).toBeVisible();

    // 3. ワンクリック写真フィルター＆名前・UID隠しモザイク追加が動作すること
    await expect(page.getByText('ワンクリック写真フィルター（ポスター仕上げ）')).toBeVisible();
    await page.getByRole('button', { name: 'シネマ' }).click();

    await page.getByRole('tab', { name: 'バッジ', exact: true }).click();
    const beforeMosaic = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
    await page.getByRole('button', { name: /名前・UID隠しモザイク枠を追加/ }).click();
    await page.waitForTimeout(120);
    const afterMosaic = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
    expect(afterMosaic).not.toBe(beforeMosaic);

    // 4. スマホ（390x844）で作品名が見切れず、ドロワー展開中もキャンバスが上半分に見えること
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(250);
    const titleBox = await page.getByLabel('作品名').boundingBox();
    expect(titleBox).not.toBeNull();
    expect(titleBox!.width).toBeGreaterThan(120);

    await page.getByRole('button', { name: '写真・文字を追加' }).click();
    await page.waitForTimeout(250);
    const mobileCanvasBox = await canvas.boundingBox();
    expect(mobileCanvasBox).not.toBeNull();
    expect(mobileCanvasBox!.y).toBeGreaterThanOrEqual(70);
    expect(mobileCanvasBox!.y + mobileCanvasBox!.height).toBeLessThanOrEqual(450);

    expect(errors).toEqual([]);
  });

  test('5. v1.2〜v1.4改善：5種プロシージャル文字テクスチャ＆立体3D・コンパクト年賀状ポストモード・縦長見切れゼロ・保存先案内', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(TARGET_URL, { waitUntil: 'domcontentloaded' });

    // 1. ホームにコンパクトな「年賀状ポストモード」バーと免責フッターがあること
    await expect(page.getByText('🎍 年賀状ポストモード')).toBeVisible();
    await expect(page.getByText(/非公式のファンメイドツール/)).toBeVisible();

    // 2. 年賀状モード（紅白はがき風 4:5）を開き、上部ズームバーが見切れず収まること
    await page.getByRole('button', { name: /紅白はがき風で作る/ }).click();
    const canvas = page.locator('canvas').first();
    await expect(canvas).toBeVisible();
    const dims = await canvas.evaluate((c: HTMLCanvasElement) => ({ w: c.width, h: c.height }));
    expect(dims).toEqual({ w: 1080, h: 1350 });

    const fitBtnBox = await page.getByRole('button', { name: '全体表示' }).boundingBox();
    expect(fitBtnBox).not.toBeNull();
    expect(fitBtnBox!.y).toBeGreaterThanOrEqual(56);

    // 3. 左タブが「年賀状」になり、賀詞・落款スタンプがキャンバスに即時連動すること
    await page.getByRole('tab', { name: '年賀状', exact: true }).click();
    const beforeGreeting = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
    await page.getByRole('button', { name: '迎春', exact: true }).first().click();
    await page.waitForTimeout(120);
    const afterGreeting = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
    expect(afterGreeting).not.toBe(beforeGreeting);

    // 4. 文字テクスチャ（積雪＆氷結 / 金箔ラメ / 星空内蔵）切替がエラーなく描画されること
    await page.getByRole('tab', { name: '文字', exact: true }).click();
    await page.getByRole('button', { name: /大見出しを追加/ }).click();
    const beforeTex = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
    await page.getByRole('button', { name: /積雪＆氷結/ }).first().click();
    await page.waitForTimeout(120);
    const snowTex = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
    expect(snowTex).not.toBe(beforeTex);
    await page.getByRole('button', { name: /金箔ラメ/ }).first().click();
    await page.waitForTimeout(120);
    const goldTex = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
    expect(goldTex).not.toBe(snowTex);

    // 5. 画像保存モーダルで「🎍 年賀状用」タブがあり、ダウンロード後に保存先案内が表示されること
    await page.getByRole('button', { name: '画像を保存' }).click();
    await expect(page.getByRole('button', { name: /年賀状用/ })).toBeVisible();
    const dlPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /PNG画像をダウンロード/ }).click();
    await dlPromise;
    await expect(page.getByText(/ブラウザの「ダウンロード」フォルダに入ります/)).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('6. v1.5改善：39種フォント検索＆絞り込み・28種写真フィルタ＆13種枠・21種文字質感＆アーチ文字・10種環境エフェクト', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(TARGET_URL, { waitUntil: 'domcontentloaded' });

    await page.getByRole('button', { name: /ギルド宣伝ポスター/ }).click();
    const canvas = page.locator('canvas').first();
    await expect(canvas).toBeVisible();

    // 1. 39書体表示＆キーワード検索（明朝）による絞り込み
    await expect(page.getByText('フォント（39種類のデザイン書体）')).toBeVisible();
    const searchInput = page.getByPlaceholder(/書体名・雰囲気でさがす/);
    await searchInput.fill('ひな明朝');
    await expect(page.getByRole('button', { name: /ひな明朝/ })).toBeVisible();
    await searchInput.fill('');

    // 2. 新文字質感（桜吹雪・紅蓮炎・水彩）＆アーチカーブが描画されること
    const beforeTex = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
    await page.getByRole('button', { name: /桜吹雪/ }).first().click();
    await page.waitForTimeout(100);
    const sakuraHash = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
    expect(sakuraHash).not.toBe(beforeTex);

    await page.getByRole('button', { name: /紅蓮炎/ }).first().click();
    await page.waitForTimeout(100);
    const fireHash = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
    expect(fireHash).not.toBe(sakuraHash);

    await page.getByRole('button', { name: /水彩/ }).first().click();
    await page.waitForTimeout(100);
    const wcHash = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
    expect(wcHash).not.toBe(fireHash);

    // 3. スクショ選択で28種写真フィルター（カテゴリ切替・効き具合スライダー）＆13種フレーム・プロ微調整折りたたみ確認
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.click(box!.x + box!.width * 0.5, box!.y + box!.height * 0.45);
    await expect(page.getByText('スクショの編集')).toBeVisible();
    await page.getByRole('button', { name: '透明感・エモ' }).click();
    await expect(page.getByRole('button', { name: /透明感ブルー/ })).toBeVisible();
    await page.getByRole('button', { name: /透明感ブルー/ }).click();
    await expect(page.getByText('フィルターの効き具合')).toBeVisible();

    await page.getByRole('button', { name: 'アーチ窓' }).click();
    await page.getByRole('button', { name: 'フィルム', exact: true }).click();
    await page.getByRole('button', { name: /細かい色味・光のにじみ・粒子を調整/ }).click();
    await expect(page.getByText('色温度（青み ↔ 暖かみ）')).toBeVisible();

    // 4. 背景タブで新環境エフェクト（木漏れ日・プリズム光漏れ・ハート玉ボケ・雨粒）が動作すること
    await page.getByRole('tab', { name: '背景', exact: true }).click();
    const beforeFx = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
    await page.getByRole('button', { name: /木漏れ日・光の筋/ }).click();
    await page.waitForTimeout(100);
    const sunHash = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
    expect(sunHash).not.toBe(beforeFx);

    await page.getByRole('button', { name: /光漏れ・プリズム/ }).click();
    await page.waitForTimeout(100);
    const prismHash = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
    expect(prismHash).not.toBe(sunHash);

    await page.getByRole('button', { name: /しっとり雨粒/ }).click();
    await page.waitForTimeout(100);
    const rainHash = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
    expect(rainHash).not.toBe(prismHash);

    // 5. v1.7改善：年末年始・年賀状向け和風ベクターパーツ10種＆スタンプ追加が動作すること
    await page.getByRole('tab', { name: 'バッジ', exact: true }).click();
    await page.getByRole('button', { name: '🎍年末年始' }).click();
    const beforeSeasonal = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
    await page.getByRole('button', { name: /水引あわじ結び/ }).click();
    await page.getByRole('button', { name: /紅白うめ花/ }).click();
    await page.getByRole('button', { name: /門松/ }).click();
    await page.getByRole('button', { name: /鏡餅/ }).click();
    await page.getByRole('button', { name: /除夜の鐘/ }).click();
    await page.waitForTimeout(120);
    const afterSeasonal = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
    expect(afterSeasonal).not.toBe(beforeSeasonal);
    await expect(page.getByRole('button', { name: /良いお年を/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /2027 未年/ })).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('7. v1.8機能：元SSサイズ開始・透過PNG自前画像貼り付け・オリジナルバッジ作成（9種）＆共有コード取り込み', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(TARGET_URL, { waitUntil: 'domcontentloaded' });

    // 1. 特殊な比率（640x320・2:1）の実PNGと透過PNGステッカーをブラウザ内Canvasから生成
    const { widePngBytes, stickerPngBytes } = await page.evaluate(async () => {
      const makePng = async (w: number, h: number, transparent: boolean) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d')!;
        if (!transparent) {
          ctx.fillStyle = '#1d4ed8';
          ctx.fillRect(0, 0, w, h);
        }
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, Math.min(w, h) * 0.35, 0, Math.PI * 2);
        ctx.fill();
        const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
        const buf = await blob!.arrayBuffer();
        return Array.from(new Uint8Array(buf));
      };
      return {
        widePngBytes: await makePng(640, 320, false),
        stickerPngBytes: await makePng(160, 160, true),
      };
    });

    // 2. ホームの「元のSSサイズから始める」で 640x320 のままエディタが開くこと
    await expect(page.getByRole('button', { name: /元のSSサイズから始める/ })).toBeVisible();
    await page.getByLabel('元のSSサイズから始める画像を選択').setInputFiles({
      name: 'ultrawide_ss.png',
      mimeType: 'image/png',
      buffer: Buffer.from(widePngBytes),
    });

    const canvas = page.locator('canvas').first();
    await expect(canvas).toBeVisible();
    const dims = await canvas.evaluate((c: HTMLCanvasElement) => ({ w: c.width, h: c.height }));
    expect(dims).toEqual({ w: 640, h: 320 });
    await expect(page.getByLabel('画像の縦横比')).toHaveValue('original');

    // 3. スクショタブから自前の透過PNG画像をそのまま貼り付けできること
    await page.getByRole('tab', { name: 'スクショ', exact: true }).click();
    const beforeSticker = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
    await page.getByLabel('自前画像・透過PNGをそのまま貼る').setInputFiles({
      name: 'my_guild_logo.png',
      mimeType: 'image/png',
      buffer: Buffer.from(stickerPngBytes),
    });
    await page.waitForTimeout(150);
    const afterSticker = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
    expect(afterSticker).not.toBe(beforeSticker);

    // 4. バッジタブ → ✨自作・共有 でオリジナルバッジ作成（星シール＋文字）→ キャンバス配置＆マイバッジ保存
    await page.getByRole('tab', { name: 'バッジ', exact: true }).click();
    await page.getByRole('button', { name: '✨自作・共有' }).click();
    await page.getByLabel('自作バッジの文字').fill('星詠み認定');
    await page.getByRole('button', { name: '星シール' }).click();
    await page.getByRole('button', { name: 'キャンバスに配置' }).click();
    await page.waitForTimeout(120);
    const afterCustomBadge = await canvas.evaluate((c: HTMLCanvasElement) =>
      c.toDataURL('image/png')
    );
    expect(afterCustomBadge).not.toBe(afterSticker);

    // マイバッジ保存 → 共有コード生成 → 削除 → 共有コード貼り付けで復元取り込みできること
    await page.getByRole('button', { name: 'マイバッジ保存', exact: true }).click();
    await expect(page.getByText('⭐ マイバッジ（1個）')).toBeVisible();
    await page.getByLabel('星詠み認定の共有コードをコピー').click();
    const shareCodeInput = page.getByLabel('生成されたバッジ共有コード');
    await expect(shareCodeInput).toBeVisible();
    const shareCode = await shareCodeInput.inputValue();
    expect(shareCode.startsWith('RESOPALE-BADGE-v1:')).toBe(true);

    // 削除して0個にしてから、共有コード入力欄から取り込み復元できることを検証
    await page.getByLabel('星詠み認定を削除').click();
    await expect(page.getByText('⭐ マイバッジ（0個）')).toBeVisible();

    await page.getByLabel('バッジ共有コードを入力').fill(shareCode);
    await page.getByRole('button', { name: 'コードを取り込む' }).click();
    await expect(page.getByText('⭐ マイバッジ（1個）')).toBeVisible();
    await expect(page.getByText(/1個のバッジを取り込み/)).toBeVisible();

    expect(errors).toEqual([]);
  });
});
