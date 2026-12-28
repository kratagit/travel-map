import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

/** Kopiuje flagi potrzebnych krajów do public/flags. */
function flags() {
  return {
    name: 'flags',
    buildStart() {
      const root = import.meta.dirname, from = path.join(root, 'node_modules/flag-icons'), to = path.join(root, 'public/flags');
      fs.mkdirSync(to, { recursive: true });
      const { countries } = JSON.parse(fs.readFileSync(path.join(root, 'src/data/meta.json'), 'utf8'));
      for (const { iso } of countries) { const f = path.join(from, 'flags/4x3', iso + '.svg'); if (fs.existsSync(f)) fs.copyFileSync(f, path.join(to, iso + '.svg')); }
      fs.copyFileSync(path.join(from, 'LICENSE'), path.join(to, 'LICENSE'));
    }
  };
}

/** Kompresuje pliki przy budowaniu, żeby serwer nie robił tego przy każdym żądaniu. */
function precompress() {
  let out;
  return {
    name: 'precompress', apply: 'build',
    configResolved(c) { out = path.resolve(c.root, c.build.outDir); },
    closeBundle() {
      for (const e of fs.readdirSync(out, { recursive: true, withFileTypes: true })) {
        if (!e.isFile() || !/\.(js|css|html|json|svg|webmanifest)$/.test(e.name)) continue;
        const f = path.join(e.parentPath, e.name), b = fs.readFileSync(f); if (b.length < 1024) continue;
        fs.writeFileSync(f + '.br', zlib.brotliCompressSync(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: b.length } }));
        fs.writeFileSync(f + '.gz', zlib.gzipSync(b, { level: 9 }));
      }
    }
  };
}

export default defineConfig(({ mode }) => ({
  // Demo trafia na hosting, który kompresuje pliki sam.
  plugins: [svelte(), flags(), mode !== 'demo' && precompress()],
  worker: { format: 'es' },
  build: { target: 'es2022', chunkSizeWarningLimit: 1500, assetsInlineLimit: 0 },
  server: { proxy: { '/api': 'http://127.0.0.1:3000' } }
}));
