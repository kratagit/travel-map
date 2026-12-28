<script>
  import { api, DEMO } from './api.js';
  import { region } from './data.js';
  import { store } from './store.svelte.js';
  import Icon from './Icon.svelte';
  let file = $state.raw(null), input;
  const today = new Date().toLocaleDateString('sv');
  const copy = $derived(DEMO ? { href: 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify({ app: 'travel-map', version: 1, exported: today, visits: store.visits, home: store.home })), download: `travel-map-${today}.json` } : { href: '/api/export', download: '' });
  async function choose(e) { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const d = JSON.parse(await f.text()); if (d.app !== 'travel-map') throw 0; file = d; } catch { store.say('To nie jest kopia z Travel Map.'); } }
  async function restore() { try { const r = await api.post('/import', file); store.apply(r); file = null; store.say(r.skipped ? `Wczytano dane. Pominięto nieznane wpisy: ${r.skipped}` : 'Wczytano dane'); } catch (e) { store.say(e.message); } }
</script>
<section><h1>Ustawienia</h1>
  <h2>Wygląd</h2>
  <div class="seg" role="group" aria-label="Motyw">{#each [['auto', 'Jak w systemie'], ['light', 'Jasny'], ['dark', 'Ciemny']] as [v, t]}<button aria-pressed={store.theme === v} onclick={() => store.setTheme(v)}>{t}</button>{/each}</div>
  <h2>Mapa</h2>
  <label class="switch"><input type="checkbox" checked={store.osm} onchange={(e) => store.setOsm(e.target.checked)} /><span>Miasta, drogi i ulice po przybliżeniu<small>Przeglądarka pobiera je z openfreemap.org</small></span></label>
  {#if store.osm}<div class="seg when" role="group" aria-label="Kiedy pokazywać szczegóły">{#each [[-1, 'Wcześniej'], [0, 'Normalnie'], [1, 'Później']] as [v, t]}<button aria-pressed={store.when === v} onclick={() => store.setWhen(v)}>{t}</button>{/each}</div>{/if}
  <h2>Dom</h2>
  {#if store.home}<p class="where"><Icon n="home" /><span>{region.get(store.home.id)?.name}</span><button class="link" onclick={() => store.pickHome()}>Zmień</button><button class="link" onclick={() => store.setHome(null)}>Usuń</button></p>
  {:else}<button class="btn" onclick={() => store.pickHome()}><Icon n="home" />Wskaż dom na mapie</button>{/if}
  <p class="foot tight">Od domu liczą się odległości w statystykach.</p>
  <h2>Kopia zapasowa</h2>
  <div class="pair"><a class="btn" {...copy}>Pobierz kopię</a><button class="btn" onclick={() => input.click()}>Wczytaj kopię</button><input bind:this={input} type="file" accept="application/json,.json" hidden onchange={choose} /></div>
  {#if file}<div class="warn"><p>Kopia z {file.exported ?? 'nieznanej daty'} zastąpi wszystkie obecne zaznaczenia.</p><div class="pair"><button class="btn danger" onclick={restore}>Zastąp dane</button><button class="btn" onclick={() => (file = null)}>Anuluj</button></div></div>{/if}
  {#if DEMO}<p class="foot">To jest wersja demo. Zaznaczenia zapisują się tylko w tej przeglądarce.</p>{/if}
  <p class="foot">Mapa: Natural Earth, OpenStreetMap. Flagi: flag-icons.</p>
</section>
