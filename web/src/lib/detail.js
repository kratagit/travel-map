// Szczegóły z OpenStreetMap (kafelki OpenFreeMap, schemat OpenMapTiles), rysowane w kolorach tej mapy.
import { veil } from './palette.js';
const TILEJSON = 'https://tiles.openfreemap.org/planet';
/** Od tego przybliżenia widać mniejsze miasta i dokładną wodę. */
export const DETAIL_FROM = 5.5;
/** Drogi dopiero wtedy, gdy region wypełnia ekran; wcześniej myliłyby się z granicami. */
export const ROADS_FROM = 8;

/** Opis źródła kafelków; pobierany dopiero, gdy ktoś przybliży mapę. */
export async function loadDetail() {
  const r = await fetch(TILEJSON); if (!r.ok) throw new Error(`OpenFreeMap: ${r.status}`);
  const { tiles, minzoom, maxzoom } = await r.json();
  return { type: 'vector', tiles, minzoom, maxzoom };
}

/** Bez dopisków w nawiasie, np. „(województwo wielkopolskie)”. */
const cut = (...from) => ['let', 'n', ['coalesce', ...from, ''], ['case', ['>', ['index-of', ' (', ['var', 'n']], 0], ['slice', ['var', 'n'], 0, ['index-of', ' (', ['var', 'n']]], ['var', 'n']]];
/** Napis w dwóch wierszach: oryginalna nazwa, a pod nią mniejsza i jaśniejsza polska w nawiasie. */
export const twoNames = (name, polish, color) => ['case', ['==', polish, ''], ['format', name, {}], ['format', name, {}, ['concat', '\n(', polish, ')'], { 'font-scale': 0.84, 'text-color': color }]];
// Gdy OpenStreetMap nie zna polskiej nazwy, a oryginał nie jest zapisany łacinką, w nawiasie stoi zapis łaciński.
// Nazwa różniąca się tylko kreskami i ogonkami (Tábor i Tabor) nie potrzebuje dopisku.
// Pism birmańskiego i tybetańskiego mapa nie umie poprawnie złożyć, więc te nazwy też są zapisane łacinką.
const RAW = ['coalesce', ['get', 'name'], ''], BROKEN = ['any', ...['\u103a', '\u102c', '\u102b', '\u1038', '\u102f', '\u102d', '\u1031', '\u0f0b'].map((c) => ['in', c, RAW])];
const placeName = (color) => ['let', 'o', cut(['case', BROKEN, ['get', 'name:latin'], ['get', 'name']], ['get', 'name:latin'], ['get', 'name']), 'p', cut(['get', 'name:pl'], ['case', ['has', 'name:nonlatin'], ['get', 'name:latin'], '']),
  twoNames(['var', 'o'], ['case', ['==', ['var', 'o'], ['var', 'p'], ['collator', { 'case-sensitive': false, 'diacritic-sensitive': false }]], '', ['var', 'p']], color)];
const STREET = cut(['get', 'name:latin'], ['get', 'name']);
const cls = (...v) => ['match', ['get', 'class'], v, true, false];
const width = (...w) => ['interpolate', ['exponential', 1.5], ['zoom'], ...w];

