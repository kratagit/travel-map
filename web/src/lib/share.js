/* Pliki do wysłania: wycinki mapy wokół zaznaczonych miejsc, składane w kolaż, zdjęcie albo PDF.
   Wszystko powstaje w przeglądarce z danych, które i tak są już wczytane. */
import { geoAzimuthalEqualArea, geoDistance, geoEqualEarth, geoPath } from 'd3-geo';
import { feature, mesh } from 'topojson-client';
import { countries, country, loadMap, region, regionsOf } from './data.js';
import { PAL } from './palette.js';
import { makePdf } from './pdf.js';

const RAD = Math.PI / 180, KM = 111.2, TITLE = 'Odwiedzone miejsca';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sum = (a) => a.reduce((n, v) => n + v, 0);

/* ---------- Geometria ---------- */

/** Najmniejsze z grubsza koło na kuli, które obejmuje punkty: szybki test, czy coś w ogóle trafi na wycinek. */
function cap(points) {
  let x = 0, y = 0, z = 0; const v = points.map(([a, b]) => { const c = Math.cos(b * RAD), p = [c * Math.cos(a * RAD), c * Math.sin(a * RAD), Math.sin(b * RAD)]; x += p[0]; y += p[1]; z += p[2]; return p; });
  const n = Math.hypot(x, y, z) || 1; x /= n; y /= n; z /= n;
  let low = 1; for (const p of v) low = Math.min(low, p[0] * x + p[1] * y + p[2] * z);
  return { at: [Math.atan2(y, x) / RAD, Math.asin(clamp(z, -1, 1)) / RAD], r: Math.acos(clamp(low, -1, 1)) };
}
const polygons = (g) => (!g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.coordinates);
/** Linie bez sztucznych krawędzi na linii zmiany daty i na biegunie. */
const lines = (g) => g.coordinates.flatMap((l) => {
  const out = [[]]; const edge = (a, b) => (Math.abs(a[0]) > 179.98 && Math.abs(b[0]) > 179.98) || (a[1] < -89.9 && b[1] < -89.9);
  l.forEach((p, i) => { if (i && edge(l[i - 1], p)) out.push([]); out.at(-1).push(p); });
  return out.filter((c) => c.length > 1);
}).map((coordinates) => ({ type: 'LineString', coordinates, cap: cap(coordinates) }));

let atlas;
/** Kształty przygotowane do rysowania (raz na sesję). */
const loadAtlas = () => (atlas ??= loadMap().then(([world, lakes]) => {
  const shapes = (topo, o) => feature(topo, o).features.map((f) => ({ id: f.properties?.id, shape: f.geometry, cap: f.geometry && cap(polygons(f.geometry).flatMap((p) => p[0])) })).filter((s) => s.shape);
  const by = (list) => new Map(list.map((s) => [s.id, s])), inner = new Map();
  return {
    countries: by(shapes(world, world.objects.countries)), regions: by(shapes(world, world.objects.regions)), lakes: shapes(lakes, Object.values(lakes.objects)[0]), borders: lines(mesh(world, world.objects.countries)),
    /** Granice regionów wewnątrz jednego kraju. */
    inside(id) { if (!inner.has(id)) inner.set(id, lines(mesh(world, { type: 'GeometryCollection', geometries: world.objects.regions.geometries.filter((g) => region.get(g.properties.id).c === id) }, (a, b) => a !== b))); return inner.get(id); }
  };
}).catch((e) => { atlas = null; throw e; }));

/* ---------- Obszary ---------- */

