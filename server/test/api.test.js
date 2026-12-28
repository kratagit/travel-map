import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, before, test } from 'node:test';
import { createApp } from '../app.js';

let app;
before(async () => { app = createApp(); await app.ready(); });
after(() => app.close());

const call = async (method, url, body, headers = {}) => { const r = await app.inject({ method, url: '/api' + url, payload: body, headers }); return { code: r.statusCode, body: r.json() }; };
const state = async () => (await call('GET', '/state')).body;

test('pusta mapa działa od razu, bez logowania', async () => {
  assert.deepEqual(await state(), { visits: {}, home: null });
});

test('zaznaczanie regionów i całych krajów', async () => {
  assert.equal((await call('PUT', '/visits', { set: { 'POL-masovian': { s: 'visited' }, 'POL-pomeranian': { s: 'visited' }, 'ITA-lazio': { s: 'want' }, DEU: { s: 'visited' } } })).code, 200);
  let v = (await state()).visits;
  assert.deepEqual(v['POL-masovian'], { s: 'visited' }); assert.equal(v['ITA-lazio'].s, 'want'); assert.equal(v.DEU.s, 'visited');
  await call('PUT', '/visits', { set: { 'POL-pomeranian': null } });
  v = (await state()).visits; assert.equal('POL-pomeranian' in v, false);
  for (const bad of [{ XX: { s: 'visited' } }, { constructor: { s: 'visited' } }, {}, { 'ITA-lazio': { s: 'x' } }, { 'ITA-lazio': { s: 'visited', zz: 1 } }])
    assert.equal((await call('PUT', '/visits', { set: bad })).code, 400, JSON.stringify(bad));
});

test('dom można wskazać, zmienić i usunąć', async () => {
  const put = async (home) => (await call('PUT', '/home', { home })).code, krk = { id: 'POL-lesser-poland', p: [19.94, 50.06] };
  assert.equal(await put({ id: 'POL-masovian', p: [21, 52.2] }), 200); assert.equal(await put(krk), 200); assert.deepEqual((await state()).home, krk);
  for (const bad of [{ id: 'POL-nie-ma', p: [1, 1] }, { id: 'POL', p: [19, 52] }, { id: 'constructor', p: [1, 1] }, { ...krk, p: [200, 50] }, { ...krk, p: [19] }, { ...krk, p: ['19', '50'] }, { ...krk, x: 1 }, { id: krk.id }, 'dom'])
    assert.equal(await put(bad), 400, JSON.stringify(bad));
  assert.deepEqual((await state()).home, krk);
  const dump = (await call('GET', '/export')).body; assert.deepEqual(dump.home, krk);
  assert.equal(await put(null), 200); assert.equal((await state()).home, null);
  assert.deepEqual((await call('POST', '/import', dump)).body.home, krk, 'kopia odtwarza dom');
  const { home, ...older } = dump; assert.deepEqual((await call('POST', '/import', older)).body.home, krk, 'starsza kopia nie rusza domu');
  const strange = await call('POST', '/import', { ...dump, home: { id: 'STARY', p: [1, 1] } }); assert.equal(strange.body.skipped, 1); assert.deepEqual(strange.body.home, krk);
  assert.equal((await call('PUT', '/home', { home: null }, { 'sec-fetch-site': 'cross-site' })).code, 403);
  await put(null);
});

test('kopia odtwarza dane, a błędna niczego nie kasuje', async () => {
  const dump = (await call('GET', '/export')).body;
  await call('PUT', '/visits', { set: { FRO: { s: 'visited' } } });
  const r = await call('POST', '/import', { ...dump, visits: { ...dump.visits, 'STARY-region': { s: 'visited' } } });
  assert.equal(r.code, 200); assert.equal(r.body.skipped, 1); assert.deepEqual(r.body.visits, dump.visits);
  assert.equal((await call('POST', '/import', { app: 'inna', visits: {} })).code, 400);
  assert.equal((await call('POST', '/import', { ...dump, visits: { FRO: { s: 'x' } } })).code, 400);
  assert.deepEqual((await state()).visits, dump.visits);
  const old = await call('POST', '/import', { ...dump, visits: Object.fromEntries(Object.entries(dump.visits).map(([r, v]) => [r, { ...v, y: 2019, n: 'dom' }])), items: ['cud-petra'], trips: [{ title: 'Rzym', start: '2015-05-01', end: '2015-05-05', regions: ['ITA-lazio'] }] });
  assert.equal(old.code, 200, 'stara kopia z podróżami, latami i notatkami'); assert.deepEqual(old.body, { skipped: 0, visits: dump.visits, home: null });
});

test('obca strona nie może zmieniać mapy', async () => {
  const set = { set: { FRO: { s: 'visited' } } };
  assert.equal((await call('PUT', '/visits', set, { 'sec-fetch-site': 'cross-site' })).code, 403);
  assert.equal((await call('PUT', '/visits', set, { 'sec-fetch-site': 'same-origin' })).code, 200);
  const plain = await app.inject({ method: 'POST', url: '/api/import', payload: '{"app":"travel-map","visits":{}}', headers: { 'content-type': 'text/plain' } });
  assert.equal(plain.statusCode, 400);
});

test('dane przetrwają ponowne uruchomienie', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'travel-map-')), dbFile = path.join(dir, 'x.db');
  const a = createApp({ dbFile }); await a.inject({ method: 'PUT', url: '/api/visits', payload: { set: { FRO: { s: 'visited' } } } }); await a.close();
  const b = createApp({ dbFile }); assert.equal((await b.inject('/api/state')).json().visits.FRO.s, 'visited'); await b.close(); fs.rmSync(dir, { recursive: true });
});

test('strona obsługuje własne adresy, a nieznane API i pliki dają 404', async () => {
  const webDir = fs.mkdtempSync(path.join(os.tmpdir(), 'travel-map-')); fs.writeFileSync(path.join(webDir, 'index.html'), '<!doctype html>ok');
  const x = createApp({ webDir }); await x.ready();
  const code = async (url) => { const r = await x.inject({ url }); return [r.statusCode, r.headers['content-type'].split(';')[0]]; };
  assert.deepEqual(await code('/'), [200, 'text/html']); assert.deepEqual(await code('/cokolwiek'), [200, 'text/html']);
  assert.deepEqual(await code('/api/nic'), [404, 'application/json']); assert.deepEqual(await code('/brak.js'), [404, 'application/json']);
  await x.close(); fs.rmSync(webDir, { recursive: true });
});

test('baza ze starszej wersji, z kolumnami roku i notatki, działa dalej', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'travel-map-')), dbFile = path.join(dir, 'x.db'), old = new DatabaseSync(dbFile);
  old.exec("CREATE TABLE visits (region TEXT PRIMARY KEY, status TEXT NOT NULL CHECK (status IN ('visited', 'want')), year INTEGER, note TEXT NOT NULL DEFAULT '') STRICT, WITHOUT ROWID; INSERT INTO visits VALUES ('FRO', 'want', 2020, 'x')"); old.close();
  const a = createApp({ dbFile }), r = await a.inject({ method: 'PUT', url: '/api/visits', payload: { set: { FRO: { s: 'visited' }, DEU: { s: 'want' } } } });
  assert.equal(r.statusCode, 200); assert.deepEqual((await a.inject('/api/state')).json().visits, { DEU: { s: 'want' }, FRO: { s: 'visited' } });
  await a.close(); fs.rmSync(dir, { recursive: true });
});
