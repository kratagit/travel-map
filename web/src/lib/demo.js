// Wersja demo działa bez serwera: zaznaczenia zostają w przeglądarce osoby, która ją ogląda.
import { country, region } from './data.js';

const KEY = 'travel-map.demo', HOME = 'travel-map.demo-home';
const read = (key, none) => { try { return JSON.parse(localStorage.getItem(key)) ?? none; } catch { return none; } };
const write = (value, key = KEY) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { throw new Error('Przeglądarka nie pozwala zapisać zaznaczeń.'); } };

/** Te same odpowiedzi, które daje serwer (server/app.js). */
export async function demoCall(method, url, body) {
  const visits = read(KEY, {}), home = read(HOME, null);
  if (url === '/home') { write(body.home, HOME); return { ok: true }; }
  if (url === '/visits') {
    for (const [id, v] of Object.entries(body.set)) if (v) visits[id] = { s: v.s }; else delete visits[id];
    write(visits); return { ok: true };
  }
  if (url === '/import') {
    const all = Object.entries(body.visits ?? {}), good = all.filter(([id, v]) => (country.has(id) || region.has(id)) && ['visited', 'want'].includes(v?.s)), next = Object.fromEntries(good.map(([id, v]) => [id, { s: v.s }]));
    write(next); const h = body.home, ok = h && region.has(h.id) && h.p?.length === 2 && h.p.every(Number.isFinite); if (ok || h === null) write(h, HOME);
    return { skipped: all.length - good.length + (h && !ok ? 1 : 0), visits: next, home: ok || h === null ? h : home };
  }
  return { visits, home };
}
