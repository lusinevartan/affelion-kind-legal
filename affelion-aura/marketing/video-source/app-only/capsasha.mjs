// Records the real Sasha chat in the web review build as a timed screenshot sequence.
import { createRequire } from 'node:module'; import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const [base, out] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const S = '/tmp/claude-0/-home-user-affelion-kind-legal/12f58150-54c1-56eb-9dd8-fa9605558852/scratchpad';
const demoMask = readFileSync(`${S}/store/model/model-mask.json`, 'utf8');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 2.5, isMobile: true, hasTouch: true });
await ctx.addInitScript((d) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear();
  localStorage.setItem('aura.insets', JSON.stringify({ top: 62, bottom: 34, left: 0, right: 0 }));
  localStorage.setItem('aura.demo', '1'); localStorage.setItem('aura.demoMask', d.m); localStorage.setItem('aura.demoStill', '/demo/model.jpg'); localStorage.setItem('aura.pro', '1'); }, { m: demoMask });
const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto(base + '/guide/demo_0', { waitUntil: 'networkidle' }); await page.waitForTimeout(2500);
const frames = []; let n = 0; const t0 = Date.now(); let rec = true;
async function loop() { while (rec) { const t = Date.now() - t0; const f = `${out}/f${String(n).padStart(4, '0')}.png`; await page.screenshot({ path: f }); frames.push({ f, t }); n++; } }
const L = loop();
await page.waitForTimeout(1200);
await page.getByText('What does the outer color mean?').click();
await page.waitForTimeout(2600);
await page.getByLabel(/Ask Sasha/).click();
await page.keyboard.type('How did my voice change it?', { delay: 55 });
await page.waitForTimeout(300);
await page.getByText('Send').click();
await page.waitForTimeout(3000);
rec = false; await L;
writeFileSync(`${out}/frames.json`, JSON.stringify(frames));
console.log('frames', frames.length, 'ms', frames.at(-1).t, 'errors', errs.slice(0, 2).join('|'));
await browser.close();
