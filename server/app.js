import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import { openDb } from './db.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const INDEX = JSON.parse(fs.readFileSync(path.join(here, 'data/index.json'), 'utf8'));
const has = (o, k) => Object.hasOwn(o, k);
const PLACES = { ...INDEX.countries, ...INDEX.regions };

class Fail extends Error { constructor(statusCode, message) { super(message); this.statusCode = statusCode; } }

const obj = (properties, required = Object.keys(properties)) => ({ body: { type: 'object', additionalProperties: false, required, properties } });
const status = { enum: ['visited', 'want'] };
const visit = { type: 'object', additionalProperties: false, required: ['s'], properties: { s: status } };
/** Dom: region i dokładny punkt [długość, szerokość] albo null. */
const home = { anyOf: [{ type: 'null' }, { type: 'object', additionalProperties: false, required: ['id', 'p'], properties: { id: { type: 'string' }, p: { type: 'array', minItems: 2, maxItems: 2, items: [{ type: 'number', minimum: -180, maximum: 180 }, { type: 'number', minimum: -90, maximum: 90 }] } } }] };
const today = () => new Date().toISOString().slice(0, 10);

export function createApp({ dbFile, webDir, logger = false } = {}) {
  const db = openDb(dbFile ?? ':memory:');
  const app = Fastify({ logger, bodyLimit: 4 * 1024 * 1024, ajv: { customOptions: { coerceTypes: false, removeAdditional: false } } });
  app.addHook('onClose', async () => db.close());

  const state = () => {
    const h = db.get('SELECT region, lon, lat FROM home');
    return { visits: Object.fromEntries(db.all('SELECT region, status FROM visits').map((v) => [v.region, { s: v.status }])), home: h ? { id: h.region, p: [h.lon, h.lat] } : null };
  };
  const setHome = (h) => (h ? db.run('INSERT OR REPLACE INTO home (id, region, lon, lat) VALUES (1, ?, ?, ?)', h.id, ...h.p) : db.run('DELETE FROM home'));

  app.register(async (api) => {
    api.addHook('onRequest', async (req, reply) => {
      reply.header('cache-control', 'no-store');
      // Nie ma logowania, więc obce strony otwarte w tej samej przeglądarce nie mogą zmieniać mapy.
      if (req.method !== 'GET' && req.headers['sec-fetch-site'] === 'cross-site') throw new Fail(403, 'Zmiany można wprowadzać tylko z tej strony.');
    });

    api.get('/health', async () => { db.get('SELECT 1'); return { ok: true }; });
    api.get('/state', async () => state());

    // Klucz to region albo cały kraj (gdy nie wskazano regionu); null usuwa wpis.
    api.put('/visits', { schema: obj({ set: { type: 'object', minProperties: 1, maxProperties: 5000, additionalProperties: { anyOf: [visit, { type: 'null' }] } } }) }, async (req) => {
      const bad = Object.keys(req.body.set).find((r) => !has(PLACES, r));
      if (bad) throw new Fail(400, `Nieznany region: ${bad}`);
      db.tx(() => {
        for (const [r, v] of Object.entries(req.body.set)) {
          if (v) db.run('INSERT INTO visits (region, status) VALUES (?, ?) ON CONFLICT DO UPDATE SET status = excluded.status', r, v.s);
          else db.run('DELETE FROM visits WHERE region = ?', r);
        }
      });
      return { ok: true };
    });
    api.put('/home', { schema: obj({ home }) }, async (req) => {
      const h = req.body.home; if (h && !has(INDEX.regions, h.id)) throw new Fail(400, `Nieznany region: ${h.id}`);
      setHome(h); return { ok: true };
    });
    api.get('/export', async (req, reply) => {
      reply.header('content-disposition', `attachment; filename="travel-map-${today()}.json"`);
      return { app: 'travel-map', version: 1, exported: today(), ...state() };
    });
    // Starsze kopie mają też podróże, miejsca, lata i notatki; wczytujemy z nich same zaznaczenia.
    api.post('/import', { schema: { body: { type: 'object', required: ['app', 'visits'], properties: { app: { const: 'travel-map' }, visits: { type: 'object', maxProperties: 5000, additionalProperties: { type: 'object', required: ['s'], properties: { s: status } } }, home } } } }, async (req) => {
      let skipped = 0;
      db.tx(() => {
        db.run('DELETE FROM visits');
        for (const [r, v] of Object.entries(req.body.visits)) if (has(PLACES, r)) db.run('INSERT INTO visits (region, status) VALUES (?, ?)', r, v.s); else skipped++;
        // Kopia sprzed dodania domu nic o nim nie mówi, więc go nie zmienia.
        const h = req.body.home; if (h && !has(INDEX.regions, h.id)) skipped++; else if (h !== undefined) setHome(h);
      });
      return { skipped, ...state() };
    });
  }, { prefix: '/api' });

  app.setErrorHandler((err, req, reply) => {
    const code = err.statusCode >= 400 && err.statusCode < 500 ? err.statusCode : 500;
    if (code === 500) req.log.error(err);
    reply.code(code).send({ error: code === 500 ? 'Błąd serwera. Szczegóły są w logach.' : err.validation ? 'Nieprawidłowe dane.' : err.message });
  });

  const missing = (reply) => reply.code(404).send({ error: 'Nie ma takiego adresu.' });
  if (webDir && fs.existsSync(webDir)) {
    app.addHook('onSend', async (req, reply) => {
      reply.header('x-content-type-options', 'nosniff').header('referrer-policy', 'same-origin').header('x-frame-options', 'DENY');
      if (String(reply.getHeader('content-type')).startsWith('text/html')) reply.header('content-security-policy', "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; connect-src 'self' blob: data: https://tiles.openfreemap.org; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    });
    app.register(fastifyStatic, {
      root: webDir, preCompressed: true, cacheControl: false,
      setHeaders: (res, p) => res.setHeader('cache-control', /[\\/]assets[\\/]/.test(p) ? 'public, max-age=31536000, immutable' : /[\\/]flags[\\/]/.test(p) ? 'public, max-age=604800' : 'no-cache')
    });
    app.setNotFoundHandler((req, reply) => (req.method === 'GET' && !req.url.startsWith('/api/') && !path.extname(req.url.split('?')[0]) ? reply.sendFile('index.html') : missing(reply)));
  } else app.setNotFoundHandler((req, reply) => missing(reply));
  return app;
}
