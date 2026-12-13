import {chromium} from 'playwright';
const browser = await chromium.launch({executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--no-proxy-server', '--use-gl=swiftshader']});
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
let transferred = 0;
page.on('response', async r => {
    try { const headers = await r.allHeaders(); transferred += Number(headers['content-length'] || 0); } catch {}
});
await page.goto('http://127.0.0.1:8605/', {waitUntil: 'domcontentloaded', timeout: 60000});
await page.waitForSelector('.blocklyDraggable', {timeout: 60000});
const firstBlock = await page.evaluate(() => performance.now());
await page.waitForTimeout(4000);
const timing = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    const paint = performance.getEntriesByType('paint');
    return {
        domContentLoaded: Math.round(nav.domContentLoadedEventEnd),
        load: Math.round(nav.loadEventEnd),
        firstPaint: Math.round((paint.find(p => p.name === 'first-paint') || {}).startTime || 0),
        firstContentfulPaint: Math.round((paint.find(p => p.name === 'first-contentful-paint') || {}).startTime || 0)
    };
});
console.log(JSON.stringify({timing, firstBlockAtMs: Math.round(firstBlock), transferredMB: +(transferred / 1048576).toFixed(2)}, null, 2));
await browser.close();
