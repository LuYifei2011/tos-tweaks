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
      ['empty-trash', '要清空回收站吗？', '清空回收站'],
      ['restore-files', '要恢复“旅行计划.pdf”吗？', '恢复'],
      ['replace-file', '要替换现有文件吗？', '替换'],
      ['restart', '要重新启动 TNAS 吗？', '重新启动'],
      ['shut-down', '要关闭 TNAS 吗？', '关机'],
    ]) {
      await page.evaluate(detail => document.dispatchEvent(new CustomEvent('scenario', { detail })), id);
      assert.equal(await page.getByRole('dialog').getAttribute('aria-label'), title);
      assert.equal(await action.innerText(), label);
      assert.ok(await action.evaluate(el => el === window.action && !window.fired));
      if (id === 'empty-trash' || id === 'permanent-delete') assert.match(await page.locator('p').innerText(), /无法恢复/);
      await page.locator('p').evaluate(p => p.textContent += ' 其他操作');
      assert.equal(await action.innerText(), '确认');
    }
    await page.locator('.example').evaluate(el => el.classList.add('x-dialog-filemanage'));
    await page.locator('p').evaluate(p => p.textContent = '您确定要关闭 TNAS 吗？');
    assert.equal(await action.innerText(), '确认');
  }, 'permanent-delete'));
