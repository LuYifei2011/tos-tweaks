import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';

import target from '../target.json' with { type: 'json' };
export const tos = new URL('/tos/#/desktop', target.origin);
export const script = 'dist/tos-tweaks.user.js';
export async function fixture(run, id = 'move-to-trash', url = tos.href) {
  let html = await readFile(`tests/fixtures/${id}.html`, 'utf8');
  for (const css of ['dialog.css', 'message.css']) {
    const link = `<link rel="stylesheet" href="../${css}">`;
    if (html.includes(link)) html = html.replace(link, '<style>' + await readFile('tests/' + css, 'utf8') + '</style>');
  }
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 528, height: 226 }, deviceScaleFactor: 2 });
    const page = await context.newPage();
    // Serve only the local fixture, including when the real NAS is online.
    await page.route('**/*', route => route.request().isNavigationRequest()
      ? route.fulfill({ contentType: 'text/html', body: html }) : route.abort());
    await page.goto(url);
    await run(page);
  } finally {
    await browser.close();
  }
}

export async function checkMacPreview(page) {
  const group = page.locator('#mac-file-shortcuts');
  const before = group.frameLocator('iframe').first();
  const after = group.frameLocator('iframe').last();
  const marker = '[data-tos-tweaks-mac-key]';
  await after.locator('html[data-tos-tweaks-focus]').waitFor({ state: 'attached', timeout: 3500 });
  assert.equal(await before.locator(marker).count(), 0);
  const mac = await page.evaluate(() => navigator.platform.startsWith('Mac'));
  assert.equal(await after.locator(marker).count(), mac ? 2 : 0);
  await after.locator('.virtual-list-item').first().click({ timeout: 2500 });
  if (mac) {
    await page.keyboard.press('Meta+Backspace');
    const dialog = after.getByRole('dialog');
    await dialog.waitFor({ timeout: 2000 });
    assert.match(await dialog.innerText(), /要删除“旅行计划.pdf”吗/);
    await dialog.getByRole('button', { name: '取消' }).click();
  }
}

export async function checkMessagePreview(page) {
  const group = page.locator('#file-navigation-swipe');
  const native = group.frameLocator('iframe').first();
  const patched = group.frameLocator('iframe').last();
  for (const frame of [native, patched]) {
    await frame.locator('.virtual-list-item').first().click({ button: 'right', timeout: 3000 });
  }
  assert.equal(await native.getByText('复制路径', { exact: true }).count(), 0);
  await patched.locator('body').evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} } });
  });
  await native.getByText('复制', { exact: true }).click({ timeout: 2000 });
  await patched.getByRole('menuitem', { name: '复制路径' }).click({ timeout: 2000 });
  const read = frame => frame.locator('.el-message--success').evaluate(el => {
    const s = getComputedStyle(el);
    return [s.backgroundColor, s.top, s.height, el.querySelector('i').className];
  }, undefined, { timeout: 1500 });
  assert.deepEqual(await read(native), ['rgb(13, 71, 24)', '100px', '46px', 'el-message__icon el-icon-success']);
  assert.deepEqual(await read(patched), await read(native));
}

export async function checkSettingsPreview(page) {
  const group = page.locator('#settings');
  const before = group.frameLocator('iframe').first();
  const after = group.frameLocator('iframe').last();
  const panel = after.locator('.tos-tweaks-panel');
  await panel.waitFor({ timeout: 4000 });
  assert.equal(await before.locator('.tos-tweaks-entry').count(), 0);
  assert.equal(await after.getByRole('tab').count(), 5);
  await after.getByRole('tab', { name: '易用性' }).click({ timeout: 2500 });
  await after.getByRole('switch', { name: '突出键盘焦点' }).click({ timeout: 2500 });
  assert.equal(await after.locator('html[data-tos-tweaks-focus]').count(), 0);
  assert.equal(await page.evaluate(() => localStorage.getItem('tos-tweaks:patches:v1')), null);
  assert.equal(await page.frameLocator('#file-navigation-swipe iframe').last().locator('html[data-tos-tweaks-focus]').count(), 1);
  await group.getByRole('combobox').selectOption('light');
  assert.equal(await panel.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(255, 255, 255)');
  assert.ok(await panel.evaluate(el => el.scrollWidth <= el.clientWidth && el.querySelector('.tt-list').clientHeight > 80));
}

export async function checkConfirmationsPreview(page) {
  const group = page.locator('#permanent-delete');
  const before = group.frameLocator('iframe').first();
  const after = group.frameLocator('iframe').last();
  for (const [id, title, action] of [
    ['log-out', '登出', '退出登录'], ['restart', '重新启动', '重新启动'], ['shut-down', '关机', '关机'],
    ['empty-trash', '警告', '清空回收站'], ['permanent-multiple', '警告', '永久删除'],
  ]) {
    await group.getByRole('combobox').selectOption(id);
    await after.getByRole('button', { name: action, exact: true }).waitFor({ timeout: 3000 });
    assert.equal(await before.getByRole('dialog', { name: title, exact: true }).count(), 1);
    assert.equal(await before.getByRole('button', { name: '确认' }).count(), 1);
    assert.equal(await after.getByRole('dialog').getAttribute('data-tos-tweaks-dialog'),
      id === 'permanent-multiple' ? 'permanent-delete' : id);
  }
}
