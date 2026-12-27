import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture, script } from './browser.mjs';

test('selection size follows updates, respects unknown contents and restores a detached footer', () => fixture(async page => {
  await page.locator('#fileListFooter').evaluate(el => el.append(document.createElement('button')));
  await page.addScriptTag({ path: script });
  const size = page.locator('#fileListFooter > span:last-of-type');
  assert.equal(await size.textContent(), '  （151 B）  ');
  for (const [input, expected] of [
    ['（120.00MB）', '（120 MB）'],
    ['（1.50  GB）', '（1.5 GB）'],
    ['（9007199254740993.00 B）', '（9007199254740993 B）'],
    ['（0.05 KB）', '（0.05 KB）'],
    ['（15.00 MB/s）', '（15.00 MB/s）'],
    ['文件夹（120.00 B）', '文件夹（120.00 B）'],
  ]) {
    await size.evaluate((el, value) => el.firstChild.data = value, input);
    assert.equal(await size.textContent(), expected);
  }
  await size.evaluate(el => el.innerHTML = '<em>（300.00 MB）</em>');
  assert.equal(await size.textContent(), '（300.00 MB）');
  await size.evaluate(el => el.textContent = '（12.30 MB）');
  assert.equal(await size.textContent(), '（12.3 MB）');
  await page.locator('#fileListFooter').evaluate(el => document.body.append(el));
  assert.equal(await size.textContent(), '（12.30 MB）');
  await page.locator('#fileListFooter').evaluate(el => document.querySelector('.file-manager-wrapper').append(el));
  assert.equal(await size.textContent(), '（12.3 MB）');
}, 'file-size-format'));

test('only desktop window transitions track the system motion preference', () => fixture(async page => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addScriptTag({ path: script });
  const window = page.locator('.x-dialog-filemanage > .tos-dialog');
  await window.evaluate(el => el.classList.add('transition'));
  const duration = () => window.evaluate(el => getComputedStyle(el).transitionDuration);
  assert.equal(await duration(), '0.15s, 0.15s');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await duration(), '0.001s');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  assert.equal(await duration(), '0.15s, 0.15s');
  await window.evaluate(el => document.body.append(el.parentElement));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await duration(), '0.15s, 0.15s');
}, 'window-snap'));

test('focus outline follows keyboard navigation without moving focus or affecting other apps', () => fixture(async page => {
  await page.addScriptTag({ path: script });
  const icon = page.locator('.icon-wraper').first();
  const outline = () => icon.evaluate(el => getComputedStyle(el).outlineStyle);
  assert.equal(await outline(), 'none');
  await page.keyboard.press('Tab');
  assert.equal(await outline(), 'solid');
  await page.keyboard.press('Tab');
  assert.equal(await outline(), 'none');
  await icon.click();
  assert.equal(await outline(), 'none');
  await page.keyboard.press('Tab');
  await page.locator('.x-dialog-filemanage').evaluate(el => el.className = 'other-app');
  await page.keyboard.press('Shift+Tab');
  assert.equal(await outline(), 'none');
}, 'file-size-format'));

test('file size uses a unique header, respects filenames and reverts on column changes', () => fixture(async page => {
  const row = page.locator('.virtual-list-item').last();
  await row.locator('.ellipsis').first().evaluate(el => el.textContent = '200.00 KB');
  await page.addScriptTag({ path: script });
  assert.deepEqual(await row.locator('.ellipsis').allTextContents(), ['200.00 KB', '1.5 MB']);
  await page.locator('.title-text').first().evaluate(el => el.textContent = '大小');
  assert.deepEqual(await row.locator('.ellipsis').allTextContents(), ['200.00 KB', '1.50 MB']);
  await page.locator('.title-text').first().evaluate(el => el.textContent = '名称');
  await row.locator('.ellipsis').last().evaluate(el => el.textContent = '100.00KB');
  assert.deepEqual(await row.locator('.ellipsis').allTextContents(), ['200.00 KB', '100 KB']);
  await row.evaluate(el => el.append(el.lastElementChild.cloneNode(true)));
  assert.equal(await row.locator('.ellipsis').nth(1).textContent(), '100.00KB');
}, 'file-size-format'));

test('sidebar headings track the TOS window theme only', () => fixture(async page => {
  await page.addScriptTag({ path: script });
  const heading = page.locator('.folder-tree__title').first();
  const color = () => heading.evaluate(el => getComputedStyle(el).color);
  assert.equal(await color(), 'rgba(255, 255, 255, 0.65)');
  await page.locator('.tos-dialog').evaluate(el => el.style.background = 'white');
  assert.equal(await color(), 'rgb(124, 124, 124)');
  await page.locator('.tos-dialog').evaluate(el => el.style.background = '');
  assert.equal(await color(), 'rgba(255, 255, 255, 0.65)');
  await page.locator('.x-dialog-filemanage').evaluate(el => el.className = 'other-app');
  assert.equal(await color(), 'rgb(124, 124, 124)');
}, 'file-size-format'));

test('status spacing affects only recognized totals and follows updates', () => fixture(async page => {
  await page.addScriptTag({ path: script });
  const total = page.locator('#fileListFooter span').first();
  assert.equal(await total.textContent(), '总数：2');
  await total.evaluate(el => el.textContent = '总数 : 3000');
  assert.equal(await total.textContent(), '总数：3000');
  await total.evaluate(el => el.textContent = '下载总数: 4');
  assert.equal(await total.textContent(), '下载总数: 4');
}, 'file-size-format'));

test('only simultaneous, plain and identical success messages are grouped', () => fixture(async page => {
  await page.addScriptTag({ path: script });
  const messages = page.locator('.el-message');
  const first = messages.first();
  const second = messages.nth(1);
  assert.equal(await messages.count(), 3);
  assert.ok(await first.isVisible());
  assert.ok(await second.isHidden());
  assert.ok(await messages.last().isVisible());
  await second.evaluate(el => el.querySelector('p').textContent = '操作成功');
  assert.ok(await second.isVisible());
  await second.evaluate(el => {
    el.querySelector('p').textContent = '保存成功';
    el.append(document.createElement('button'));
  });
  assert.ok(await second.isVisible());
  await second.evaluate(el => el.querySelector('button').remove());
  assert.ok(await second.isHidden());
  await first.evaluate(el => el.remove());
  assert.ok(await messages.first().isVisible());
}, 'success-messages'));
