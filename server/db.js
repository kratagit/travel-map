import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function openDb(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    -- Cała baza w jednym pliku: łatwo ją skopiować i działa na każdym dysku, także w folderze podłączonym z Windows.
    PRAGMA journal_mode = DELETE;
    PRAGMA synchronous = FULL;
    PRAGMA busy_timeout = 3000;

    CREATE TABLE IF NOT EXISTS visits (
      region TEXT PRIMARY KEY,
      status TEXT NOT NULL CHECK (status IN ('visited', 'want'))
    ) STRICT, WITHOUT ROWID;

    -- Dom: najwyżej jeden wiersz.
    CREATE TABLE IF NOT EXISTS home (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      region TEXT NOT NULL,
      lon REAL NOT NULL,
      lat REAL NOT NULL
    ) STRICT;
  `);
  const cache = new Map();
  const q = (sql) => { let s = cache.get(sql); if (!s) cache.set(sql, (s = db.prepare(sql))); return s; };
  return {
    get: (sql, ...a) => q(sql).get(...a),
    all: (sql, ...a) => q(sql).all(...a),
    run: (sql, ...a) => q(sql).run(...a),
    tx(fn) {
      db.exec('BEGIN IMMEDIATE');
      try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
    },
    close: () => { cache.clear(); db.close(); }
  };
}
