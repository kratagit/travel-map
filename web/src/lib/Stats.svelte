<script>
  import { onMount } from 'svelte';
  import { feature } from 'topojson-client';
  import { countries, loadMap, region, regionsOf } from './data.js';
  import { store } from './store.svelte.js';
  import Flag from './Flag.svelte';
  import Icon from './Icon.svelte';

  const nf = new Intl.NumberFormat('pl-PL', { useGrouping: 'always' }), short = (km) => nf.format(+km.toPrecision(km < 1000 ? 2 : 3)), about = (km) => `około ${short(km)}`;
  const been = $derived(countries.filter((c) => store.status.get(c.id) === 'visited'));
  /** Zaznaczone regiony; kraj bez wskazanych regionów liczy się w całości. */
  const spots = $derived(been.flatMap((c) => {
    const all = regionsOf.get(c.id), rs = all.filter((r) => store.visits[r.id]?.s === 'visited');
    return rs.length ? rs.map((r) => ({ id: r.id, name: all.length > 1 ? r.name : c.name, c, p: r.p, km: r.km, part: all.length > 1 })) : [{ id: c.id, name: c.name, c, p: c.p, km: c.km }];
  }));
  const parts = $derived(spots.filter((s) => s.part).length), area = $derived(spots.reduce((n, s) => n + s.km, 0));

  /** Kraj z największą liczbą zaznaczeń; regiony z pozostałych podpisujemy też nazwą kraju. */
  const main = $derived(been.reduce((a, c) => { const n = spots.filter((s) => s.c === c).length; return n > a.n ? { n, c } : a; }, { n: 0 }).c);
  const label = (s) => (s.part && s.c !== main ? `${s.name} (${s.c.name})` : s.name);

  let world = $state.raw(null);
  onMount(() => { loadMap().then(([w]) => (world = w)).catch(() => {}); });
  const vec = ([x, y]) => { const a = (x * Math.PI) / 180, b = (y * Math.PI) / 180, c = Math.cos(b); return [c * Math.cos(a), c * Math.sin(a), Math.sin(b)]; };
  const angle = (dot) => 6371 * Math.acos(Math.max(-1, Math.min(1, dot))), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  const home = $derived(store.home && region.get(store.home.id)), away = $derived(home ? spots.filter((s) => s.id !== home.id && s.id !== home.c) : []);
  /** Najdalej od domu: w ogóle i w każdą stronę świata. */
  const reach = $derived.by(() => {
    if (!world || !away.length) return [];
    const [hx, hy] = store.home.p, hv = vec(store.home.p), left = new Set(away.map((s) => s.id)), box = new Map();
    for (const k of ['regions', 'countries']) {
      const geometries = world.objects[k].geometries.filter((g) => left.has(g.properties.id));
      for (const f of feature(world, { type: 'GeometryCollection', geometries }).features) {
        const b = [180, 90, -180, -90], walk = (a) => { if (typeof a[0] !== 'number') return a.forEach(walk); b[0] = Math.min(b[0], a[0]); b[1] = Math.min(b[1], a[1]); b[2] = Math.max(b[2], a[0]); b[3] = Math.max(b[3], a[1]); };
        walk(f.geometry?.coordinates ?? []); left.delete(f.properties.id);
        if (b[0] <= b[2]) box.set(f.properties.id, b);
      }
    }
    const all = away.map((s) => {
      // Bardzo małe obszary nie mają kształtu, a te na linii zmiany daty mają go po obu stronach mapy: wtedy liczy się środek.
      const [x, y] = s.p, b = box.get(s.id) ?? [x, y, x, y], split = b[2] - b[0] > 180, dx = ((((x - hx) % 360) + 540) % 360) - 180, dy = y - hy;
      return { s, km: angle(dot(hv, vec(s.p))), dx, dy, n: b[3] - hy, so: hy - b[1], e: split ? dx : dx + b[2] - x, w: split ? -dx : x - b[0] - dx };
    });
    // Kierunek liczy się tylko wtedy, gdy środek obszaru naprawdę leży po tej stronie domu.
    const top = (key, ok = () => true) => all.filter(ok).reduce((a, q) => (!a || q[key] > a[key] ? q : a), null);
    return [['ogółem', top('km')], ['północ', top('n', (q) => q.dy > 0)], ['południe', top('so', (q) => q.dy < 0)], ['wschód', top('e', (q) => q.dx > 0)], ['zachód', top('w', (q) => q.dx < 0)]].filter(([, q]) => q);
  });
  const apart = $derived.by(() => {
    if (spots.length < 2) return null;
    const v = spots.map((s) => vec(s.p)); let low = 2, pair = null;
    for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) { const d = dot(v[i], v[j]); if (d < low) { low = d; pair = [spots[i], spots[j]]; } }
    return { pair, km: angle(low) };
  });
  const show = (s) => (region.has(s.id) ? store.showRegion(s.id) : store.showCountry(s.id));
</script>
<section><h1>Statystyki</h1>
  {#if !spots.length}<p class="empty">Zaznacz coś na mapie, a pojawi się tu podsumowanie.</p>
  {:else}
    <dl class="facts">
      <div><dt>Kraje</dt><dd>{nf.format(been.length)}</dd></div>
      {#if parts}<div><dt>Regiony</dt><dd>{nf.format(parts)}</dd></div>{/if}
      <div><dt>Obszar</dt><dd>{about(area)} km²</dd></div>
    </dl>
    {#if home}
      <h2>Najdalej od domu</h2>
      {#if away.length}<ul class="rows">{#each reach as [k, { s, km }] (k)}<li><button class="row" onclick={() => show(s)}><span class="side">{k}</span><span class="nm">{label(s)}</span><span class="dist">{short(km)} km</span><Flag iso={s.c.iso} /></button></li>{/each}</ul>
      {:else}<p class="empty">Zaznacz coś poza domem, a zobaczysz tu odległości.</p>{/if}
    {:else}
      <h2>Najdalej od domu</h2>
      <p>Wskaż dom, a zobaczysz, jak daleko od niego i w którą stronę są Twoje miejsca.</p>
      <button class="btn ask-home" onclick={() => store.pickHome()}><Icon n="home" />Wskaż dom na mapie</button>
    {/if}
    {#if apart}
      <h2>Najdalej od siebie</h2>
      <p>{label(apart.pair[0])} i {label(apart.pair[1])}, {about(apart.km)} km</p>
    {/if}
  {/if}
</section>
