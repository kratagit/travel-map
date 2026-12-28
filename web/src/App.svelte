<script>
  import { onMount } from 'svelte';
  import { loadData, loadMap } from './lib/data.js';
  import { store } from './lib/store.svelte.js';
  import Search from './lib/Search.svelte';
  import Country from './lib/Country.svelte';
  import Stats from './lib/Stats.svelte';
  import Settings from './lib/Settings.svelte';
  import Icon from './lib/Icon.svelte';

  const mapView = import('./lib/Map.svelte'); // osobny plik: silnik mapy nie opóźnia reszty
  const shareView = () => import('./lib/Share.svelte'); // wczytuje się dopiero po otwarciu panelu

  let ready = $state(false), broken = $state('');
  const start = async () => { broken = ''; try { await Promise.all([loadData(), store.boot()]); ready = true; } catch (e) { broken = e.message; } };
  onMount(() => { loadMap().catch(() => {}); start(); });
  $effect(() => { document.documentElement.dataset.theme = store.dark ? 'dark' : 'light'; });

  const view = $derived(store.route.view), open = $derived(view !== 'mapa');

  /* Panel na telefonie: przeciąganie za uchwyt. */
  const narrow = matchMedia('(max-width: 860px)');
  let mobile = $state(narrow.matches), H = $state(innerHeight), snap = $state('half'), drag = $state(null), body = $state();
  onMount(() => { const f = (e) => (mobile = e.matches); narrow.addEventListener('change', f); return () => narrow.removeEventListener('change', f); });
  const heights = $derived({ low: 170, half: Math.round(H * 0.5), full: H - 68 });
  const height = $derived(open ? (drag ?? heights[snap]) : 0);
  let last = '';
  $effect(() => { const key = `${view}/${store.route.id}`; if (key === last) return; last = key; snap = view === 'kraj' ? 'half' : 'full'; body?.scrollTo(0, 0); });
  const close = () => store.go('mapa');
  let grab = null;
  const down = (e) => { grab = { y: e.clientY, h: heights[snap], t: performance.now(), moved: false }; e.currentTarget.setPointerCapture(e.pointerId); };
  const slide = (e) => { if (!grab) return; const d = grab.y - e.clientY; if (Math.abs(d) > 5) grab.moved = true; if (grab.moved) drag = Math.max(90, Math.min(heights.full, grab.h + d)); };
  const up = (e) => {
    if (!grab) return; const g = grab; grab = null;
    if (!g.moved) { snap = snap === 'half' ? 'full' : 'half'; return; }
    const v = (g.y - e.clientY) / Math.max(1, performance.now() - g.t), order = ['low', 'half', 'full'], h = drag ?? heights[snap]; drag = null;
    const to = Math.abs(v) > 0.5 ? order[Math.max(0, Math.min(2, order.indexOf(snap) + Math.sign(v)))] : order.reduce((a, b) => (Math.abs(heights[b] - h) < Math.abs(heights[a] - h) ? b : a));
    if (to === 'low') close(); else snap = to;
  };
  const key = (e) => { if (e.key === 'Escape' && store.picking) store.donePicking(); else if (e.key === 'Escape' && open && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) close(); };
</script>

<svelte:window bind:innerHeight={H} onkeydown={key} />

{#if ready}
  <div class={['app', { open }]} style:--sheet="{height}px">
    <main class="stage">{#await mapView}<p class="mapmsg">Wczytuję mapę…</p>{:then m}<m.default />{:catch}<p class="mapmsg">Nie udało się wczytać mapy. Odśwież stronę.</p>{/await}</main>
    <header class="top"><Search short={mobile} />
      {#each [['wyslij', 'Wyślij mapę', 'share'], ['statystyki', 'Statystyki', 'stats'], ['ustawienia', 'Ustawienia', 'settings']] as [v, t, i]}<button class="tool" aria-label={t} title={t} aria-current={view === v ? 'page' : undefined} onclick={() => (view === v ? close() : store.go(v))}><Icon n={i} /></button>{/each}</header>
    {#if open}
      <aside class={['panel', { dragging: drag !== null }]}>
        {#if mobile}<button class="grip" aria-label="Zmień wysokość panelu" onpointerdown={down} onpointermove={slide} onpointerup={up} onpointercancel={() => { grab = null; drag = null; }} onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); snap = snap === 'full' ? 'half' : 'full'; } }}></button>{/if}
        <button class="tool flat shut" aria-label="Zamknij panel" onclick={close}><Icon n="close" /></button>
        <div class="scroll" bind:this={body}>
          {#if view === 'kraj'}{#key store.route.id}<Country id={store.route.id} />{/key}
          {:else if view === 'statystyki'}<Stats />
          {:else if view === 'wyslij'}{#await shareView() then m}<m.default />{:catch}<section><h1>Wyślij mapę</h1><p class="empty">Nie udało się wczytać. Odśwież stronę.</p></section>{/await}
          {:else}<Settings />{/if}
        </div>
      </aside>
    {/if}
  </div>
{:else}
  <div class="boot">{#if broken}<p>{broken}</p><button class="btn" onclick={start}>Spróbuj ponownie</button>{/if}</div>
{/if}

{#if store.toast}
  <div class="toast" role="status"><span>{store.toast.text}</span>{#if store.toast.undo}<button onclick={() => { const u = store.toast.undo; store.toast = null; u(); }}>Cofnij</button>{/if}</div>
{/if}
