/** Kolory mapy, wspólne dla widoku i dla wysyłanych plików. */
export const PAL = {
  light: { sea: '#dbe7ed', land: '#fbfcfc', tint: '#f1f7f3', line: '#c3d1d8', border: '#8fa7b3', edge: '#4c6a78', ink: '#12303e', soft: '#5d7785', visited: '#13693f', want: '#1c7ac4', halo: '#ffffff', onvisited: '#ffffff', soaked: '#bddac9', water: '#c2dae6', river: '#a9cbdb', mist: '#cfe4d8', road: '#a6bab9', main: '#7f999f', paper: '#ffffff' },
  dark: { sea: '#0c1922', land: '#21384a', tint: '#223c4a', line: '#345064', border: '#5d7d92', edge: '#a3bfce', ink: '#e8f0f4', soft: '#9db3c0', visited: '#35a06a', want: '#5aa3ea', halo: '#0c1922', onvisited: '#04140c', soaked: '#2b6153', water: '#0c1922', river: '#10222e', mist: '#27544a', road: '#4f7280', main: '#7898a6', paper: '#13242f' }
};
/** Ten sam kolor, lekko przezroczysty: na polską nazwę pod oryginałem. */
export const veil = (c) => `rgba(${[1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).join(', ')}, 0.72)`;
