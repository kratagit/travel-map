<script>
  import { countries, country, norm, region, regions, regionsOf } from './data.js';
  import { store } from './store.svelte.js';
  import Icon from './Icon.svelte';
  import Flag from './Flag.svelte';
  import Name from './Name.svelte';
  /** Na telefonie obok pola są jeszcze trzy przyciski. */
  let { short = false } = $props();
  let q = $state(''), open = $state(false), at = $state(0), input, box;
  const found = $derived.by(() => {
    const s = norm(q.trim()); if (s.length < 2) return [];
    const rank = (t) => (t === s ? 0 : t.startsWith(s) ? 1 : t.includes(' ' + s) || t.includes('(' + s) || t.includes('-' + s) ? 2 : t.includes(s) ? 3 : 9);
    const take = (list, n, f) => list.map((x) => [Math.min(...x.q.map(rank)), x]).filter((x) => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1].q[0].length - b[1].q[0].length).slice(0, n).map(([r, x]) => ({ r, ...f(x) }));
    const c = take(countries, 4, (x) => ({ iso: x.iso, a: x, b: 'Kraj', go: () => store.showCountry(x.id) }));
    const r = take(regions.filter((x) => regionsOf.get(x.c).length > 1), 5, (x) => ({ iso: country.get(x.c).iso, a: x, b: country.get(x.c).name, go: () => store.showRegion(x.id) }));
    return [...c, ...r].sort((a, b) => a.r - b.r);
  });
  $effect(() => { q; at = 0; });
  const choose = (f) => { q = ''; open = false; input.blur(); f.go(); };
  const key = (e) => {
    if (e.key === 'ArrowDown') { at = Math.min(at + 1, found.length - 1); e.preventDefault(); } else if (e.key === 'ArrowUp') { at = Math.max(at - 1, 0); e.preventDefault(); }
    else if (e.key === 'Enter' && found[at]) choose(found[at]); else if (e.key === 'Escape') { q = ''; input.blur(); open = false; }
  };
  const slash = (e) => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) { e.preventDefault(); input.focus(); } };
</script>
<svelte:window onkeydown={slash} onpointerdown={(e) => { if (!box.contains(e.target)) open = false; }} />
<div class="search" bind:this={box}>
  <Icon n="search" />
  <input bind:this={input} bind:value={q} type="search" placeholder={short ? 'Szukaj miejsca' : 'Szukaj kraju lub regionu'} aria-label="Szukaj kraju lub regionu" role="combobox" aria-expanded={open && found.length > 0} aria-controls="found" aria-activedescendant={open && found[at] ? `f${at}` : undefined} autocomplete="off" onfocus={() => (open = true)} oninput={() => (open = true)} onkeydown={key} />
  {#if open && q.trim().length > 1}
    <div class="found" id="found" role="listbox" aria-label="Wyniki">
      {#each found as f, i}<button id="f{i}" role="option" aria-selected={i === at} tabindex="-1" onclick={() => choose(f)} onpointermove={() => (at = i)}><Flag iso={f.iso} /><span><Name of={f.a} /></span><small>{f.b}</small></button>
      {:else}<p>Nic nie pasuje do „{q.trim()}”.</p>{/each}
    </div>
  {/if}
</div>
