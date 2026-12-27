import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { fixture, script } from './browser.mjs';

const key = 'tos-tweaks:patches:v1';
const run = fn => fixture(async page => {
  page.setDefaultTimeout(2500);
  await fn(page);
}, 'settings');
const open = page => page.getByRole('button', { name: 'TOS Tweaks' }).click();
const category = (page, name) => page.getByRole('tab', { name, exact: true }).click();
const toggle = (page, name) => page.getByRole('switch', { name, exact: true });
const focusEnabled = page => page.locator('html[data-tos-tweaks-focus]').count();
const read = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);

test('only mount in user settings, keep native form state, handle replacement and keyboard navigation', () =>
  run(async page => {
    await page.evaluate(() => {
      const other = document.querySelector('.x-dialog-user_setting').cloneNode(true);
      other.className = 'x-dialog-Control';
      document.body.append(other);
    });
    await page.addScriptTag({ path: script });
    assert.equal(await page.locator('.tos-tweaks-entry').count(), 1);
    const form = page.locator('.x-dialog-user_setting #account input').first();
    await form.check();
    await page.locator('.tos-tweaks-entry').press('Enter');
    assert.ok(await form.isHidden());
    await page.getByRole('tab', { name: '所有应用' }).press('ArrowRight');
    assert.equal(await page.getByRole('tab', { selected: true }).innerText(), '桌面');
    assert.equal(await page.getByRole('switch').count(), 2);
    await page.locator('.x-dialog-user_setting [data-id="setting_user"]').click();
    assert.ok(await form.isVisible());
    assert.ok(await form.isChecked());
    await page.evaluate(() => {
      const window = document.querySelector('.x-dialog-user_setting');
      window.replaceWith(document.querySelector('.x-dialog-Control').cloneNode(true));
      document.querySelector('.x-dialog-Control').className = 'x-dialog-user_setting';
    });
    await open(page);
    assert.equal(await page.locator('.tos-tweaks-panel').count(), 1);
  }));

test('persist individual choices across reloads, scope bulk actions, search globally and reset', () =>
  run(async page => {
    await page.addScriptTag({ path: script });
    await open(page);
    await category(page, '易用性');
    const focus = toggle(page, '突出键盘焦点');
    await focus.press('Space');
    assert.equal(await focusEnabled(page), 0);
    assert.deepEqual(await read(page), { 'focus-visible': false });
    await category(page, '桌面');
    await page.getByText('全部关闭').click();
    assert.deepEqual(await read(page), { 'focus-visible': false, 'window-overview': false, 'window-snap': false });
    await page.getByText('全部开启').click();
    assert.deepEqual(await read(page), { 'focus-visible': false });
    await page.reload();
    await page.addScriptTag({ path: script });
    assert.equal(await focusEnabled(page), 0);
    await open(page);
    const search = page.getByRole('searchbox');
    await search.fill('焦点');
    assert.equal(await focus.isChecked(), false);
    assert.equal(await page.locator('.tt-actions button:visible').count(), 0);
    await search.fill('not-found');
    assert.ok(await page.getByText('没有匹配的补丁').isVisible());
    await page.getByText('全部恢复默认').click();
    assert.equal(await read(page), null);
    assert.equal(await focusEnabled(page), 1);
  }));

test('other tabs update without remounting independent patches or replacing live dialog buttons', () =>
  run(async page => {
    const html = await readFile('tests/fixtures/move-to-trash.html', 'utf8');
    await page.evaluate(html => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      document.body.append(doc.querySelector('.x-dialog-filemanage'));
    }, html);
    const other = await page.context().newPage();
    await other.route('**/*', route => route.fulfill({ body: '<!doctype html><body></body>', contentType: 'text/html' }));
    await other.goto(page.url());
    await page.addScriptTag({ path: script });
    const button = await page.locator('button.error').elementHandle();
    assert.equal((await button.innerText()).trim(), '移到回收站');
    await open(page);
    await category(page, '文件管理');
    await toggle(page, '移到回收站').click();
    assert.equal((await button.innerText()).trim(), '确认');
    assert.deepEqual(await other.evaluate(key => JSON.parse(localStorage.getItem(key)), key), { 'move-to-trash': false });
    await other.evaluate(key => localStorage.setItem(key, '{"focus-visible":false}'), key);
    await page.waitForFunction(() => !document.documentElement.hasAttribute('data-tos-tweaks-focus'));
    assert.equal((await button.innerText()).trim(), '移到回收站');
    assert.ok(await toggle(page, '移到回收站').isChecked());
    await other.evaluate(key => localStorage.removeItem(key), key);
    await page.waitForSelector('html[data-tos-tweaks-focus]');
    assert.ok(await button.evaluate(el => el.isConnected));
  }));

test('ignore invalid settings and keep switches usable when site storage is blocked', () =>
  run(async page => {
    await page.evaluate(key => {
      localStorage.setItem(key, '{"focus-visible":"false","unused":false}');
      Storage.prototype.setItem = () => { throw new Error('blocked'); };
    }, key);
    await page.addScriptTag({ path: script });
    assert.equal(await focusEnabled(page), 1);
    await open(page);
    await category(page, '易用性');
    await toggle(page, '突出键盘焦点').click();
    assert.equal(await focusEnabled(page), 0);
    assert.match(await page.getByRole('status').innerText(), /无法保存/);
  }));
