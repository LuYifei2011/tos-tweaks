import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture, script } from './browser.mjs';

const grid = '.x-allapp .swipper-wrapper';
const active = page => page.locator('.swipper-pagination-bullet').evaluateAll(dots =>
  dots.findIndex(dot => dot.classList.contains('active')));

function withLauncher(run) {
  return fixture(async page => {
    await page.addScriptTag({ path: script });
    await run(page);
  }, 'app-launcher-swipe');
}

// Returns true only when the browser's default action was prevented.
function wheel(page, deltaX, props = {}, selector = grid) {
  return page.locator(selector).evaluate((el, { timeStamp = 1, ...options }) => {
    const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, ...options });
    Object.defineProperty(event, 'timeStamp', { value: timeStamp });
    return !el.dispatchEvent(event);
  }, { deltaX, ...props });
}

test('launcher consumes one horizontal gesture, keeps the inertia tail on the same page', () =>
  withLauncher(async page => {
    assert.equal(await active(page), 0);
    assert.ok(await wheel(page, 12));
    assert.equal(await active(page), 0);
    assert.ok(await wheel(page, 38, { deltaY: 8 }));
    assert.equal(await active(page), 1);
    assert.ok(await wheel(page, 125));
    assert.ok(await wheel(page, -95));
    assert.ok(await wheel(page, 1, { deltaY: 3 }));
    assert.equal(await active(page), 1);
    assert.ok(await wheel(page, -3, { deltaMode: 1, timeStamp: 250 }));
    assert.equal(await active(page), 0);
    assert.ok(await wheel(page, -112, { timeStamp: 500 }));
    assert.equal(await active(page), 0);
    assert.equal(await wheel(page, 0, { deltaY: 100, timeStamp: 750 }), false);
    assert.equal(await active(page), 1);
  }));

test('launcher leaves zoom, vertical scroll, nested scrollers and unfamiliar markup alone', () =>
  withLauncher(async page => {
    for (const props of [{ ctrlKey: true }, { shiftKey: true }, { deltaY: 130 }]) {
      assert.equal(await wheel(page, 100, props), false);
    }
    await page.locator(grid).evaluate(el => {
      el.insertAdjacentHTML('beforeend', '<div id="scroll" style="width:20px;overflow-x:auto"><div style="width:300px">滚动内容</div></div>');
    });
    assert.equal(await wheel(page, 60, {}, '#scroll'), false);
    assert.equal(await wheel(page, 60, {}, 'body'), false);
    await page.locator('.swipper-pagination-bullet.active').evaluate(el => el.classList.remove('active'));
    assert.equal(await wheel(page, 60), false);
  }));

test('arrows work even when the dock swallows keys and Enter activates only the selected tile', () =>
  withLauncher(async page => {
    await page.locator('#v-step-allApp').evaluate(dock => {
      dock.focus();
      dock.addEventListener('keydown', event => {
        if (event.key.startsWith('Arrow')) {
          event.preventDefault();
          event.stopPropagation();
          dock.dataset.swallowed = event.key;
        }
      });
    });
    await page.keyboard.press('ArrowRight');
    assert.equal(await active(page), 1);
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator('#v-step-allApp').getAttribute('data-swallowed'), null);
    const focused = () => page.locator(':focus').getAttribute('title');
    assert.equal(await focused(), '下载');
    await page.keyboard.press('ArrowRight');
    assert.equal(await focused(), '工具');
    await page.keyboard.press('ArrowDown');
    assert.equal(await focused(), '清单');
    await page.keyboard.press('Enter');
    assert.match(await page.locator('output').innerText(), /模拟打开清单/);
    await page.locator('.el-tooltip').click();
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.mask').isVisible(), false);
  }));

