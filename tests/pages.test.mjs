import { checkConfirmationsPreview, checkMacPreview, checkMessagePreview, checkSettingsPreview } from './browser.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import target from '../target.json' with { type: 'json' };

test('static gallery works under a Pages repository path and contains only public files', async t => {
  const root = 'https://example.github.io/tos-tweaks/';
  const files = await readdir('dist-pages', { recursive: true, withFileTypes: true });
  const assets = new Map();
  for (const file of files.filter(file => file.isFile())) {
    const path = file.parentPath + '/' + file.name;
    const source = await readFile(path, 'utf8');
    assert.ok(!source.includes(target.origin), path);
    assert.doesNotMatch(source, /127\.0\.0\.1|tos-dev\.user|tos-live\.json|GM_xmlhttpRequest|\.env\.tos-signing/);
    const relative = path.slice('dist-pages/'.length);
    assert.match(relative, /^(index\.html|tests\/fixtures\/[^/]+\.html|assets\/[^/]+\.(js|css))$/);
    assets.set(root + relative, source);
  }
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    url.search = url.hash = '';
    if (url.href === root) url.pathname += 'index.html';
    const body = assets.get(url.href);
    if (!body) {
      errors.push(url.href);
      return route.abort();
    }
    const contentType = url.pathname.endsWith('.js') ? 'text/javascript'
      : url.pathname.endsWith('.css') ? 'text/css' : 'text/html';
    return route.fulfill({ body, contentType: contentType + '; charset=utf-8' });
  });
  await page.goto(root + '#move-to-trash');
  assert.equal(await page.locator('header a').count(), 0);
  const filesHtml = (await readdir('tests/fixtures')).filter(name => name.endsWith('.html'));
  assert.equal(await page.locator('iframe').count(), filesHtml.length * 2);
  const group = page.locator('#move-to-trash');
  const menu = page.getByRole('combobox', { name: '跳转到补丁' });
  const options = await menu.locator('optgroup option').evaluateAll(options =>
    options.map(option => [option.value, option.label, option.parentElement.label]));
  assert.equal(options.length, await page.locator('main section').count());
  assert.ok(options.length >= filesHtml.length);
  for (const [id, title, category] of options) {
    const section = page.locator('#' + id);
    assert.equal(await section.locator('h2').innerText(), title);
    assert.equal(await section.locator('.summary span').innerText(), category);
    assert.match(await section.locator('small').innerText(), /TOS \d+(?:\.\d+)+/);
    assert.ok((await section.locator('p').innerText()).trim());
  }
  assert.ok(await page.locator('main a').evaluateAll(links => links.every(link =>
    document.getElementById(link.hash.slice(1)))));
  await page.getByRole('link', { name: '回到顶部' }).click();
  await menu.selectOption('move-to-trash');
  await page.waitForURL(root + '#move-to-trash');
  const before = group.frameLocator('iframe').first();
  const after = group.frameLocator('iframe').last();
  for (const [value, subject] of [['1', '“旅行计划.pdf”'], ['3', '这 3 个项目'], ['', '所选文件']]) {
    await group.getByRole('combobox').selectOption(value);
    await after.getByRole('dialog', { name: '要将' + subject + '移到回收站吗？' }).waitFor({ timeout: 3000 });
    assert.equal(await before.getByRole('button', { name: '确认' }).count(), 1);
    assert.equal(await after.getByRole('button', { name: '移到回收站' }).count(), 1);
  }
  await checkConfirmationsPreview(page);
  await checkMacPreview(page);
  await checkMessagePreview(page);
  await checkSettingsPreview(page);
  await page.setViewportSize({ width: 375, height: 750 });
  await page.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth &&
    [...document.querySelectorAll('figure')].every(item => item.scrollWidth <= item.clientWidth + 1));
  assert.deepEqual(errors, []);
});
