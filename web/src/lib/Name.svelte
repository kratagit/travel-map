<script>
  /** Oryginalna nazwa miejsca, a pod nią polska w nawiasie. */
  let { of } = $props();
</script>
<bdi>{of.title}</bdi>{#if of.sub}<span class="pl">({of.sub})</span>{/if}
