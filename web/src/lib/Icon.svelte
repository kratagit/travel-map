<script>
  let { n } = $props();
  const P = {
    stats: 'M5 20v-7m7 7V5m7 15V10', settings: 'M4 7h9m5 0h2M4 17h2m5 0h9M15.5 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM8.5 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z', search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Zm9.5 3-4.8-4.8', 
    plan: 'M7 4h10v16l-5-4-5 4V4Z', home: 'M4 11.5 12 5l8 6.5M6.5 9.8V19h11V9.8', share: 'M12 15V4m0 0L8 8m4-4 4 4M5 13v6h14v-6', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', check: 'm5 12.5 4.5 4.5L19 7.5', close: 'm6 6 12 12M18 6 6 18', globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18Z',
    flat: 'M3.5 6h17v12h-17zM3.5 12h17M9 6v12m6-12v12', fit: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5', bolt: 'M13 3 5.5 13.5H11L10 21l8.5-11H13V3Z'
  };
</script>
<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={P[n]} /></svg>
