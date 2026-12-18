// Builds each carousel in carousels.json as a PDF (one 1080x1350 page per slide) plus PNG slides
// ready to upload to Instagram. Usage (from the repo root): node marketing/carousels/build.mjs
/* global window, document -- used inside page.evaluate, which runs in the browser */
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(here, '../../frontend/package.json'));
const { chromium } = require('@playwright/test');

const { carousels, contact } = JSON.parse(readFileSync(path.join(here, 'carousels.json'), 'utf8'));
const out = path.join(here, 'out');
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });

for (const deck of carousels) {
  await page.goto(pathToFileURL(path.join(here, 'template.html')).href);
  const total = await page.evaluate(([d, c]) => window.renderDeck(d, c), [deck, contact]);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));

  await page.pdf({
    path: path.join(out, `${deck.id}.pdf`),
    width: '1080px',
    height: '1350px',
    printBackground: true,
  });

  const pngDir = path.join(out, deck.id);
  rmSync(pngDir, { recursive: true, force: true });
  mkdirSync(pngDir, { recursive: true });
  const slides = await page.$$('section.slide');
  for (const [i, slide] of slides.entries()) {
    await slide.screenshot({ path: path.join(pngDir, `${String(i + 1).padStart(2, '0')}.png`) });
  }
  process.stdout.write(`${deck.id}: ${total} slides -> out/${deck.id}.pdf\n`);
}

await browser.close();
