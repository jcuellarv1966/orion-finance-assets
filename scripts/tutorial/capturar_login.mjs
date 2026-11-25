import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 } });
const p = await ctx.newPage();
await p.goto('http://127.0.0.1:3000/login', { waitUntil: 'networkidle' });
await p.waitForTimeout(400);
await p.screenshot({ path: 'scripts/tutorial/screens/login.png' });
console.log('login capturado');
await b.close();
