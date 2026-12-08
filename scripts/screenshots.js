#!/usr/bin/env node
/*
 * Canvas screenshots of the workflows (headless Edge/Chromium via playwright-core from the shared runtime).
 * n8n must be running. Set BROWSER_PATH to override the browser. Output: docs/canvas-*.png
 * Credential references are names only and the canvas shows no secret values.
 */
const fs = require('fs');
const path = require('path');
const { ROOT, RUNTIME, ensureEnv, baseUrl } = require('./lib');
const { WF_IDS } = require('../build/ids');
const { chromium } = require(path.join(RUNTIME, 'node_modules', 'playwright-core'));
const env = ensureEnv(); const base = baseUrl(env);
const pwDir = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(process.env.LOCALAPPDATA || path.join(require('os').homedir(), '.cache'), 'ms-playwright');
const pwChrome = fs.existsSync(pwDir) ? fs.readdirSync(pwDir).filter((d) => /^chromium-\d+$/.test(d)).map((d) => [path.join(pwDir, d, 'chrome-win64', 'chrome.exe'), path.join(pwDir, d, 'chrome-linux', 'chrome')]).flat() : [];
const exe = [process.env.BROWSER_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', ...pwChrome, '/usr/bin/microsoft-edge', '/usr/bin/google-chrome', '/usr/bin/chromium'].filter(Boolean).find((p) => fs.existsSync(p));
if (!exe) { console.error('no Edge/Chrome/Chromium found; set BROWSER_PATH'); process.exit(1); }
const SHOTS = { '00-error-handler': WF_IDS.error, '01-lead-prep': WF_IDS.lead, '02-inbox-agent': WF_IDS.inbox, '03-daily-digest': WF_IDS.digest, '99-test-feeder': WF_IDS.feeder };
(async () => {
  const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--disable-gpu'] });
  const ctx = await browser.newContext({ viewport: { width: 2400, height: 1100 }, deviceScaleFactor: 1, colorScheme: 'light' });
  const login = await ctx.request.post(base + '/rest/login', { data: { emailOrLdapLoginId: env.N8N_OWNER_EMAIL, password: env.N8N_OWNER_PASSWORD } });
  if (!login.ok()) { console.error('login failed', login.status()); process.exit(1); }
  const page = await ctx.newPage();
  await page.addInitScript(() => { try { localStorage.setItem('N8N_THEME', 'light'); } catch (e) {} });
  fs.mkdirSync(path.join(ROOT, 'docs'), { recursive: true });
  for (const [slug, id] of Object.entries(SHOTS)) {
    await page.goto(`${base}/workflow/${id}`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.vue-flow__node', { timeout: 60000 });
    await page.waitForTimeout(2000);
    for (const sel of ['button:has-text("Got it")', 'button:has-text("Skip")', '[data-test-id="close-button"]']) { const el = page.locator(sel).first(); if (await el.count()) { try { await el.click({ timeout: 1000 }); } catch (e) {} } }
    await page.mouse.click(1200, 1050); await page.keyboard.press('1'); await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(ROOT, 'docs', `canvas-${slug}.png`) });
    console.log('saved docs/canvas-' + slug + '.png');
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
