// Buduje web/src/data/* i server/data/index.json z otwartych źródeł.
// Użycie: node build.mjs            (pobiera brakujące pliki do ./raw)
//         RAW=/sciezka node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mapshaper from 'mapshaper';
import polylabelPkg from 'polylabel';
import { geoDistance } from 'd3-geo';
import { feature } from 'topojson-client';
import * as R from './regions.mjs';

const polylabel = polylabelPkg.default ?? polylabelPkg;
const here = path.dirname(fileURLToPath(import.meta.url));
const RAW = process.env.RAW || path.join(here, 'raw');
const WEB = path.join(here, '../../web/src/data');
const SERVER = path.join(here, '../../server/data');
for (const d of [RAW, WEB, SERVER]) fs.mkdirSync(d, { recursive: true });
const read = (f) => JSON.parse(fs.readFileSync(path.join(RAW, f), 'utf8'));
const step = (m) => console.log(`[${(performance.now() / 1000).toFixed(1)}s] ${m}`);

const NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/';
await Promise.all(['ne_10m_admin_1_states_provinces', 'ne_10m_admin_0_countries', 'ne_10m_populated_places', 'ne_50m_lakes'].map(async (n) => {
  const f = path.join(RAW, n + '.geojson'); if (fs.existsSync(f) && fs.statSync(f).size) return;
  const r = await fetch(`${NE}${n}.geojson`); if (!r.ok) throw new Error(`${n}: HTTP ${r.status}`);
  fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); console.log('  pobrano', n);
}));
step('surowe dane gotowe');

/* ---------- 1. Przypisanie jednostek do krajów i regionów ---------- */
const a0 = read('ne_10m_admin_0_countries.geojson').features.map((f) => f.properties);
const src = read('ne_10m_admin_1_states_provinces.geojson').features;

const slug = (s) => s.replace(/ł/g, 'l').replace(/Ł/g, 'L').replace(/[đð]/gi, 'd').replace(/ø/gi, 'o').replace(/æ/gi, 'ae').replace(/ı/g, 'i').replace(/ə/gi, 'e')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const fix = {};
for (const [c, groups] of Object.entries(R.FIX_REGION)) {
  fix[c] = { name: {}, region: {}, used: new Set() };
  for (const [g, names] of Object.entries(groups)) for (const n of names) (n[0] === '*' ? fix[c].region : fix[c].name)[n.replace('*', '')] = g;
}

const kept = [];
for (const f of src) {
  const p = f.properties;
  let c = p.adm0_a3, name = p.name, forced = null;
  if (R.DROP.has(c) || (!name && c !== 'ATA' && c !== 'KIR' && c !== 'AIA')) continue;
  const re = R.REASSIGN.find((r) => r.from === c && (!r.names || r.names.includes(name)));
  if (re) { c = re.to; forced = re.as ?? null; }
  let key = forced ?? name, label = null;
  if (R.SINGLE.has(c) || R.EXTRA[c]) { key = '*'; }
  else if (c in R.BY_REGION || fix[c]) {
    const byName = fix[c]?.name[name], byReg = fix[c]?.region[p.region];
    if (byName) fix[c].used.add(name);
    const g = byName ?? byReg ?? (c in R.BY_REGION ? p.region : null);
    if (g) { key = g; label = R.BY_REGION[c]?.[g] ?? g; }
    else if (c in R.BY_REGION) console.warn('  bez regionu:', c, name);
    if (g && R.BY_REGION[c] && !(g in R.BY_REGION[c])) console.warn('  bez nazwy:', c, g);
  }
  kept.push({ f, c, key, label, name: p.name_pl || name, iso: p.iso_3166_2 });
}
for (const [c, x] of Object.entries(fix)) for (const n of Object.keys(x.name)) if (!x.used.has(n)) console.warn('  nieużyta reguła:', c, n);

