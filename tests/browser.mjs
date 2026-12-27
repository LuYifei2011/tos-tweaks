import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';

import target from '../target.json' with { type: 'json' };
export const tos = new URL('/tos/#/desktop', target.origin);
export const script = 'dist/tos-tweaks.user.js';
export async function fixture(run, id = 'move-to-trash', url = tos.href) {
  const html = await readFile(`tests/fixtures/${id}.html`, 'utf8');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 528, height: 226 }, deviceScaleFactor: 2 });
    // Serve only the local fixture, including when the real NAS is online.
    await page.route('**/*', route => route.request().isNavigationRequest()
      ? route.fulfill({ contentType: 'text/html', body: html }) : route.abort());
    await page.goto(url);
    await run(page);
  } finally {
    await browser.close();
  }
}
