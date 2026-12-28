<script>
  let { iso } = $props();
  const NONE = ['xn', 'xs'];
</script>
{#if NONE.includes(iso)}<span class="flag"></span>{:else}<img class="flag" src="/flags/{iso}.svg" alt="" loading="lazy" width="24" height="18" />{/if}