// Ramka [zachód, południe, wschód, północ] w stopniach; długość liczona względem punktu odniesienia, więc działa też na linii zmiany daty.
const turn = (x, to) => x - 360 * Math.round((x - to) / 360), mid = (b) => (b[0] + b[2]) / 2;
const frame = (points, ref) => points.reduce((b, [x, y]) => { const a = turn(x, ref); return [Math.min(b[0], a), Math.min(b[1], y), Math.max(b[2], a), Math.max(b[3], y)]; }, [Infinity, Infinity, -Infinity, -Infinity]);
const beside = (a, b) => { const d = turn(mid(b), mid(a)) - mid(b); return [b[0] + d, b[1], b[2] + d, b[3]]; };
const join = (a, b) => { const c = beside(a, b); return [Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.max(a[2], c[2]), Math.max(a[3], c[3])]; };
const span = (b) => Math.hypot((b[2] - b[0]) * Math.cos(((b[1] + b[3]) / 2) * RAD), b[3] - b[1]) * KM;
const room = (b) => Math.max(20, (b[2] - b[0]) * Math.cos(((b[1] + b[3]) / 2) * RAD) * KM) * Math.max(20, (b[3] - b[1]) * KM);
const gap = (a, b) => { const c = beside(a, b), y = Math.max(0, c[1] - a[3], a[1] - c[3]), x = Math.max(0, c[0] - a[2], a[0] - c[2]); return Math.hypot(x * Math.cos(((a[1] + a[3] + c[1] + c[3]) / 4) * RAD), y) * KM; };

/** Główna część kraju lub regionu: odległe, małe wyspy nie rozciągają wycinka. */
function core(shape, p) {
  const parts = polygons(shape).map(([ring]) => { const box = frame(ring, ring[0][0]); let a = 0; for (let i = 1; i < ring.length; i++) a += (turn(ring[i][0], ring[i - 1][0]) - ring[i - 1][0]) * (ring[i][1] + ring[i - 1][1]); return { ring, box, area: Math.abs(a) * Math.cos(((box[1] + box[3]) / 2) * RAD) }; }).sort((a, b) => b.area - a.area);
  if (!parts.length) return { points: [p], box: [p[0], p[1], p[0], p[1]] };
  const [main] = parts, near = Math.max(250, 0.12 * span(main.box)); let box = main.box; const points = [...main.ring];
  for (const q of parts.slice(1)) if (q.area > 0.4 * main.area || (q.area > 0.08 * main.area && gap(box, q.box) < near)) { box = join(box, q.box); points.push(...q.ring); }
  return { points, box };
}

const few = (names) => (names.length > 4 ? `${names.slice(0, 3).join(', ')} i inne` : names.join(', ')), plainName = (r) => r.name.replace(/ \(.*\)$/, '');

/** Co jest odwiedzone przy danym podziale. Kraj bez wskazanych regionów liczy się w całości, tak jak w statystykach. */
function places(visits, level) {
  const out = [];
  for (const c of countries) {
    const rs = regionsOf.get(c.id).filter((r) => visits[r.id]?.s === 'visited'); if (!rs.length && visits[c.id]?.s !== 'visited') continue;
    out.push({ c, whole: level === 'kraje' || !rs.length || rs.length === regionsOf.get(c.id).length && rs.length === 1, rs });
  }
  return out;
}

