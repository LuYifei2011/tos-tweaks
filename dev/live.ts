import { build, type Plugin } from 'vite';
import { readFileSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import nacl from 'tweetnacl';

function signingKey() {
  // Vite denies .env.* files. Keep this local key out of the served source tree.
  const file = '.env.tos-signing.local';
  try {
    writeFileSync(file, Buffer.from(nacl.randomBytes(32)).toString('base64'), { mode: 0o600, flag: 'wx' });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  }
  return nacl.sign.keyPair.fromSeed(Buffer.from(readFileSync(file, 'utf8'), 'base64'));
}

async function bundle(entry: string, define: Record<string, string> = {}) {
  const built = await build({
    configFile: false, envDir: false, logLevel: 'error', define,
    build: { write: false, lib: { entry, formats: ['iife'], name: 'TosLive' } },
  });
  const result = Array.isArray(built) ? built[0] : built;
  if (!('output' in result)) throw Error('Unexpected build format');
  const js = result.output.find(item => item.type === 'chunk');
  const css = result.output.find(item => item.type === 'asset' && item.fileName.endsWith('.css'));
  if (!js || js.type !== 'chunk') throw Error('Missing script');
  return { code: js.code, css: css?.type === 'asset' ? String(css.source) : '' };
}

export function live(nas: URL): Plugin {
  return {
    name: 'tos-local-updates', apply: 'serve',
    configureServer(server) {
      const key = signingKey();
      let revision = randomUUID();
      let cached: Promise<string> | undefined;
      server.watcher.on('all', (_, path) => {
        if (/\/(?:src|dev)\//.test(path) || path.endsWith('/target.json')) {
          revision = randomUUID();
          cached = undefined;
        }
      });
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost');
        if (!['/tos-dev.user.js', '/tos-live.json'].includes(url.pathname)) return next();
        const address = server.httpServer?.address();
        if (!address || typeof address === 'string' || req.headers.host !== '127.0.0.1:' + address.port ||
            req.socket.remoteAddress !== '127.0.0.1' || req.method !== 'GET') {
          res.writeHead(403).end();
          return;
        }
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        try {
          if (url.pathname === '/tos-dev.user.js') {
            const loader = await bundle('dev/client.js', {
              __PUBLIC_KEY__: JSON.stringify(Array.from(key.publicKey)),
              __NAS__: JSON.stringify(nas.origin),
              __ENDPOINT__: JSON.stringify('http://' + req.headers.host + '/tos-live.json'),
            });
            res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
            res.end(`// ==UserScript==
// @name         server:TOS Tweaks
// @namespace    tos-tweaks
// @version      0.2.0
// @description  TOS 本地开发热更新
// @match        ${nas.protocol}//${nas.hostname}/tos/*
// @grant        GM_xmlhttpRequest
// @connect      127.0.0.1
// @noframes
// @run-at       document-idle
// @updateURL    none
// @downloadURL  none
// ==/UserScript==
${loader.code}`);
            return;
          }
          if (url.searchParams.get('rev') === revision) {
            res.writeHead(204).end();
            return;
          }
          const rev = revision;
          cached ??= bundle('dev/entry.ts').then(output => {
            const payload = JSON.stringify({ rev, ...output });
            const signature = nacl.sign.detached(Buffer.from(payload), key.secretKey);
            return JSON.stringify({ payload, signature: Array.from(signature) });
          });
          res.setHeader('Content-Type', 'application/json');
          res.end(await cached);
        } catch (error) {
          cached = undefined;
          server.config.logger.error(String(error));
          res.writeHead(503).end();
        }
      });
    },
  };
}
