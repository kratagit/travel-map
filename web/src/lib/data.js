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

let ready;
/** Wczytuje listy krajów i regionów (raz na sesję). */
export const loadData = () => (ready ??= json(metaUrl).then((m) => {
  for (const c of m.countries) { countries.push(c); country.set(c.id, c); regionsOf.set(c.id, []); c.q = norm(c.name); }
  for (const r of m.regions) { regions.push(r); region.set(r.id, r); regionsOf.get(r.c).push(r); r.q = norm(r.name); }
}));

let map;
/** Wczytuje geometrię mapy; ruszamy z tym od razu, równolegle z listami. */
export const loadMap = () => (map ??= Promise.all([json(worldUrl), json(lakesUrl), json(citiesUrl)]));
