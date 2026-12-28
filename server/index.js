import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = createApp({
  dbFile: path.join(process.env.DATA_DIR || path.join(root, 'data'), 'travel-map.db'),
  webDir: process.env.WEB_DIR || path.join(root, 'web/dist'),
  logger: { level: process.env.LOG_LEVEL || 'warn' }
});
const port = +(process.env.PORT || 3000);
await app.listen({ port, host: process.env.HOST || '0.0.0.0' });
console.log(`Travel Map działa na porcie ${port}`);
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => app.close().then(() => process.exit(0)));
