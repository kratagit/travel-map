<script>
  import { findAreas, makeFile, paint, plan } from './share.js';
  import { store } from './store.svelte.js';

  let scope = $state('bylem'), format = $state('pdf'), level = $state(store.level), dark = $state(false);
  let areas = $state.raw(null), hidden = $state.raw(new Set()), busy = $state(false), broken = $state(''), canvas = $state(), wide = $state(0);
  $effect(() => { const v = store.visits, l = level; let old = false; findAreas(v, l).then((a) => { if (!old) { areas = a; broken = ''; } }).catch(() => { if (!old) broken = 'Nie udało się przygotować mapy. Odśwież stronę.'; }); return () => (old = true); });

  const chosen = $derived(areas?.filter((a) => !hidden.has(a.id)) ?? []);
  const pages = $derived(chosen.length || (scope === 'swiat' && areas?.length) ? plan(chosen, { scope, format, visits: store.visits }) : []);
  const look = $derived({ visits: store.visits, level, dark });
  $effect(() => { const p = pages[0], o = look, w = wide; if (canvas && p && w) paint(canvas, p, o, w * Math.min(3, devicePixelRatio || 1)).catch(() => (broken = 'Nie udało się narysować podglądu.')); });
  const flip = (id) => { const s = new Set(hidden); if (!s.delete(id)) s.add(id); hidden = s; };
  const leaves = (n) => `${n} ${[2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'strony' : 'stron'}`;

  // Gotowy plik zostaje w pamięci, dopóki nic się nie zmieni: drugie kliknięcie nie tworzy go od nowa.
  let kept = null;
  const file = () => { const key = [pages, look, format]; if (!kept || key.some((k, i) => k !== kept.key[i])) kept = { key, file: makeFile(pages, look, format, `travel-map-${new Date().toLocaleDateString('sv')}`) }; return kept.file; };
  const run = async (f) => { busy = true; try { await f(); } catch (e) { kept = null; if (e.name === 'NotAllowedError') store.say('Przeglądarka na to nie pozwoliła. Pobierz plik i wyślij go samodzielnie.'); else if (e.name !== 'AbortError') store.say('Nie udało się utworzyć pliku. Spróbuj ponownie.'); } finally { busy = false; } };
  const save = () => run(async () => { const f = await file(), a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); });
  const send = () => run(async () => navigator.share({ files: [await file()] }));
  const copy = () => run(async () => { await navigator.clipboard.write([new ClipboardItem({ 'image/png': file() })]); store.say('Skopiowano zdjęcie'); });
  // Obie funkcje działają tylko przez HTTPS albo na localhost.
  const canSend = (() => { try { return !!navigator.canShare?.({ files: [new File(['.'], 'mapa.pdf', { type: 'application/pdf' })] }); } catch { return false; } })();
  const canCopy = !!navigator.clipboard?.write && typeof ClipboardItem !== 'undefined';
</script>
{#snippet choice(name, value, set, list)}<div class="opt"><span>{name}</span><div class="seg" role="group" aria-label={name}>{#each list as [v, t]}<button aria-pressed={value === v} onclick={() => set(v)}>{t}</button>{/each}</div></div>{/snippet}
<section><h1>Wyślij mapę</h1>
  {#if broken}<p class="empty">{broken}</p>
  {:else if areas && !areas.length}<p class="empty">Zaznacz coś na mapie, a zrobisz z tego plik PDF albo zdjęcie.</p>
  {:else}
    <div class="sheet" bind:clientWidth={wide} style:aspect-ratio={pages[0] ? `${pages[0].W} / ${pages[0].H}` : '3 / 2'}>{#if pages[0]}<canvas bind:this={canvas} aria-label="Podgląd pliku"></canvas>{:else if areas}<p>Wybierz co najmniej jeden obszar.</p>{/if}</div>
    {@render choice('Plik', format, (v) => (format = v), [['pdf', 'PDF'], ['png', 'Zdjęcie']])}
    {@render choice('Pokaż', scope, (v) => (scope = v), [['bylem', 'Odwiedzone'], ['swiat', 'Cały świat']])}
    {@render choice('Podział', level, (v) => (level = v), [['regiony', 'Regiony'], ['kraje', 'Kraje']])}
    {@render choice('Tło', dark, (v) => (dark = v), [[false, 'Jasne'], [true, 'Ciemne']])}
    {#if scope === 'bylem' && areas?.length > 1}
      <h2>Obszary</h2>
      {#each areas as a (a.id)}<label class="switch"><input type="checkbox" checked={!hidden.has(a.id)} onchange={() => flip(a.id)} /><span>{a.name}</span></label>{/each}
    {/if}
    {#if pages.length > 1}<p class="note">PDF będzie miał {leaves(pages.length)}: najpierw wszystko razem, potem każdy obszar osobno.</p>{/if}
    <div class="pair out">
      <button class="btn on" disabled={busy || !pages.length} onclick={save}>{format === 'pdf' ? 'Pobierz PDF' : 'Pobierz zdjęcie'}</button>
      {#if canSend}<button class="btn" disabled={busy || !pages.length} onclick={send}>Wyślij</button>{/if}
      {#if canCopy && format === 'png'}<button class="btn" disabled={busy || !pages.length} onclick={copy}>Kopiuj</button>{/if}
    </div>
  {/if}
</section>
