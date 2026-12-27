import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture, script, tos } from './browser.mjs';

const button = '.el-button--primary';
const name = page => page.locator(button).innerText();

test('existing dialog preserves focus, button identity and listener', () => fixture(async page => {
  await page.locator(button).focus();
  await page.evaluate(() => {
    window.original = document.activeElement;
    window.clicks = 0;
    window.original.addEventListener('click', () => window.clicks++);
  });
  await page.addScriptTag({ path: script });
  assert.equal(await name(page), '移到回收站');
  assert.equal(await page.evaluate(() => document.activeElement === window.original), true);
  assert.equal(await page.evaluate(() => window.clicks), 0);
  await page.getByRole('button', { name: '移到回收站' }).click();
  assert.equal(await page.evaluate(() => window.clicks), 1);
}));

test('dynamic insertion, rerender and reuse for permanent deletion', () => fixture(async page => {
  const markup = await page.locator('body').innerHTML();
  await page.evaluate(() => document.body.replaceChildren());
  await page.addScriptTag({ path: script });
  await page.evaluate(html => document.body.innerHTML = html, markup);
  assert.equal(await name(page), '移到回收站');
  await page.locator(button + ' span').evaluate(el => el.textContent = '确认');
  assert.equal(await name(page), '移到回收站');
  await page.locator('p').evaluate(p => p.firstChild.data = '永久删除所选文件？此操作无法撤销。');
  assert.equal(await name(page), '确认');
  await page.locator(button + ' span').evaluate(el => el.textContent = '永久删除');
  assert.equal(await name(page), '永久删除');
}));

test('other apps and custom labels are untouched', () => fixture(async page => {
  await page.evaluate(() => {
    const copy = document.querySelector('.x-dialog-filemanage').cloneNode(true);
    copy.className = 'another-app';
    document.querySelector('button.error span').textContent = '继续';
    document.body.append(copy);
  });
  await page.addScriptTag({ path: script });
  assert.deepEqual(await page.locator(button).allInnerTexts(), ['继续', '确认']);
}));

test('same host on a different port is ignored', () => fixture(async page => {
  await page.addScriptTag({ path: script });
  assert.equal(await name(page), '确认');
}, 'move-to-trash', new URL(tos.protocol + '//' + tos.hostname + (tos.port === '8080' ? ':8081' : ':8080') + '/tos/').href));

test('title, recovery guidance, icon and accessible labels revert on dialog reuse', () => fixture(async page => {
  const dialog = page.getByRole('dialog');
  const heading = dialog.locator('.el-message-box__title span:last-child');
  const close = dialog.locator('.el-message-box__headerbtn');
  const icon = dialog.locator('.el-message-box__status');
  const mask = () => icon.evaluate(el => getComputedStyle(el).maskImage);
  await page.addScriptTag({ path: script });
  assert.equal(await heading.innerText(), '要将“旅行计划.pdf”移到回收站吗？');
  assert.equal(await dialog.getAttribute('aria-label'), await heading.innerText());
  assert.equal(await close.getAttribute('aria-label'), '关闭');
  assert.equal(await dialog.locator('p').innerText(), '你可以从回收站中恢复所选文件。');
  assert.notEqual(await mask(), 'none');
  assert.equal(await icon.evaluate(el => getComputedStyle(el).color), 'rgb(255, 56, 60)');
  assert.equal(await heading.evaluate(el => getComputedStyle(el).fontWeight), '700');
  await dialog.locator('p').evaluate(p => p.textContent = '清空回收站后文件无法恢复。');
  assert.equal(await heading.innerText(), '警告');
  assert.equal(await dialog.getAttribute('aria-label'), '警告');
  assert.equal(await close.getAttribute('aria-label'), 'Close');
  assert.equal(await mask(), 'none');
  assert.equal(await name(page), '确认');
  assert.equal(await dialog.locator('p').innerText(), '清空回收站后文件无法恢复。');
}));

test('do not override a new title or ambiguous actions', () => fixture(async page => {
  await page.addScriptTag({ path: script });
  const heading = page.locator('.el-message-box__title span:last-child');
  await heading.evaluate(el => el.firstChild.data = '永久删除');
  assert.equal(await name(page), '确认');
  assert.equal(await heading.innerText(), '永久删除');
  assert.equal(await page.locator('p').innerText(), '您确定要删除所选文件吗？删除后可在回收站中恢复。');
  await page.evaluate(() => {
    const action = document.querySelector('button.error');
    action.after(action.cloneNode(true));
    document.querySelector('.el-message-box__title span:last-child').textContent = '警告';
  });
  assert.deepEqual(await page.locator(button).allInnerTexts(), ['确认', '确认']);
}));

test('virtualized selection, inconsistent rows, ambiguous windows and text-only filenames', () => fixture(async page => {
  await page.addScriptTag({ path: script });
  const title = async subject => {
    const expected = '要将' + subject + '移到回收站吗？';
    assert.equal(await page.locator('.el-message-box__title span:last-child').textContent(), expected);
    assert.equal(await page.getByRole('dialog').getAttribute('aria-label'), expected);
  };
  await title('“旅行计划.pdf”');
  const count = page.locator('#fileListFooter span');
  await count.evaluate(el => el.firstChild.data = '已选择的项目： 125');
  await title('这 125 个项目');
  await count.evaluate(el => el.textContent = '已选择的项目： 1');
  const row = page.locator('.virtual-list-item');
  await row.evaluate(el => el.dataset.path = '/Example/<b>文件');
  await title('所选文件');
  await row.locator('.ellipsis').evaluate(el => el.textContent = '<b>文件');
  await title('“<b>文件”');
  assert.equal(await page.locator('.el-message-box__title b').count(), 0);
  await row.evaluate(el => el.classList.remove('selected'));
  await title('所选文件');
  await row.evaluate(el => el.classList.add('selected'));
  await title('“<b>文件”');
  await page.locator('.file-list-view').evaluate(el => el.after(el.cloneNode(true)));
  await title('所选文件');
  await count.evaluate(el => el.remove());
  await title('所选文件');
}));
