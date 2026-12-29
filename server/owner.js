import fs from 'node:fs';
import path from 'node:path';

/** Konto, na którym aplikacja działa, gdy folder danych należy do roota (np. właśnie utworzył go Docker). */
const NODE = 1000;

/**
 * Kontener startuje jako root tylko po to, żeby dostać się do folderu z danymi. Potem aplikacja działa już
 * na koncie właściciela tego folderu, więc nie trzeba ręcznie ustawiać uprawnień.
 */
export function settle(dir) {
  if (process.getuid?.() !== 0) return;
  fs.mkdirSync(dir, { recursive: true });
  const own = fs.statSync(dir), uid = own.uid || NODE, gid = own.uid ? own.gid : NODE;
  for (const f of [dir, ...['', '-wal', '-shm', '-journal'].map((x) => path.join(dir, 'travel-map.db' + x))]) {
    try { fs.chownSync(f, uid, gid); } catch (e) { if (!['ENOENT', 'EACCES'].includes(e.code)) console.warn(`Nie udało się ustawić właściciela ${f}: ${e.code}`); }
  }
  process.setgroups([gid]); process.setgid(gid); process.setuid(uid);
}
