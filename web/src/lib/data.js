import metaUrl from '../data/meta.json?url';
import worldUrl from '../data/world.topo.json?url';
import lakesUrl from '../data/lakes.topo.json?url';
import citiesUrl from '../data/cities.json?url';

const json = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(`Nie udało się pobrać ${u}`); return r.json(); });

export const countries = [];
export const regions = [];
export const country = new Map();
export const region = new Map();
export const regionsOf = new Map();

export const norm = (s) => s.replace(/ł/g, 'l').replace(/Ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Znaki, które ma czcionka aplikacji; tylko takie nazwy wstawiamy do zdań i do wysyłanych map. */
const LATIN = /^[\u0000-\u02ff\u1e00-\u1eff\u2010-\u2019]+$/, bare = (s) => s.replace(/ \(.*\)$/, ''), key = (s) => norm(s).replace(/[^\p{L}\p{N}]/gu, '');
/**
 * Nazwy miejsca. `o` to oryginał (brak, gdy jest taki sam jak polska nazwa), a z niego powstają:
 * title: nagłówek; sub: dopisek w nawiasie pod nim; pl: polska nazwa na mapę; say: nazwa do zdań.
 */
function names(x, polish) {
  const pl = bare(x.name), hint = x.name.slice(pl.length + 2, -1), same = !x.o || key(x.o) === key(pl);
  x.title = x.o ?? pl; x.pl = same ? '' : pl; x.sub = same ? hint : hint ? `${pl}: ${hint}` : pl;
  x.say = polish || (x.o && !LATIN.test(x.o)) ? pl : x.title; x.q = [norm(x.name), ...(x.o ? [norm(x.o)] : [])];
}

let ready;
/** Wczytuje listy krajów i regionów (raz na sesję). */
export const loadData = () => (ready ??= json(metaUrl).then((m) => {
  for (const c of m.countries) { countries.push(c); country.set(c.id, c); regionsOf.set(c.id, []); names(c, true); }
  for (const r of m.regions) { regions.push(r); region.set(r.id, r); regionsOf.get(r.c).push(r); names(r, r.name === country.get(r.c).name); }
  for (const rs of regionsOf.values()) rs.sort((a, b) => a.say.localeCompare(b.say, 'pl'));
}));

let map;
/** Wczytuje geometrię mapy; ruszamy z tym od razu, równolegle z listami. */
export const loadMap = () => (map ??= Promise.all([json(worldUrl), json(lakesUrl), json(citiesUrl)]));
