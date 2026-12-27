import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fixture, script } from './browser.mjs';

const shortcut = 'Meta+Backspace';
const hint = '[data-tos-tweaks-mac-key]';
const run = (fn, platform = 'MacIntel') => fixture(async page => {
  page.setDefaultTimeout(2000);
  await page.evaluate(platform => {
    Object.defineProperty(navigator, 'platform', { value: platform });
    document.body.insertAdjacentHTML('beforeend', '<div class="popup-wrap" style="width:0;height:0"></div>');
  }, platform);
  await page.addScriptTag({ path: script });
  await page.locator('.virtual-list-item').first().click();
  const press = async key => {
    await page.keyboard.press(key);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  };
  await fn(page, press, page.locator('dialog[open]'));
}, 'mac-file-shortcuts');

test('Mac shortcuts invoke one native command, retain native keys and never accept a confirmation', () =>
  run(async (page, press, dialog) => {
    assert.deepEqual(await page.locator(hint).allTextContents(), ['Delete', 'Alt+I']);
    await page.evaluate(() => {
      window.clicks = 0;
      document.querySelector('.context-menu-list').addEventListener('click', () => window.clicks++);
    });
    await press(shortcut);
    assert.match(await dialog.innerText(), /要删除“旅行计划.pdf”吗/);
    await press(shortcut);
    assert.equal(await page.evaluate(() => window.clicks), 1);
    await press('Escape');
    await press('Meta+i');
    assert.match(await dialog.innerText(), /的属性/);
    await press('Escape');
    await page.locator('.virtual-list-item').last().click({ modifiers: ['Shift'] });
    await press(shortcut);
    assert.match(await dialog.innerText(), /2 个项目/);
    await press('Escape');
    await press('Delete');
    assert.match(await dialog.innerText(), /2 个项目/);
    await press('Escape');
    await press('Alt+i');
    assert.match(await dialog.innerText(), /的属性/);
    assert.equal(await page.evaluate(() => window.clicks), 3);
  }));

test('Mac shortcuts leave other keys, editors, popups, background windows and partial selections alone', () =>
  run(async (page, press, dialog) => {
    for (const key of ['Backspace', 'Control+Backspace', 'Meta+Shift+Backspace', 'Meta+Alt+Backspace']) {
      await press(key);
      assert.equal(await dialog.count(), 0);
    }
    for (const html of [
      '<input>', '<div contenteditable="true">文本</div>', '<div class="popup-wrap">属性</div>',
      '<div class="x-dialog-storage"><div class="tos-dialog" style="z-index:6000">存储管理</div></div>',
      '<div class="x-toolIcon-panel">菜单</div>',
    ]) {
      await page.evaluate(html => {
        const root = document.querySelector('.desktop_icons');
        root.insertAdjacentHTML('beforeend', html);
        root.lastElementChild.focus();
      }, html);
      await press(shortcut);
      assert.equal(await dialog.count(), 0, html);
      assert.ok(await page.locator('.rClick_menu').isHidden());
      await page.locator('.desktop_icons > :last-child').evaluate(el => el.remove());
    }
    await page.locator('#fileListFooter span').evaluate(el => el.textContent = '已选择的项目：2');
    await press(shortcut);
    assert.ok(await page.locator('.rClick_menu').isHidden());
    await page.locator('.virtual-list-item').first().click();
    await page.locator('.selected').evaluate(el => {
      el.dataset.path = '/我的文件/#recycle';
      el.querySelector('.ellipsis').textContent = '#recycle';
    });
    await press(shortcut);
    assert.equal(await dialog.count(), 0);
    assert.ok(await page.locator('.rClick_menu').isHidden());
  }));

test('menu rerenders, disabled commands, ambiguous entries and late changes never select a destructive command', () =>
  run(async (page, press, dialog) => {
    const menu = page.locator('.context-menu-list');
    const original = await menu.innerHTML();
    for (const scenario of ['disabled', 'duplicate', 'permanent', 'changed', 'overlay']) {
      await menu.evaluate((el, { scenario, original }) => {
        el.innerHTML = original;
        const first = el.firstElementChild;
        first.onclick = () => document.querySelector('dialog').showModal();
        if (scenario === 'disabled') first.classList.add('disable');
        if (scenario === 'duplicate') el.append(first.cloneNode(true));
        if (scenario === 'permanent') first.querySelector('span').firstChild.data = '永久删除';
        document.querySelector('.iconMore').addEventListener('click', () => {
          if (scenario === 'changed') {
            const row = document.querySelector('.selected');
            row.dataset.path = '/我的文件/其他';
            row.querySelector('.ellipsis').textContent = '其他';
          }
          if (scenario === 'overlay') document.querySelector('ul.more').innerHTML = '<li>其他</li>';
        }, { once: true });
      }, { scenario, original });
      assert.equal(await menu.locator(hint).count(), ['duplicate', 'permanent'].includes(scenario) ? 1 : 2);
      await press(shortcut);
      assert.equal(await dialog.count(), 0, scenario);
      await press('Escape');
    }
  }));

test('non-Mac platforms receive no extra keyboard handling or menu hints', () =>
  run(async (page, press, dialog) => {
    await press(shortcut);
    assert.equal(await dialog.count(), 0);
    assert.equal(await page.locator(hint).count(), 0);
  }, 'Win32'));

test('settings switch removes both shortcuts and hints, and re-enables them without duplicates', () =>
  run(async (page, press, dialog) => {
    const { readFile } = await import('node:fs/promises');
    const html = await readFile('tests/fixtures/settings.html', 'utf8');
    await page.evaluate(html => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      document.body.prepend(doc.querySelector('.x-dialog-user_setting'));
    }, html);
    await page.getByRole('button', { name: 'TOS Tweaks' }).click();
    await page.getByRole('tab', { name: '文件管理' }).click();
    const toggle = page.getByRole('switch', { name: 'Mac 文件操作快捷键' });
    for (const on of [false, true]) {
      await toggle.click();
      assert.equal(await page.locator(hint).count(), on ? 2 : 0);
      await page.locator('.virtual-list-item').first().click();
      await press(shortcut);
      assert.equal(await dialog.count(), Number(on));
      await press('Escape');
      await press('Meta+i');
      assert.equal(await dialog.count(), Number(on));
      await press('Escape');
    }
  }));
