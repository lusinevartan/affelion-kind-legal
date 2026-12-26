import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
import { spawn } from 'child_process';
const [,, url, out, fromArg, toArg, stepArg] = process.argv;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
p.on('console', m => console.log('page:', m.text()));
await p.goto(url); await p.evaluate(() => window.__ready);
const total = await p.evaluate(() => window.TOTAL);
if (out.endsWith('/')) { // stills mode
  const from = +fromArg, to = +toArg, step = +stepArg;
  for (let t = from; t <= to; t += step) { await p.evaluate(t => render(t), t); await p.locator('canvas').screenshot({ path: `${out}t${t.toFixed(2)}.jpg`, type: 'jpeg', quality: 85 }); }
} else {
  const ff = spawn('ffmpeg', ['-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-shortest', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', out], { stdio: ['pipe', 'ignore', 'inherit'] });
  const n = Math.round(total * 30);
  for (let i = 0; i < n; i++) {
    await p.evaluate(t => render(t), i / 30);
    const buf = await p.locator('canvas').screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 150 === 0) console.log('frame', i, '/', n);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
}
await b.close();
