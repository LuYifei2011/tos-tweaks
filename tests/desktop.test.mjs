import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture, script } from './browser.mjs';

function withDesktop(run) {
  return fixture(async page => {
    await page.addScriptTag({ path: script });
    await run(page);
  }, 'window-snap');
}

const first = '.x-dialog-filemanage > .tos-dialog';

async function drag(page, element, x) {
  const { x: left, y } = await page.locator(element).boundingBox();
  await page.mouse.move(left + 16, y + 10);
  await page.mouse.down();
  await page.mouse.move(x, y + 10, { steps: 3 });
  await page.mouse.up();
}

test('title bar drag snaps to either edge and restores the native window size', () =>
  withDesktop(async page => {
    const win = page.locator(first);
    const handle = first + ' .tos-dialog-move';
    const original = await win.boundingBox();
    for (const [destination, x] of [[2, 0], [525, 264]]) {
      await drag(page, handle, destination);
      assert.deepEqual(await win.boundingBox(), { x, y: 44, width: 264, height: 182 });
      assert.equal(await page.locator('.tos-tweaks-snap-guide').count(), 0);
    }
    await drag(page, handle, 120);
    assert.equal((await win.boundingBox()).width, original.width);
  }));

test('snap ignores contents, maximized windows, oversized minimum widths and native modals', () =>
  withDesktop(async page => {
    const win = page.locator(first);
    await drag(page, first + ' .panel', 2);
    const attempt = async () => {
      await drag(page, first + ' .tos-dialog-move', 2);
      assert.equal(await win.getAttribute('data-tos-tweaks-snap'), null);
    };
    await win.evaluate(el => el.classList.add('tos-dialog-max'));
    await attempt();
    await win.evaluate(el => {
      el.classList.remove('tos-dialog-max');
      el.style.minWidth = '300px';
    });
    await attempt();
    await win.evaluate(el => {
      el.style.minWidth = '';
      el.insertAdjacentHTML('beforeend', '<div class="v-modal">弹窗</div>');
    });
    await attempt();
    await page.keyboard.press('Alt+Backquote');
    assert.equal(await page.locator('dialog').count(), 0);
  }));

test('overview uses live windows, restores on Escape and excludes minimized windows', () =>
  withDesktop(async page => {
    const trigger = page.getByRole('button', { name: '窗口概览' });
    const win = page.locator(first);
    const rect = await win.boundingBox();
    await trigger.click({ timeout: 2500 });
    const overview = page.getByRole('dialog');
    assert.equal(await overview.getByRole('button').count(), 2);
    assert.equal(await page.locator('.tos-dialog').count(), 2);
    assert.ok((await win.boundingBox()).width < rect.width);
    await page.keyboard.press('Escape');
    assert.deepEqual(await win.boundingBox(), rect);
    await page.keyboard.press('Alt+Backquote');
    await overview.getByRole('button').first().click({ timeout: 2500 });
    assert.ok(await win.evaluate(el => Number(el.style.zIndex) > 11));
    assert.deepEqual(await win.boundingBox(), rect);
    await win.evaluate(el => el.style.display = 'none');
    await trigger.waitFor({ state: 'hidden', timeout: 2500 });
    await win.evaluate(el => el.style.display = '');
    await trigger.click({ timeout: 2500 });
    await win.evaluate(el => el.remove());
    await overview.waitFor({ state: 'detached', timeout: 2500 });
    assert.equal(await page.locator('.tos-tweaks-thumbnail').count(), 0);
  }));

test('opaque theme styles cannot cover the live windows behind the overview', () =>
  withDesktop(async page => {
    await page.addStyleTag({ content: `
      html body dialog[open], html body dialog[open]::backdrop, html body dialog[open] button {
        background: #101113 !important;
        backdrop-filter: blur(64px) !important;
      }
    ` });
    await page.getByRole('button', { name: '窗口概览' }).click({ timeout: 2500 });
    const overlay = page.getByRole('dialog');
    const styles = await overlay.evaluate(dialog => {
      const read = style => [style.backgroundColor, style.backdropFilter];
      return [read(getComputedStyle(dialog)), read(getComputedStyle(dialog, '::backdrop')),
        read(getComputedStyle(dialog.querySelector('button')))];
    });
    assert.deepEqual(styles[0], ['rgba(0, 0, 0, 0)', 'none']);
    assert.deepEqual(styles[1], styles[0]);
    assert.deepEqual(styles[2], styles[0]);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.tos-tweaks-thumbnail').count(), 0);
  }));

test('overview dims only the desktop and keeps both previews above the resource bar', () =>
  withDesktop(async page => {
    await page.addStyleTag({ content: `
      .desktop_icons { z-index: 2 }
      body::after {
        content: ''; position: fixed; inset: 0 0 0 auto; width: 38px;
        background: #f00; z-index: 10;
      }
    ` });
    // Compare small, flat patches of rendered color in memory, including any overlays.
    const sample = (x, y) => page.screenshot({
      clip: { x: Math.floor(x), y: Math.floor(y), width: 3, height: 3 }
    });
    const windowColor = async win => {
      const box = await win.boundingBox();
      return sample(box.x + box.width - 14, box.y + box.height - 12);
    };
    const windows = page.locator('.tos-dialog');
    const original = await windowColor(windows.last());
    const wallpaper = await sample(5, 5);
    const bar = await sample(512, 135);
    await page.getByRole('button', { name: '窗口概览' }).click({ timeout: 2500 });
    assert.notDeepEqual(await sample(5, 5), wallpaper);
    for (const win of await windows.all()) assert.deepEqual(await windowColor(win), original);
    await page.keyboard.press('Escape');
    assert.deepEqual(await sample(5, 5), wallpaper);
    assert.deepEqual(await sample(512, 135), bar);
    assert.equal(await page.locator('.tos-tweaks-overview-active').count(), 0);
  }));