test('opening with the dock prepares native IME input and never consumes composition keys', () =>
  withLauncher(async page => {
    const dock = page.locator('#v-step-allApp');
    await dock.click();
    await dock.click();
    await page.locator('input:focus').waitFor({ timeout: 1500 });
    const input = page.locator('input');
    await input.fill('计算器');
    for (const key of ['ArrowDown', 'Escape', 'Enter']) {
      const accepted = await input.evaluate((el, key) => el.dispatchEvent(new KeyboardEvent('keydown',
        { bubbles: true, cancelable: true, key, isComposing: true })), key);
      assert.equal(accepted, true);
    }
    assert.equal(await input.evaluate(el => el === document.activeElement), true);
    assert.equal(await page.locator('.mask').isVisible(), true);
    await dock.click();
    await dock.evaluate(async el => {
      el.click();
      const other = document.createElement('textarea');
      document.body.append(other);
      other.focus();
      await new Promise(resolve => requestAnimationFrame(resolve));
    });
    assert.equal(await page.locator('textarea:focus').count(), 1);
  }));

test('launcher uses native search input, preserves caret, and opens only unambiguous matches', () =>
  withLauncher(async page => {
    await page.locator('.el-tooltip').focus();
    await page.keyboard.press('x');
    const search = page.locator('input');
    assert.equal(await search.inputValue(), 'x');
    await search.fill('计');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await search.evaluate(el => el.selectionStart), 0);
    await search.fill('');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('.mask').isVisible(), true);
    await search.fill('计算器');
    await search.evaluate(el => el.value = '照片');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('.mask').isVisible(), true);
    await search.fill('计算器');
    await page.keyboard.press('Enter');
    assert.match(await page.locator('output').innerText(), /模拟打开计算器/);
    await page.keyboard.press('ArrowRight');
    assert.equal(await active(page), 0);
  }));

test('a newly mounted launcher gets one gesture listener, unrelated masks stay untouched', () =>
  withLauncher(async page => {
    await page.locator('.mask').evaluate(el => el.remove());
    const launcher = await page.evaluateHandle(() => {
      const mask = document.createElement('div');
      mask.className = 'mask';
      mask.innerHTML = '<div class="appbox"><div class="x-allapp"><div class="swipper-wrapper">' +
        '<div class="swipper-page active"></div><div class="swipper-page"></div></div></div></div>' +
        '<div class="swipper-pagination"><span class="swipper-pagination-bullet active"></span>' +
        '<span class="swipper-pagination-bullet"></span></div>';
      window.updates = 0;
      mask.addEventListener('click', () => window.updates++);
      document.body.append(mask);
      return mask;
    });
    assert.ok(await wheel(page, 60));
    assert.equal(await launcher.evaluate(() => window.updates), 1);
    await launcher.evaluate(el => el.className = 'other');
    assert.equal(await wheel(page, 60, { timeStamp: 300 }), false);
  }));

test('a second swipe can reverse immediately, or accelerate again during momentum', () =>
  withLauncher(async page => {
    const states = await page.locator(grid).evaluate(el => {
      const dates = [
        [0, 55], [8, 71], [16, 46], [24, 28], [32, 12], [40, 6],
        [48, 9], [56, 20], [64, 32], // same direction, no pause
        [72, 52], [80, 33], [88, -20], [96, -31], // deliberate reversal
        [104, -48], [112, -29], [120, -19], [128, -8],
        [200, -60], // short pause then a fresh swipe
      ];
      return dates.map(([timeStamp, deltaX]) => {
        const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaX });
        Object.defineProperty(event, 'timeStamp', { value: timeStamp });
        el.dispatchEvent(event);
        return [...document.querySelectorAll('.swipper-pagination-bullet')].findIndex(dot => dot.classList.contains('active'));
      });
    });
    assert.deepEqual(states, [1,1,1,1,1,1,1,1,2,2,2,2,1,1,1,1,1,0]);
  }));

test('a long momentum tail with minor jitter cannot turn another page', () =>
  withLauncher(async page => {
    const tail = [50,75,95,77,58,55,42,41,34,32,32,25,20,17,16,14,15,11,10,8,8,6,5,6,3,2,2,1];
    for (const [i, value] of tail.entries()) await wheel(page, value, { timeStamp: i * 12 });
    assert.equal(await active(page), 1);
    await wheel(page, -60, { timeStamp: tail.length * 12 });
    assert.equal(await active(page), 0);
  }));