/** Grupuje odwiedzone miejsca w obszary: bliskie trafiają na jeden wycinek, dalekie dostają własny. */
export async function findAreas(visits, level) {
  const [A] = await Promise.all([loadAtlas(), loadFonts()]), units = places(visits, level).flatMap((v) => (v.whole ? [{ v, id: v.c.id, ...core(A.countries.get(v.c.id)?.shape, v.c.p) }] : v.rs.map((r) => ({ v, id: r.id, ...core(A.regions.get(r.id)?.shape, r.p) }))));
  const groups = units.map((u) => ({ box: u.box, units: [u], full: room(u.box) }));
  for (;;) {
    // Najpierw najbliższa para. Nie łączymy, jeśli wycinek pokazywałby głównie to, co leży pomiędzy; w obrębie jednego kraju wystarcza bliskość.
    let best = null;
    for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) {
      const a = groups[i], b = groups[j], d = gap(a.box, b.box); if (d >= (best?.d ?? 600)) continue;
      const near = d < clamp(0.35 * Math.max(span(a.box), span(b.box)), 250, 600) && (d < 60 || (a.full + b.full) / room(join(a.box, b.box)) > 0.3);
      if (near || a.units.some((u) => b.units.some((w) => w.v === u.v))) best = { d, i, j };
    }
    if (!best) break;
    const a = groups[best.i], [b] = groups.splice(best.j, 1); groups[best.i] = { box: join(a.box, b.box), units: [...a.units, ...b.units], full: a.full + b.full };
  }
  const list = groups.map(({ box, units }) => {
    const points = units.flatMap((u) => u.points), names = new Map(); for (const u of units) names.set(u.v.c, (names.get(u.v.c) ?? 0) + (u.v.whole ? u.v.c.km : region.get(u.id).km));
    // Dwa kroki: najpierw środek ramki, potem poprawka na prawdziwy środek po zrzutowaniu.
    let at = [mid(box), (box[1] + box[3]) / 2], b;
    for (let i = 0; i < 2; i++) {
      const p = geoAzimuthalEqualArea().rotate([-at[0], -at[1]]).scale(1).translate([0, 0]); b = [Infinity, Infinity, -Infinity, -Infinity];
      for (const q of points) { const [x, y] = p(q); b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]; }
      if (!i) at = p.invert([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]) ?? at;
    }
    const w = Math.max(b[2] - b[0], 0.045), h = Math.max(b[3] - b[1], 0.045), top = [...names].sort((p, q) => q[1] - p[1]).map(([c]) => c.name);
    return { id: units.map((u) => u.id).sort().join(), name: few(top), regions: units.filter((u) => !u.v.whole).map((u) => plainName(region.get(u.id))), at, off: [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], w, h, size: Math.hypot(w, h), many: units.length };
  }).sort((a, b) => b.size - a.size);
  // Dwa wycinki z tego samego kraju rozróżniamy nazwami regionów.
  const twice = new Set(list.map((a) => a.name).filter((n, i, all) => all.indexOf(n) !== i));
  for (const a of list) if (twice.has(a.name) && a.regions.length) a.name += ` (${few(a.regions)})`;
  return list;
}

/* ---------- Rysowanie ---------- */

const font = (g, size, weight = 500) => (g.font = `${weight} ${size}px Barlow`);
const SMALL = 6000;

/** Pomija punkty bliższe niż `e`, żeby plik był lekki. */
function thin(g, e) {
  let x = 0, y = 0, held = null; const flush = () => { if (held) g.lineTo(...held); held = null; };
  return { beginPath() {}, arc() {}, flush, moveTo(a, b) { flush(); g.moveTo((x = a), (y = b)); }, lineTo(a, b) { if (Math.abs(a - x) < e && Math.abs(b - y) < e) held = [a, b]; else { held = null; g.lineTo((x = a), (y = b)); } }, closePath() { held = null; g.closePath(); } };
}
function round(g, x, y, w, h, r) {
  const k = r * 0.4477, X = x + w, Y = y + h; g.beginPath(); g.moveTo(x + r, y); g.lineTo(X - r, y); g.bezierCurveTo(X - k, y, X, y + k, X, y + r); g.lineTo(X, Y - r); g.bezierCurveTo(X, Y - k, X - k, Y, X - r, Y);
  g.lineTo(x + r, Y); g.bezierCurveTo(x + k, Y, x, Y - k, x, Y - r); g.lineTo(x, y + r); g.bezierCurveTo(x, y + k, x + k, y, x + r, y); g.closePath();
}
function circle(g, x, y, r) { const k = r * 0.5523; g.beginPath(); g.moveTo(x + r, y); g.bezierCurveTo(x + r, y + k, x + k, y + r, x, y + r); g.bezierCurveTo(x - k, y + r, x - r, y + k, x - r, y); g.bezierCurveTo(x - r, y - k, x - k, y - r, x, y - r); g.bezierCurveTo(x + k, y - r, x + r, y - k, x + r, y); g.closePath(); }

