// "Little lies we tell our dentist": a funny six-slide carousel for Instagram and Facebook.
// The 3D pictures come from little-lies-scene.py; this adds the words and saves 1080x1350 slides.
// Usage (from the repo root): node marketing/carousels/little-lies.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(here, '../../frontend/package.json'));
const { chromium } = require('@playwright/test');
const asset = (name, type) =>
  `data:${type};base64,${readFileSync(path.join(here, 'assets', name)).toString('base64')}`;

const SLIDES = [
  { dark: true, title: ['Little lies', 'we tell our', 'dentist'] },
  { title: ['“I floss', 'every day.”'], truth: 'The floss: never opened.' },
  { title: ['“I brush for two', 'full minutes.”'], truth: 'The timer: 19 seconds.' },
  { title: ['“Sweets?', 'Hardly ever.”'], truth: 'The evidence: all eleven of them.' },
  {
    title: ['“It stopped hurting,', 'so I’m fine.”'],
    truth: 'The tooth: still trying to reach you.',
  },
  { dark: true, title: ['It’s okay.', 'We’ve heard', 'them all.'], end: true },
];

const logo = asset('logo.png', 'image/png');
const heading = (line) => `<span${line.startsWith('“') ? ' class="hang"' : ''}>${line}</span>`;

const slide = ({ dark, title, truth, end }, i) => `
<section class="${dark ? 'dark' : ''}">
  <img class="scene" src="${asset(`little-lies/scene-${i + 1}.jpg`, 'image/jpeg')}">
  <h1>${title.map(heading).join('')}</h1>
  ${truth ? `<p class="truth">${truth}</p>` : ''}
  ${end ? `<div class="end"><div class="logo"><img src="${logo}"></div>Duler, Mapusa · Candolim<br>@dentistingoa</div>` : ''}
</section>`;

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Gloock;src:url(${asset('gloock.ttf', 'font/ttf')})}
@font-face{font-family:Jakarta;font-weight:200 800;src:url(${asset('jakarta.woff2', 'font/woff2')})}
*{margin:0;box-sizing:border-box}
section{position:relative;width:1080px;height:1350px;overflow:hidden;color:#3d0828;font:500 44px/1.4 Jakarta}
.dark{color:#fff}
.scene{position:absolute;inset:0;width:100%;height:100%}
h1{position:absolute;left:88px;top:112px;font:400 110px/1.08 Gloock;letter-spacing:-.015em;white-space:nowrap}
.dark h1{font-size:158px;line-height:1.02;top:96px}
h1 span{display:block}
.hang{text-indent:-.42em}
.truth{position:absolute;left:92px;top:1006px;font-weight:600}
.end{position:absolute;left:92px;bottom:84px;font-size:34px}
.logo{width:298px;margin-bottom:22px;padding:16px 24px;border-radius:18px;background:#fff}
.logo img{display:block;width:250px}
</style>${SLIDES.map(slide).join('')}`;

const out = path.join(here, 'out/07-little-lies');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
await page.setContent(html);
await page.evaluate(() => globalThis.document.fonts.ready);
for (const [i, section] of (await page.$$('section')).entries()) {
  const file = path.join(out, `${String(i + 1).padStart(2, '0')}.png`);
  writeFileSync(file, await section.screenshot());
}
await browser.close();
process.stdout.write(`07-little-lies: ${SLIDES.length} slides\n`);
