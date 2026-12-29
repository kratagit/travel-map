<script>
  import { onMount, untrack } from 'svelte';
  import { Map as GLMap, Marker, setWorkerCount, setWorkerUrl } from 'maplibre-gl';
  import 'maplibre-gl/dist/maplibre-gl.css';
  import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
  import { feature, mesh } from 'topojson-client';
  import { countries, country, loadMap, norm, region, regions, regionsOf } from './data.js';
  import { DETAIL_FROM, ROADS_FROM, groundLayers, loadDetail, nameLayers, twoNames } from './detail.js';
  import { DEMO } from './api.js';
  import { PAL, veil } from './palette.js';
  import { store } from './store.svelte.js';
  import Icon from './Icon.svelte';
  import Menu from './Menu.svelte';
  import Name from './Name.svelte';

  setWorkerUrl(workerUrl);
  // Kraje, regiony i punkty przetwarzają się równolegle; domyślnie robi to jeden wątek.
  setWorkerCount(Math.max(1, Math.min(4, Math.floor((navigator.hardwareConcurrency || 4) / 2))));
  const NARROW = matchMedia('(max-width: 860px)'), HOVER = matchMedia('(hover: hover)').matches, CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let el = $state(), map = $state.raw(null), problem = $state(''), tip = $state.raw(null), scope = $state(0), osm = $state(false), down = $state(false);
  /** Dom wskazuje się w regionie, więc na ten czas mapa pokazuje regiony. */
  const level = $derived(store.picking ? 'regiony' : store.level);
  const globe = $derived(store.globe ?? NARROW.matches);
  /** Z bliska krzywizny nie widać, a płaską mapę rysuje się dużo szybciej. */
  const projection = () => ({ type: globe ? ['interpolate', ['linear'], ['zoom'], 5, 'vertical-perspective', 6.5, 'mercator'] : 'mercator' });
  /** Styl pod szczegóły z OpenStreetMap. Obowiązuje od startu, żeby mapa nie przeliczała się w trakcie pierwszego przybliżenia. */
  const detail = $derived(store.osm && !down);
  /** Przesunięcie szczegółów z ustawień: ujemne pokazuje je wcześniej, dodatnie później. */
  const shift = $derived(store.when * 1.5), roads = $derived(ROADS_FROM + shift);

  const pts = (list) => ({ type: 'FeatureCollection', features: list.map(([p, props]) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: p }, properties: props })) });
  // Do tego przybliżenia obszar jest mniejszy niż ok. 10 px, więc zastępuje go kółko.
  const zmax = (km) => Math.log2(780 / Math.sqrt(Math.max(km, 0.5)));
  const steps = (on, off = 0) => { const at = (z) => ['case', ['all', ['<', z, ['get', 'zmax']], ['>=', z, ['get', 'zmin']]], on, off]; const e = ['step', ['zoom'], at(0)]; for (let z = 0.5; z <= 9; z += 0.5) e.push(z, at(z)); return e; };
  // Nazwy krajów znikają, zanim pojawią się nazwy regionów, bo dwuwierszowe napisy nakładałyby się na siebie.
  const FADE = ['interpolate', ['linear'], ['zoom'], 3.8, 1, 4.3, 0];
  const LINE = ['==', ['geometry-type'], 'LineString'], AREA = ['==', ['geometry-type'], 'Polygon'];
  const S = ['coalesce', ['feature-state', 's'], 0];
  const hatch = (p) => {
    const n = 16, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d');
    g.strokeStyle = p.want; g.lineWidth = 4; g.lineCap = 'square'; g.beginPath(); for (const o of [-n, 0, n]) { g.moveTo(o - 2, n + 2); g.lineTo(o + n + 2, -2); } g.stroke();
    return g.getImageData(0, 0, n, n);
  };

  // Odwiedzone obszary bledną dopiero razem z pojawieniem się dróg, żeby było je na nich widać.
  const fillOf = (p, one = 'visited') => { const at = (c) => ['match', S, 1, c, 3, p.tint, p.land]; return detail && one === 'visited' ? ['interpolate', ['linear'], ['zoom'], roads - 0.4, at(p.visited), roads + 1, at(p.soaked), 12, at(p.mist)] : at(p[one]); };
  const fade = (from, a, to, b, off = a) => (detail ? ['interpolate', ['linear'], ['zoom'], from, a, to, b] : off);

  function layers(p) {
    const fill = { 'fill-color': fillOf(p), 'fill-antialias': false, 'fill-opacity': ['case', ['boolean', ['feature-state', 'h'], false], 0.82, 1] };
    const lined = { 'fill-pattern': 'hatch', 'fill-antialias': false, 'fill-opacity': fade(roads, 0.75, roads + 1.5, 0.3) }, none = ['in', ['get', 'id'], ['literal', []]];
    const dot = { 'circle-color': ['match', S, 1, p.visited, 2, p.want, p.land], 'circle-stroke-color': ['match', S, 1, p.visited, 2, p.want, p.border], 'circle-stroke-width': 1.2,
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, 2, 3, 3.2, 6, 5], 'circle-opacity': steps(1), 'circle-stroke-opacity': steps(1) };
    // Kolor napisu bierze status z danych, a nie ze stanu: przy zmianie stanu mapa gubi osobny kolor drugiego wiersza.
    const L = ['get', 's'], tag = (on) => twoNames(['get', 'n'], ['coalesce', ['get', 'u'], ''], on ? ['match', L, 1, veil(p.onvisited), veil(p.ink)] : veil(p.ink));
    const swap = (a, b) => { const e = ['match', L, 1, a, b]; return detail ? ['step', ['zoom'], e, roads + 0.3, b] : e; };
    const states = level === 'kraje', far = detail ? roads + 1 : 24;
    const text = { 'text-color': swap(p.onvisited, p.ink), 'text-halo-color': swap(p.visited, p.halo), 'text-halo-width': 1.3 }, plain = { 'text-color': p.ink, 'text-halo-color': p.halo, 'text-halo-width': 1.3 };
    const font = { 'text-font': ['Barlow Medium'], 'text-max-width': 7, 'text-padding': 3 };
    return [
      // Wodę w zbliżeniu rysuje OpenStreetMap, więc tłem jest ląd: uproszczone brzegi nie zostawiają szpar.
      { id: 'sea', type: 'background', paint: { 'background-color': detail ? ['step', ['zoom'], p.sea, roads, p.land] : p.sea } },
      // Kraje zostają pod regionami, żeby ląd nie znikał, zanim wczytają się kafelki regionów.
      { id: 'c-fill', type: 'fill', source: 'countries', filter: AREA, paint: { ...fill, 'fill-color': fillOf(p, states ? 'visited' : 'tint') } },
      { id: 'c-hatch', type: 'fill', source: 'countries', filter: none, paint: lined },
      { id: 'r-fill', type: 'fill', source: 'regions', filter: AREA, paint: fill },
      { id: 'r-hatch', type: 'fill', source: 'regions', filter: none, paint: lined },
      { id: 'lakes', type: 'fill', source: 'lakes', maxzoom: detail ? DETAIL_FROM + 1.5 + shift : 24, paint: { 'fill-color': p.sea } },
      { id: 'r-line', type: 'line', source: 'regions', filter: LINE, paint: { 'line-color': detail ? ['interpolate', ['linear'], ['zoom'], roads - 0.4, p.line, roads + 0.6, p.edge] : p.line, 'line-width': ['interpolate', ['linear'], ['zoom'], 2, 0.35, 5, 1.2, 7, 1.7, 10, 2.2], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 1.5, 0, 2.6, 1, 10, 1, 12, detail ? 0.4 : 1] } },
      { id: 'c-line', type: 'line', source: 'countries', filter: LINE, maxzoom: far, paint: { 'line-color': p.border, 'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.55, 5, 1.9, 8, 2.4], 'line-opacity': fade(roads, 1, roads + 1, 0) } },
      { id: 'c-sel', type: 'line', source: 'countries', filter: ['==', ['get', 'id'], ''], layout: { 'line-join': 'round' }, paint: { 'line-color': p.ink, 'line-width': 1.8, 'line-opacity': fade(roads + 1, 1, roads + 2.5, 0) } },
      { id: 'r-sel', type: 'line', source: 'regions', filter: ['==', ['get', 'id'], ''], layout: { 'line-join': 'round' }, paint: { 'line-color': p.ink, 'line-width': 3, 'line-opacity': fade(roads + 1.5, 1, roads + 3, 0) } },
      { id: 'c-dot', type: 'circle', source: 'cpoints', filter: ['has', 'zmax'], paint: dot },
      { id: 'r-dot', type: 'circle', source: 'rpoints', filter: ['has', 'zmax'], paint: dot },
      { id: 'city-dot', type: 'circle', source: 'cities', minzoom: 4.6, maxzoom: detail ? Math.max(4.6, DETAIL_FROM + 0.5 + shift) : 24, filter: ['<=', ['get', 'k'], ['step', ['zoom'], 2, 5, 4, 6, 6, 7, 7]], paint: { 'circle-radius': 2, 'circle-color': p.ink, 'circle-stroke-color': p.halo, 'circle-stroke-width': 1 } },
      { id: 'city', type: 'symbol', source: 'cities', minzoom: 4.6, maxzoom: detail ? Math.max(4.6, DETAIL_FROM + 0.5 + shift) : 24, filter: ['<=', ['get', 'k'], ['step', ['zoom'], 2, 5, 4, 6, 6, 7, 7]], layout: { ...font, 'text-field': tag(false), 'text-size': 11, 'text-variable-anchor': ['left', 'right', 'top'], 'text-radial-offset': 0.5, 'text-justify': 'auto', 'symbol-sort-key': ['get', 'k'] }, paint: plain },
      // Napisy, które i tak są już przezroczyste, nie zajmują miejsca ani czasu.
      { id: 'r-label', type: 'symbol', source: 'rpoints', filter: ['has', 'n'], minzoom: 4.2, maxzoom: far, layout: { ...font, 'text-field': tag(true), 'text-size': ['interpolate', ['linear'], ['zoom'], 4, 11, 8, 14], 'symbol-sort-key': ['get', 'k'] }, paint: { ...text, 'text-opacity': fade(roads, 1, roads + 1, 0) } },
      { id: 'c-label', type: 'symbol', source: 'cpoints', minzoom: 1.6, maxzoom: states ? 24 : 4.3, layout: { ...font, 'text-font': ['Barlow Semibold'], 'text-field': tag(states), 'text-size': ['interpolate', ['linear'], ['zoom'], 2, 11, 6, 17], 'symbol-sort-key': ['get', 'k'] }, paint: states ? { 'text-opacity': 1, 'text-color': ['match', L, 1, p.onvisited, p.ink], 'text-halo-color': ['match', L, 1, p.visited, p.halo], 'text-halo-width': 1.3 } : { ...plain, 'text-opacity': FADE } }
    ];
  }

  /** Wszystkie warstwy w kolejności rysowania. Warstwy OpenStreetMap są tu od początku, ale ukryte do pierwszego przybliżenia. */
  function style(p) {
    const only = { 'c-hatch': 'kraje', 'c-dot': 'kraje', 'r-fill': 'regiony', 'r-hatch': 'regiony', 'r-line': 'regiony', 'r-dot': 'regiony', 'r-label': 'regiony' }, names = nameLayers(p, shift);
    // Duże miasta mają pierwszeństwo przed nazwą regionu, mniejsze jej ustępują.
    const under = { 'r-line': groundLayers(p, shift), 'r-label': names.filter((l) => l.id !== 'osm-city'), 'c-label': names.filter((l) => l.id === 'osm-city') };
    const show = (l, on) => ({ ...l, layout: { ...l.layout, visibility: on ? 'visible' : 'none' } });
    return layers(p).flatMap((l) => [...(under[l.id] ?? []).map((o) => show(o, osm && store.osm)), show(l, !only[l.id] || only[l.id] === level)]);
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

  /* Menu regionu: prawy przycisk myszy albo przytrzymanie palca. */
  let menu = $state.raw(null), hold = 0, start = null, held = false, calm = 0;
  const shut = () => { if (menu) { menu = null; calm = performance.now() + 500; hover(null); } };
  function open(e) {
    clearTimeout(hold); if (store.picking) return;
    const id = hit(e.point); if (!id) return void shut();
    const whole = level === 'kraje'; tip = null; hover(id, whole ? 'countries' : 'regions');
    menu = { x: e.point.x, y: e.point.y, id, whole };
  }

  function click(e) {
    if (performance.now() < calm) return; // to kliknięcie tylko zamknęło menu albo puściło palec
    const id = hit(e.point);
    if (store.picking) {
      if (!id) return store.say('Tu jest woda. Dotknij miejsca na lądzie.');
      const { lng, lat } = e.lngLat.wrap(); return store.setHome({ id, p: [+lng.toFixed(4), +lat.toFixed(4)] });
    }
    if (!id) { if (store.route.view === 'kraj') store.go('mapa'); return; }
    if (store.quick) return level === 'kraje' ? store.toggleCountry(id) : store.toggle(id);
    if (level === 'kraje') store.go('kraj', id, '', store.route.view === 'kraj'); else store.openRegion(id);
    const c = country.get(region.get(id)?.c ?? id), a = map.project([c.b[0], c.b[3]]), z = map.project([c.b[2], c.b[1]]);
    if (Math.max(Math.abs(z.x - a.x), Math.abs(z.y - a.y)) < 110) return void (store.camera = { box: c.b });
    // Panel nie może zasłonić miejsca, które właśnie wskazano.
    if (NARROW.matches ? e.point.y > el.clientHeight * 0.42 : e.point.x < PANEL + 30) map.easeTo({ center: e.lngLat, offset: aside(), duration: CALM ? 0 : 400 });
  }

  // Safari na iPhonie nie zgłasza przytrzymania palca, więc mierzymy je sami.
  function touch(m) {
    m.on('touchstart', (e) => { clearTimeout(hold); held = false; start = e.point; if (e.points.length === 1) hold = setTimeout(() => { open(e); held = !!menu; }, 500); });
    m.on('touchmove', (e) => { if (start && Math.hypot(e.point.x - start.x, e.point.y - start.y) > 8) clearTimeout(hold); });
    for (const t of ['touchend', 'touchcancel']) m.on(t, () => { clearTimeout(hold); if (held) calm = performance.now() + 500; held = false; });
    m.on('movestart', () => { clearTimeout(hold); shut(); });
  }

  let hovered = null;
  function hover(id, src) {
    if (hovered && (hovered.id !== id || hovered.source !== src)) { map.setFeatureState(hovered, { h: false }); hovered = null; }
    if (id && !hovered) { hovered = { source: src, id }; map.setFeatureState(hovered, { h: true }); }
  }
  function move(e) {
    if (map.isMoving() || menu) return; // w trakcie przybliżania i przesuwania nie szukamy regionu pod kursorem
    const id = hit(e.point);
    map.getCanvas().style.cursor = id ? 'pointer' : '';
    hover(id, level === 'kraje' ? 'countries' : 'regions');
    if (id && map.getZoom() < 9) { const r = region.get(id), c = country.get(r && level === 'regiony' ? r.c : id); tip = { x: e.point.x, y: e.point.y, a: level === 'kraje' ? c : r, b: level === 'regiony' && r.name !== c.name ? c.name : '' }; }
    else tip = null;
  }

  /**
   * Rysuje zawczasu znaki ze wszystkich nazw, po kilka naraz, gdy mapa nic nie robi. Inaczej setki znaków z wielu
   * alfabetów powstawałyby naraz w trakcie pierwszego przybliżenia. To wewnętrzna część MapLibre: gdy jej zabraknie, mapa działa dalej.
   */
  function warm(m, stopped) {
    const make = m.style?.glyphManager; if (!make?.getGlyphs || !globalThis.Intl?.Segmenter) return;
    const cut = new Intl.Segmenter(), signs = (list) => [...new Set(list.flatMap((x) => [x.title, x.pl]).flatMap((t) => [...cut.segment(t)].map((s) => s.segment)))];
    const todo = [['Barlow Semibold', countries], ['Barlow Medium', regions]].flatMap(([stack, list]) => signs(list).map((id) => [stack, id]));
    const idle = globalThis.requestIdleCallback ?? ((f) => setTimeout(f, 50));
    const step = () => {
      if (stopped() || !todo.length) return; if (m.isMoving()) return void setTimeout(step, 250);
      const now = {}; for (const [stack, id] of todo.splice(0, 12)) (now[stack] ??= { default: [] }).default.push(id);
      make.getGlyphs(now).then(() => idle(step), () => {});
    };
    idle(step);
  }

  onMount(() => {
    let dead = false;
    (async () => {
      const abc = 'aąćęłńóśźżéöüčřšğışðþŻŁĆảồ';
      const [[world, lakes, cities]] = await Promise.all([loadMap(), ...['Medium', 'Semibold'].map((w) => document.fonts.load(`${w === 'Medium' ? 500 : 600} 48px "Barlow ${w}"`, abc).catch(() => {}))]);
      if (dead) return;
      const geo = (data, x = {}) => ({ type: 'geojson', data, ...x }), poly = { promoteId: 'id', maxzoom: 9, tolerance: 0.3, buffer: 32 };
      const areas = (k, keep) => { const f = feature(world, world.objects[k]); f.features.push({ type: 'Feature', properties: {}, geometry: mesh(world, world.objects[k], keep) }); return geo(f, poly); };
      const small = new Set(countries.filter((c) => c.km < 6000).map((c) => c.id)), P = PAL[store.dark ? 'dark' : 'light'];
      const m = new GLMap({
        container: el, attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, maxPitch: 0, minZoom: 0, maxZoom: 16, fadeDuration: 120,
        // Na bardzo gęstych ekranach (telefony) pełna rozdzielczość tylko spowalnia mapę.
        ...(devicePixelRatio > 2 && { pixelRatio: 2 }), center: [12, 28], zoom: 1,
        style: {
          version: 8, projection: projection(),
          sources: {
            // Obszary i granice razem: każde osobne źródło kosztuje przy każdej klatce. Każda granica jest raz, a nie osobno dla obu sąsiadów.
            countries: areas('countries'), regions: areas('regions', (a, b) => a !== b && region.get(a.properties.id).c === region.get(b.properties.id).c),
            osm: { type: 'vector', tiles: ['about:blank'], minzoom: 0, maxzoom: 14 },
            lakes: geo(feature(lakes, Object.values(lakes.objects)[0])),
            cpoints: geo(pts(countries.map((c) => [c.p, { id: c.id, n: c.title, u: c.pl, s: 0, k: -c.km, ...(small.has(c.id) && { zmax: zmax(c.km), zmin: 0 }) }])), { promoteId: 'id' }),
            rpoints: geo(pts(regions.map((r) => [r.p, { id: r.id, k: -r.km, s: 0, ...(regionsOf.get(r.c).length > 1 && { n: r.title, u: r.pl }), ...((small.has(r.c) || r.km < 500) && { zmax: zmax(r.km), zmin: small.has(r.c) ? 0 : 3.5 }) }])), { promoteId: 'id' }),
            cities: geo(pts(cities.map(([pl, x, y, k, cap, o]) => [[x, y], { n: o ?? pl, u: o && norm(o) !== norm(pl) ? pl : '', k: cap ? Math.min(k, 3) : k }])))
          },
          layers: style(P)
        }
      });
      m.touchZoomRotate.disableRotation(); m.keyboard.disableRotation();
      m.on('error', (e) => console.error(e.error));
      m.once('style.load', () => { if (dead) return; m.addImage('hatch', hatch(P), { pixelRatio: 2 }); map = m; home(false); m.on('zoom', gauge); if (!store.camera && store.route.view === 'kraj') { const f = region.get(store.focus); if (f) store.showRegion(f.id); else if (country.has(store.route.id)) store.camera = { box: country.get(store.route.id).b }; } if (HOVER) { m.on('mousemove', move); m.on('mouseout', () => { tip = null; hover(null); }); m.on('movestart', () => { tip = null; hover(null); }); } m.on('click', click); m.on('contextmenu', open); touch(m); m.once('idle', () => warm(m, () => dead)); });
    })().catch((e) => { console.error(e); problem = /webgl/i.test(e?.message ?? '') ? 'Ta przeglądarka nie obsługuje WebGL, więc mapa się nie wyświetli. Lista krajów i regionów działa normalnie.' : 'Nie udało się wczytać mapy. Odśwież stronę.'; });
    return () => { dead = true; map?.remove(); };
  });

  $effect(() => { if (map) { map.setProjection(projection()); } });
  let firstGlobe = true;
  $effect(() => { globe; if (map) { if (!firstGlobe) untrack(() => map.getZoom() < 3 && home(true)); firstGlobe = false; } });

  /** Jak blisko jesteśmy progu szczegółów: 0 daleko, 1 tuż przed, 2 widać je. */
  function gauge() { const z = map.getZoom() - DETAIL_FROM - shift, n = z >= 0 ? 2 : z >= -0.5 ? 1 : 0; if (n !== scope) scope = n; }
  $effect(() => { shift; if (map) untrack(gauge); });

  // Kafelki OpenStreetMap włącza dopiero pierwsze przybliżenie. Bez internetu zostaje sama mapa podstawowa.
  let asked = false, tries = $state(0);
  $effect(() => {
    tries; if (!map || !store.osm || !scope || asked) return;
    asked = true;
    loadDetail().then((source) => { if (map.style) { map.getSource('osm').setTiles(source.tiles); osm = true; down = false; } })
      .catch(() => { asked = false; down = true; setTimeout(() => tries++, 30000); });
  });

  $effect(() => { const p = PAL[store.dark ? 'dark' : 'light']; if (map?.hasImage('hatch')) map.updateImage('hatch', hatch(p)); });
  // Motyw, poziom i szczegóły zmieniają tylko to, co się różni; MapLibre pomija niezmienione wartości.
  $effect(() => {
    if (!map) return;
    for (const l of style(PAL[store.dark ? 'dark' : 'light'])) {
      for (const k of ['visibility', 'text-field']) if (l.layout[k] !== undefined) map.setLayoutProperty(l.id, k, l.layout[k]); map.setLayerZoomRange(l.id, l.minzoom ?? 0, l.maxzoom ?? 24);
      for (const [k, v] of Object.entries(l.paint ?? {})) if (k !== 'fill-pattern') map.setPaintProperty(l.id, k, v);
    }
  });
  $effect(() => { level; if (map) untrack(() => hover(null)); });

  const drawn = { countries: new Map(), regions: new Map() }, hatched = { 'c-hatch': '', 'r-hatch': '' };
  /** Kreski „w planach” tylko na wskazanych obszarach, zamiast niewidocznych na całym świecie. */
  const stripe = (layer, ids) => { const k = ids.join(); if (hatched[layer] === k) return; hatched[layer] = k; map.setFilter(layer, ['in', ['get', 'id'], ['literal', ids]]); };
  const fresh = { cpoints: [], rpoints: [] };
  const mark = (src, points, id, s) => { if ((drawn[src].get(id) ?? 0) === s) return; drawn[src].set(id, s); map.setFeatureState({ source: src, id }, { s }); map.setFeatureState({ source: points, id }, { s }); fresh[points].push({ id, addOrUpdateProperties: [{ key: 's', value: s }] }); };
  $effect(() => {
    if (!map) return;
    const V = store.visits, by = store.status, wc = [], wr = [];
    for (const c of countries) {
      const s = by.get(c.id); mark('countries', 'cpoints', c.id, s === 'visited' ? 1 : s ? 2 : 0); if (s === 'want') wc.push(c.id);
      for (const r of regionsOf.get(c.id)) { const v = V[r.id]?.s, n = v === 'visited' ? 1 : v === 'want' ? 2 : s === 'visited' ? 3 : V[c.id]?.s === 'want' ? 2 : 0; mark('regions', 'rpoints', r.id, n); if (n === 2) wr.push(r.id); }
    }
    stripe('c-hatch', wc); stripe('r-hatch', wr);
    for (const k of ['cpoints', 'rpoints']) if (fresh[k].length) map.getSource(k).updateData({ update: fresh[k].splice(0) });
  });

  let pin = $state();
  $effect(() => {
    // Znacznik widać tylko podczas wskazywania, żeby było wiadomo, gdzie dom jest teraz.
    const p = store.home?.p; if (!map || !p || !store.picking) return;
    const m = new Marker({ element: pin.cloneNode(true), opacityWhenCovered: '0' }).setLngLat(p).addTo(map); m.getElement().hidden = false;
    return () => m.remove();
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
<span class="pin" bind:this={pin} hidden><Icon n="home" /></span>
{#if menu}{#key menu}<Menu {...menu} close={shut} />{/key}{/if}
{#if tip}<div class="tip" style:transform="translate({Math.min(tip.x + 14, el.clientWidth - 230)}px, {tip.y + 16}px)"><b><Name of={tip.a} /></b>{#if tip.b}<span>{tip.b}</span>{/if}</div>{/if}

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
{#if store.picking}<div class="hint ask" role="status"><span>Dotknij mapy tam, gdzie mieszkasz. Możesz ją najpierw przybliżyć.</span><button onclick={() => store.donePicking()}>Anuluj</button></div>
{:else if store.quick}<p class="hint" role="status">Dotknij {level === 'kraje' ? 'kraju' : 'regionu'}, żeby go zaznaczyć lub odznaczyć</p>
{:else if map && store.route.view === 'mapa' && !Object.keys(store.visits).length}<p class="hint">Dotknij mapy, żeby zaznaczyć pierwsze miejsce{#if DEMO}. To demo: zapis tylko w tej przeglądarce{/if}</p>{/if}
{#if osm && store.osm && scope === 2}<p class="credit">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>, <a href="https://www.openmaptiles.org/" target="_blank" rel="noreferrer">OpenMapTiles</a>, <a href="https://openfreemap.org" target="_blank" rel="noreferrer">OpenFreeMap</a></p>{/if}
