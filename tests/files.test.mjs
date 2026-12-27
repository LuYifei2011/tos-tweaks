import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture, script } from './browser.mjs';

function withFiles(run) {
  return fixture(async page => {
    await page.addScriptTag({ path: script });
    await run(page);
  }, 'file-navigation-swipe');
}

test('file manager horizontal gestures use native history and respect disabled actions', () =>
  withFiles(async page => {
    const path = () => page.locator('.path').textContent();
    const wheel = (deltaX, timeStamp) => page.locator('.file-list-view').evaluate((el, options) => {
      const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, ...options });
      Object.defineProperty(event, 'timeStamp', { value: options.timeStamp });
      return !el.dispatchEvent(event);
    }, { deltaX, timeStamp });
    assert.equal(await path(), '我的文件 / 照片');
    assert.ok(await wheel(-80, 1));
    assert.equal(await path(), '我的文件');
    await page.locator('.iconBack').evaluate(el => el.onclick = () => document.title = 'disabled click');
    await wheel(-90, 500);
    assert.notEqual(await page.title(), 'disabled click');
    await wheel(80, 1000);
    await wheel(80, 1010);
    assert.equal(await path(), '我的文件 / 照片');
    await page.locator('.tos-dialog').evaluate(el => {
      el.insertAdjacentHTML('beforeend', '<div class="el-message-box__wrapper">确认操作</div>');
    });
    assert.equal(await wheel(80, 1500), false);
    await page.locator('.el-message-box__wrapper').evaluate(el => el.remove());
    await page.locator('.tool-list').evaluate(el => el.after(el.cloneNode(true)));
    assert.equal(await wheel(80, 2000), false);
  }));

test('gesture attaches on insertion and ignores unrelated file lists', () =>
  withFiles(async page => {
    const swipe = () => page.locator('.file-list-view').evaluate(el =>
      !el.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaX: 80 })));
    await page.locator('.x-dialog-filemanage').evaluate(el => {
      window.manager = el;
      const other = el.cloneNode(true);
      other.className = 'other-app';
      el.replaceWith(other);
    });
    assert.equal(await swipe(), false);
    await page.locator('.other-app').evaluate(el => el.replaceWith(window.manager));
    assert.ok(await swipe());
    assert.equal(await page.locator('.path').textContent(), '我的文件 / 照片 / 旅行');
  }));

test('copy path follows verified single selection and supports HTTP without a Clipboard API', () =>
  withFiles(async page => {
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', { value: undefined });
      document.execCommand = command => {
        if (command !== 'copy') return false;
        const data = new DataTransfer();
        window.dispatchEvent(new ClipboardEvent('copy', { clipboardData: data, cancelable: true }));
        window.copied = data.getData('text/plain');
        return true;
      };
    });
    const option = page.getByRole('menuitem', { name: '复制路径' });
    const folder = page.locator('.virtual-list-item').first();
    assert.equal(await page.locator('#fileListFooter button').count(), 0);
    await folder.click({ button: 'right' });
    await option.waitFor({ timeout: 2000 });
    const menu = page.locator('.context-menu-list');
    assert.deepEqual(await menu.locator('li').allInnerTexts(), ['复制', '复制路径', '重命名']);
    assert.ok(await menu.evaluate(el => el.getBoundingClientRect().bottom <= innerHeight));
    await option.click({ timeout: 2000 });
    assert.equal(await page.evaluate(() => window.copied), '/我的文件/照片/旅行');
    assert.equal(await page.getByRole('status').innerText(), '路径已复制');
    assert.ok(await menu.isHidden());
    assert.ok(await folder.evaluate(el => el.classList.contains('selected')));
    await page.locator('.image').last().click({ button: 'right' });
    await option.click({ timeout: 2000 });
    assert.equal(await page.evaluate(() => window.copied), '/我的文件/照片/晚霞.png');
    await folder.click({ button: 'right' });
    await option.waitFor({ timeout: 2000 });
    await folder.evaluate(el => el.dataset.path = '/Other/Mismatch');
    await option.click({ timeout: 2000 });
    assert.equal(await page.evaluate(() => window.copied), '/我的文件/照片/晚霞.png');
    const failure = page.getByRole('alert');
    assert.equal(await failure.locator('.el-message__content').innerText(), '复制路径失败');
    assert.equal(await failure.locator('.el-icon-error').count(), 1);
    assert.equal(await page.locator('.el-message--success').count(), 0);
  }));

test('context menu skips multi-selection and existing native path commands', () =>
  withFiles(async page => {
    const row = page.locator('.image').first();
    const menu = page.locator('.context-menu-list');
    await page.locator('#fileListFooter span').first().evaluate(el => el.textContent = '已选择的项目：2');
    await row.click({ button: 'right' });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
    assert.deepEqual(await menu.locator('li').allInnerTexts(), ['复制', '重命名']);
    await page.keyboard.press('Escape');
    await menu.evaluate(el => el.insertAdjacentHTML('beforeend',
      '<li class="context-menu-item"><span>复制完整路径</span></li>'));
    await page.locator('#fileListFooter span').first().evaluate(el => el.textContent = '已选择的项目：1');
    await row.click({ button: 'right' });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
    assert.deepEqual(await menu.locator('li').allInnerTexts(), ['复制', '重命名', '复制完整路径']);
  }));

