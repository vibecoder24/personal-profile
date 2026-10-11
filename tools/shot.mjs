// Headless screenshot harness for review frames. Serve first with `npm run preview`.
//   node tools/shot.mjs out.png [beat] [px,py,pz,lx,ly,lz] [w,h] [url] [js] [waitMs]
// beat:     float scroll beat pinned via window.__portfolio.debugProgress ("-" to skip):
//           0 landing, 1 second line, 2 the house, 3.. the rooms in order, then the house again
// cam:      pins the camera via window.__portfolio.debugCam ("-" to skip)
// js:       runs before the capture with p = window.__portfolio
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';

const [out, progress, cam, size, url, evalJs, waitMs] = process.argv.slice(2);
const [w, h] = (size && size !== '-' ? size : '1440,900').split(',').map(Number);
const browser = await chromium.launch({
  executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: w, height: h } });
page.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.error('CONSOLE', m.text()); });
await page.goto(url && url !== '-' ? url : 'http://localhost:4173/', { waitUntil: 'load' });
await page.addStyleTag({ content: '* { transition: none !important; animation: none !important; }' });   // software GL starves CSS transitions
await page.waitForFunction(() => window.__portfolio?.house?.ready, null, { timeout: 120000 });   // every room builds up front
await page.waitForTimeout(3000);
await page.evaluate(({ progress, cam }) => {
  const p = window.__portfolio;
  if (progress !== undefined && progress !== '' && progress !== '-') p.debugProgress = Number(progress);
  if (cam && cam !== '-') { const v = cam.split(',').map(Number); p.debugCam = { pos: v.slice(0, 3), look: v.slice(3, 6) }; }
}, { progress, cam });
await page.waitForTimeout(2600);   // let the frame's room module load before the script runs
if (evalJs && evalJs !== '-') await page.evaluate((js) => { new Function('p', js)(window.__portfolio); }, evalJs);
await page.waitForTimeout(Number(waitMs) || 2500);
const info = await page.evaluate(() => window.__portfolio?.debugInfo?.() ?? null);
if (info) console.log(JSON.stringify(info));
await page.screenshot({ path: out });
await browser.close();
