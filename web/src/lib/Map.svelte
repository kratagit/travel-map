<script>
  import { onMount, untrack } from 'svelte';
  import { Map as GLMap, setWorkerCount, setWorkerUrl } from 'maplibre-gl';
  import 'maplibre-gl/dist/maplibre-gl.css';
  import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
  import { feature } from 'topojson-client';
  import { countries, country, loadMap, region, regions, regionsOf } from './data.js';
  import { DETAIL_FROM, groundLayers, loadDetail, nameLayers } from './detail.js';
  import { DEMO } from './api.js';
  import { store } from './store.svelte.js';
  import Icon from './Icon.svelte';

  setWorkerUrl(workerUrl);
  // Kraje, regiony i punkty przetwarzają się równolegle; domyślnie robi to jeden wątek.
  setWorkerCount(Math.max(1, Math.min(4, Math.floor((navigator.hardwareConcurrency || 4) / 2))));
  const PAL = {
    light: { sea: '#dbe7ed', land: '#fbfcfc', tint: '#f1f7f3', line: '#c3d1d8', border: '#8fa7b3', ink: '#12303e', soft: '#5d7785', visited: '#13693f', want: '#1c7ac4', halo: '#ffffff', onvisited: '#ffffff', soaked: '#bddac9', water: '#c2dae6', river: '#a9cbdb', mist: '#cfe4d8', road: '#a6bab9', main: '#7f999f' },
    dark: { sea: '#0c1922', land: '#21384a', tint: '#223c4a', line: '#345064', border: '#5d7d92', ink: '#e8f0f4', soft: '#9db3c0', visited: '#35a06a', want: '#5aa3ea', halo: '#0c1922', onvisited: '#04140c', soaked: '#2b6153', water: '#0c1922', river: '#10222e', mist: '#27544a', road: '#4f7280', main: '#7898a6' }
  };
  const NARROW = matchMedia('(max-width: 860px)'), HOVER = matchMedia('(hover: hover)').matches, CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let el = $state(), map = $state.raw(null), problem = $state(''), tip = $state.raw(null), zoom = $state(1), osm = $state(false);
  const level = $derived(store.level);
  const globe = $derived(store.globe ?? NARROW.matches);
  /** Czy pokazujemy szczegóły z OpenStreetMap. */
  const detail = $derived(osm && store.osm);

  const pts = (list) => ({ type: 'FeatureCollection', features: list.map(([p, props]) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: p }, properties: props })) });
  // Do tego przybliżenia obszar jest mniejszy niż ok. 10 px, więc zastępuje go kółko.
  const zmax = (km) => Math.log2(780 / Math.sqrt(Math.max(km, 0.5)));
  const steps = (on, off = 0) => { const at = (z) => ['case', ['all', ['<', z, ['get', 'zmax']], ['>=', z, ['get', 'zmin']]], on, off]; const e = ['step', ['zoom'], at(0)]; for (let z = 0.5; z <= 9; z += 0.5) e.push(z, at(z)); return e; };
  const FADE = ['interpolate', ['linear'], ['zoom'], 4.4, 1, 5, 0];
  const S = ['coalesce', ['feature-state', 's'], 0];
  const hatch = (p) => {
    const n = 16, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d');
    g.strokeStyle = p.want; g.lineWidth = 4; g.lineCap = 'square'; g.beginPath(); for (const o of [-n, 0, n]) { g.moveTo(o - 2, n + 2); g.lineTo(o + n + 2, -2); } g.stroke();
    return g.getImageData(0, 0, n, n);
  };

  // W zbliżeniu odwiedzone obszary bledną, żeby było na nich widać drogi i nazwy.
  const fillOf = (p, one = 'visited') => { const at = (c) => ['match', S, 1, c, 3, p.tint, p.land]; return detail && one === 'visited' ? ['interpolate', ['linear'], ['zoom'], DETAIL_FROM, at(p.visited), 7.5, at(p.soaked), 12, at(p.mist)] : at(p[one]); };
  const fade = (from, a, to, b, off = a) => (detail ? ['interpolate', ['linear'], ['zoom'], from, a, to, b] : off);

  function layers(p) {
    const fill = { 'fill-color': fillOf(p), 'fill-opacity': ['case', ['boolean', ['feature-state', 'h'], false], 0.82, 1] };
    const lined = { 'fill-pattern': 'hatch', 'fill-opacity': detail ? ['interpolate', ['linear'], ['zoom'], DETAIL_FROM, ['match', S, 2, 0.75, 0], 8, ['match', S, 2, 0.3, 0]] : ['match', S, 2, 0.75, 0] };
    const dot = { 'circle-color': ['match', S, 1, p.visited, 2, p.want, p.land], 'circle-stroke-color': ['match', S, 1, p.visited, 2, p.want, p.border], 'circle-stroke-width': 1.2,
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, 2, 3, 3.2, 6, 5], 'circle-opacity': steps(1), 'circle-stroke-opacity': steps(1) };
    const swap = (a, b) => { const e = ['match', S, 1, a, b]; return detail ? ['step', ['zoom'], e, 6.6, b] : e; };
    const text = { 'text-color': swap(p.onvisited, p.ink), 'text-halo-color': swap(p.visited, p.halo), 'text-halo-width': 1.3 }, plain = { 'text-color': p.ink, 'text-halo-color': p.halo, 'text-halo-width': 1.3 };
    const font = { 'text-font': ['Barlow Medium'], 'text-max-width': 7, 'text-padding': 3 };
    return [
      // Wodę w zbliżeniu rysuje OpenStreetMap, więc tłem jest ląd: uproszczone brzegi nie zostawiają szpar.
      { id: 'sea', type: 'background', paint: { 'background-color': detail ? ['step', ['zoom'], p.sea, 8, p.land] : p.sea } },
      { id: 'c-fill', type: 'fill', source: 'countries', paint: fill },
      { id: 'c-hatch', type: 'fill', source: 'countries', paint: lined },
      { id: 'r-fill', type: 'fill', source: 'regions', paint: fill },
      { id: 'r-hatch', type: 'fill', source: 'regions', paint: lined },
      { id: 'lakes', type: 'fill', source: 'lakes', paint: { 'fill-color': p.sea } },
      { id: 'r-line', type: 'line', source: 'regions', paint: { 'line-color': p.line, 'line-width': ['interpolate', ['linear'], ['zoom'], 2, 0.25, 5, 0.9], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 1.5, 0, 2.6, 1, 9, 1, 12, detail ? 0.4 : 1] } },
      { id: 'c-line', type: 'line', source: 'countries', paint: { 'line-color': p.border, 'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.4, 5, 1.3], 'line-opacity': fade(8, 1, 9, 0) } },
      { id: 'c-sel', type: 'line', source: 'countries', filter: ['==', ['get', 'id'], ''], layout: { 'line-join': 'round' }, paint: { 'line-color': p.ink, 'line-width': 1.8, 'line-opacity': fade(9, 1, 10.5, 0) } },
      { id: 'r-sel', type: 'line', source: 'regions', filter: ['==', ['get', 'id'], ''], layout: { 'line-join': 'round' }, paint: { 'line-color': p.ink, 'line-width': 3, 'line-opacity': fade(9.5, 1, 11, 0) } },
      { id: 'c-dot', type: 'circle', source: 'cdots', paint: dot },
      { id: 'r-dot', type: 'circle', source: 'rdots', paint: dot },
      { id: 'city-dot', type: 'circle', source: 'cities', minzoom: 4.6, filter: ['<=', ['get', 'k'], ['step', ['zoom'], 2, 5, 4, 6, 6, 7, 7]], paint: { 'circle-radius': 2, 'circle-color': p.ink, 'circle-stroke-color': p.halo, 'circle-stroke-width': 1 } },
      { id: 'city', type: 'symbol', source: 'cities', minzoom: 4.6, filter: ['<=', ['get', 'k'], ['step', ['zoom'], 2, 5, 4, 6, 6, 7, 7]], layout: { ...font, 'text-field': ['get', 'n'], 'text-size': 11, 'text-variable-anchor': ['left', 'right', 'top'], 'text-radial-offset': 0.5, 'text-justify': 'auto', 'symbol-sort-key': ['get', 'k'] }, paint: plain },
      { id: 'r-label', type: 'symbol', source: 'rlabels', minzoom: 4, layout: { ...font, 'text-field': ['get', 'n'], 'text-size': ['interpolate', ['linear'], ['zoom'], 4, 11, 8, 14], 'symbol-sort-key': ['get', 'k'] }, paint: { ...text, 'text-opacity': fade(8, 1, 9, 0) } },
      { id: 'c-label', type: 'symbol', source: 'clabels', minzoom: 1.6, layout: { ...font, 'text-font': ['Barlow Semibold'], 'text-field': ['get', 'n'], 'text-size': ['interpolate', ['linear'], ['zoom'], 2, 11, 6, 17], 'symbol-sort-key': ['get', 'k'] }, paint: { ...plain, 'text-opacity': FADE } }
    ];
  }

  function home(animate) {
    const phone = NARROW.matches, w = el.clientWidth, h = el.clientHeight - (phone ? 130 : 0), opt = { bearing: 0, pitch: 0, duration: animate && !CALM ? 700 : 0, offset: [0, phone ? 45 : 0] };
    if (globe) map.easeTo({ ...opt, center: [16, 32], zoom: Math.max(0, Math.log2((Math.min(w, h) * Math.PI) / 512)) });
    else map.easeTo({ ...opt, center: [12, 28], zoom: Math.max(0.4, Math.min(Math.log2(w / 512) + 0.04, Math.log2(h / 512) + 0.55)) });
  }

  const PANEL = 374, aside = () => (NARROW.matches ? [0, -el.clientHeight * 0.22] : [PANEL / 2, 0]);
  const hit = (point) => {
    const box = (d) => [[point.x - d, point.y - d], [point.x + d, point.y + d]], z = map.getZoom(), reach = HOVER ? 5 : 12;
    const k = level === 'kraje' ? 'c' : 'r';
    // Kropka małego kraju wygrywa tylko z bliska (np. Watykan), dalej liczy się obszar pod palcem.
    const dots = (d) => map.queryRenderedFeatures(box(d), { layers: [k + '-dot'] }).filter((f) => z < f.properties.zmax && z >= f.properties.zmin);
    const close = dots(5); if (close.length) return near(close, point);
    const f = map.queryRenderedFeatures(point, { layers: [k + '-fill'] })[0]; if (f) return f.properties.id;
    const far = dots(reach + 2); return far.length ? near(far, point) : null;
  };
  const near = (fs, p) => fs.map((f) => [f.properties.id, map.project(f.geometry.coordinates)]).sort((a, b) => Math.hypot(a[1].x - p.x, a[1].y - p.y) - Math.hypot(b[1].x - p.x, b[1].y - p.y))[0][0];

  function click(e) {
    const id = hit(e.point);
    if (!id) { if (store.route.view === 'kraj') store.go('mapa'); return; }
    if (store.quick) return level === 'kraje' ? store.toggleCountry(id) : store.toggle(id);
    if (level === 'kraje') store.go('kraj', id, '', store.route.view === 'kraj'); else store.openRegion(id);
    const c = country.get(region.get(id)?.c ?? id), a = map.project([c.b[0], c.b[3]]), z = map.project([c.b[2], c.b[1]]);
    if (Math.max(Math.abs(z.x - a.x), Math.abs(z.y - a.y)) < 110) return void (store.camera = { box: c.b });
    // Panel nie może zasłonić miejsca, które właśnie wskazano.
    if (NARROW.matches ? e.point.y > el.clientHeight * 0.42 : e.point.x < PANEL + 30) map.easeTo({ center: e.lngLat, offset: aside(), duration: CALM ? 0 : 400 });
  }

  let hovered = null;
  function hover(id, src) {
    if (hovered && (hovered.id !== id || hovered.source !== src)) { map.setFeatureState(hovered, { h: false }); hovered = null; }
    if (id && !hovered) { hovered = { source: src, id }; map.setFeatureState(hovered, { h: true }); }
  }
  function move(e) {
    const id = hit(e.point);
    map.getCanvas().style.cursor = id ? 'pointer' : '';
    hover(id, level === 'kraje' ? 'countries' : 'regions');
    if (id && zoom < 9) { const r = region.get(id), c = country.get(r && level === 'regiony' ? r.c : id); tip = { x: e.point.x, y: e.point.y, a: level === 'kraje' ? c.name : r.name, b: level === 'regiony' && r.name !== c.name ? c.name : '' }; }
    else tip = null;
  }

  onMount(() => {
    let dead = false;
    (async () => {
      const abc = 'aąćęłńóśźżéöüčřšğışðþŻŁĆ';
      const [[world, lakes, cities]] = await Promise.all([loadMap(), ...['Medium', 'Semibold'].map((w) => document.fonts.load(`${w === 'Medium' ? 500 : 600} 48px "Barlow ${w}"`, abc).catch(() => {}))]);
      if (dead) return;
      const geo = (data, x = {}) => ({ type: 'geojson', data, ...x }), poly = { promoteId: 'id', maxzoom: 9, tolerance: 0.3, buffer: 32 };
      const small = new Set(countries.filter((c) => c.km < 6000).map((c) => c.id)), P = PAL[store.dark ? 'dark' : 'light'];
      const m = new GLMap({
        container: el, attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, maxPitch: 0, minZoom: 0, maxZoom: 16, fadeDuration: 120, center: [12, 28], zoom: 1,
        style: {
          version: 8, projection: { type: globe ? 'globe' : 'mercator' },
          sources: {
            countries: geo(feature(world, world.objects.countries), poly), regions: geo(feature(world, world.objects.regions), poly),
            lakes: geo(feature(lakes, Object.values(lakes.objects)[0])),
            cdots: geo(pts(countries.filter((c) => small.has(c.id)).map((c) => [c.p, { id: c.id, zmax: zmax(c.km), zmin: 0 }])), { promoteId: 'id' }),
            rdots: geo(pts(regions.filter((r) => small.has(r.c) || r.km < 500).map((r) => [r.p, { id: r.id, zmax: zmax(r.km), zmin: small.has(r.c) ? 0 : 3.5 }])), { promoteId: 'id' }),
            cities: geo(pts(cities.map(([n, x, y, k, cap]) => [[x, y], { n, k: cap ? Math.min(k, 3) : k }]))),
            clabels: geo(pts(countries.map((c) => [c.p, { id: c.id, n: c.name, k: -c.km }])), { promoteId: 'id' }),
            rlabels: geo(pts(regions.filter((r) => regionsOf.get(r.c).length > 1).map((r) => [r.p, { id: r.id, n: r.name.replace(/ \(.*\)$/, ''), k: -r.km }])), { promoteId: 'id' })
          },
          layers: layers(P)
        }
      });
      m.touchZoomRotate.disableRotation(); m.keyboard.disableRotation();
      m.on('error', (e) => console.error(e.error));
      m.once('style.load', () => { if (dead) return; m.addImage('hatch', hatch(P), { pixelRatio: 2 }); map = m; home(false); m.on('zoom', () => (zoom = m.getZoom())); if (!store.camera && store.route.view === 'kraj') { const f = region.get(store.focus); if (f) store.showRegion(f.id); else if (country.has(store.route.id)) store.camera = { box: country.get(store.route.id).b }; } if (HOVER) { m.on('mousemove', move); m.on('mouseout', () => { tip = null; hover(null); }); m.on('dragstart', () => (tip = null)); } m.on('click', click); });
    })().catch((e) => { console.error(e); problem = /webgl/i.test(e?.message ?? '') ? 'Ta przeglądarka nie obsługuje WebGL, więc mapa się nie wyświetli. Lista krajów i regionów działa normalnie.' : 'Nie udało się wczytać mapy. Odśwież stronę.'; });
    return () => { dead = true; map?.remove(); };
  });

  $effect(() => { if (map) { map.setProjection({ type: globe ? 'globe' : 'mercator' }); } });
  let firstGlobe = true;
  $effect(() => { globe; if (map) { if (!firstGlobe) untrack(() => map.getZoom() < 3 && home(true)); firstGlobe = false; } });

  // Pierwsze przybliżenie dokłada źródło OpenStreetMap. Bez internetu zostaje sama mapa podstawowa.
  const near6 = $derived(zoom >= DETAIL_FROM - 0.5);
  let asked = false, tries = $state(0);
  $effect(() => {
    tries; if (!map || !store.osm || !near6 || asked) return;
    asked = true;
    loadDetail().then((source) => {
      if (!map.style) return;
      const p = PAL[store.dark ? 'dark' : 'light'];
      map.addSource('osm', source);
      for (const l of groundLayers(p)) map.addLayer(l, 'r-line');
      // Duże miasta mają pierwszeństwo przed nazwą regionu, mniejsze jej ustępują.
      for (const l of nameLayers(p)) map.addLayer(l, l.id === 'osm-city' ? 'c-label' : 'r-label');
      osm = true;
    }).catch(() => { asked = false; setTimeout(() => tries++, 30000); });
  });
  $effect(() => {
    if (!map || !osm) return;
    const p = PAL[store.dark ? 'dark' : 'light'];
    for (const l of [...groundLayers(p), ...nameLayers(p)]) map.setLayoutProperty(l.id, 'visibility', detail ? 'visible' : 'none');
    map.setLayerZoomRange('lakes', 0, detail ? 7 : 24);
    for (const id of ['city', 'city-dot']) map.setLayerZoomRange(id, 4.6, detail ? 6 : 24);
  });

  $effect(() => {
    if (!map) return;
    const p = PAL[store.dark ? 'dark' : 'light'];
    if (map.hasImage('hatch')) map.updateImage('hatch', hatch(p));
    for (const l of [...layers(p), ...(osm ? [...groundLayers(p), ...nameLayers(p)] : [])]) for (const [k, v] of Object.entries(l.paint ?? {})) if (k !== 'fill-pattern') map.setPaintProperty(l.id, k, v);
  });

  $effect(() => {
    if (!map) return;
    for (const [on, ids] of [[level === 'kraje', ['c-hatch', 'c-dot']], [level === 'regiony', ['r-fill', 'r-hatch', 'r-line', 'r-dot', 'r-label']]]) for (const id of ids) map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
    // Kraje zostają pod regionami, żeby ląd nie znikał, zanim wczytają się kafelki regionów.
    map.setPaintProperty('c-fill', 'fill-color', fillOf(PAL[store.dark ? 'dark' : 'light'], level === 'kraje' ? 'visited' : 'tint'));
    map.setPaintProperty('c-label', 'text-opacity', level === 'kraje' ? 1 : FADE);
    const q = PAL[store.dark ? 'dark' : 'light'], on = level === 'kraje';
    map.setPaintProperty('c-label', 'text-color', on ? ['match', S, 1, q.onvisited, q.ink] : q.ink);
    map.setPaintProperty('c-label', 'text-halo-color', on ? ['match', S, 1, q.visited, q.halo] : q.halo);
    untrack(() => hover(null));
  });

  const drawn = { countries: new Map(), regions: new Map() };
  const mark = (src, dots, id, s) => { if ((drawn[src].get(id) ?? 0) === s) return; drawn[src].set(id, s); map.setFeatureState({ source: src, id }, { s }); map.setFeatureState({ source: dots, id }, { s }); map.setFeatureState({ source: src === 'countries' ? 'clabels' : 'rlabels', id }, { s }); };
  $effect(() => {
    if (!map) return;
    const V = store.visits, by = store.status;
    for (const c of countries) {
      const s = by.get(c.id); mark('countries', 'cdots', c.id, s === 'visited' ? 1 : s ? 2 : 0);
      for (const r of regionsOf.get(c.id)) { const v = V[r.id]?.s; mark('regions', 'rdots', r.id, v === 'visited' ? 1 : v === 'want' ? 2 : s === 'visited' ? 3 : V[c.id]?.s === 'want' ? 2 : 0); }
    }
  });

  $effect(() => { if (map) { map.setFilter('c-sel', ['==', ['get', 'id'], store.route.view === 'kraj' ? store.route.id : '']); map.setFilter('r-sel', ['==', ['get', 'id'], store.focus ?? '']); } });

  $effect(() => {
    const cam = store.camera; if (!map || !cam) return;
    untrack(() => {
      const duration = CALM ? 0 : 900, padding = NARROW.matches ? { top: 120, left: 24, right: 24, bottom: Math.round(el.clientHeight * 0.52) } : { top: 80, bottom: 48, right: 80, left: PANEL + 48 };
      if (cam.box) map.fitBounds([[cam.box[0], cam.box[1]], [cam.box[2], cam.box[3]]], { padding, duration, maxZoom: 8 });
      else map.easeTo({ center: cam.point, zoom: cam.zoom, duration, offset: aside() });
      store.camera = null;
    });
  });
