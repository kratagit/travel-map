<script>
  import { onMount } from 'svelte';
  import { country, region } from './data.js';
  import { store } from './store.svelte.js';
  import Icon from './Icon.svelte';
  import Name from './Name.svelte';
  /** x, y: miejsce kliknięcia; id: kraj (whole) albo region. */
  let { x, y, id, whole, close } = $props();
  const place = $derived(whole ? country.get(id) : region.get(id)), land = $derived(country.get(whole ? id : region.get(id).c));
  const s = $derived(whole ? store.status.get(id) : store.visits[id]?.s), set = (v) => (whole ? store.toggleCountry(id, v) : store.toggle(id, v));
  const items = $derived([
    s === 'visited' ? ['close', 'Odznacz', () => set('visited')] : ['check', 'Odwiedzone', () => set('visited')],
    // Kraj z odwiedzonym regionem nie może być jednocześnie „w planach”.
    !(whole && s === 'visited') && (s === 'want' ? ['close', 'Usuń z planów', () => set('want')] : ['plan', 'W planach', () => set('want')])
  ].filter(Boolean));

  let el, w = $state(0), h = $state(0), W = $state(innerWidth), H = $state(innerHeight);
  const left = $derived(Math.max(8, x + w + 8 > W ? x - w : x)), top = $derived(Math.max(8, Math.min(y, H - h - 8)));
  onMount(() => el.querySelector('button').focus({ preventScroll: true }));
  const key = (e) => {
    const all = [...el.querySelectorAll('button')], i = all.indexOf(document.activeElement), to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); all.at(to % all.length).focus(); } else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); close(); }
  };
</script>
<svelte:window bind:innerWidth={W} bind:innerHeight={H} onpointerdown={(e) => { if (!el.contains(e.target)) close(); }} onblur={() => close()} />
<div class="menu" role="menu" tabindex="-1" aria-label={place.say} bind:this={el} bind:offsetWidth={w} bind:offsetHeight={h} style:left="{left}px" style:top="{top}px" onkeydown={key} oncontextmenu={(e) => e.preventDefault()}>
  <p><b><Name of={place} /></b>{#if land.name !== place.name}<small>{land.name}</small>{/if}</p>
  {#each items as [icon, text, run] (text)}<button role="menuitem" onclick={() => { run(); close(); /* po zamknięciu menu nie wie już, czego dotyczyło */ }}><Icon n={icon} />{text}</button>{/each}
</div>
