// ─── SQLite adapter (replaces pg) ─────────────────────────────────────────────
// Uses sql.js (already installed) so no native binaries needed.
// The database is persisted to logsnap.db next to package.json.
// The query() interface is intentionally identical to pg's pool.query(),
// so all models (User, Product, etc.) work unchanged.

const initSqlJs = require('sql.js');
const fs        = require('fs');
const path      = require('path');

const DB_PATH = path.join(__dirname, '..', 'logsnap.db');

let _db        = null;   // sql.js Database instance
let _initProm  = null;   // singleton promise so concurrent callers share it
let _saveTimer = null;

// ─── Schema (SQLite-compatible) ───────────────────────────────────────────────
const SCHEMA = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT    NOT NULL,
  email         TEXT    UNIQUE NOT NULL,
  password_hash TEXT    NOT NULL,
  created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name        TEXT    NOT NULL,
  slug        TEXT    UNIQUE NOT NULL,
  description TEXT,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_products_user_id ON products(user_id);
CREATE INDEX IF NOT EXISTS idx_products_slug    ON products(slug);

CREATE TABLE IF NOT EXISTS changelog_entries (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id   INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  title        TEXT    NOT NULL,
  version      TEXT,
  content      TEXT    NOT NULL,
  category     TEXT    NOT NULL DEFAULT 'new'
                 CHECK (category IN ('new','improved','fixed','deprecated')),
  published_at DATE    DEFAULT CURRENT_DATE,
  created_at   DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_entries_product_id ON changelog_entries(product_id);

CREATE TABLE IF NOT EXISTS subscribers (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  email      TEXT    NOT NULL,
  confirmed  INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(product_id, email)
);

CREATE INDEX IF NOT EXISTS idx_subscribers_product_id ON subscribers(product_id);
`;

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Persist the in-memory database to disk (debounced 150 ms). */
function scheduleSave() {
  if (_saveTimer) clearTimeout(_saveTimer);
  _saveTimer = setTimeout(() => {
    try {
      const data = _db.export();
      fs.writeFileSync(DB_PATH, Buffer.from(data));
    } catch (e) {
      console.error('[db] save error:', e.message);
    }
  }, 150);
}

/** Load or create the database, run the schema, return the instance. */
function initDb() {
  if (_initProm) return _initProm;
  _initProm = initSqlJs().then((SQL) => {
    if (fs.existsSync(DB_PATH)) {
      const buf = fs.readFileSync(DB_PATH);
      _db = new SQL.Database(buf);
    } else {
      _db = new SQL.Database();
    }
    _db.run(SCHEMA);
    scheduleSave();
    return _db;
  });
  return _initProm;
}

/**
 * Convert PostgreSQL SQL to SQLite SQL:
 *   $1, $2 … → ?
 *   ::type casts → removed
 *   NOW()   → CURRENT_TIMESTAMP
 */
function convertSql(sql) {
  return sql
    .replace(/\$\d+/g, '?')
    .replace(/::\w+/g, '')
    .replace(/\bNOW\(\)/gi, 'CURRENT_TIMESTAMP');
}

/**
 * Run a single statement against sql.js and return { rows }.
 * Handles SELECT, INSERT/UPDATE … RETURNING *, and plain DML.
 */
function execOne(db, rawSql, params) {
  const sql         = convertSql(rawSql);
  const isSelect    = /^\s*(SELECT|WITH)\b/i.test(sql);
  const hasReturn   = /\bRETURNING\s+\*/i.test(sql);

  if (isSelect) {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    stmt.free();
    return { rows };
  }

  if (hasReturn) {
    const dml = sql.replace(/\s*RETURNING\s+\*/i, '');
    db.run(dml, params);
    scheduleSave();

    const insertMatch = dml.match(/INSERT\s+INTO\s+(\w+)/i);
    const updateMatch = dml.match(/UPDATE\s+(\w+)/i);

    if (insertMatch) {
      const table  = insertMatch[1];
      const lastId = db.exec('SELECT last_insert_rowid()')[0].values[0][0];
      const stmt   = db.prepare(`SELECT * FROM ${table} WHERE id = ?`);
      stmt.bind([lastId]);
      const rows = [];
      while (stmt.step()) rows.push(stmt.getAsObject());
      stmt.free();
      return { rows };
    }

    if (updateMatch) {
      const table = updateMatch[1];
      // The updated row's id is always the last param in these models
      const id    = params[params.length - 1];
      const stmt  = db.prepare(`SELECT * FROM ${table} WHERE id = ?`);
      stmt.bind([id]);
      const rows  = [];
      while (stmt.step()) rows.push(stmt.getAsObject());
      stmt.free();
      return { rows };
    }

    return { rows: [] };
  }

  // Plain DML (DELETE, UPDATE without RETURNING, INSERT ON CONFLICT DO NOTHING)
  db.run(sql, params);
  scheduleSave();
  return { rows: [], rowCount: 1 };
}

// ─── Public API ───────────────────────────────────────────────────────────────

const db = {
  /** Drop-in replacement for pg's pool.query(sql, params) */
  async query(sql, params = []) {
    const database = await initDb();
    return execOne(database, sql, params);
  },
};

module.exports = db;
