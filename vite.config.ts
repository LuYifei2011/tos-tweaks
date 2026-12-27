import { live } from "./dev/live.ts";
import { defineConfig } from 'vite';
import monkey from 'vite-plugin-monkey';

import target from './target.json' with { type: 'json' };

const nas = new URL(target.origin);

export default defineConfig({
  plugins: [live(nas), {
    name: 'tos-local-preview',
    apply: 'serve',
    transformIndexHtml(_html, context) {
      const url = new URL(context.originalUrl ?? context.path, 'http://localhost');
      if (url.pathname.startsWith('/tests/fixtures/') && url.search === '?patched') {
        return [{ tag: 'script', attrs: { type: 'module', src: '/src/preview.ts' }, injectTo: 'body' }];
      }
    },
    configureServer(server) {
      // Keep the plugin's install endpoint, but show the preview at the root.
      server.middlewares.use((req, _res, next) => {
        if (req.url === '/') req.url = '/preview.html';
        next();
      });
    },
  }, monkey({
    entry: 'src/userscript.ts',
    server: { open: false },
    userscript: {
      name: 'TOS Tweaks',
      namespace: 'tos-tweaks',
      author: 'Lu Yifei',
      description: '改善 TOS 网页桌面的交互与文案',
      match: [nas.protocol + '//' + nas.hostname + '/tos/*'],
      grant: 'none',
      noframes: true,
      'run-at': 'document-idle',
    },
    build: { fileName: 'tos-tweaks.user.js' },
  })],
  build: { minify: false },
});
