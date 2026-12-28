<script>
  import { onMount } from 'svelte';
  import { feature } from 'topojson-client';
  import { countries, loadMap, region, regionsOf } from './data.js';
  import { store } from './store.svelte.js';
  import Flag from './Flag.svelte';

  const nf = new Intl.NumberFormat('pl-PL', { useGrouping: 'always' }), about = (km) => `około ${nf.format(+km.toPrecision(km < 1000 ? 2 : 3))}`;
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
  /** Najdalej wysunięte miejsca, liczone z granic, a nie ze środków. */
  const edges = $derived.by(() => {
    if (!world || spots.length < 2) return [];
    const left = new Set(spots.map((s) => s.id)), box = new Map();
    for (const k of ['regions', 'countries']) {
      const geometries = world.objects[k].geometries.filter((g) => left.has(g.properties.id));
      for (const f of feature(world, { type: 'GeometryCollection', geometries }).features) {
        const b = [180, 90, -180, -90], walk = (a) => { if (typeof a[0] !== 'number') return a.forEach(walk); b[0] = Math.min(b[0], a[0]); b[1] = Math.min(b[1], a[1]); b[2] = Math.max(b[2], a[0]); b[3] = Math.max(b[3], a[1]); };
        walk(f.geometry?.coordinates ?? []); left.delete(f.properties.id);
        if (b[0] <= b[2]) box.set(f.properties.id, b);
      }
    }
    // Bardzo małe obszary nie mają kształtu, a te na linii zmiany daty mają go po obu stronach mapy: wtedy liczy się środek.
    const at = ({ id, p }) => { const b = box.get(id) ?? [...p, ...p]; return b[2] - b[0] > 180 ? [p[0], b[1], p[0], b[3]] : b; };
    const top = (i, sign) => spots.reduce((a, s) => { const v = at(s)[i] * sign; return !a || v > a.v ? { v, s } : a; }, null).s;
    return [['północ', top(3, 1)], ['południe', top(1, -1)], ['wschód', top(2, 1)], ['zachód', top(0, -1)]];
  });
  const apart = $derived.by(() => {
    if (spots.length < 2) return null;
    const v = spots.map(({ p: [x, y] }) => { const a = (x * Math.PI) / 180, b = (y * Math.PI) / 180, c = Math.cos(b); return [c * Math.cos(a), c * Math.sin(a), Math.sin(b)]; });
    let low = 2, pair = null;
    for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) { const d = v[i][0] * v[j][0] + v[i][1] * v[j][1] + v[i][2] * v[j][2]; if (d < low) { low = d; pair = [spots[i], spots[j]]; } }
    return { pair, km: 6371 * Math.acos(Math.max(-1, Math.min(1, low))) };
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
    {#if edges.length}
      <h2>Najdalej na</h2>
      <ul class="rows">{#each edges as [k, s] (k)}<li><button class="row" onclick={() => show(s)}><span class="side">{k}</span><span class="nm">{label(s)}</span><Flag iso={s.c.iso} /></button></li>{/each}</ul>
    {/if}
    {#if apart}
      <h2>Najdalej od siebie</h2>
      <p>{label(apart.pair[0])} i {label(apart.pair[1])}, {about(apart.km)} km</p>
    {/if}
  {/if}
</section>
