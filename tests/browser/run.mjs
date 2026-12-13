/**
 * Browser-level smoke test: loads the built IIFE bundle into a real Chromium
 * page, injects a WorkspaceSvg through the normal Blockly.inject path and
 * checks that blocks render, including their SVG <image> fields and the media
 * files those images point at.
 *
 * Run with `bun run test:browser` (builds dist/vertical.js first).
 */
import {createServer} from 'node:http';
import {createReadStream, statSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {existsSync, readdirSync} from 'node:fs';
import {homedir} from 'node:os';
import {chromium} from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.json': 'application/json',
  '.map': 'application/json'
};

const startServer = () => new Promise(resolve => {
  const server = createServer((req, res) => {
    const url = decodeURIComponent((req.url || '/').split('?')[0]);
    const file = path.join(root, url);
    if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
      res.statusCode = 404;
      res.end('not found: ' + url);
      return;
    }
    res.setHeader('Content-Type', MIME[path.extname(file).toLowerCase()] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-store');
    createReadStream(file).pipe(res);
  });
  server.listen(0, '127.0.0.1', () => resolve(server));
});

const failures = [];
const check = (condition, message) => {
  if (condition) {
    console.log(`  ok   ${message}`);
  } else {
    failures.push(message);
    console.log(`  FAIL ${message}`);
  }
};

const server = await startServer();
const {port} = server.address();
const base = `http://127.0.0.1:${port}`;
// The CI image ships a Playwright browser cache that may be older than the
// installed Playwright revision (the cache itself is read-only). Fall back to
// whatever cached Chromium exists instead of failing the run.
const cachedChromium = () => {
  if (process.env.PLAYWRIGHT_CHROMIUM_PATH) {
    return process.env.PLAYWRIGHT_CHROMIUM_PATH;
  }
  // The CI image ships a system Chromium whose version can be newer than the
  // installed Playwright build; prefer it when present.
  if (existsSync('/usr/bin/chromium')) {
    return '/usr/bin/chromium';
  }
  const cache = path.join(homedir(), '.cache', 'ms-playwright');
  if (!existsSync(cache)) {
    return undefined;
  }
  for (const entry of readdirSync(cache).sort().reverse()) {
    const candidate = path.join(cache, entry, 'chrome-linux64', 'chrome');
    if (entry.startsWith('chromium-') && existsSync(candidate)) {
      return candidate;
    }
  }
  return undefined;
};
const launchOptions = {};
if (!existsSync(chromium.executablePath())) {
  const executablePath = cachedChromium();
  if (executablePath) {
    launchOptions.executablePath = executablePath;
  }
}
const browser = await chromium.launch(launchOptions);

try {
  const page = await browser.newPage();
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  const missing = [];
  page.on('response', response => {
    if (response.status() >= 400) {
      missing.push(`${response.status()} ${response.url()}`);
    }
  });

  await page.goto(`${base}/tests/browser_fixture.html`, {waitUntil: 'load'});
  check(pageErrors.length === 0, `bundle loaded without page errors (${pageErrors.join('; ')})`);

  const result = await page.evaluate(() => {
    const Blockly = window.Blockly;
    const workspace = Blockly.inject('blocklyDiv', {
      media: '/media/',
      comments: true,
      scrollbars: true,
      sounds: false,
      zoom: {controls: true, wheel: true, startScale: 1}
    });

    const xml = [
      '<xml>',
      '<block type="motion_turnright"><value name="DEGREES"><shadow type="math_number">',
      '<field name="NUM">15</field></shadow></value></block>',
      '<block type="event_whenflagclicked"></block>',
      '<block type="control_repeat"><value name="TIMES"><shadow type="math_whole_number">',
      '<field name="NUM">10</field></shadow></value></block>',
      '</xml>'
    ].join('');
    const dom = Blockly.Xml.textToDom(xml);
    Blockly.Xml.domToWorkspace(dom, workspace);

    const blocks = [...document.querySelectorAll('g.blocklyDraggable')];
    const images = [...document.querySelectorAll('svg image')].map(image => ({
      href: image.getAttribute('href'),
      xlink: image.getAttributeNS('http://www.w3.org/1999/xlink', 'href'),
      width: image.getAttribute('width')
    }));
    const mediaUrls = [...new Set(images
        .flatMap(image => [image.href, image.xlink])
        .filter(Boolean))];

    return {
      blockCount: workspace.getAllBlocks().length,
      registered: Object.keys(Blockly.Blocks).length,
      renderedG: blocks.length,
      blocksHaveSvgPath: workspace.getAllBlocks().every(block => !!block.svgPath_),
      images,
      mediaUrls,
      mediaPath: workspace.options.pathToMedia,
      workspaceSvg: !!workspace.getParentSvg()
    };
  });

  check(result.registered > 150, `block registry has ${result.registered} entries`);
  check(result.blockCount >= 5, `workspace holds ${result.blockCount} blocks (incl. shadows)`);
  check(result.renderedG > 0, `renderer created ${result.renderedG} SVG block groups`);
  check(result.blocksHaveSvgPath, 'every block rendered an SVG path');
  check(result.workspaceSvg, 'workspace SVG root exists');
  check(result.mediaPath === '/media/', `workspace media path is ${result.mediaPath}`);
  check(result.images.length > 0, `block images rendered (${result.images.length})`);
  const badImages = result.images.filter(image => {
    const url = image.href || image.xlink;
    return !url || url.startsWith('data:') ? !url : false;
  });
  check(badImages.length === 0,
      `every <image> has a non-empty media URL (${JSON.stringify(badImages)})`);
  const mismatched = result.images.filter(image => image.href && image.xlink && image.href !== image.xlink);
  check(mismatched.length === 0, `href/xlink agree where both are set (${JSON.stringify(mismatched)})`);
  check(result.mediaUrls.some(url => url.endsWith('/media/rotate-right.svg')),
      'turn-right icon points at media/rotate-right.svg');
  check(result.mediaUrls.some(url => url.endsWith('/media/green-flag.svg')),
      'flag icon points at media/green-flag.svg');

  for (const url of result.mediaUrls) {
    const response = await page.request.get(new URL(url, base).href);
    check(response.ok(), `media asset served: ${url}`);
  }

  check(pageErrors.length === 0, `no page errors during render (${pageErrors.join('; ')})`);
  check(missing.length === 0, `no failed requests (${missing.join('; ')})`);

  await page.screenshot({path: path.join(root, 'tests/browser/screenshot.png')});
  await page.close();
} finally {
  await browser.close();
  server.close();
}

if (failures.length) {
  console.error(`\n${failures.length} browser check(s) failed`);
  process.exitCode = 1;
} else {
  console.log('\nbrowser smoke test passed');
}
