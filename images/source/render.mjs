/**
 * Renders the README figures (images/readme/*.webp) and the social preview
 * (frontend/public/icons/og-image.png, id "og") from figures.html.
 * Needs frontend/node_modules (fonts, sharp) and Playwright:
 *   PLAYWRIGHT=<path to playwright-core/index.mjs> [CHROME=<browser path>] node images/source/render.mjs [figure id …]
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const sharp = createRequire(path.join(root, 'frontend/package.json'))('sharp');
const { chromium } = await import(
  process.env.PLAYWRIGHT ? pathToFileURL(process.env.PLAYWRIGHT).href : 'playwright-core'
);
const only = process.argv.slice(2);
const browser = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
  args: ['--force-color-profile=srgb'],
});
const page = await browser.newPage({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: 2 });
await page.goto(pathToFileURL(path.join(here, 'figures.html')).href);
await page.evaluate(() => document.fonts.ready);
for (const el of await page.locator('.fig').all()) {
  const id = await el.getAttribute('id');
  if (only.length && !only.includes(id)) continue;
  const png = await el.screenshot();
  await sharp(png).webp({ quality: 88, effort: 5 }).toFile(path.join(root, 'images/readme', `${id}.webp`));
  console.log('rendered', id);
}
if (!only.length || only.includes('og')) {
  const geo = JSON.parse(fs.readFileSync(path.join(root, 'frontend/public/data/provinces.geojson'), 'utf8'));
  await page.evaluate((g) => window.renderOg(g), geo);
  const png = await page.locator('#og').screenshot();
  await sharp(png).resize(1200, 630).png({ palette: true }).toFile(path.join(root, 'frontend/public/icons/og-image.png'));
  console.log('rendered og');
}
await browser.close();
