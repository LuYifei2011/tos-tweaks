import { checkConfirmationsPreview, checkMacPreview, checkMessagePreview, checkSettingsPreview } from './browser.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createServer } from 'vite';

test('preview discovers fixtures, serves the installer and hot swaps patches in place', async t => {
  let alternate = false;
  const server = await createServer({
    server: { port: 0, host: '127.0.0.1' },
    plugins: [{
      name: 'test-label-change',
      transform(code, id) {
        if (alternate && id.endsWith('/patches/move-to-trash.ts')) {
          return code.replaceAll('移到回收站', '测试更新');
        }
      },
    }],
  });
  t.after(() => server.close());
  await server.listen();
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.goto(server.resolvedUrls.local[0]);
  const files = (await readdir('tests/fixtures')).filter(file => file.endsWith('.html'));
  assert.equal(await page.locator('iframe').count(), files.length * 2);
  for (const file of files) {
    const path = '/tests/fixtures/' + file;
    for (const suffix of ['', '?patched']) {
      assert.equal(await page.locator('iframe[src="' + path + suffix + '"]').count(), 1);
    }
  }
  await checkConfirmationsPreview(page);
  await checkMacPreview(page);
  await checkMessagePreview(page);
  await checkSettingsPreview(page);
  const url = await page.locator('header a').evaluate(link => link.href);
  assert.match(await (await fetch(url)).text(), /server:TOS Tweaks/);
  const entry = page.locator('#move-to-trash');
  const title = await entry.locator('h2').innerText();
  assert.equal(await page.locator('nav option[value="move-to-trash"]').innerText(), title);
  const scenario = entry.getByRole('combobox');
  await scenario.selectOption('3');
  const [before, after] = [0, 1].map(i => page.frameLocator('#move-to-trash iframe').nth(i));
  const wait = (frame, name) => frame.getByRole('button', { name, exact: true }).waitFor({ timeout: 4000 });
  await wait(before, '确认');
  await wait(after, '移到回收站');
  const button = await after.locator('.el-button--primary').elementHandle();
  const patch = await server.moduleGraph.getModuleByUrl('/src/patches/move-to-trash.ts');
  assert.ok(patch);
  for (alternate of [true, false]) {
    await server.reloadModule(patch);
    await wait(after, alternate ? '测试更新' : '移到回收站');
    assert.ok(await button.evaluate(node => node.isConnected));
    assert.equal(await scenario.inputValue(), '3');
    await after.getByRole('dialog', { name: /这 3 个项目/ }).waitFor({ timeout: 4000 });
    await wait(before, '确认');
  }
});

import { fixture } from './browser.mjs';

test('development loader verifies local updates and replaces styles without a page reload', async t => {
  const server = await createServer({ server: { port: 0, host: '127.0.0.1' } });
  t.after(() => server.close());
  await server.listen();
  const root = server.resolvedUrls.local[0];
  const loader = await (await fetch(root + 'tos-dev.user.js')).text();
  assert.match(loader, /@connect +127\.0\.0\.1/);
  const url = root + 'tos-live.json';
  const first = await (await fetch(url)).json();
  const revision = JSON.parse(first.payload).rev;
  assert.equal((await fetch(url + '?rev=' + revision)).status, 204);
  await fixture(async page => {
    const versions = [];
    page.on('console', message => {
      if (message.text().startsWith('[TOS Tweaks] TOS ')) versions.push(message.text());
    });
    // Only the extension transport is simulated. Use the real installer and server output.
    await page.evaluate(() => {
      window.GM_xmlhttpRequest = options => { window.request = options; };
      document.querySelector('button.error').focus();
      window.focusedButton = document.activeElement;
    });
    await page.addScriptTag({ content: loader });
    const deliver = data => page.evaluate(packet => {
      window.request.onload({ status: 200, responseText: JSON.stringify(packet) });
    }, data);
    const label = () => page.locator('button.error').innerText();
    await deliver({ ...first, payload: first.payload + ' ' });
    assert.equal(await label(), '确认');
    await deliver(first);
    assert.equal(await label(), '移到回收站');
    await page.evaluate(() => {
      document.body.insertAdjacentHTML('beforeend', `<div class="page_main"><div class="resource">
        <div class="device-infoline"><div class="label">其他</div><div class="value">1.2.3</div></div>
        <div class="device-infoline"><div class="label">TOS 版本</div><div class="value">7.0.1720</div></div>
      </div></div>`);
    });
    await page.evaluate(() => { window.oldStyle = document.head.lastElementChild; });
    server.watcher.emit('all', 'change', '/src/selection.ts');
    const next = await (await fetch(url + '?rev=' + revision)).json();
    await deliver(next);
    assert.equal(await label(), '移到回收站');
    assert.deepEqual(versions, ['[TOS Tweaks] TOS 7.0.1720', '[TOS Tweaks] TOS 7.0.1720']);
    assert.ok(await page.evaluate(() => !window.oldStyle.isConnected && window.focusedButton === document.activeElement));
  });
});
