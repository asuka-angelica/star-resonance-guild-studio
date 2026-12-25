import * as fs from 'node:fs';
import * as path from 'node:path';

const root = process.cwd();
const src = path.join(root, 'dist', 'index.html');
const outDir = path.join(root, 'release');
const dest = path.join(outDir, 'スタレゾ_ギルドスタジオ.html');

if (!fs.existsSync(src)) {
  console.error('dist/index.html が見つかりません');
  process.exit(1);
}

fs.mkdirSync(outDir, { recursive: true });
fs.copyFileSync(src, dest);
const sizeKb = (fs.statSync(dest).size / 1024).toFixed(1);
console.log(`✓ 配布用単一HTMLファイルを生成しました: release/スタレゾ_ギルドスタジオ.html (${sizeKb} KB)`);
