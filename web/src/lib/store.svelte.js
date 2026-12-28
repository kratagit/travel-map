import { api } from './api.js';
import { country, countries, region, regionsOf } from './data.js';

const saved = (k, d) => { try { return localStorage.getItem('travel-map.' + k) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('travel-map.' + k, v); } catch { /* tryb prywatny */ } };
const parse = () => { const [view = '', id = '', sub = ''] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent); return ['kraj', 'wyslij', 'statystyki', 'ustawienia'].includes(view) ? { view, id, sub } : { view: 'mapa', id: '', sub: '' }; };

/** Przybliżenie, przy którym obszar o danej powierzchni wypełnia sensowną część ekranu. */
const zoomFor = (km) => Math.max(2.6, Math.min(8, 12.6 - Math.log2(Math.sqrt(Math.max(km, 1)))));

class Store {
  route = $state.raw(parse());
  visits = $state.raw({});
  level = $state(saved('level', 'regiony'));
  globe = $state(saved('globe', '') === '' ? null : saved('globe', '') === '1');
  theme = $state(saved('theme', 'auto'));
  /** Miasta, drogi i ulice z OpenStreetMap po przybliżeniu. */
  osm = $state(saved('osm', '1') === '1');
  /** Kiedy pojawiają się szczegóły: -1 wcześniej, 0 normalnie, 1 później. */
  when = $state(Math.sign(+saved('when', '0')) || 0);
  systemDark = $state(matchMedia('(prefers-color-scheme: dark)').matches);
  /** Szybkie zaznaczanie: dotknięcie mapy od razu zmienia status. */
  quick = $state(false);
  /** Dom: { id: region, p: [długość, szerokość] } albo null. Od niego liczą się statystyki. */
  home = $state.raw(null);
  /** Czekamy, aż ktoś wskaże dom na mapie. */
  picking = $state(false);
  /** Region wskazany na mapie lub na liście. */
  focus = $derived(this.route.view === 'kraj' && this.route.sub ? this.route.sub : null);
  /** Polecenie dla mapy: { box } albo { point, zoom }. */
  camera = $state.raw(null);
  toast = $state.raw(null);

  dark = $derived(this.theme === 'auto' ? this.systemDark : this.theme === 'dark');

  /** Status całego kraju: odwiedzony, gdy zaznaczono go lub którykolwiek jego region. */
  status = $derived.by(() => {
    const out = new Map();
    for (const c of countries) { const all = [c, ...regionsOf.get(c.id)].map((r) => this.visits[r.id]?.s); out.set(c.id, all.includes('visited') ? 'visited' : all.includes('want') ? 'want' : null); }
    return out;
  });

  constructor() {
    addEventListener('hashchange', () => { this.route = parse(); if (this.route.view !== 'mapa') this.picking = false; });
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => (this.systemDark = e.matches));
  }

  go(view, id = '', sub = '', replace = false) {
    const h = view === 'mapa' ? '#/' : '#/' + [view, id, sub].filter(Boolean).map(encodeURIComponent).join('/');
    if (location.hash === h) return;
    if (replace) { history.replaceState(null, '', h); this.route = parse(); } else location.hash = h;
  }
  setLevel(v) { this.level = v; save('level', v); }
  setGlobe(v) { this.globe = v; save('globe', v ? '1' : '0'); }
  setOsm(v) { this.osm = v; save('osm', v ? '1' : '0'); }
  setWhen(v) { this.when = v; save('when', String(v)); }
  setTheme(v) { this.theme = v; save('theme', v); }

  #timer;
  say(text, undo) { clearTimeout(this.#timer); this.toast = { text, undo }; this.#timer = setTimeout(() => (this.toast = null), undo ? 7000 : 4000); }

  async boot() { this.apply(await api.get('/state')); }
  apply(s) { this.visits = s.visits; this.home = s.home ?? null; }

  // Zapisy idą po kolei, żeby szybkie klikanie nie zamieniło ich kolejności na serwerze.
  #queue = Promise.resolve();
  #send(fn, revert) { this.#queue = this.#queue.then(fn).catch((e) => { revert(); this.say(e.message); }); return this.#queue; }

  /** Zmienia wpisy { id: { s } | null }. Interfejs reaguje od razu, błąd cofa zmianę. */
  setVisits(set, label) {
    if (!Object.keys(set).length) return;
    const prev = {};
    const put = (p) => { const next = { ...this.visits }; for (const [k, v] of Object.entries(p)) if (v) next[k] = v; else delete next[k]; this.visits = next; };
    for (const k of Object.keys(set)) prev[k] = this.visits[k] ?? null;
    put(set);
    this.#send(() => api.put('/visits', { set }), () => put(prev));
    if (label) this.say(label, () => this.setVisits(prev));
  }
  #from = 'ustawienia';
  pickHome() { this.#from = this.route.view; this.go('mapa'); this.picking = true; }
  /** Wraca do panelu, z którego zaczęto wskazywanie. */
  donePicking() { if (this.picking) { this.picking = false; this.go(this.#from); } }
  setHome(home, quiet = false) {
    const prev = this.home; this.home = home; this.donePicking();
    this.#send(() => api.put('/home', { home }), () => (this.home = prev));
    if (!quiet) this.say(home ? `Dom: ${region.get(home.id).name}` : 'Usunięto dom', () => this.setHome(prev, true));
  }
  /** Ustawia status regionu albo go usuwa, gdy już taki ma. */
  toggle(id, s = 'visited', quiet = false) {
    const name = (region.get(id) ?? country.get(id)).name, off = this.visits[id]?.s === s;
    this.setVisits({ [id]: off ? null : { s } }, quiet ? null : off ? `Usunięto: ${name}` : s === 'visited' ? `Odwiedzone: ${name}` : `W planach: ${name}`);
  }
  toggleCountry(id, s = 'visited') {
    const rs = regionsOf.get(id), c = country.get(id);
    if (rs.length === 1) return this.toggle(rs[0].id, s);
    if (this.status.get(id) !== s) return this.setVisits({ [id]: { s } }, s === 'visited' ? `Odwiedzone: ${c.name}` : `W planach: ${c.name}`);
    const set = {};
    for (const k of [id, ...rs.map((r) => r.id)]) if (this.visits[k] && (s === 'visited' || this.visits[k].s === s)) set[k] = null;
    const n = Object.keys(set).filter((k) => k !== id).length;
    this.setVisits(set, n ? `Usunięto: ${c.name} i zaznaczone regiony` : `Usunięto: ${c.name}`);
  }
  markAll(id) {
    const set = {}; for (const r of regionsOf.get(id)) if (this.visits[r.id]?.s !== 'visited') set[r.id] = { s: 'visited' };
    this.setVisits(set, `Odwiedzone: wszystkie regiony, ${country.get(id).name}`);
  }

  showCountry(id) { this.camera = { box: country.get(id).b }; this.go('kraj', id); }
  openRegion(id) { const c = region.get(id).c; this.go('kraj', c, id === c ? '' : id, this.route.view === 'kraj'); }
  showRegion(id) { const r = region.get(id); this.camera = { point: r.p, zoom: zoomFor(r.km) }; this.openRegion(id); }
}
export const store = new Store();