/** Łamie długą nazwę na dwa możliwie równe wiersze. */
function wrap(g, name, max) {
  if (g.measureText(name).width <= max) return [name];
  const cuts = [...name.matchAll(/[ -]/g)].map((m) => [name.slice(0, m.index + (m[0] === '-' ? 1 : 0)), name.slice(m.index + 1)]).filter(([a, b]) => a && b);
  if (!cuts.length) return [name];
  const wide = (c) => Math.max(...c.map((t) => g.measureText(t).width)); return cuts.reduce((a, b) => (wide(b) < wide(a) ? b : a));
}

/** Rysuje jeden wycinek (albo cały świat, gdy `area` jest puste) w podanym prostokącie. */
function drawMap(g, A, { area, x, y, w, h }, { visits, level, pal, fine }) {
  let proj, seen = () => true;
  if (area) {
    const pad = 0.07 * Math.min(w, h) + 4, k = Math.min((w - 2 * pad) / area.w, (h - 2 * pad) / area.h);
    proj = geoAzimuthalEqualArea().rotate([-area.at[0], -area.at[1]]).scale(k).translate([x + w / 2 - k * area.off[0], y + h / 2 - k * area.off[1]]).precision(0.4);
    const at = proj.invert([x + w / 2, y + h / 2]) ?? area.at, far = Math.max(...[[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map((c) => { const q = proj.invert(c); return q && q.every(Number.isFinite) ? geoDistance(at, q) : Math.PI; }));
    proj.clipAngle(Math.min(150, (far / RAD) * 1.2 + 2)).clipExtent([[x - 3, y - 3], [x + w + 3, y + h + 3]]);
    seen = (s) => geoDistance(at, s.cap.at) < far + s.cap.r;
  } else proj = geoEqualEarth().rotate([-11, 0]).precision(0.3).fitExtent([[x, y], [x + w, y + h]], { type: 'Sphere' });

  const pen = thin(g, fine), path = geoPath(proj, pen), plain = geoPath(proj);
  const trace = (list) => { g.beginPath(); for (const s of list) path(s.shape ?? s); pen.flush(); };
  const paint = (list, color) => { const l = list.filter((s) => s && seen(s)); if (l.length) { trace(l); g.fillStyle = color; g.fill(); } };
  const rule = (list, color, width) => { const l = list.filter(seen); if (l.length) { trace(l); g.strokeStyle = color; g.lineWidth = width; g.stroke(); } };

  const been = places(visits, level), split = been.filter((v) => !v.whole), close = area ? 1 : 0.6;
  g.save();
  if (area) round(g, x, y, w, h, 7); else trace([{ type: 'Sphere' }]);
  g.clip(); g.fillStyle = pal.sea; g.fill();
  paint([...A.countries.values()], pal.land);
  paint(split.map((v) => A.countries.get(v.c.id)), pal.tint);
  paint(been.flatMap((v) => (v.whole ? [A.countries.get(v.c.id)] : v.rs.map((r) => A.regions.get(r.id)))), pal.visited);
  paint(A.lakes, pal.sea);
  if (level === 'regiony') rule(split.flatMap((v) => A.inside(v.c.id)), pal.line, 0.5 * close);
  rule(A.borders, pal.border, 0.8 * close);

  /* Napisy (tylko na wycinkach): najpierw odwiedzone, potem sąsiedzi; ten, który by się nakładał, odpada. */
  const taken = [], inside = ([a, b]) => a > x && b > y && a < x + w && b < y + h;
  const put = (name, [px, py], { size, weight, color, halo, aside, tries = [0, -0.8, 0.8] }) => {
    font(g, size, weight); const rows = wrap(g, name, size * 7.5), tw = Math.max(...rows.map((r) => g.measureText(r).width)), th = rows.length * size * 1.08;
    const spots = aside ? [[aside + tw / 2, 0], [-aside - tw / 2, 0], [0, -aside - th / 2], [0, aside + th / 2]] : tries.map((d) => [0, d * size]);
    for (const [dx, dy] of spots) {
      const b = [px + dx - tw / 2 - 1.5, py + dy - th / 2 - 1, px + dx + tw / 2 + 1.5, py + dy + th / 2 + 1];
      if (b[0] < x + 3 || b[1] < y + 3 || b[2] > x + w - 3 || b[3] > y + h - 3 || taken.some((t) => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1])) continue;
      taken.push(b); g.textAlign = 'center'; g.lineJoin = 'round';
      rows.forEach((r, i) => { const by = py + dy - th / 2 + size * (0.86 + 1.08 * i); g.strokeStyle = halo; g.lineWidth = size * 0.26; g.strokeText(r, px + dx, by); g.fillStyle = color; g.fillText(r, px + dx, by); });
      return true;
    }
    return false;
  };
  const dots = [], big = [];
  for (const v of been) for (const u of v.whole ? [v.c] : v.rs) {
    const at = proj(u.p); if (!at || !inside(at)) continue;
    const s = (v.whole ? A.countries : A.regions).get(u.id), b = s && plain.bounds(s.shape), d = b ? Math.hypot(b[1][0] - b[0][0], b[1][1] - b[0][1]) : 0, tiny = d < 6 && (v.whole || v.c.km < SMALL || u.km < 500);
    const name = v.whole ? v.c.name : regionsOf.get(v.c.id).length > 1 ? plainName(u) : v.c.name;
    if (tiny) { circle(g, ...at, 2.2 * Math.max(close, 0.8)); g.fillStyle = pal.visited; g.fill(); g.strokeStyle = pal.halo; g.lineWidth = 0.7; g.stroke(); taken.push([at[0] - 2.5, at[1] - 2.5, at[0] + 2.5, at[1] + 2.5]); }
    (tiny ? dots : big).push({ v, name, at, d });
  }
  // Cały świat jest bez napisów, bo zasłaniałyby zaznaczenia; kraje są wypisane pod mapą.
  if (area) {
    const named = new Set(), green = { color: pal.onvisited, halo: pal.visited }, quiet = { color: pal.ink, halo: pal.halo };
    // Nazwa małej wyspy stoi obok, żeby jej nie zasłonić.
    const style = (d) => (d < 26 ? { ...quiet, aside: d * 0.45 + 3 } : green);
    big.sort((a, b) => b.v.whole - a.v.whole || b.d - a.d);
    for (const { v, name, at, d } of big) if (d > (v.whole ? 9 : 12) && put(name, at, { size: v.whole ? clamp(d / 11, 7, 11) : clamp(d / 9, 6.6, 8.4), weight: v.whole ? 600 : 500, ...style(d) })) named.add(v.c.id);
    for (const { v, name, at } of dots) if (put(name, at, { size: 7.4, weight: 500, aside: 4, ...quiet })) named.add(v.c.id);
    for (const v of split) if (!named.has(v.c.id)) { const at = proj(v.c.p); if (at && inside(at)) put(v.c.name, at, { size: 8.6, weight: 600, ...quiet, tries: [0, -1.2, 1.2, -2.4, 2.4] }); }
    const skip = new Set(been.map((v) => v.c.id));
    const others = [...A.countries.values()].filter((s) => !skip.has(s.id) && seen(s)).map((s) => ({ s, area: plain.area(s.shape) })).filter((n) => n.area > 260).sort((a, b) => b.area - a.area);
    for (const { s } of others) { const p = proj(country.get(s.id).p), at = p && inside(p) ? p : plain.centroid(s.shape); if (at.every(Number.isFinite)) put(country.get(s.id).name, at, { size: 7.8, weight: 500, color: pal.soft, halo: pal.land }); }
  }
  g.restore();
  if (area) round(g, x, y, w, h, 7); else trace([{ type: 'Sphere' }]);
  g.strokeStyle = pal.border; g.lineWidth = 0.6; g.stroke();
}

/* ---------- Układ strony ---------- */

const EDGE = 26, HEAD = 34, GAP = 13, CAPTION = 17;

/** Wszystkie podziały listy na kolejne wiersze; przy długiej liście tylko te w miarę równe. */
function splits(n) {
  if (n <= 9) return Array.from({ length: 2 ** (n - 1) }, (_, m) => { const rows = [[0]]; for (let i = 1; i < n; i++) if ((m >> (i - 1)) & 1) rows.push([i]); else rows.at(-1).push(i); return rows; });
  return Array.from({ length: n }, (_, r) => { const rows = Array.from({ length: r + 1 }, () => []); for (let i = 0; i < n; i++) rows[Math.floor((i * (r + 1)) / n)].push(i); return rows; });
}

/** Układa wycinki w kolaż: wiersze na pełną szerokość, a obszary większe i z większą liczbą miejsc dostają więcej miejsca. */
function collage(areas, W, H) {
  const ratio = areas.map((a) => clamp(a.w / a.h, 0.62, 1.9)), share = areas.map((a) => a.size ** 0.6 * a.many ** 0.35), all = sum(share), inner = W - 2 * EDGE; let best;
  for (const rows of splits(areas.length)) {
    const high = rows.map((r) => (inner - GAP * (r.length - 1)) / sum(r.map((i) => ratio[i]))), rest = EDGE + HEAD + rows.length * CAPTION + (rows.length - 1) * GAP + EDGE - 8;
    const free = H ? H - rest : clamp(sum(high) + rest, W / 1.6, W / 0.8) - rest; if (free < rows.length * 40) continue;
    const f = free / sum(high), size = rows.flatMap((r, j) => r.map((i) => [i, ratio[i] * high[j] ** 2])), total = sum(size.map((s) => s[1]));
    const cost = 3 * Math.log(f) ** 2 + sum(size.map(([i, s]) => Math.log(s / total / (share[i] / all)) ** 2)) / areas.length;
    if (!best || cost < best.cost) best = { cost, rows, high: high.map((v) => v * f), H: rest + free };
  }
  let y = EDGE + HEAD; const maps = [];
  best.rows.forEach((r, j) => { let x = EDGE; const part = (inner - GAP * (r.length - 1)) / sum(r.map((i) => ratio[i])); for (const i of r) { const w = ratio[i] * part; maps.push({ area: areas[i], x, y, w, h: best.high[j] }); x += w + GAP; } y += best.high[j] + CAPTION + GAP; });
  return { W, H: best.H, cost: best.cost, title: TITLE, maps, captions: true };
}

const A4 = [595.28, 841.89];
const single = (area) => { const [W, H] = area.w >= area.h ? [A4[1], A4[0]] : A4; return { W, H, title: area.name, maps: [{ area, x: EDGE, y: EDGE + HEAD, w: W - 2 * EDGE, h: H - 2 * EDGE - HEAD }] }; };

const LIST = 10.5, ROW = 16;
let pencil;
/** Odwiedzone kraje złożone w wiersze na szerokość strony. */
function roll(visits, width) {
  const g = (pencil ??= document.createElement('canvas').getContext('2d')), rows = ['']; font(g, LIST);
  const names = places(visits, 'kraje').map((v) => v.c.name).sort((a, b) => a.localeCompare(b, 'pl'));
  names.forEach((n, i) => { const t = n + (i < names.length - 1 ? ',' : ''), next = rows.at(-1) ? `${rows.at(-1)} ${t}` : t; if (rows.at(-1) && g.measureText(next).width > width) rows.push(t); else rows[rows.length - 1] = next; });
  return rows;
}
/** Cały świat: mapa bez napisów, a pod nią lista krajów. */
function globe(visits, W, H) {
  const w = W - 2 * EDGE, h = w / 2.0547, rows = roll(visits, w), under = 12 + rows.length * ROW, top = EDGE + HEAD, y = H ? top + Math.max(0, (H - top - EDGE - h - under) / 2) : top;
  return { W, H: H ?? top + h + under + EDGE - 6, title: TITLE, maps: [{ area: null, x: EDGE, y, w, h }], list: { rows, y: y + h + 12 } };
}

/** Strony pliku: zdjęcie ma jedną, PDF najpierw całość, a potem każdy obszar osobno. */
export function plan(areas, { scope, format, visits }) {
  if (scope === 'swiat') return [format === 'pdf' ? globe(visits, A4[1], A4[0]) : globe(visits, 1100)];
  if (format !== 'pdf') return [collage(areas, 842)];
  const first = [collage(areas, A4[1], A4[0]), collage(areas, A4[0], A4[1])].sort((a, b) => a.cost - b.cost)[0];
  return areas.length > 1 ? [first, ...areas.map(single)] : [first];
}

function drawPage(g, A, page, opt) {
  const { pal } = opt; g.beginPath(); g.moveTo(0, 0); g.lineTo(page.W, 0); g.lineTo(page.W, page.H); g.lineTo(0, page.H); g.closePath(); g.fillStyle = pal.paper; g.fill();
  g.textAlign = 'left'; g.fillStyle = pal.ink; font(g, 19, 600); g.fillText(page.title, EDGE, EDGE + 16);
  for (const m of page.maps) {
    drawMap(g, A, m, opt);
    if (page.captions) { g.textAlign = 'left'; g.fillStyle = pal.soft; font(g, 9.4, 500); let t = m.area.name; while (g.measureText(t).width > m.w && t.includes(',')) t = t.slice(0, t.lastIndexOf(',')).replace(/ i inne$/, '') + ' i inne'; g.fillText(t, m.x + 1, m.y + m.h + 12.5); }
  }
  if (page.list) { g.textAlign = 'left'; g.fillStyle = pal.ink; font(g, LIST); page.list.rows.forEach((t, i) => g.fillText(t, EDGE, page.list.y + ROW * i + LIST)); }
}

const loadFonts = () => Promise.all(['500', '600'].map((w) => document.fonts.load(`${w} 20px Barlow`, 'Łódź Aż')));
const options = ({ visits, level, dark }) => ({ visits, level, pal: PAL[dark ? 'dark' : 'light'] });

/** Rysuje stronę na płótnie o podanej szerokości w pikselach. */
export async function paint(canvas, page, opt, width) {
  const A = await loadAtlas(), k = width / page.W; await loadFonts();
  canvas.width = Math.round(width); canvas.height = Math.round(page.H * k);
  const g = canvas.getContext('2d'); g.fillStyle = options(opt).pal.paper; g.fillRect(0, 0, canvas.width, canvas.height); g.setTransform(k, 0, 0, k, 0, 0); g.lineCap = g.lineJoin = 'round'; drawPage(g, A, page, { ...options(opt), fine: 0.4 / k });
}

/** Gotowy plik do pobrania lub wysłania. */
export async function makeFile(pages, opt, format, name) {
  if (format === 'pdf') { const A = await loadAtlas(), o = { ...options(opt), fine: pages[0].maps[0].area ? 0.12 : 0.25 }; return new File([await makePdf(TITLE, pages.map((p) => ({ w: p.W, h: p.H, draw: (g) => drawPage(g, A, p, o) })))], `${name}.pdf`, { type: 'application/pdf' }); }
  const canvas = document.createElement('canvas'); await paint(canvas, pages[0], opt, pages[0].W * 3);
  const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/png')); if (!blob) throw new Error('Nie udało się utworzyć zdjęcia.');
  return new File([blob], `${name}.png`, { type: 'image/png' });
}
