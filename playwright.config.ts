import { defineConfig } from '@playwright/test';
import * as path from 'node:path';
import { pathToFileURL } from 'node:url';

const standaloneHtmlPath = path.resolve(process.cwd(), 'release', 'スタレゾ_ギルドスタジオ.html');
const targetUrl = process.env.TEST_TARGET_URL || pathToFileURL(standaloneHtmlPath).href;

process.env.TEST_TARGET_URL = targetUrl;
process.env.STANDALONE_HTML_PATH = standaloneHtmlPath;

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45_000,
  reporter: [['list']],
  use: {
    channel: 'chrome',
    headless: true,
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
    trace: 'off',
  },
});