/** Warstwy pod granicami: woda, zabudowa, drogi. `d` przesuwa moment, w którym się pojawiają. */
export function groundLayers(p, d = 0) {
  const src = (layer) => ({ source: 'osm', 'source-layer': layer });
  const road = (id, from, classes, color, w, minzoom = from + d) => ({ id, type: 'line', ...src('transportation'), minzoom, filter: cls(...classes), layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': width(...w), 'line-opacity': ['interpolate', ['linear'], ['zoom'], minzoom, 0, minzoom + 0.7, 1] } });
  return [
    { id: 'osm-town', type: 'fill', ...src('landuse'), minzoom: 9.5 + d, filter: cls('residential', 'suburb', 'neighbourhood'), paint: { 'fill-color': p.ink, 'fill-opacity': 0.05 } },
    { id: 'osm-water', type: 'fill', ...src('water'), minzoom: DETAIL_FROM + d, filter: ['!=', ['get', 'brunnel'], 'tunnel'], paint: { 'fill-color': ['interpolate', ['linear'], ['zoom'], DETAIL_FROM + d, p.sea, 7.5 + d, p.water] } },
    { id: 'osm-river', type: 'line', ...src('waterway'), minzoom: ROADS_FROM + d, filter: ['!=', ['get', 'brunnel'], 'tunnel'], layout: { 'line-cap': 'round' }, paint: { 'line-color': p.river, 'line-width': width(8, 0.6, 12, 1.6, 16, 4) } },
    { id: 'osm-building', type: 'fill', ...src('building'), minzoom: 14, paint: { 'fill-color': p.ink, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 14, 0, 15, 0.09] } },
    { id: 'osm-rail', type: 'line', ...src('transportation'), minzoom: 11 + d, filter: cls('rail'), paint: { 'line-color': p.road, 'line-width': width(11, 0.5, 16, 1.6), 'line-dasharray': [4, 2] } },
    road('osm-path', 14, ['path', 'track'], p.road, [14, 0.6, 16, 1.4]),
    road('osm-street', 12.5, ['minor', 'service'], p.road, [12.5, 0.5, 14, 1.8, 16, 7]),
    road('osm-local', 10.8, ['secondary', 'tertiary'], p.road, [10.8, 0.6, 12.5, 1.6, 16, 11]),
    road('osm-main', 9.4, ['primary'], p.main, [9.4, 0.5, 12, 2, 16, 13]),
    road('osm-fast', ROADS_FROM, ['motorway', 'trunk'], p.main, [8, 0.6, 9.5, 1.2, 12, 2.8, 16, 15]),
    { id: 'osm-border', type: 'line', ...src('boundary'), minzoom: 8 + d, filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]], layout: { 'line-join': 'round' }, paint: { 'line-color': p.edge, 'line-width': width(8, 1.9, 14, 2.8), 'line-opacity': ['interpolate', ['linear'], ['zoom'], 8 + d, 0, 9 + d, 1] } }
  ];
}

/** Nazwy: miasta, miasteczka, wsie, dzielnice i ulice. */
export function nameLayers(p, d = 0) {
  const paint = { 'text-color': p.ink, 'text-halo-color': p.halo, 'text-halo-width': 1.4 };
  const place = (id, from, classes, size, font = 'Barlow Medium', extra = {}, minzoom = from + d) => ({
    id, type: 'symbol', source: 'osm', 'source-layer': 'place', minzoom, filter: cls(...classes),
    layout: { 'text-font': [font], 'text-field': placeName(veil(extra['text-color'] ?? p.ink)), 'text-size': ['interpolate', ['linear'], ['zoom'], ...size], 'text-max-width': 8, 'text-padding': 4, 'symbol-sort-key': ['coalesce', ['get', 'rank'], 99] }, paint: { ...paint, ...extra }
  });
  return [
    { id: 'osm-street-name', type: 'symbol', source: 'osm', 'source-layer': 'transportation_name', minzoom: 13, filter: cls('primary', 'secondary', 'tertiary', 'minor', 'trunk'), layout: { 'text-font': ['Barlow Medium'], 'text-field': STREET, 'text-size': 11.5, 'symbol-placement': 'line' }, paint: { ...paint, 'text-color': p.soft } },
    place('osm-part', 12, ['suburb', 'quarter', 'neighbourhood', 'hamlet', 'isolated_dwelling'], [12, 11, 16, 13], 'Barlow Medium', { 'text-color': p.soft }),
    place('osm-village', 8, ['village'], [8, 10.5, 12, 13, 16, 16]),
    place('osm-small', DETAIL_FROM, ['town'], [6, 11, 10, 14, 16, 20]),
    place('osm-city', DETAIL_FROM, ['city'], [6, 12.5, 10, 18, 16, 26], 'Barlow Semibold')
  ];
}