/* ---------- 2. Kraje ---------- */
const countries = new Map();
for (const c of new Set(kept.map((k) => k.c))) {
  if (R.EXTRA[c]) { const [name, iso, cont] = R.EXTRA[c]; countries.set(c, { id: c, name, iso, un: false, cont }); continue; }
  const p = a0.find((x) => x.ADM0_A3 === c);
  const iso = (({ KOS: 'XK', CYN: 'XN', SOL: 'XS', CLP: 'CP' })[c] ?? (p.ISO_A2_EH !== '-99' ? p.ISO_A2_EH : p.ISO_A2 !== '-99' ? p.ISO_A2 : '')).toLowerCase();
  const cont = R.CONTINENT_FIX[iso] ?? ({ Europe: 'EU', Asia: 'AS', Africa: 'AF', 'North America': 'NA', 'South America': 'SA', Oceania: 'OC', Antarctica: 'AN' })[p.CONTINENT];
  if (!iso || !cont) console.warn('  kraj bez kodu/kontynentu:', c, iso, p.CONTINENT);
  countries.set(c, { id: c, name: R.COUNTRY_NAMES[iso] ?? p.NAME_PL ?? p.NAME, iso, un: R.UN.has(iso), cont, lx: p.LABEL_X, ly: p.LABEL_Y });
}
const un = [...countries.values()].filter((c) => c.un).length;
if (un !== 193) { const have = new Set([...countries.values()].map((c) => c.iso)); console.warn('  ONZ:', un, [...R.UN].filter((x) => !have.has(x))); }

/* ---------- 3. Identyfikatory regionów (stałe między przebudowami) ---------- */
const groups = new Map();
for (const k of kept) { const id = `${k.c}|${k.key}`; if (!groups.has(id)) groups.set(id, []); groups.get(id).push(k); }
const perCountry = {};
for (const id of groups.keys()) { const c = id.split('|')[0]; perCountry[c] = (perCountry[c] || 0) + 1; }
const regions = new Map(), used = new Set();
for (const [gid, ks] of groups) {
  const c = countries.get(ks[0].c), single = perCountry[c.id] === 1;
  let id = single ? c.id : `${c.id}-${slug(ks[0].key)}`;
  while (used.has(id)) id += '-2';
  used.add(id);
  const main = ks.find((k) => k.key === k.f.properties.name) ?? ks[0];
  let name = single ? c.name : ks[0].label ?? main.name;
  name = cap(name.replace(/^(województwo|obwód|prowincja|region|stan|kraj|dystrykt|hrabstwo|departament|gubernatorstwo|wilajet|ostan|parafia|kanton|okręg|prefektura|muhafaza)\s+(?=\S)/i, (m, w) => (/^(województwo|prowincja|wilajet|ostan|hrabstwo|prefektura|muhafaza|dystrykt|departament|gubernatorstwo|stan)$/i.test(w) ? '' : m)));
  regions.set(id, { id, c: c.id, name: R.REGION_NAMES[id] ?? R.tidy(c.id, name) });
  for (const k of ks) k.rid = id;
}
const seen = {};
for (const r of regions.values()) (seen[`${r.c}|${r.name}`] ??= []).push(r);
for (const g of Object.values(seen)) if (g.length > 1) console.warn('  powtórzona nazwa:', g.map((r) => `${r.id} = ${r.name}`).join('; '));
for (const id of Object.keys(R.REGION_NAMES)) if (!regions.has(id)) console.warn('  nieznany region w REGION_NAMES:', id);
step(`${regions.size} regionów, ${countries.size} krajów i terytoriów, ONZ: ${un}`);

/* ---------- 4. Geometria: scalenie, uproszczenie, TopoJSON ---------- */
const input = { type: 'FeatureCollection', features: kept.map((k) => ({ type: 'Feature', properties: { id: k.rid, c: k.c }, geometry: k.f.geometry })) };
const lakes = read('ne_50m_lakes.geojson');
lakes.features = lakes.features.filter((f) => f.properties.scalerank <= 1).map((f) => ({ type: 'Feature', properties: {}, geometry: f.geometry }));
const out = await mapshaper.applyCommands(
  '-i in.json snap -dissolve id copy-fields=c -simplify weighted keep-shapes interval=1400 -clean rewind -rename-layers regions ' +
  '-dissolve c + name=countries -each target=countries "id=c" -filter-fields target=countries id -filter-fields target=regions id ' +
  '-o target=regions,countries world.topo.json format=topojson quantization=60000',
  { 'in.json': JSON.stringify(input) });
const topoBuf = out['world.topo.json'];
fs.writeFileSync(path.join(WEB, 'world.topo.json'), topoBuf);
const lk = await mapshaper.applyCommands('-i l.json -simplify weighted keep-shapes interval=1500 -o lakes.topo.json format=topojson quantization=20000', { 'l.json': JSON.stringify(lakes) });
fs.writeFileSync(path.join(WEB, 'lakes.topo.json'), Object.values(lk)[0]);
step(`mapa: ${(topoBuf.length / 1e6).toFixed(2)} MB`);

