// Wersja demo działa bez serwera: zaznaczenia zostają w przeglądarce osoby, która ją ogląda.
import { country, region } from './data.js';

const KEY = 'travel-map.demo';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
const write = (visits) => { try { localStorage.setItem(KEY, JSON.stringify(visits)); } catch { throw new Error('Przeglądarka nie pozwala zapisać zaznaczeń.'); } };

/** Te same odpowiedzi, które daje serwer (server/app.js). */
export async function demoCall(method, url, body) {
  const visits = read();
  if (url === '/visits') {
    for (const [id, v] of Object.entries(body.set)) if (v) visits[id] = { s: v.s }; else delete visits[id];
    write(visits); return { ok: true };
  }
  if (url === '/import') {
    const all = Object.entries(body.visits ?? {}), good = all.filter(([id, v]) => (country.has(id) || region.has(id)) && ['visited', 'want'].includes(v?.s)), next = Object.fromEntries(good.map(([id, v]) => [id, { s: v.s }]));
    write(next); return { skipped: all.length - good.length, visits: next };
  }
  return { visits };
}
