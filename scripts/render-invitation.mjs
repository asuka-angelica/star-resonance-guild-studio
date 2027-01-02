// Usage: node scripts/render-invitation.mjs photo.jpg copy.json output.png [coin|cover|seat]
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import ts from 'typescript';

const [photo, copyFile, output, style = 'coin'] = process.argv.slice(2);
if (!['coin', 'cover', 'seat'].includes(style) || !photo || !copyFile || !output?.endsWith('.png')) {
  throw new Error('Usage: node scripts/render-invitation.mjs photo.jpg copy.json output.png [coin|cover|seat]');
}
const copy = JSON.parse((await readFile(copyFile, 'utf8')).replace(/^\uFEFF/, ''));
for (const key of ['guildName', 'guildId', 'memberCount', 'vcPolicy', 'playstyle', 'message', 'trial']) {
  if (typeof copy[key] !== 'string' || !copy[key].trim()) throw new Error('Missing text: ' + key);
}
const source = await readFile(new URL('../src/constants/coinInvitation.ts', import.meta.url), 'utf8');
const js = ts.transpile(source, { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS });
const bytes = await readFile(photo);
const mime = bytes[0] === 137 ? 'image/png' : 'image/jpeg';
const src = 'data:' + mime + ';base64,' + bytes.toString('base64');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ offline: true });
  await page.addScriptTag({ content: 'window.exports = {};\n' + js });
  const png = await page.evaluate(async ({ src, copy, style }) => {
    const { drawInvitationFrame, invitationLines, invitations } = window.exports;
    const layout = invitations[style];
    const img = new Image();
    img.src = src;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = layout.width * 2;
    canvas.height = layout.height * 2;
    const c = canvas.getContext('2d');
    c.scale(2, 2);
    c.fillStyle = layout.paper;
    c.fillRect(0, 0, layout.width, layout.height);
    for (const { x, y, width, height, cropX, cropY, cropZoom } of layout.photos) {
      const scale = Math.max(width / img.width, height / img.height) * cropZoom;
      const w = width / scale, h = height / scale;
      const sx = Math.min(img.width - w, Math.max(0, (img.width - w) / 2 - cropX * w * .45));
      const sy = Math.min(img.height - h, Math.max(0, (img.height - h) / 2 - cropY * h * .45));
      c.drawImage(img, sx, sy, w, h, x, y, width, height);
    }
    drawInvitationFrame(c, style);
    c.textBaseline = 'middle';
    for (const line of invitationLines(copy, style)) {
      const chars = Array.from(line.text);
      c.save();
      c.translate(line.cx, line.cy);
      c.rotate(line.rotation * Math.PI / 180);
      c.fillStyle = line.color;
      if (line.vertical) {
        c.textAlign = 'center';
        c.font = '700 ' + line.size + 'px "' + line.font + '", sans-serif';
        const step = line.size + line.tracking;
        chars.forEach((ch, i) => {
          const offset = '、。'.includes(ch);
          c.fillText(ch, offset ? line.size * .18 : 0,
            (i - (chars.length - 1) / 2) * step - (offset ? line.size * .16 : 0));
        });
        c.restore();
        continue;
      }
      let size = line.size;
      let length;
      do {
        c.font = '700 ' + size + 'px "' + line.font + '", sans-serif';
        length = chars.reduce((n, ch) => n + c.measureText(ch).width + line.tracking, -line.tracking);
        if (length <= line.width - 16) break;
        if (--size < 20) throw new Error('Shorten ' + line.label);
      } while (true);
      let cursor = -length / 2;
      for (const ch of chars) {
        c.fillText(ch, cursor, 0);
        cursor += c.measureText(ch).width + line.tracking;
      }
      c.restore();
    }
    return canvas.toDataURL('image/png').split(',')[1];
  }, { src, copy, style });
  await writeFile(output, Buffer.from(png, 'base64'), { flag: 'wx' });
} finally {
  await browser.close();
}
