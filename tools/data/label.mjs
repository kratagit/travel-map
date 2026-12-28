// Punkt, w którym nazwa obszaru wygląda na wyśrodkowaną.
const RAD = Math.PI / 180, flat = ([x, y]) => [x, Math.log(Math.tan(Math.PI / 4 + (Math.max(-84, Math.min(84, y)) * RAD) / 2)) / RAD], back = (y) => (2 * Math.atan(Math.exp(y * RAD)) - Math.PI / 2) / RAD;

/** Proporcje napisu po złamaniu na najwyżej dwa wiersze, tak jak na mapie. */
function shape(name) {
  let rows = [name];
  if (name.length > 13) { const cuts = [...name.matchAll(/[ -]/g)].map((m) => [name.slice(0, m.index + 1).trim(), name.slice(m.index + 1)]); if (cuts.length) rows = cuts.reduce((a, b) => (Math.max(...b.map((t) => t.length)) < Math.max(...a.map((t) => t.length)) ? b : a)); }
  return Math.max(1.2, Math.min(4, (Math.max(...rows.map((t) => t.length)) * 0.52) / (rows.length * 1.15)));
}

/** Wielokąt [obrys, otwory...] w stopniach -> [długość, szerokość]. */
export function label(polygon, name) {
  // Odwzorowanie takie jak na mapie, z osią X ściśniętą o proporcje napisu: miejsce na napis to wtedy zwykły kwadrat.
  const k = shape(name), rings = polygon.map((r) => r.map((p) => { const [x, y] = flat(p); return [x / k, y]; })), edges = rings.flatMap((r) => r.slice(1).map((b, i) => [...r[i], ...b]));
  const inside = (x, y) => { let c = false; for (const [ax, ay, bx, by] of edges) if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) c = !c; return c; };
  const room = (x, y) => {
    if (!inside(x, y)) return 0; let best = Infinity;
    for (const [ax, ay, bx, by] of edges) {
      const X = ax - x, Y = ay - y, dx = bx - ax, dy = by - ay; if (Math.max(Math.min(Math.abs(X), Math.abs(X + dx)) * (X * (X + dx) > 0), Math.min(Math.abs(Y), Math.abs(Y + dy)) * (Y * (Y + dy) > 0)) >= best) continue;
      for (const t of [0, 1, -X / dx, -Y / dy, (X - Y) / (dy - dx), -(X + Y) / (dx + dy)]) if (t >= 0 && t <= 1) best = Math.min(best, Math.max(Math.abs(X + t * dx), Math.abs(Y + t * dy)));
    }
    return best;
  };
  let area = 0, cx = 0, cy = 0; const [ox, oy] = rings[0][0];
  for (const r of rings) for (let i = 1; i < r.length; i++) { const ax = r[i - 1][0] - ox, ay = r[i - 1][1] - oy, bx = r[i][0] - ox, by = r[i][1] - oy, w = ax * by - bx * ay; area += w; cx += (ax + bx) * w; cy += (ay + by) * w; }
  const mid = area ? [cx / (3 * area) + ox, cy / (3 * area) + oy] : [ox, oy];

  const xs = rings[0].map((p) => p[0]), ys = rings[0].map((p) => p[1]), W = Math.min(...xs), S = Math.min(...ys), w = Math.max(...xs) - W, h = Math.max(...ys) - S, N = 30, spots = [[...mid, room(...mid)]];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = W + ((i + 0.5) * w) / N, y = S + ((j + 0.5) * h) / N; spots.push([x, y, room(x, y)]); }
  const top = spots.reduce((a, b) => (b[2] > a[2] ? b : a)); if (!top[2]) return polygon[0][0];
  // Najbliżej środka ciężkości, ale tam, gdzie jest przynajmniej 60% największego dostępnego miejsca.
  const far = ([x, y]) => Math.hypot((x - mid[0]) * k, y - mid[1]), [x, y] = spots.filter((s) => s[2] >= 0.6 * top[2]).reduce((a, b) => (far(b) < far(a) ? b : a));
  return [x * k, back(y)];
}
