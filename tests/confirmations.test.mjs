import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture, script } from './browser.mjs';

test('exact confirmations use the right title and action without replacing buttons or losing warnings', () =>
  fixture(async page => {
    const action = page.locator('.el-button--primary');
    await action.evaluate(el => {
      window.action = el;
      el.onclick = () => window.fired = true;
    });
    await page.addScriptTag({ path: script });
    for (const [id, title, label] of [
      ['permanent-delete', '要永久删除“旅行计划.pdf”吗？', '永久删除'],
      ['permanent-multiple', '要永久删除这 2 个项目吗？', '永久删除'],
      ['empty-trash', '要清空回收站吗？', '清空回收站'],
      ['restore-files', '要恢复“旅行计划.pdf”吗？', '恢复'],
      ['replace-file', '要替换现有文件吗？', '替换'],
      ['restart', '要重新启动 TNAS 吗？', '重新启动'],
      ['shut-down', '要关闭 TNAS 吗？', '关机'],
      ['log-out', '要退出登录吗？', '退出登录'],
    ]) {
      await page.evaluate(detail => document.dispatchEvent(new CustomEvent('scenario', { detail })), id);
      assert.equal(await page.getByRole('dialog').getAttribute('aria-label'), title);
      assert.equal(await action.innerText(), label);
      assert.ok(await action.evaluate(el => el === window.action && !window.fired));
      if (id.startsWith('permanent-')) assert.equal(await page.locator('p').innerText(), '删除后将无法恢复。');
      if (id === 'empty-trash') assert.equal(await page.locator('p').innerText(), '回收站中的所有项目都将被删除。');
      await page.locator('p').evaluate(p => p.textContent += ' 其他操作');
      assert.equal(await action.innerText(), '确认');
    }
  }, 'permanent-delete'));

test('system prompts require paired titles and messages on the desktop and preserve focus', () =>
  fixture(async page => {
    await page.evaluate(() => document.dispatchEvent(new CustomEvent('scenario', { detail: 'log-out' })));
    const action = page.locator('.el-button--primary');
    await action.focus();
    await page.addScriptTag({ path: script });
    assert.equal(await action.innerText(), '退出登录');
    assert.ok(await action.evaluate(el => document.activeElement === el));
    const change = async (title, message, expected) => {
      await page.evaluate(([title, message]) => {
        document.querySelector('.el-message-box__title span:last-child').textContent = title;
        document.querySelector('[role=dialog]').setAttribute('aria-label', title);
        document.querySelector('p').textContent = message;
      }, [title, message]);
      assert.equal(await action.innerText(), expected);
    };
    await change('关机', '您确认要重启设备吗？', '确认');
    await change('提示', '您确定要退出登录吗？', '确认');
    await change('警告', '您确定要关闭 TNAS 吗？', '关机');
    await change('提示', '您确定要重启TNAS吗？', '重新启动');
    await page.locator('.example').evaluate(el => el.classList.add('x-dialog-filemanage'));
    await change('登出', '您确定要退出登录吗？', '确认');
    await change('警告', '您确定要关闭 TNAS 吗？', '确认');
  }, 'permanent-delete'));

test('counted confirmations revert when the selection changes and never drop warnings', () =>
  fixture(async page => {
    await page.addScriptTag({ path: script });
    const count = page.locator('#fileListFooter span');
    const body = page.locator('p');
    const action = page.locator('.el-button--primary');
    for (const [source, expected] of [
      ['您确定要永久删除所选的 2 项文件吗？删除后将无法恢复。', '永久删除'],
      ['您确定要删除所选的 2 项文件吗？删除后可在回收站中恢复。', '移到回收站'],
    ]) {
      await body.evaluate((el, text) => el.textContent = text, source);
      assert.equal(await action.innerText(), '确认');
      await count.evaluate(el => el.textContent = '已选择的项目：2');
      assert.equal(await action.innerText(), expected);
      await count.evaluate(el => el.textContent = '已选择的项目：3');
      assert.equal(await action.innerText(), '确认');
      assert.equal(await body.innerText(), source);
    }
    await body.evaluate(el => el.textContent = '您确定要清空回收站吗？此操作无法撤销。');
    assert.equal(await body.innerText(), '此操作无法撤销。');
  }, 'permanent-delete'));