</script>

<div class={["map", { space: globe }]} bind:this={el} role="application" aria-label="Mapa świata. Kraje i regiony otworzysz też z wyszukiwarki."></div>
{#if !map && !problem}<p class="mapmsg" role="status">Wczytuję mapę…</p>{/if}
{#if problem}<p class="mapmsg">{problem}</p>{/if}
{#if tip}<div class="tip" style:transform="translate({Math.min(tip.x + 14, el.clientWidth - 230)}px, {tip.y + 16}px)"><b>{tip.a}</b>{#if tip.b}<span>{tip.b}</span>{/if}</div>{/if}

<div class="tools">
  <div class="seg" role="group" aria-label="Poziom mapy">
    {#each [['kraje', 'Kraje'], ['regiony', 'Regiony']] as [v, t]}<button aria-pressed={level === v} onclick={() => store.setLevel(v)}>{t}</button>{/each}
  </div>
  <button class="tool wide" aria-pressed={store.quick} title="Dotknięcie mapy od razu zaznacza" onclick={() => (store.quick = !store.quick)}><Icon n="bolt" /><span>Szybkie zaznaczanie</span></button>
</div>
<div class="zoom">
  <button class="tool" aria-label={globe ? 'Pokaż płaską mapę' : 'Pokaż globus'} title={globe ? 'Płaska mapa' : 'Globus'} onclick={() => store.setGlobe(!globe)}><Icon n={globe ? 'flat' : 'globe'} /></button>
  <button class="tool" aria-label="Pokaż cały świat" title="Cały świat" onclick={() => map && home(true)}><Icon n="fit" /></button>
  <button class="tool desk" aria-label="Przybliż" onclick={() => map?.zoomIn()}><Icon n="plus" /></button>
  <button class="tool desk" aria-label="Oddal" onclick={() => map?.zoomOut()}><Icon n="minus" /></button>
</div>
{#if store.quick}<p class="hint" role="status">Dotknij {level === 'kraje' ? 'kraju' : 'regionu'}, żeby go zaznaczyć lub odznaczyć</p>
{:else if map && store.route.view === 'mapa' && !Object.keys(store.visits).length}<p class="hint">Dotknij mapy, żeby zaznaczyć pierwsze miejsce{#if DEMO}. To demo: zapis tylko w tej przeglądarce{/if}</p>{/if}
{#if detail && zoom >= DETAIL_FROM}<p class="credit">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>, <a href="https://www.openmaptiles.org/" target="_blank" rel="noreferrer">OpenMapTiles</a>, <a href="https://openfreemap.org" target="_blank" rel="noreferrer">OpenFreeMap</a></p>{/if}
