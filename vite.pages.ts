import { readdirSync, renameSync } from 'node:fs';
import { defineConfig } from 'vite';

const fixtures = readdirSync('tests/fixtures')
  .filter(file => file.endsWith('.html'))
  .map(file => 'tests/fixtures/' + file);

export default defineConfig({
  base: './',
  publicDir: false,
  envDir: false,
  build: {
    outDir: 'dist-pages',
    rolldownOptions: { input: ['preview.html', ...fixtures] },
  },
  plugins: [{
    name: 'tos-pages',
    apply: 'build',
    transformIndexHtml: {
      order: 'pre',
      handler(html, context) {
        if (!context.path.startsWith('/tests/fixtures/')) return html;
        return html + `<script type="module">
          if (location.search === '?patched') import('/src/preview.ts');
        </script>`;
      },
    },
    writeBundle() {
      renameSync('dist-pages/preview.html', 'dist-pages/index.html');
    },
  }],
});