/* ---------- 5. Punkty etykiet, powierzchnia, małe obszary ---------- */
const topo = JSON.parse(topoBuf);
const regF = feature(topo, topo.objects.regions).features;
const polys = (g) => (!g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : (g.geometries ?? []).flatMap(polys));
const planar = (ring) => { let s = 0; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) s += (ring[j][0] + ring[i][0]) * (ring[j][1] - ring[i][1]); return Math.abs(s / 2); };
const KM2 = 6371.0088 ** 2;
const RAD = Math.PI / 180;
const sphere = (ring) => { let q = 0; for (let i = 1; i < ring.length; i++) q += (ring[i][0] - ring[i - 1][0]) * RAD * (2 + Math.sin(ring[i][1] * RAD) + Math.sin(ring[i - 1][1] * RAD)); return Math.abs(q / 2); };
const bboxes = new Map();
for (const f of regF) {
  const r = regions.get(f.properties.id);
  let ps = polys(f.geometry);
  if (!ps.length) ps = kept.filter((k) => k.rid === r.id).flatMap((k) => polys(k.f.geometry)); // np. Watykan znika przy upraszczaniu; na mapie pokazuje go punkt
  const big = ps.reduce((a, b) => (planar(b[0]) * Math.cos((b[0][0][1] * Math.PI) / 180) > planar(a[0]) * Math.cos((a[0][0][1] * Math.PI) / 180) ? b : a));
  const pt = polylabel(big, Math.min(0.01, Math.sqrt(planar(big[0])) / 20));
  r.p = [+pt[0].toFixed(3), +pt[1].toFixed(3)];
  const a = ps.reduce((q, p) => q + p.reduce((u, ring, i) => u + (i ? -1 : 1) * sphere(ring), 0), 0);
  r.km = Math.round(a * KM2);
  bboxes.set(r.id, big[0].reduce((q, [x, y]) => [Math.min(q[0], x), Math.min(q[1], y), Math.max(q[2], x), Math.max(q[3], y)], [180, 90, -180, -90]));
}
for (const c of countries.values()) {
  const rs = [...regions.values()].filter((r) => r.c === c.id && r.p);
  c.km = rs.reduce((s, r) => s + r.km, 0);
  const big = rs.reduce((a, b) => (b.km > a.km ? b : a), rs[0]);
  c.p = c.lx != null ? [+c.lx.toFixed(2), +c.ly.toFixed(2)] : big.p;
  // ramka głównej części kraju (bez odległych wysp i bez skoku przez antymeridian)
  let b = null;
  for (const r of rs) {
    if (rs.length > 1 && r.km < c.km * 0.004 && geoDistance(r.p, big.p) > 0.25) continue;
    const q = bboxes.get(r.id); if (q[2] - q[0] > 200) continue;
    b = b ? [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[2]), Math.max(b[3], q[3])] : [...q];
  }
  c.b = (b ?? [-180, -85, 180, -60]).map((x) => +x.toFixed(2));
  delete c.lx; delete c.ly;
}

/* ---------- 6. Miasta ---------- */
const places = read('ne_10m_populated_places.geojson').features;
const cities = places.filter((f) => f.properties.SCALERANK <= 7).map((f) => {
  const p = f.properties;
  return [p.NAME_PL || p.NAME, +f.geometry.coordinates[0].toFixed(2), +f.geometry.coordinates[1].toFixed(2), p.SCALERANK, p.FEATURECLA === 'Admin-0 capital' ? 1 : 0];
}).sort((a, b) => a[3] - b[3]);

const cs = [...countries.values()].sort((a, b) => a.name.localeCompare(b.name, 'pl'));
const rs = [...regions.values()].sort((a, b) => a.c.localeCompare(b.c) || a.name.localeCompare(b.name, 'pl'));
fs.writeFileSync(path.join(WEB, 'meta.json'), JSON.stringify({ continents: R.CONTINENTS, countries: cs, regions: rs }));
fs.writeFileSync(path.join(WEB, 'cities.json'), JSON.stringify(cities));
fs.writeFileSync(path.join(SERVER, 'index.json'), JSON.stringify({
  countries: Object.fromEntries(cs.map((c) => [c.id, c.un ? 1 : 0])), regions: Object.fromEntries(rs.map((r) => [r.id, r.c]))
}));
step('gotowe');
