import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createServer } from 'vite';

test('registered modules expose unique settings metadata and can be disabled independently', async t => {
  const server = await createServer({ server: { port: 0, host: '127.0.0.1' } });
  t.after(() => server.close());
  await server.listen();
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.goto(server.resolvedUrls.local[0] + 'tests/fixtures/move-to-trash.html');
  const registry = await page.evaluate(async () => {
    const { start, patches } = await import('/src/main.ts');
    const read = () => [
      document.querySelector('.el-button--primary').innerText,
      document.documentElement.hasAttribute('data-tos-tweaks-focus'),
    ];
    const stop = start({ 'move-to-trash': false });
    const disabled = read();
    stop();
    const restored = read();
    const stopAgain = start({ 'focus-visible': false });
    const enabled = read();
    stopAgain();
    stopAgain();
    return { disabled, restored, enabled, end: read(), metadata: JSON.parse(JSON.stringify(patches)) };
  });
  assert.deepEqual(registry.disabled, ['确认', true]);
  assert.deepEqual(registry.restored, ['确认', false]);
  assert.deepEqual(registry.enabled, ['移到回收站', false]);
  assert.deepEqual(registry.end, registry.restored);
  const modules = (await readdir('src/patches')).filter(file => file.endsWith('.ts')).sort();
  assert.deepEqual(registry.metadata.map(patch => patch.id + '.ts').sort(), modules);
  const fixtures = await readdir('tests/fixtures');
  for (const patch of registry.metadata) {
    assert.match(patch.id, /^[a-z]+(?:-[a-z]+)*$/);
    assert.match(patch.developedOn, /^\d+\.\d+\.\d+$/);
    assert.equal(typeof patch.defaultEnabled, 'boolean');
    assert.ok(patch.title && patch.category && patch.description);
    if (patch.preview) assert.ok(fixtures.includes(patch.preview + '.html'));
  }
});
