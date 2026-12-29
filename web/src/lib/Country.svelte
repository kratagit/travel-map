<script>
  import { tick } from 'svelte';
  import { country, region, regionsOf } from './data.js';
  import { store } from './store.svelte.js';
  import Flag from './Flag.svelte';
  import Icon from './Icon.svelte';
  import Name from './Name.svelte';
  let { id } = $props();
  const c = $derived(country.get(id)), rs = $derived(regionsOf.get(id) ?? []), many = $derived(rs.length > 1);
  const s = $derived(store.status.get(id)), left = $derived(rs.some((r) => store.visits[r.id]?.s !== 'visited'));
  /** Region wskazany na mapie lub na liście. */
  const f = $derived(many && store.focus ? region.get(store.focus) : null), v = $derived(f && store.visits[f.id]);
  let root = $state();
  // Szczegóły wskazanego regionu są na górze panelu, pod nazwą kraju.
  $effect(() => { if (store.focus) tick().then(() => root?.closest('.scroll')?.scrollTo({ top: 0 })); });
</script>
{#if !c}
  <p class="empty">Nie ma takiego kraju. <a href="#/">Wróć do mapy</a></p>
{:else}
<section class="country" bind:this={root}>
  <header class="head"><Flag iso={c.iso} /><h1><Name of={c} /></h1></header>
  <div class="pair">
    <button class={['btn', { on: s === 'visited' }]} aria-pressed={s === 'visited'} onclick={() => store.toggleCountry(id)}><Icon n="check" />Odwiedzone</button>
    <button class={['btn plan', { on: s === 'want' }]} aria-pressed={s === 'want'} disabled={s === 'visited'} onclick={() => store.toggleCountry(id, 'want')}>W planach</button>
  </div>

  {#if f}
    <div class="detail">
      <div class="dh"><h2><span><Name of={f} /></span></h2><button class="tool flat" aria-label="Zamknij szczegóły regionu" onclick={() => store.go('kraj', id, '', true)}><Icon n="close" /></button></div>
      <div class="pair"><button class={['btn', { on: v?.s === 'visited' }]} aria-pressed={v?.s === 'visited'} onclick={() => store.toggle(f.id, 'visited', true)}><Icon n="check" />Odwiedzone</button><button class={['btn plan', { on: v?.s === 'want' }]} aria-pressed={v?.s === 'want'} onclick={() => store.toggle(f.id, 'want', true)}>W planach</button></div>
    </div>
  {/if}

  {#if many}
    <h2>Regiony{#if left}<button class="link" onclick={() => store.markAll(id)}>Zaznacz wszystkie</button>{/if}</h2>
    <ul class="rows">
      {#each rs as r (r.id)}{const x = $derived(store.visits[r.id])}
        <li class={['row two', { sel: store.focus === r.id }]}>
          <button class="tick {x?.s ?? ''}" role="checkbox" aria-checked={x?.s === 'visited'} aria-label="{r.say}: odwiedzone" onclick={() => store.toggle(r.id, 'visited', true)}>{#if x?.s === 'visited'}<Icon n="check" />{/if}</button>
          <button class="nm" onclick={() => (store.focus === r.id ? store.go('kraj', id, '', true) : store.showRegion(r.id))}><Name of={r} /></button>
        </li>
      {/each}
    </ul>
  {/if}
</section>
{/if}
