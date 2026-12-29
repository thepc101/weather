import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Renders the full-bleed version of the favicon mark into PWA / touch icons.
const source = readFileSync(resolve('public/favicon.svg'), 'utf8');
const fullBleed = source
  .replace('<rect width="180" height="180" rx="40" fill="url(#sky)"/>', '<rect width="180" height="180" fill="url(#sky)"/>')
  .replace('viewBox="0 0 180 180"', 'viewBox="0 0 180 180" width="100%" height="100%"');

mkdirSync(resolve('public'), { recursive: true });

const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
});

for (const [file, size] of [
  ['apple-touch-icon.png', 180],
  ['icon-192.png', 192],
  ['icon-512.png', 512],
]) {
  const context = await browser.newContext({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.setContent(
    `<!doctype html><html><body style="margin:0;background:#1b66d2;overflow:hidden">${fullBleed}</body></html>`,
  );
  await page.screenshot({ path: resolve('public', file), omitBackground: false });
  await context.close();
}

await browser.close();
console.log('Generated icons: apple-touch-icon.png, icon-192.png, icon-512.png');