test('space on a PNG works even when TOS prevented default on the body', () =>
  withFiles(async page => {
    const row = page.locator('.image').last();
    await row.locator('.ellipsis').last().evaluate(el => el.textContent = ' png ');
    await row.click();
    await page.keyboard.press('Space');
    assert.equal(await page.locator('#picture[open]').count(), 1);
    await page.keyboard.press('Escape');
    await page.evaluate(() => {
      document.querySelector('.tos-dialog').insertAdjacentHTML('afterend',
        '<div class="tos-dialog"><div class="image-play"><div class="img-body">Image</div></div></div>');
    });
    await page.keyboard.press('Space');
    assert.equal(await page.locator('#picture[open]').count(), 0);
  }));

test('file shortcuts use a frontmost manager and do not open arbitrary files', () =>
  withFiles(async page => {
    const path = () => page.locator('.path').textContent();
    await page.keyboard.press('Meta+ArrowUp');
    assert.equal(await path(), '我的文件');
    await page.keyboard.press('Meta+ArrowDown');
    assert.equal(await page.locator('dialog[open]').count(), 0);
    await page.locator('.virtual-list-item').first().click();
    await page.keyboard.press('Meta+ArrowDown');
    assert.equal(await path(), '我的文件 / 照片');
    await page.keyboard.press('Meta+Shift+n');
    assert.equal(await page.locator('#newFolder[open]').count(), 1);
    await page.keyboard.press('Escape');
    await page.locator('.desktop_icons').evaluate(el => {
      el.insertAdjacentHTML('beforeend',
        '<div class="x-dialog-other"><div class="tos-dialog" style="z-index:5001">Other</div></div>');
    });
    await page.keyboard.press('Meta+ArrowUp');
    assert.equal(await path(), '我的文件 / 照片');
    await page.keyboard.press('Space');
    assert.equal(await page.locator('dialog[open]').count(), 0);
  }));

test('space follows native JPEG preview only for a matching image and selection', () =>
  withFiles(async page => {
    await page.keyboard.press('Space');
    assert.equal(await page.locator('#picture[open]').count(), 1);
    await page.keyboard.press('Escape');
    const row = page.locator('.selected');
    await row.locator('.ellipsis').last().evaluate(el => el.textContent = 'PNG 图片');
    await page.keyboard.press('Space');
    assert.equal(await page.locator('dialog[open]').count(), 0);
    await row.locator('.ellipsis').last().evaluate(el => el.textContent = 'JPEG 图片');
    await row.evaluate(el => {
      el.dataset.path = '/Example/file.js';
      el.querySelector('.ellipsis').textContent = 'file.js';
    });
    await page.keyboard.press('Space');
    assert.equal(await page.locator('dialog[open]').count(), 0);
  }));

test('rename only shortens a full selection for a regular file with an extension', () =>
  withFiles(async page => {
    const range = () => page.locator('input').evaluate(async el => {
      await new Promise(resolve => requestAnimationFrame(resolve));
      return [el.selectionStart, el.selectionEnd];
    });
    await page.keyboard.press('F2');
    assert.deepEqual(await range(), [0, 2]);
    await page.keyboard.press('Meta+ArrowUp');
    assert.equal(await page.locator('.path').textContent(), '我的文件 / 照片');
    await page.keyboard.press('Escape');
    const row = page.locator('.selected');
    await row.evaluate(el => {
      el.dataset.path = '/Example/.config.json';
      el.querySelector('.ellipsis').textContent = '.config.json';
    });
    await page.keyboard.press('F2');
    assert.deepEqual(await range(), [0, '.config.json'.length]);
    await page.keyboard.press('Escape');
    await page.locator('.image').last().click();
    await page.evaluate(() => {
      document.querySelector('#rename').click();
      document.querySelector('input').setSelectionRange(1, 2);
    });
    assert.deepEqual(await range(), [1, 2]);
  }));

test('copy path follows the native message theme and moves around existing TOS messages', () =>
  withFiles(async page => {
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} } });
    });
    const row = page.locator('.image').first();
    await row.click({ button: 'right' });
    await page.getByText('复制', { exact: true }).click();
    const native = page.locator('#native-copy');
    const original = await native.boundingBox();
    // Keep the pointer and menu clear of the centered native toast.
    await row.click({ button: 'right', position: { x: 12, y: 10 }, timeout: 1000 });
    await page.getByRole('menuitem', { name: '复制路径' }).click({ timeout: 2000 });
    const toast = page.getByRole('status');
    const style = el => {
      const s = getComputedStyle(el);
      return [s.backgroundColor, s.color, s.font, s.padding, s.borderRadius,
        el.querySelector('i').className, el.querySelector('p').className];
    };
    assert.deepEqual(await toast.evaluate(style), await native.evaluate(style, undefined, { timeout: 1000 }));
    assert.deepEqual(await native.boundingBox(), original);
    assert.ok((await toast.boundingBox()).y > original.y + original.height);
    await native.evaluate(el => el.remove());
    const box = await toast.boundingBox();
    assert.equal(box.y, original.y);
    assert.equal(box.x + box.width / 2, 264);
    await toast.waitFor({ state: 'detached', timeout: 3500 });
  }));
