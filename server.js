'use strict';
/* Link Tree Bio — standalone Node server (Node >=22.5; only dependency is
   the optional `libsql` package used for Turso persistent storage, below).
   Port of the approved artifact server actions (actions.ts/schema.ts/webauthn.ts).
   API: POST /actions  { "action": "<name>", "args": { ... } }
   Success: 200 with the action result fields at top level, also under "result".
   Failure: 400 { "error": "<message>" }  (404 for unknown action).
   Sessions are token-based: client stores the token and passes it in args.
   Env: PORT, OWNER_USERNAME (default "sahil"), OWNER_PASSWORD +
        OWNER_EMAIL (optional permanent owner seed, see seedOwnerAccount),
        GOOGLE_CLIENT_ID,
        RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, DB_PATH (default ./data.db),
        TURSO_DATABASE_URL + TURSO_AUTH_TOKEN (optional; when both are set the
        database is a Turso/libSQL embedded replica so data survives redeploys
        on hosts with an ephemeral disk, e.g. Render free tier),
        ADMIN_PASSWORD_HASH + ADMIN_PASSWORD_SALT (optional override; see below).
   Stored settings (owner-saved Google Client ID / Razorpay keys) take
   precedence over env, exactly as in the source. Secrets are never returned. */
const http = require('http');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs'); const zlib = require('zlib');

let DatabaseSync;
try { ({ DatabaseSync } = require('node:sqlite')); }
catch (e) { console.error('Node >=22.5 required for node:sqlite'); process.exit(1); }

const PORT = process.env.PORT || 3000;
const OWNER = (process.env.OWNER_USERNAME || 'sahil').trim().toLowerCase();
const PUBLIC_DIR = path.join(__dirname, 'public');
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

/* ---------------- database: Turso embedded replica or local file ----------------
   Render free tier wipes the local disk on every redeploy, so a plain local
   data.db loses every user (including paid plans). When TURSO_DATABASE_URL +
   TURSO_AUTH_TOKEN are set, the DB is a libSQL embedded replica: reads run
   against the local replica file, but every write is sent to the Turso cloud
   primary first and only then reflected locally (read-your-writes), so data
   is durable in Turso across redeploys/restarts. db.sync() pulls any changes
   made elsewhere; it runs once at startup and then every minute. The libsql
   package exposes the same synchronous prepare().get/all/run + exec API this
   server already uses, so nothing else changes.
   Without the Turso env vars, behaviour is exactly as before: node:sqlite on
   the local DB_PATH file (local development / fallback).
   If Turso is configured but unreachable at startup we retry, then exit so
   the host restarts us — silently falling back to a throwaway local file
   would lose paid users' data on the next redeploy, which is worse than a
   brief restart loop while Turso is down. Periodic sync failures after
   startup are only logged; the site keeps serving from the replica. */
const TURSO_URL = (process.env.TURSO_DATABASE_URL || '').trim();
const TURSO_TOKEN = (process.env.TURSO_AUTH_TOKEN || '').trim();
const sleepSync = (ms) => { try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); } catch (e) { /* no-op */ } };

function openDatabase() {
  if (TURSO_URL && TURSO_TOKEN) {
    if (!/^(libsql|https):\/\/[^\s]+$/.test(TURSO_URL)) {
      console.error('TURSO_DATABASE_URL galat format mein hai — ye libsql://...turso.io jaisa hona chahiye. Render Environment mein sahi URL daalo.');
      process.exit(1);
    }
    let LibsqlDatabase;
    try { LibsqlDatabase = require('libsql'); }
    catch (e) {
      console.error('TURSO_DATABASE_URL set but the "libsql" package is not installed. Run: npm install');
      process.exit(1);
    }
    let lastErr = null;
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        const replica = new LibsqlDatabase(DB_PATH, { syncUrl: TURSO_URL, authToken: TURSO_TOKEN });
        try { replica.sync(); } catch (e) { console.error('Turso initial sync:', e.message); }
        console.log('Database: Turso embedded replica (persistent, survives redeploy)');
        const timer = setInterval(() => {
          try { replica.sync(); }
          catch (e) { console.error('Turso periodic sync failed (site keeps running):', e.message); }
        }, 60 * 1000);
        if (timer.unref) timer.unref();
        return replica;
      } catch (e) {
        lastErr = e;
        console.error(`Turso connect attempt ${attempt}/4 failed:`, e.message);
        /* A stale plain-SQLite data.db shipped with the code (or a corrupt
           replica file) cannot be opened as a replica. Move it aside once
           and retry with a fresh replica file that syncs from Turso. */
        if (attempt === 1 && fs.existsSync(DB_PATH)) {
          try {
            const aside = `${DB_PATH}.pre-turso-${Date.now()}`;
            fs.renameSync(DB_PATH, aside);
            for (const suffix of ['-wal', '-shm']) {
              if (fs.existsSync(DB_PATH + suffix)) fs.renameSync(DB_PATH + suffix, aside + suffix);
            }
            console.error(`Moved existing local DB file aside to ${aside}; retrying with a fresh Turso replica.`);
          } catch (renameErr) { console.error('Could not move local DB aside:', renameErr.message); }
        }
        if (attempt < 4) sleepSync(attempt * 2000);
      }
    }
    console.error('Turso database unreachable after retries; exiting so the host restarts the service.', lastErr && lastErr.message);
    process.exit(1);
  }
  if (TURSO_URL || TURSO_TOKEN) {
    console.error('WARNING: only one of TURSO_DATABASE_URL / TURSO_AUTH_TOKEN is set — both are needed. Using local DB file.');
  }
  console.log('Database: local file (data will NOT survive redeploy on ephemeral hosts)');
  return new DatabaseSync(DB_PATH);
}
const db = openDatabase();
db.exec('PRAGMA busy_timeout = 5000;');

/* ---------------- schema (source schema.ts) + old-DB migration ---------------- */
db.exec(`
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL, display_name TEXT NOT NULL, bio TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL, salt TEXT NOT NULL,
  theme TEXT NOT NULL DEFAULT 'simple', theme_color TEXT NOT NULL DEFAULT '#ff2e7e',
  button_style TEXT NOT NULL DEFAULT 'pill-filled', font TEXT NOT NULL DEFAULT 'rounded',
  avatar_color TEXT NOT NULL DEFAULT '#ff2e7e', avatar_blob_key TEXT,
  avatar_data_url TEXT, circle_text TEXT NOT NULL DEFAULT '', typing_text TEXT NOT NULL DEFAULT '',
  plan TEXT NOT NULL DEFAULT 'free', plan_expires_at INTEGER,
  published INTEGER NOT NULL DEFAULT 0, views INTEGER NOT NULL DEFAULT 0,
  is_owner INTEGER NOT NULL DEFAULT 0, google_sub TEXT, email_normalized TEXT,
  last_login_at INTEGER, created_at INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS login_history(
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL,
  method TEXT NOT NULL, event TEXT NOT NULL, created_at INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS google_settings(
  id INTEGER PRIMARY KEY, client_id TEXT NOT NULL,
  updated_by INTEGER NOT NULL, updated_at INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS google_pending(
  token_hash TEXT PRIMARY KEY, google_sub TEXT NOT NULL, email TEXT NOT NULL,
  display_name TEXT NOT NULL, expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS payments(
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, plan TEXT NOT NULL,
  amount INTEGER NOT NULL, currency TEXT NOT NULL DEFAULT 'INR',
  razorpay_order_id TEXT NOT NULL UNIQUE, razorpay_payment_id TEXT,
  status TEXT NOT NULL DEFAULT 'created', created_at INTEGER NOT NULL DEFAULT 0, paid_at INTEGER);
CREATE TABLE IF NOT EXISTS payment_settings(
  id INTEGER PRIMARY KEY, key_id TEXT NOT NULL, key_secret TEXT NOT NULL,
  updated_by INTEGER NOT NULL, updated_at INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS auth_attempts(
  id INTEGER PRIMARY KEY AUTOINCREMENT, attempt_key TEXT NOT NULL, created_at INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions(
  token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, created_at INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS owner_passkeys(
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL,
  credential_id TEXT NOT NULL UNIQUE, public_key_jwk TEXT NOT NULL,
  sign_count INTEGER NOT NULL DEFAULT 0, transports TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL DEFAULT 0, last_used_at INTEGER);
CREATE TABLE IF NOT EXISTS admin_password(
  id INTEGER PRIMARY KEY, password_hash TEXT NOT NULL, salt TEXT NOT NULL,
  updated_at INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS webauthn_challenges(
  challenge TEXT PRIMARY KEY, user_id INTEGER NOT NULL, purpose TEXT NOT NULL,
  expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS admin_unlocks(
  token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL, method TEXT NOT NULL,
  expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS links(
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL,
  title TEXT NOT NULL, url TEXT NOT NULL, sort_order INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1, clicks INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT 0);`);

const cols = (t) => db.prepare(`PRAGMA table_info(${t})`).all().map((r) => String(r.name).toLowerCase());
function addCol(t, name, ddl) {
  if (cols(t).includes(name.toLowerCase())) return;
  try { db.exec(`ALTER TABLE ${t} ADD COLUMN ${name} ${ddl}`); }
  catch (e) { if (!/duplicate column/i.test(e.message)) throw e; }
}
/* Previous standalone server.js used different column names; add the source
   columns and backfill so an existing data.db keeps working. */
(function migrate() {
  const u = cols('users');
  const userCols = {
    display_name: "TEXT NOT NULL DEFAULT ''", bio: "TEXT NOT NULL DEFAULT ''",
    password_hash: "TEXT NOT NULL DEFAULT ''", salt: "TEXT NOT NULL DEFAULT ''",
    theme: "TEXT NOT NULL DEFAULT 'simple'", theme_color: "TEXT NOT NULL DEFAULT '#ff2e7e'",
    button_style: "TEXT NOT NULL DEFAULT 'simple-pill'", font: "TEXT NOT NULL DEFAULT 'rounded'",
    avatar_color: "TEXT NOT NULL DEFAULT '#ff2e7e'", avatar_blob_key: 'TEXT',
    avatar_data_url: 'TEXT', circle_text: "TEXT NOT NULL DEFAULT ''", typing_text: "TEXT NOT NULL DEFAULT ''",
    plan: "TEXT NOT NULL DEFAULT 'free'", plan_expires_at: 'INTEGER',
    published: 'INTEGER NOT NULL DEFAULT 0', views: 'INTEGER NOT NULL DEFAULT 0',
    is_owner: 'INTEGER NOT NULL DEFAULT 0', google_sub: 'TEXT', email_normalized: 'TEXT',
    last_login_at: 'INTEGER', created_at: 'INTEGER NOT NULL DEFAULT 0',
  };
  for (const [n, ddl] of Object.entries(userCols)) addCol('users', n, ddl);
  if (u.includes('name')) db.exec("UPDATE users SET display_name=name WHERE display_name='' AND name IS NOT NULL");
  db.exec("UPDATE users SET display_name=username WHERE display_name=''");
  if (u.includes('pass')) db.exec("UPDATE users SET password_hash=pass WHERE password_hash='' AND pass IS NOT NULL");
  if (u.includes('plan_exp')) db.exec('UPDATE users SET plan_expires_at=plan_exp WHERE plan_expires_at IS NULL AND plan_exp>0');
  if (u.includes('photo')) db.exec("UPDATE users SET avatar_data_url=photo WHERE avatar_data_url IS NULL AND photo LIKE 'data:%'");
  if (u.includes('created')) db.exec('UPDATE users SET created_at=created WHERE created_at=0 AND created IS NOT NULL');
  if (u.includes('last_login')) db.exec('UPDATE users SET last_login_at=last_login WHERE last_login_at IS NULL AND last_login IS NOT NULL');

  const l = cols('links');
  addCol('links', 'sort_order', 'INTEGER NOT NULL DEFAULT 0');
  addCol('links', 'active', 'INTEGER NOT NULL DEFAULT 1');
  addCol('links', 'clicks', 'INTEGER NOT NULL DEFAULT 0');
  addCol('links', 'created_at', 'INTEGER NOT NULL DEFAULT 0');
  if (l.includes('sort')) db.exec('UPDATE links SET sort_order=sort WHERE sort_order=0 AND sort IS NOT NULL');

  const s = cols('sessions');
  addCol('sessions', 'created_at', 'INTEGER NOT NULL DEFAULT 0');
  if (s.includes('exp')) db.exec('UPDATE sessions SET created_at=exp-2592000000 WHERE created_at=0 AND exp>0');
  db.prepare('UPDATE sessions SET created_at=? WHERE created_at=0').run(Date.now());

  const p = cols('payments');
  addCol('payments', 'currency', "TEXT NOT NULL DEFAULT 'INR'");
  addCol('payments', 'razorpay_order_id', 'TEXT');
  addCol('payments', 'razorpay_payment_id', 'TEXT');
  addCol('payments', 'created_at', 'INTEGER NOT NULL DEFAULT 0');
  addCol('payments', 'paid_at', 'INTEGER');
  if (p.includes('order_id')) db.exec('UPDATE payments SET razorpay_order_id=order_id WHERE razorpay_order_id IS NULL');
  if (p.includes('payment_id')) db.exec('UPDATE payments SET razorpay_payment_id=payment_id WHERE razorpay_payment_id IS NULL');
  if (p.includes('created')) db.exec('UPDATE payments SET created_at=created WHERE created_at=0 AND created IS NOT NULL');

  /* Old passkeys table (credential id + JSON JWK blob) -> owner_passkeys. */
  if (db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='passkeys'").get()) {
    for (const r of db.prepare('SELECT * FROM passkeys').all()) {
      let transports = '';
      try { const t = JSON.parse(r.transports || '[]'); transports = Array.isArray(t) ? t.join(',') : ''; } catch (e) { /* keep empty */ }
      db.prepare(`INSERT OR IGNORE INTO owner_passkeys(user_id,credential_id,public_key_jwk,sign_count,transports,created_at)
        VALUES(?,?,?,?,?,?)`).run(r.user_id, r.id, Buffer.from(r.public_key).toString(), r.counter || 0, transports, Date.now());
    }
  }
  try { db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_lower ON users(lower(username))'); }
  catch (e) { console.error('username unique index:', e.message); }
  db.prepare('UPDATE users SET is_owner=CASE WHEN username=? THEN 1 ELSE 0 END').run(OWNER);
})();

/* Admin permanent password: only a PBKDF2 hash + salt ever exist server-side
   (source mechanism). It confirms fingerprint add/remove only; Admin unlock
   is fingerprint-only. Env override: ADMIN_PASSWORD_HASH in
   "pbkdf2:<rounds>:<hex>" form plus ADMIN_PASSWORD_SALT, or "<salt>:<hex>"
   from the previous standalone server (120000 rounds). Otherwise the hash
   seeded by the source migration is used so the same Admin password works. */
(function seedAdminPassword() {
  const envHash = (process.env.ADMIN_PASSWORD_HASH || '').trim();
  const envSalt = (process.env.ADMIN_PASSWORD_SALT || '').trim();
  if (envHash) {
    let hash = envHash, salt = envSalt;
    if (!envHash.startsWith('pbkdf2:') && envHash.includes(':')) {
      const i = envHash.indexOf(':');
      salt = envHash.slice(0, i);
      hash = `pbkdf2:120000:${envHash.slice(i + 1)}`;
    }
    if (salt) {
      db.prepare(`INSERT INTO admin_password(id,password_hash,salt,updated_at) VALUES(1,?,?,?)
        ON CONFLICT(id) DO UPDATE SET password_hash=excluded.password_hash,
        salt=excluded.salt, updated_at=excluded.updated_at`).run(hash, salt, Date.now());
      return;
    }
  }
  if (!db.prepare('SELECT id FROM admin_password WHERE id=1').get()) {
    db.prepare('INSERT INTO admin_password(id,password_hash,salt,updated_at) VALUES(1,?,?,?)')
      .run('pbkdf2:210000:822e028229c9d069084d6829d45d26279847799541479c67818859123589d93c',
        '7b37d31a4c1115761a65a9b1c94da1a2', Date.now());
  }
})();

/* libsql rows carry a `_metadata` field node:sqlite rows don't; strip it so
   both database modes return identical row shapes. */
const stripMeta = (row) => {
  if (row && typeof row === 'object') {
    delete row._metadata;
    /* Turso par kuch column bade aksharon mein bane the (jaise PLAN) — SELECT *
       unhe waise hi deta hai, isliye user.plan undefined ho jata tha aur plan
       page tak nahi pahunchta tha. Har key ka chhota-akshar wala naam bhi do. */
    for (const k of Object.keys(row)) {
      const lk = k.toLowerCase();
      if (lk !== k && row[lk] === undefined) row[lk] = row[k];
    }
  }
  return row;
};
const get = (sql, ...a) => stripMeta(db.prepare(sql).get(...a));
const all = (sql, ...a) => db.prepare(sql).all(...a).map(stripMeta);
const run = (sql, ...a) => db.prepare(sql).run(...a);
const now = () => Date.now();
const iso = (ms) => (ms ? new Date(ms).toISOString() : null);
const randomHex = (bytes) => crypto.randomBytes(bytes).toString('hex');
const sha256Hex = (v) => crypto.createHash('sha256').update(v).digest('hex');
function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

/* ---------------- passwords (PBKDF2-SHA256, 210000 rounds, per-user salt) ---------------- */
const PBKDF2_ROUNDS = 210000;
function hashPassword(password, salt, rounds) {
  const r = rounds || PBKDF2_ROUNDS;
  return `pbkdf2:${r}:${crypto.pbkdf2Sync(password, salt, r, 32, 'sha256').toString('hex')}`;
}
function verifyPassword(password, user) {
  if (!user || !user.password_hash || user.password_hash.startsWith('google:')) return false;
  if (user.password_hash.startsWith('pbkdf2:')) {
    const rounds = parseInt(user.password_hash.split(':')[1], 10) || PBKDF2_ROUNDS;
    return timingSafeEqual(hashPassword(password, user.salt, rounds), user.password_hash);
  }
  /* Previous standalone format "<salt>:<hex>" (120000 rounds). */
  if (/^[a-f0-9]+:[a-f0-9]{64}$/.test(user.password_hash)) {
    const [salt, hex] = user.password_hash.split(':');
    return timingSafeEqual(crypto.pbkdf2Sync(password, salt, 120000, 32, 'sha256').toString('hex'), hex);
  }
  /* Legacy artifact SHA-256 hash; upgraded to PBKDF2 on login. */
  return timingSafeEqual(sha256Hex(`${user.salt}:${password}`), user.password_hash);
}

/* ---------------- validation (mirrors the zod schemas in actions.ts) ---------------- */
const RESERVED_USERNAMES = new Set([
  'admin', 'administrator', 'support', 'help', 'official', 'profilebiolink', 'linktreebio',
  'profile-bio-link', 'link-tree-bio', 'login', 'signup', 'register', 'account', 'settings',
  'plans', 'payment', 'razorpay', 'api', 'www', 'root', 'system', 'moderator',
]);
function fail(msg) { throw new Error(msg); }
function str(v, msg) { if (typeof v !== 'string') fail(msg || 'Galat data bheja gaya'); return v; }
function usernameField(v) {
  const u = str(v, 'Username daalo').trim().toLowerCase();
  if (u.length < 3 || u.length > 30 || !/^[a-z0-9._]+$/.test(u)) {
    fail('Username mein sirf chhote akshar, number, dot ya underscore chalega');
  }
  return u;
}
function tokenField(v) {
  const t = str(v, 'Session khatam ho gaya, dobara login karo');
  if (t.length < 10 || t.length > 100) fail('Session khatam ho gaya, dobara login karo');
  return t;
}
function unlockTokenField(v) {
  const t = str(v, 'Admin lock hai — fingerprint se dobara kholo');
  if (t.length < 20 || t.length > 100) fail('Admin lock hai — fingerprint se dobara kholo');
  return t;
}
function b64urlField(v) {
  const t = str(v, 'Fingerprint data galat hai');
  if (t.length < 1 || t.length > 20000 || !/^[A-Za-z0-9_-]+$/.test(t)) fail('Fingerprint data galat hai');
  return t;
}
function rpIdField(v) {
  const t = str(v, 'Website address galat hai').trim().toLowerCase();
  if (t.length < 1 || t.length > 253 || !/^[a-z0-9.-]+$/.test(t)) fail('Website address galat hai');
  return t;
}
function passwordField(v, min, msg) {
  const p = str(v, msg || 'Password daalo');
  if (p.length < min || p.length > 100) fail(msg || 'Password kam se kam 6 akshar ka rakho');
  return p;
}
function enumField(v, allowed, msg) {
  if (!allowed.includes(v)) fail(msg || 'Galat option chuna gaya');
  return v;
}
function boolField(v) { if (typeof v !== 'boolean') fail('Galat data bheja gaya'); return v; }
function idField(v) {
  if (!Number.isInteger(v) || v <= 0) fail('Galat data bheja gaya');
  return v;
}
function trimmed(v, min, max, msg) {
  const t = str(v, msg).trim();
  if (t.length < min || t.length > max) fail(msg);
  return t;
}

/* ---------------- email safety: disposable block + Gmail alias dedupe ---------------- */
const DISPOSABLE_EMAIL_DOMAINS = new Set([
  'mailinator.com', 'guerrillamail.com', 'guerrillamail.net', 'guerrillamail.org',
  'guerrillamail.biz', 'guerrillamail.de', 'guerrillamailblock.com', 'grr.la',
  'sharklasers.com', 'spam4.me', '10minutemail.com', '10minutemail.net',
  '10minmail.com', 'tempmail.com', 'temp-mail.org', 'temp-mail.io',
  'tempmailo.com', 'tempmail.net', 'tempinbox.com', 'yopmail.com',
  'yopmail.net', 'yopmail.fr', 'throwawaymail.com', 'throwaway.email',
  'getnada.com', 'maildrop.cc', 'disposablemail.com', 'fakeinbox.com',
  'mintemail.com', 'mytemp.email', 'emailondeck.com', 'mohmal.com',
  'tmpmail.org', 'tmpeml.com', 'trashmail.com', 'trashmail.net',
  'mailnesia.com', 'mailcatch.com', 'inboxbear.com', 'burnermail.io',
  'guerrillamail.info', 'pokemail.net', 'spamgourmet.com', 'mailexpire.com',
  'tempemail.co', 'tempemail.com', 'dispostable.com', 'mailnull.com',
  'spambox.us', 'getairmail.com', 'filzmail.com', 'meltmail.com',
]);
const DISPOSABLE_DOMAIN_PATTERNS = [
  'tempmail', 'temp-mail', 'tempemail', 'temp-email', 'throwaway',
  'guerrillamail', '10minutemail', '10minmail', 'mailinator', 'yopmail',
  'disposablemail', 'fakeinbox', 'trashmail', 'burnermail',
];
const DISPOSABLE_EMAIL_MSG =
  'Temporary / disposable email allowed nahi hai — apna asal Gmail ya permanent email use karo. Temporary mail se account nahi banega.';
function isDisposableEmail(email) {
  const domain = (email.trim().toLowerCase().split('@')[1] || '');
  if (!domain) return true;
  if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) return true;
  for (const blocked of DISPOSABLE_EMAIL_DOMAINS) {
    if (domain.endsWith(`.${blocked}`)) return true;
  }
  return DISPOSABLE_DOMAIN_PATTERNS.some((p) => domain.includes(p));
}
function normalizeEmail(raw) {
  const email = raw.trim().toLowerCase();
  const at = email.lastIndexOf('@');
  if (at < 1) return email;
  let local = email.slice(0, at);
  let domain = email.slice(at + 1);
  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    domain = 'gmail.com';
    local = (local.split('+')[0] || local).replace(/\./g, '');
  }
  return `${local}@${domain}`;
}
function findUserByNormalizedEmail(email) {
  const normalized = normalizeEmail(email);
  return get('SELECT * FROM users WHERE email_normalized=?', normalized)
    || get('SELECT * FROM users WHERE email=?', email.trim().toLowerCase())
    || all('SELECT * FROM users WHERE email_normalized IS NULL')
      .find((u) => normalizeEmail(u.email) === normalized)
    || null;
}
/* Backfill normalized emails for migrated rows. */
for (const u of all('SELECT id,email FROM users WHERE email_normalized IS NULL')) {
  run('UPDATE users SET email_normalized=? WHERE id=?', normalizeEmail(u.email), u.id);
}

/* ---------------- rate limiting (failed attempts in DB, as source) ---------------- */
const RATE_LIMITS = {
  login: { max: 10, windowMs: 15 * 60 * 1000 },
  signup: { max: 8, windowMs: 60 * 60 * 1000 },
  payment: { max: 5, windowMs: 15 * 60 * 1000 },
  google: { max: 15, windowMs: 15 * 60 * 1000 },
};
function assertNotRateLimited(key, kind) {
  const { max, windowMs } = RATE_LIMITS[kind];
  const rows = all('SELECT id FROM auth_attempts WHERE attempt_key=? AND created_at>?', key, now() - windowMs);
  if (rows.length >= max) {
    fail(kind === 'signup'
      ? 'Bahut zyada koshish ho gayi — kuch der baad dobara try karo'
      : 'Bahut baar galat password dala gaya — suraksha ke liye 15 minute baad dobara try karo');
  }
}
function recordAttempt(key) {
  run('INSERT INTO auth_attempts(attempt_key,created_at) VALUES(?,?)', key, now());
  run('DELETE FROM auth_attempts WHERE attempt_key=? AND created_at<?', key, now() - 24 * 60 * 60 * 1000);
}
function clearAttempts(key) { run('DELETE FROM auth_attempts WHERE attempt_key=?', key); }

/* ---------------- profile / account shapes (exact source schemas) ---------------- */
const isOwnerUser = (u) => u.username === OWNER;
function pub(u) {
  return {
    username: u.username, email: u.email, displayName: u.display_name, bio: u.bio,
    theme: u.theme, buttonStyle: u.button_style, font: u.font, avatarColor: u.avatar_color,
    avatarUrl: u.avatar_data_url || null, circleText: u.circle_text, typingText: u.typing_text || '', plan: u.plan,
    planExpiresAt: iso(u.plan_expires_at), themeColor: u.theme_color,
    published: u.published === 1, views: u.views, isOwner: isOwnerUser(u),
    googleLinked: !!u.google_sub, hasPassword: !u.password_hash.startsWith('google:'),
  };
}
function applyPlanExpiry(user) {
  if (user.plan === 'free' || !user.plan_expires_at || user.plan_expires_at > now()) return user;
  run("UPDATE users SET plan='free', plan_expires_at=NULL WHERE id=?", user.id);
  return get('SELECT * FROM users WHERE id=?', user.id) || { ...user, plan: 'free', plan_expires_at: null };
}
function account(user) {
  const rows = all('SELECT * FROM links WHERE user_id=? ORDER BY sort_order ASC, id ASC', user.id);
  return {
    profile: pub(user),
    links: rows.map((l) => ({ id: l.id, title: l.title, url: l.url, active: l.active === 1, clicks: l.clicks })),
  };
}
function requireUser(token) {
  const session = get('SELECT * FROM sessions WHERE token=?', token);
  if (!session) fail('Session khatam ho gaya, dobara login karo');
  if (now() - session.created_at > 180 * 24 * 60 * 60 * 1000) {
    run('DELETE FROM sessions WHERE token=?', token);
    fail('Session khatam ho gaya, dobara login karo');
  }
  const user = get('SELECT * FROM users WHERE id=?', session.user_id);
  if (!user) fail('Account nahi mila, dobara login karo');
  return applyPlanExpiry(user);
}
function startSession(user, method, event) {
  const token = randomHex(24);
  const t = now();
  run('INSERT INTO sessions(token,user_id,created_at) VALUES(?,?,?)', token, user.id, t);
  run('UPDATE users SET last_login_at=? WHERE id=?', t, user.id);
  run('INSERT INTO login_history(user_id,method,event,created_at) VALUES(?,?,?,?)', user.id, method, event, t);
  run(`DELETE FROM login_history WHERE id IN (
    SELECT id FROM login_history WHERE user_id=? ORDER BY created_at DESC, id DESC LIMIT -1 OFFSET 100)`, user.id);
  return { token, ...account({ ...user, last_login_at: t }) };
}
function requireOwner(token) {
  const user = requireUser(token);
  if (!isOwnerUser(user)) fail('Ye section sirf website owner ke liye hai');
  return user;
}
function verifyOwnerPassword(user, password) {
  const attemptKey = `owner-settings:${user.id}`;
  assertNotRateLimited(attemptKey, 'payment');
  if (!verifyPassword(password, user)) {
    recordAttempt(attemptKey);
    fail('Account password galat hai — kuch save nahi hua');
  }
  clearAttempts(attemptKey);
}
function normalizeUrl(raw) {
  const trimmed = raw.trim();
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let url;
  try { url = new URL(candidate); } catch (e) { fail('Sahi link daalo — jaise instagram.com/tumhara-naam'); }
  if ((url.protocol !== 'https:' && url.protocol !== 'http:') || !url.hostname.includes('.') || url.username || url.password) {
    fail('Sahi link daalo — jaise instagram.com/tumhara-naam');
  }
  return url.toString();
}

/* ---------------- Razorpay keys: stored settings first, env fallback ---------------- */
const PLAN_PRICES = {
  normal: { amount: 19900, currency: 'INR', label: 'Normal plan — 1 month' },
  pro: { amount: 49900, currency: 'INR', label: 'Pro plan — 1 month' },
};
const PLAN_DAYS = 30;
const storedRazorpayKeys = () => get('SELECT * FROM payment_settings WHERE id=1') || null;
function razorpayKeys() {
  const stored = storedRazorpayKeys();
  if (stored) return { keyId: stored.key_id, keySecret: stored.key_secret, source: 'settings' };
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  return keyId && keySecret ? { keyId, keySecret, source: 'env' } : null;
}
const maskKeyId = (keyId) => (keyId.length > 13 ? `${keyId.slice(0, 9)}••••${keyId.slice(-4)}` : '••••');
const keyMode = (keyId) => (keyId.startsWith('rzp_live_') ? 'live' : keyId.startsWith('rzp_test_') ? 'test' : null);
function paymentSettingsStatus() {
  const stored = storedRazorpayKeys();
  if (stored) {
    return {
      configured: true, source: 'settings', keyIdMasked: maskKeyId(stored.key_id),
      mode: keyMode(stored.key_id), updatedAt: iso(stored.updated_at),
    };
  }
  const env = razorpayKeys();
  if (env) {
    return { configured: true, source: 'env', keyIdMasked: maskKeyId(env.keyId), mode: keyMode(env.keyId), updatedAt: null };
  }
  return { configured: false, source: 'none', keyIdMasked: null, mode: null, updatedAt: null };
}
const razorpayAuth = (keys) => `Basic ${Buffer.from(`${keys.keyId}:${keys.keySecret}`).toString('base64')}`;

/* ---------------- Google Client ID: stored settings first, env fallback ---------------- */
const storedGoogleSettings = () => get('SELECT * FROM google_settings WHERE id=1') || null;
function googleClientId() {
  const stored = storedGoogleSettings();
  if (stored) return { clientId: stored.client_id, source: 'settings' };
  const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
  return clientId ? { clientId, source: 'env' } : null;
}
function googleSettingsStatus() {
  const stored = storedGoogleSettings();
  if (stored) {
    return { configured: true, source: 'settings', clientId: stored.client_id, updatedAt: iso(stored.updated_at) };
  }
  const env = googleClientId();
  if (env) return { configured: true, source: 'env', clientId: env.clientId, updatedAt: null };
  return { configured: false, source: 'none', clientId: null, updatedAt: null };
}
async function verifyGoogleIdToken(credential) {
  const config = googleClientId();
  if (!config) fail('Google login abhi setup ho raha hai — tab tak username/email aur password se login karo');
  let res;
  try {
    res = await fetch('https://oauth2.googleapis.com/tokeninfo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ id_token: credential }).toString(),
    });
  } catch (e) {
    fail('Google se connect nahi ho paya — internet check karke dobara try karo');
  }
  const data = await res.json().catch(() => null);
  const failVerify = () => fail('Google login verify nahi ho paya — dobara Continue with Google dabakar try karo');
  if (!res.ok || !data) failVerify();
  const aud = typeof data.aud === 'string' ? data.aud : '';
  const iss = typeof data.iss === 'string' ? data.iss : '';
  const sub = typeof data.sub === 'string' ? data.sub : '';
  const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
  const emailVerified = data.email_verified === true || data.email_verified === 'true';
  const exp = typeof data.exp === 'number' ? data.exp : Number(data.exp);
  if (aud !== config.clientId) failVerify();
  if (iss !== 'accounts.google.com' && iss !== 'https://accounts.google.com') failVerify();
  if (!sub || !email || !email.includes('@')) failVerify();
  if (!Number.isFinite(exp) || exp * 1000 <= now()) failVerify();
  if (!emailVerified) {
    fail('Tumhara Google email verified nahi hai — pehle Google account mein email verify karo, phir login karo');
  }
  if (isDisposableEmail(email)) fail(DISPOSABLE_EMAIL_MSG);
  const name = typeof data.name === 'string' && data.name.trim()
    ? data.name.trim().slice(0, 60) : (email.split('@')[0] || 'Creator');
  return { sub, email, displayName: name };
}
function createGooglePending(identity, accountEmail) {
  run('DELETE FROM google_pending WHERE google_sub=?', identity.sub);
  run('DELETE FROM google_pending WHERE expires_at<?', now());
  const raw = randomHex(32);
  run(`INSERT INTO google_pending(token_hash,google_sub,email,display_name,expires_at,created_at)
    VALUES(?,?,?,?,?,?)`, sha256Hex(raw), identity.sub, accountEmail, identity.displayName,
  now() + 15 * 60 * 1000, now());
  return raw;
}
function requireGooglePending(rawToken) {
  const pending = get('SELECT * FROM google_pending WHERE token_hash=?', sha256Hex(rawToken));
  if (!pending || pending.expires_at <= now()) {
    if (pending) run('DELETE FROM google_pending WHERE token_hash=?', pending.token_hash);
    fail('Google login ka samay khatam ho gaya — dobara Continue with Google dabao');
  }
  return pending;
}
function suggestedUsername(email) {
  const local = (email.split('@')[0] || '').toLowerCase().replace(/\+.*$/, '');
  const cleaned = local.replace(/[^a-z0-9._]/g, '').replace(/^[._]+|[._]+$/g, '').slice(0, 30);
  return cleaned.length >= 3 && !RESERVED_USERNAMES.has(cleaned) ? cleaned : '';
}
function insertUser(fields) {
  let r;
  try {
  r = run(`INSERT INTO users(username,email,email_normalized,display_name,password_hash,salt,
      google_sub,button_style,theme,plan,published,is_owner,created_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  fields.username, fields.email, normalizeEmail(fields.email), fields.displayName,
  fields.passwordHash, fields.salt, fields.googleSub || null, 'simple-pill', 'simple',
  'free', 0, fields.username === OWNER ? 1 : 0, now());
  } catch (e) {
    if (/UNIQUE|unique/.test(e.message || '')) {
      fail(`@${fields.username} pehle se liya gaya hai — ye username available nahi hai, doosra username chuno`);
    }
    throw e;
  }
  return get('SELECT * FROM users WHERE id=?', Number(r.lastInsertRowid));
}

/* Permanent owner seed: Render free tier wipes data.db on redeploy, so if
   OWNER_PASSWORD is set in env and the owner user does not exist yet, recreate
   it on startup (Pro plan, published, owner). Existing user is never touched,
   so a changed password/profile in DB always wins. Password is only hashed,
   never logged. OWNER_EMAIL optional; placeholder never matches a Google
   email, so Google login/link still works. */
(function seedOwnerAccount() {
  const password = process.env.OWNER_PASSWORD || '';
  if (!password) return;
  const existing = get('SELECT id FROM users WHERE lower(username)=?', OWNER);
  if (existing) {
    /* Owner hamesha Pro: Sahil ne kaha "mujhe pro kar do" — startup par owner
       ka plan Pro (bina expiry) + published pakka kar do, taaki test payment
       se Normal ho gaya ho to bhi wapas Pro ho jaye. Password/profile nahi chhedte. */
    run("UPDATE users SET plan='pro', plan_expires_at=NULL, published=1, is_owner=1 WHERE id=?", existing.id);
    console.log(`Owner account @${OWNER} Pro plan par set hai`);
    return;
  }
  const email = (process.env.OWNER_EMAIL || '').trim().toLowerCase() || `${OWNER}@owner.local`;
  const salt = randomHex(16);
  try {
    run(`INSERT INTO users(username,email,email_normalized,display_name,password_hash,salt,
        google_sub,button_style,theme,plan,published,is_owner,created_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    OWNER, email, normalizeEmail(email),
    OWNER.charAt(0).toUpperCase() + OWNER.slice(1),
    hashPassword(password, salt), salt, null, 'simple-pill', 'simple',
    'pro', 1, 1, now());
    console.log(`Owner account @${OWNER} seeded from env`);
  } catch (e) {
    if (!/UNIQUE|unique/.test(e.message || '')) throw e;
  }
})();

/* ---------------- WebAuthn (fingerprint/passkey) — port of webauthn.ts ---------------- */
const b64urlEncode = (buf) => Buffer.from(buf).toString('base64url');
const b64urlDecode = (s) => Buffer.from(s, 'base64url');

function decodeCborAt(bytes, offset) {
  const first = bytes[offset];
  if (first === undefined) fail('CBOR khaali hai');
  const major = first >> 5;
  const minor = first & 0x1f;
  let pos = offset + 1;
  const readUint = (n) => {
    let v = 0;
    for (let i = 0; i < n; i++) {
      const b = bytes[pos++];
      if (b === undefined) fail('CBOR adhoora hai');
      v = v * 256 + b;
    }
    return v;
  };
  let arg;
  if (minor < 24) arg = minor;
  else if (minor === 24) arg = readUint(1);
  else if (minor === 25) arg = readUint(2);
  else if (minor === 26) arg = readUint(4);
  else if (minor === 27) arg = readUint(8);
  else fail('CBOR indefinite length supported nahi');
  switch (major) {
    case 0: return { value: arg, next: pos };
    case 1: return { value: -1 - arg, next: pos };
    case 2:
    case 3: {
      const slice = bytes.subarray(pos, pos + arg);
      if (slice.length !== arg) fail('CBOR adhoora hai');
      return { value: major === 2 ? Buffer.from(slice) : slice.toString('utf8'), next: pos + arg };
    }
    case 4: {
      const arr = [];
      for (let i = 0; i < arg; i++) { const r = decodeCborAt(bytes, pos); arr.push(r.value); pos = r.next; }
      return { value: arr, next: pos };
    }
    case 5: {
      const map = new Map();
      for (let i = 0; i < arg; i++) {
        const k = decodeCborAt(bytes, pos);
        const v = decodeCborAt(bytes, k.next);
        if (typeof k.value !== 'number' && typeof k.value !== 'string') fail('CBOR map key galat hai');
        map.set(k.value, v.value);
        pos = v.next;
      }
      return { value: map, next: pos };
    }
    case 7:
      if (minor === 20) return { value: false, next: pos };
      if (minor === 21) return { value: true, next: pos };
      if (minor === 22 || minor === 23) return { value: null, next: pos };
      return { value: arg, next: pos };
    default: return fail('CBOR type supported nahi');
  }
}
function parseAuthData(bytes) {
  if (bytes.length < 37) fail('Authenticator data bahut chhota hai');
  const flags = bytes[32] || 0;
  const out = {
    rpIdHash: bytes.subarray(0, 32),
    userPresent: (flags & 0x01) !== 0,
    userVerified: (flags & 0x04) !== 0,
    signCount: bytes.readUInt32BE(33),
  };
  if ((flags & 0x40) !== 0) {
    if (bytes.length < 55) fail('Attested credential data adhoora hai');
    const credIdLen = bytes.readUInt16BE(53);
    out.credentialId = bytes.subarray(55, 55 + credIdLen);
    const key = decodeCborAt(bytes, 55 + credIdLen);
    if (!(key.value instanceof Map)) fail('COSE public key galat hai');
    out.cosePublicKey = key.value;
  }
  return out;
}
function parseAttestation(attestationObject) {
  const { value } = decodeCborAt(attestationObject, 0);
  if (!(value instanceof Map)) fail('Attestation galat hai');
  const authData = value.get('authData');
  if (!Buffer.isBuffer(authData)) fail('Attestation mein authData nahi hai');
  return parseAuthData(authData);
}
function coseToJwk(cose) {
  const kty = cose.get(1);
  const alg = cose.get(3);
  const getBytes = (k) => {
    const v = cose.get(k);
    if (!Buffer.isBuffer(v)) fail('Public key adhoori hai');
    return v;
  };
  if (kty === 2) {
    const crv = cose.get(-1);
    const crvName = crv === 1 ? 'P-256' : crv === 2 ? 'P-384' : crv === 3 ? 'P-521' : null;
    if (!crvName) fail('Ye fingerprint key type supported nahi hai');
    return {
      kty: 'EC', crv: crvName, alg: alg === -35 ? 'ES384' : 'ES256',
      x: b64urlEncode(getBytes(-2)), y: b64urlEncode(getBytes(-3)),
    };
  }
  if (kty === 3) return { kty: 'RSA', alg: 'RS256', n: b64urlEncode(getBytes(-1)), e: b64urlEncode(getBytes(-2)) };
  if (kty === 1) return { kty: 'OKP', crv: 'Ed25519', alg: 'EdDSA', x: b64urlEncode(getBytes(-2)) };
  return fail('Ye fingerprint key type supported nahi hai');
}
function verifyAssertionSignature(jwk, authenticatorData, clientDataJSON, signature) {
  const signed = Buffer.concat([authenticatorData, crypto.createHash('sha256').update(clientDataJSON).digest()]);
  const { alg, ext, ...cleanJwk } = jwk;
  const key = crypto.createPublicKey({ key: cleanJwk, format: 'jwk' });
  if (jwk.kty === 'EC') {
    const hash = jwk.crv === 'P-384' ? 'sha384' : jwk.crv === 'P-521' ? 'sha512' : 'sha256';
    return crypto.verify(hash, signed, key, signature); // DER ECDSA signature
  }
  if (jwk.kty === 'RSA') return crypto.verify('sha256', signed, key, signature);
  if (jwk.kty === 'OKP') return crypto.verify(null, signed, key, signature);
  return fail('Stored public key supported nahi hai');
}
function checkClientData(clientDataJSON, expectedType, expectedChallenge, rpId) {
  let data;
  try { data = JSON.parse(clientDataJSON.toString('utf8')); } catch (e) {
    fail('Fingerprint data galat hai, dobara try karo');
  }
  if (data.type !== expectedType) fail('Fingerprint data galat hai, dobara try karo');
  if (data.challenge !== expectedChallenge) fail('Fingerprint session purana ho gaya — dobara try karo');
  let host = '';
  try { host = new URL(data.origin || '').hostname; } catch (e) { fail('Fingerprint origin galat hai'); }
  if (host !== rpId && !host.endsWith(`.${rpId}`)) fail('Fingerprint is website ke liye nahi hai');
}
function checkRpIdHash(auth, rpId) {
  const expected = crypto.createHash('sha256').update(rpId).digest();
  if (auth.rpIdHash.length !== expected.length
    || !crypto.timingSafeEqual(Buffer.from(auth.rpIdHash), expected)) {
    fail('Fingerprint is website ke liye nahi hai');
  }
}
/* rpId comes from the Host header (standalone host); a client-supplied rpId is
   honoured only when it is the host or a registrable suffix of it. */
function effectiveRpId(req, argsRpId) {
  const host = (req.headers.host || '').split(':')[0].trim().toLowerCase();
  const claimed = argsRpId ? rpIdField(argsRpId) : '';
  if (claimed && host && (host === claimed || host.endsWith(`.${claimed}`))) return claimed;
  return host || claimed;
}

/* ---------------- admin lock helpers (fingerprint-only unlock) ---------------- */
const ADMIN_UNLOCK_MS = 10 * 60 * 1000;
function issueAdminUnlock(user) {
  const raw = b64urlEncode(crypto.randomBytes(32));
  const expiresAt = now() + ADMIN_UNLOCK_MS;
  run('DELETE FROM admin_unlocks WHERE expires_at<?', now());
  run('INSERT INTO admin_unlocks(token_hash,user_id,method,expires_at,created_at) VALUES(?,?,?,?,?)',
    sha256Hex(raw), user.id, 'fingerprint', expiresAt, now());
  return { unlockToken: raw, method: 'fingerprint', expiresAt: iso(expiresAt) };
}
function requireAdmin(token, unlockToken) {
  const owner = requireOwner(token);
  const row = get('SELECT * FROM admin_unlocks WHERE token_hash=?', sha256Hex(unlockToken));
  if (!row || row.user_id !== owner.id || row.expires_at <= now()) {
    fail('Admin lock hai — fingerprint se dobara kholo');
  }
  return owner;
}
function makeWebauthnChallenge(user, purpose) {
  const challenge = b64urlEncode(crypto.randomBytes(32));
  run('DELETE FROM webauthn_challenges WHERE expires_at<?', now());
  run(`INSERT INTO webauthn_challenges(challenge,user_id,purpose,expires_at,created_at)
    VALUES(?,?,?,?,?)`, challenge, user.id, purpose, now() + 5 * 60 * 1000, now());
  return challenge;
}
function consumeWebauthnChallenge(user, purpose, clientDataJSON) {
  let challenge = '';
  try { challenge = JSON.parse(clientDataJSON.toString('utf8')).challenge || ''; } catch (e) { /* error below */ }
  if (!challenge) fail('Fingerprint data galat hai, dobara try karo');
  const row = get('SELECT * FROM webauthn_challenges WHERE challenge=?', challenge);
  run('DELETE FROM webauthn_challenges WHERE challenge=?', challenge);
  if (!row || row.user_id !== user.id || row.purpose !== purpose || row.expires_at <= now()) {
    fail('Fingerprint session purana ho gaya — dobara try karo');
  }
  return challenge;
}
const ownerPasskeyRows = (user) => all('SELECT * FROM owner_passkeys WHERE user_id=? ORDER BY id ASC', user.id);
function verifyAdminPassword(user, password) {
  const attemptKey = `admin-password:${user.id}`;
  assertNotRateLimited(attemptKey, 'payment');
  const row = get('SELECT * FROM admin_password WHERE id=1');
  if (!row) fail('Admin password set nahi hai — fingerprint add nahi ho sakta');
  const rounds = row.password_hash.startsWith('pbkdf2:')
    ? (parseInt(row.password_hash.split(':')[1], 10) || PBKDF2_ROUNDS) : PBKDF2_ROUNDS;
  const ok = timingSafeEqual(hashPassword(password, row.salt, rounds), row.password_hash);
  if (!ok) {
    recordAttempt(attemptKey);
    fail('Admin password galat hai — sahi Admin password daalo (ye account password nahi hai)');
  }
  clearAttempts(attemptKey);
}
function adminLockStatus(user) {
  const rows = ownerPasskeyRows(user);
  const lastUsed = rows.reduce((a, r) => Math.max(a, r.last_used_at || 0), 0);
  return {
    fingerprintRegistered: rows.length > 0,
    credentialCount: rows.length,
    lastUsedAt: lastUsed ? iso(lastUsed) : null,
  };
}

/* ---------------- actions (all client actions, source shapes) ---------------- */
const Actions = {
  checkUsername(args) {
    const username = usernameField(args.username);
    if (RESERVED_USERNAMES.has(username)) return { available: false };
    return { available: !get('SELECT id FROM users WHERE lower(username)=?', username) };
  },

  signup(args) {
    const username = usernameField(args.username);
    const email = trimmed(args.email, 1, 120, 'Sahi email daalo').toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('Sahi email daalo');
    const displayName = trimmed(args.displayName, 1, 60, 'Apna naam daalo');
    const password = passwordField(args.password, 6, 'Password kam se kam 6 akshar ka rakho');
    const attemptKey = `signup:${email}`;
    assertNotRateLimited(attemptKey, 'signup');
    if (isDisposableEmail(email)) { recordAttempt(attemptKey); fail(DISPOSABLE_EMAIL_MSG); }
    if (RESERVED_USERNAMES.has(username)) {
      recordAttempt(attemptKey);
      fail(`@${username} nahi mil sakta, doosra username chuno`);
    }
    if (get('SELECT id FROM users WHERE lower(username)=?', username)) {
      recordAttempt(attemptKey);
      fail(`@${username} pehle se liya gaya hai — ye username available nahi hai, doosra username chuno`);
    }
    if (findUserByNormalizedEmail(email)) {
      recordAttempt(attemptKey);
      fail('Ye email pehle se registered hai — login karo, ya doosra email daalo. Gmail mein dot (.) ya +tag lagane se naya account nahi banta, wo wahi email mana jata hai.');
    }
    const salt = randomHex(16);
    const user = insertUser({
      username, email, displayName, passwordHash: hashPassword(password, salt), salt,
    });
    if (!user) fail('Account nahi ban paya, dobara try karo');
    return startSession(user, 'password', 'signup');
  },

  login(args) {
    const identifier = trimmed(args.identifier, 3, 120, 'Username ya password galat hai').toLowerCase();
    const password = passwordField(args.password, 1, 'Username ya password galat hai');
    const attemptKey = `login:${identifier.includes('@') ? normalizeEmail(identifier) : identifier}`;
    assertNotRateLimited(attemptKey, 'login');
    const user = get('SELECT * FROM users WHERE username=?', identifier)
      || (identifier.includes('@') ? findUserByNormalizedEmail(identifier) : null);
    if (!user) {
      hashPassword(password, 'profile-bio-link-dummy-salt'); // timing equaliser
      recordAttempt(attemptKey);
      fail('Username ya password galat hai');
    }
    if (!verifyPassword(password, user)) {
      recordAttempt(attemptKey);
      fail('Username ya password galat hai');
    }
    clearAttempts(attemptKey);
    if (!user.password_hash.startsWith('pbkdf2:')) {
      const salt = randomHex(16);
      run('UPDATE users SET password_hash=?, salt=? WHERE id=?', hashPassword(password, salt), salt, user.id);
    }
    return startSession(applyPlanExpiry(user), 'password', 'login');
  },

  googleAuthStatus() {
    const config = googleClientId();
    return { configured: config !== null, clientId: config ? config.clientId : null };
  },

  async googleLogin(args) {
    const credential = str(args.credential, 'Google login verify nahi ho paya — dobara Continue with Google dabakar try karo');
    if (credential.length < 50 || credential.length > 4000) {
      fail('Google login verify nahi ho paya — dobara Continue with Google dabakar try karo');
    }
    const identity = await verifyGoogleIdToken(credential);
    const linked = get('SELECT * FROM users WHERE google_sub=?', identity.sub);
    if (linked) {
      const session = startSession(applyPlanExpiry(linked), 'google', 'login');
      return {
        status: 'ok', token: session.token, profile: session.profile, links: session.links,
        pendingToken: null, email: null, displayName: null, suggestedUsername: null,
      };
    }
    const existing = findUserByNormalizedEmail(identity.email);
    if (existing) {
      return {
        status: 'link_password', token: null, profile: null, links: null,
        pendingToken: createGooglePending(identity, existing.email),
        email: existing.email, displayName: identity.displayName, suggestedUsername: null,
      };
    }
    return {
      status: 'choose_username', token: null, profile: null, links: null,
      pendingToken: createGooglePending(identity, identity.email),
      email: identity.email, displayName: identity.displayName,
      suggestedUsername: suggestedUsername(identity.email),
    };
  },

  completeGoogleSignup(args) {
    const pendingToken = str(args.pendingToken, 'Google login ka samay khatam ho gaya — dobara Continue with Google dabao');
    if (pendingToken.length < 20 || pendingToken.length > 100) {
      fail('Google login ka samay khatam ho gaya — dobara Continue with Google dabao');
    }
    const username = usernameField(args.username);
    const pending = requireGooglePending(pendingToken);
    if (isDisposableEmail(pending.email)) fail(DISPOSABLE_EMAIL_MSG);
    if (RESERVED_USERNAMES.has(username)) fail(`@${username} nahi mil sakta, doosra username chuno`);
    if (get('SELECT id FROM users WHERE lower(username)=?', username)) {
      fail(`@${username} pehle se liya gaya hai — ye username available nahi hai, doosra username chuno`);
    }
    if (get('SELECT id FROM users WHERE google_sub=?', pending.google_sub)
      || findUserByNormalizedEmail(pending.email)) {
      run('DELETE FROM google_pending WHERE token_hash=?', pending.token_hash);
      fail('Is email ka account pehle se hai — dobara Continue with Google dabakar login karo');
    }
    const user = insertUser({
      username, email: pending.email, displayName: pending.display_name,
      passwordHash: `google:${randomHex(24)}`, salt: randomHex(16), googleSub: pending.google_sub,
    });
    if (!user) fail('Account nahi ban paya, dobara try karo');
    run('DELETE FROM google_pending WHERE token_hash=?', pending.token_hash);
    return startSession(user, 'google', 'signup');
  },

  linkGoogleAccount(args) {
    const pendingToken = str(args.pendingToken, 'Google login ka samay khatam ho gaya — dobara Continue with Google dabao');
    if (pendingToken.length < 20 || pendingToken.length > 100) {
      fail('Google login ka samay khatam ho gaya — dobara Continue with Google dabao');
    }
    const password = passwordField(args.password, 1, 'Apna account password daalo');
    const pending = requireGooglePending(pendingToken);
    const user = findUserByNormalizedEmail(pending.email);
    if (!user) fail('Account nahi mila — dobara Continue with Google dabao');
    const attemptKey = `login:${normalizeEmail(user.email)}`;
    assertNotRateLimited(attemptKey, 'login');
    if (!verifyPassword(password, user)) {
      recordAttempt(attemptKey);
      fail('Password galat hai — Google link nahi hua. Wahi password daalo jo is account ka hai.');
    }
    clearAttempts(attemptKey);
    if (user.google_sub && user.google_sub !== pending.google_sub) {
      fail('Is account par pehle se doosra Google account link hai');
    }
    const other = get('SELECT id FROM users WHERE google_sub=?', pending.google_sub);
    if (other && other.id !== user.id) fail('Ye Google account pehle se kisi aur account se link hai');
    run('UPDATE users SET google_sub=?, email_normalized=? WHERE id=?',
      pending.google_sub, normalizeEmail(user.email), user.id);
    run('DELETE FROM google_pending WHERE token_hash=?', pending.token_hash);
    const updated = get('SELECT * FROM users WHERE id=?', user.id) || user;
    return startSession(applyPlanExpiry(updated), 'google', 'link');
  },

  googleSettingsStatus(args) {
    requireAdmin(tokenField(args.token), unlockTokenField(args.unlockToken));
    return googleSettingsStatus();
  },

  saveGoogleClientId(args) {
    const owner = requireAdmin(tokenField(args.token), unlockTokenField(args.unlockToken));
    const clientId = trimmed(args.clientId, 1, 120,
      'Client ID sahi nahi lag rahi — …apps.googleusercontent.com par khatam honi chahiye. Google Cloud Console → APIs & Services → Credentials se copy karo');
    if (!/^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/.test(clientId)) {
      fail('Client ID sahi nahi lag rahi — …apps.googleusercontent.com par khatam honi chahiye. Google Cloud Console → APIs & Services → Credentials se copy karo');
    }
    verifyOwnerPassword(owner, passwordField(args.password, 1, 'Apna account password daalo'));
    run(`INSERT INTO google_settings(id,client_id,updated_by,updated_at) VALUES(1,?,?,?)
      ON CONFLICT(id) DO UPDATE SET client_id=excluded.client_id,
      updated_by=excluded.updated_by, updated_at=excluded.updated_at`, clientId, owner.id, now());
    return googleSettingsStatus();
  },

  removeGoogleClientId(args) {
    const owner = requireAdmin(tokenField(args.token), unlockTokenField(args.unlockToken));
    verifyOwnerPassword(owner, passwordField(args.password, 1, 'Apna account password daalo'));
    run('DELETE FROM google_settings WHERE id=1');
    return googleSettingsStatus();
  },

  logout(args) {
    run('DELETE FROM sessions WHERE token=?', tokenField(args.token));
    return { ok: true };
  },

  me(args) {
    return account(requireUser(tokenField(args.token)));
  },

  updateTypingText(args) { const user = requireUser(tokenField(args.token)); const typingText = trimmed(args.typingText, 0, 300, 'Typing text bahut lamba hai'); run('UPDATE users SET typing_text=? WHERE id=?', typingText, user.id); return account(get('SELECT * FROM users WHERE id=?', user.id) || user); }, updateProfile(args) {
    const user = requireUser(tokenField(args.token));
    const displayName = trimmed(args.displayName, 1, 60, 'Apna naam daalo');
    const bio = trimmed(args.bio, 0, 160, 'Bio bahut lambi hai');
    const theme = enumField(args.theme,
      ['simple', 'diamond', 'sakura', 'sky', 'peach', 'mint', 'lavender', 'snow', 'galaxy', 'confetti', 'fireflies', 'midnight', 'lime']);
    const buttonStyle = enumField(args.buttonStyle,
      ['simple-pill', 'simple-outline', 'simple-square', 'signature', 'pill-filled']);
    const font = enumField(args.font,
      ['rounded', 'classic', 'display', 'serif', 'palatino', 'condensed', 'slab', 'handwritten', 'mono', 'futuristic']);
    const avatarColor = str(args.avatarColor, 'Sahi colour chuno');
    if (!/^#[0-9a-fA-F]{6}$/.test(avatarColor)) fail('Sahi colour chuno');
    const circleText = trimmed(args.circleText, 0, 60, 'Circle text bahut lamba hai');
    const themeColor = str(args.themeColor, 'Sahi colour chuno');
    if (!/^#[0-9a-fA-F]{6}$/.test(themeColor)) fail('Sahi colour chuno');
    if (user.plan === 'free') {
      if (circleText !== user.circle_text) {
        fail('Circle text Free plan mein nahi hai — Normal ya Pro plan mein milega');
      }
      if (avatarColor !== user.avatar_color) {
        fail('Avatar colour Free plan mein nahi badalta — photo lagao, ya Normal plan lo');
      }
      if (buttonStyle !== user.button_style && !buttonStyle.startsWith('simple-')) {
        fail('Free plan mein sirf Free buttons (simple) chalenge — Paid buttons Normal ₹199/month ya Pro ₹499/month mein hain');
      }
    }
    if (user.plan !== 'pro' && ((theme !== user.theme && theme !== 'simple') || font !== user.font)) {
      fail('Ye theme Pro plan mein hai — Plans mein jaakar Pro lo, saari themes khul jayengi');
    }
    run(`UPDATE users SET display_name=?, bio=?, theme=?, button_style=?, font=?,
      avatar_color=?, circle_text=?, theme_color=? WHERE id=?`,
    displayName, bio, theme, buttonStyle, font, avatarColor, circleText, themeColor, user.id);
    return account(get('SELECT * FROM users WHERE id=?', user.id) || user);
  },

  setAvatar(args) {
    const user = requireUser(tokenField(args.token));
    const dataBase64 = str(args.dataBase64, 'Photo padh nahi payi — doosri photo try karo');
    if (dataBase64.length < 100 || dataBase64.length > 4500000) {
      fail('Photo bahut badi hai, 3 MB se chhoti photo lagao');
    }
    const mimeType = enumField(args.mimeType, ['image/jpeg', 'image/png', 'image/webp'],
      'Ye photo sahi format mein nahi hai — JPG, PNG ya WebP photo lagao');
    let bytes;
    try { bytes = Buffer.from(dataBase64, 'base64'); } catch (e) {
      fail('Photo padh nahi payi — doosri photo try karo');
    }
    if (!bytes.length) fail('Photo padh nahi payi — doosri photo try karo');
    if (bytes.length > 3500000) fail('Photo bahut badi hai, 3 MB se chhoti photo lagao');
    const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    const isWebp = bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46
      && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
    const magicOk = mimeType === 'image/jpeg' ? isJpeg : mimeType === 'image/png' ? isPng : isWebp;
    if (!magicOk) fail('Ye photo sahi format mein nahi hai — JPG, PNG ya WebP photo lagao');
    /* Standalone: avatar stored as a data URL in the DB (avatarUrl shape kept). */
    run('UPDATE users SET avatar_data_url=?, avatar_blob_key=NULL WHERE id=?',
      `data:${mimeType};base64,${bytes.toString('base64')}`, user.id);
    return account(get('SELECT * FROM users WHERE id=?', user.id) || user);
  },

  removeAvatar(args) {
    const user = requireUser(tokenField(args.token));
    run('UPDATE users SET avatar_data_url=NULL, avatar_blob_key=NULL WHERE id=?', user.id);
    return account(get('SELECT * FROM users WHERE id=?', user.id) || user);
  },

  changePassword(args) {
    const token = tokenField(args.token);
    const user = requireUser(token);
    const currentPassword = str(args.currentPassword, 'Purana password galat hai');
    if (currentPassword.length > 100) fail('Purana password galat hai');
    const newPassword = passwordField(args.newPassword, 6, 'Naya password kam se kam 6 akshar ka rakho');
    if (!user.password_hash.startsWith('google:') && !verifyPassword(currentPassword, user)) {
      fail('Purana password galat hai');
    }
    const salt = randomHex(16);
    run('UPDATE users SET password_hash=?, salt=? WHERE id=?', hashPassword(newPassword, salt), salt, user.id);
    run('DELETE FROM sessions WHERE user_id=? AND token<>?', user.id, token);
    return { ok: true };
  },

  addLink(args) {
    const user = requireUser(tokenField(args.token));
    const title = trimmed(args.title, 1, 80, 'Link ka title daalo');
    const url = trimmed(args.url, 3, 500, 'Link ka URL daalo');
    const existing = all('SELECT id FROM links WHERE user_id=?', user.id);
    if (existing.length >= 100) fail('100 links ho gaye hain — naya jodne se pehle purana hatao');
    run('INSERT INTO links(user_id,title,url,sort_order,active,clicks,created_at) VALUES(?,?,?,?,1,0,?)',
      user.id, title, normalizeUrl(url), existing.length, now());
    return account(user);
  },

  updateLink(args) {
    const user = requireUser(tokenField(args.token));
    const id = idField(args.id);
    const title = trimmed(args.title, 1, 80, 'Link ka title daalo');
    const url = trimmed(args.url, 3, 500, 'Link ka URL daalo');
    const active = boolField(args.active);
    const link = get('SELECT * FROM links WHERE id=?', id);
    if (!link || link.user_id !== user.id) fail('Ye link tumhara nahi hai');
    run('UPDATE links SET title=?, url=?, active=? WHERE id=?',
      title, normalizeUrl(url), active ? 1 : 0, id);
    return account(user);
  },

  deleteLink(args) {
    const user = requireUser(tokenField(args.token));
    const id = idField(args.id);
    const link = get('SELECT * FROM links WHERE id=?', id);
    if (link && link.user_id === user.id) run('DELETE FROM links WHERE id=?', id);
    return account(user);
  },

  reorderLinks(args) {
    const user = requireUser(tokenField(args.token));
    if (!Array.isArray(args.ids) || args.ids.length > 100) fail('Galat data bheja gaya');
    args.ids.forEach((id, index) => {
      run('UPDATE links SET sort_order=? WHERE id=? AND user_id=?', index, idField(id), user.id);
    });
    return account(user);
  },

  getPublicPage(args) {
    const username = usernameField(args.username);
    const found = get('SELECT * FROM users WHERE username=?', username);
    if (!found) return { found: false, published: false, profile: null, links: [] };
    const user = applyPlanExpiry(found);
    if (user.published !== 1) return { found: true, published: false, profile: null, links: [] };
    setTimeout(() => { try { run('UPDATE users SET views=views+1 WHERE id=?', user.id); } catch (e) { console.error('views update:', e.message); } }, 1200);
    const rows = all('SELECT * FROM links WHERE user_id=? ORDER BY sort_order ASC, id ASC', user.id);
    return {
      found: true,
      published: true,
      profile: {
        username: user.username, displayName: user.display_name, bio: user.bio, theme: user.theme,
        buttonStyle: user.button_style, font: user.font, avatarColor: user.avatar_color,
        avatarUrl: user.avatar_data_url || null, circleText: user.circle_text, typingText: user.typing_text || '', plan: user.plan,
        themeColor: user.theme_color, published: true, views: user.views + 1,
      },
      links: rows.filter((l) => l.active === 1)
        .map((l) => ({ id: l.id, title: l.title, url: l.url, active: true, clicks: l.clicks })),
    };
  },

  recordClick(args) {
    const id = idField(args.id);
    const link = get('SELECT * FROM links WHERE id=?', id);
    if (link && link.active === 1) {
      const owner = get('SELECT published FROM users WHERE id=?', link.user_id);
      if (owner && owner.published === 1) run('UPDATE links SET clicks=clicks+1 WHERE id=?', id);
    }
    return { ok: true };
  },

  setPublished(args) {
    const user = requireUser(tokenField(args.token));
    const published = boolField(args.published);
    run('UPDATE users SET published=? WHERE id=?', published ? 1 : 0, user.id);
    return account(get('SELECT * FROM users WHERE id=?', user.id) || user);
  },

  setPlan(args) {
    const user = requireUser(tokenField(args.token));
    const plan = enumField(args.plan, ['free', 'normal', 'pro']);
    if (plan !== 'free') {
      fail(razorpayKeys()
        ? 'Ye plan Razorpay payment se activate hoga — Plans mein jaakar payment karo, successful hote hi plan khud chalu ho jayega'
        : 'Razorpay payment abhi setup ho raha hai — keys judte hi Normal/Pro payment se activate hoga. Tab tak Free plan chalega.');
    }
    run('UPDATE users SET plan=?, plan_expires_at=NULL WHERE id=?', plan, user.id);
    return account(get('SELECT * FROM users WHERE id=?', user.id) || user);
  },

  paymentStatus() {
    return { configured: razorpayKeys() !== null };
  },

  paymentSettingsStatus(args) {
    requireAdmin(tokenField(args.token), unlockTokenField(args.unlockToken));
    return paymentSettingsStatus();
  },

  async savePaymentKeys(args) {
    const owner = requireAdmin(tokenField(args.token), unlockTokenField(args.unlockToken));
    const keyId = trimmed(args.keyId, 1, 60,
      'Key ID sahi nahi lag rahi — rzp_live_ se shuru honi chahiye, Razorpay Dashboard → Settings → API Keys se copy karo');
    if (!/^rzp_(live|test)_[A-Za-z0-9]{8,32}$/.test(keyId)) {
      fail('Key ID sahi nahi lag rahi — rzp_live_ se shuru honi chahiye, Razorpay Dashboard → Settings → API Keys se copy karo');
    }
    const keySecret = trimmed(args.keySecret, 10, 100,
      'Key Secret bahut chhoti lag rahi hai — poori secret paste karo');
    if (!/^\S+$/.test(keySecret)) fail('Key Secret mein space nahi hota — poori secret ek saath paste karo');
    verifyOwnerPassword(owner, passwordField(args.password, 1, 'Apna account password daalo'));
    let verified = false;
    try {
      const res = await fetch('https://api.razorpay.com/v1/orders?count=1', {
        headers: { Authorization: razorpayAuth({ keyId, keySecret }) },
      });
      if (res.status === 401 || res.status === 403) {
        fail('Razorpay ne ye keys nahi maani — Key ID aur Key Secret dobara check karke paste karo. Kuch save nahi hua.');
      }
      verified = res.ok;
    } catch (e) {
      if (e instanceof Error && e.message.startsWith('Razorpay ne ye keys')) throw e;
      /* Network dikkat — keys save, verified false. */
    }
    run(`INSERT INTO payment_settings(id,key_id,key_secret,updated_by,updated_at) VALUES(1,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET key_id=excluded.key_id, key_secret=excluded.key_secret,
      updated_by=excluded.updated_by, updated_at=excluded.updated_at`,
    keyId, keySecret, owner.id, now());
    return { ...paymentSettingsStatus(), verified };
  },

  removePaymentKeys(args) {
    const owner = requireAdmin(tokenField(args.token), unlockTokenField(args.unlockToken));
    verifyOwnerPassword(owner, passwordField(args.password, 1, 'Apna account password daalo'));
    run('DELETE FROM payment_settings WHERE id=1');
    return paymentSettingsStatus();
  },

  async createPaymentOrder(args) {
    const user = requireUser(tokenField(args.token));
    const plan = enumField(args.plan, ['normal', 'pro']);
    const keys = razorpayKeys();
    if (!keys) {
      fail('Razorpay payment abhi setup ho raha hai — keys judte hi Normal/Pro payment se activate hoga. Thodi der baad dobara try karo.');
    }
    const recent = all('SELECT id FROM payments WHERE user_id=? AND created_at>?',
      user.id, now() - 60 * 60 * 1000);
    if (recent.length >= 10) fail('Bahut baar payment shuru kiya gaya — kuch der baad dobara try karo');
    const price = PLAN_PRICES[plan];
    const receipt = `pbl_${user.id}_${plan}_${now().toString(36)}`.slice(0, 40);
    let res;
    try {
      res = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: razorpayAuth(keys) },
        body: JSON.stringify({
          amount: price.amount, currency: price.currency, receipt,
          notes: { user_id: String(user.id), username: user.username, plan, service: 'Link Tree Bio' },
        }),
      });
    } catch (e) {
      fail('Razorpay se connect nahi ho paya — internet check karke dobara try karo');
    }
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.id) {
      const desc = data && data.error && data.error.description;
      fail(`Payment shuru nahi ho paya${desc ? ` — ${desc}` : ''}. Dobara try karo.`);
    }
    run(`INSERT INTO payments(user_id,plan,amount,currency,razorpay_order_id,status,created_at)
      VALUES(?,?,?,?,?,'created',?)`, user.id, plan, price.amount, price.currency, data.id, now());
    return {
      keyId: keys.keyId, orderId: data.id, amount: price.amount,
      currency: price.currency, plan, label: price.label,
    };
  },

  async verifyPayment(args) {
    const user = requireUser(tokenField(args.token));
    const razorpayOrderId = trimmed(args.razorpayOrderId, 5, 60, 'Payment verify nahi ho paya — plan activate nahi hua');
    const razorpayPaymentId = trimmed(args.razorpayPaymentId, 5, 60, 'Payment verify nahi ho paya — plan activate nahi hua');
    const razorpaySignature = trimmed(args.razorpaySignature, 20, 200, 'Payment verify nahi ho paya — plan activate nahi hua');
    const keys = razorpayKeys();
    if (!keys) fail('Razorpay payment abhi setup ho raha hai — plan activate nahi ho paya');
    const payment = get('SELECT * FROM payments WHERE razorpay_order_id=?', razorpayOrderId);
    if (!payment || payment.user_id !== user.id) {
      fail('Ye payment tumhare account ka nahi mila — plan activate nahi hua');
    }
    if (payment.status === 'paid') return account(user);
    const expected = crypto.createHmac('sha256', keys.keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`).digest('hex');
    if (!timingSafeEqual(expected, razorpaySignature.trim().toLowerCase())) {
      run("UPDATE payments SET status='failed', razorpay_payment_id=? WHERE id=?",
        razorpayPaymentId, payment.id);
      fail('Payment verify nahi ho paya — plan activate nahi hua. Paisa kata ho to Razorpay khud wapas kar dega.');
    }
    try {
      const orderRes = await fetch(
        `https://api.razorpay.com/v1/orders/${encodeURIComponent(razorpayOrderId)}`,
        { headers: { Authorization: razorpayAuth(keys) } },
      );
      if (orderRes.ok) {
        const order = await orderRes.json().catch(() => null);
        if (order && (order.amount !== payment.amount
          || order.currency !== payment.currency || order.status !== 'paid')) {
          fail('Payment Razorpay par confirm nahi hua — plan activate nahi hua. Paisa kata ho to kuch der baad dobara try karo, warna Razorpay khud wapas kar dega.');
        }
      }
    } catch (e) {
      if (e instanceof Error && e.message.startsWith('Payment Razorpay par')) throw e;
      /* Network dikkat — signature verify ho chuka hai, aage badho. */
    }
    const plan = payment.plan === 'pro' ? 'pro' : 'normal';
    const base = user.plan === plan && user.plan_expires_at && user.plan_expires_at > now()
      ? user.plan_expires_at : now();
    const expiresAt = base + PLAN_DAYS * 24 * 60 * 60 * 1000;
    run("UPDATE payments SET status='paid', razorpay_payment_id=?, paid_at=? WHERE id=?",
      razorpayPaymentId, now(), payment.id);
    run('UPDATE users SET plan=?, plan_expires_at=? WHERE id=?', plan, expiresAt, user.id);
    return account(get('SELECT * FROM users WHERE id=?', user.id) || user);
  },

  adminLockStatus(args) {
    return adminLockStatus(requireOwner(tokenField(args.token)));
  },

  passkeyAuthOptions(args) {
    const owner = requireOwner(tokenField(args.token));
    const rows = ownerPasskeyRows(owner);
    if (rows.length === 0) fail('Fingerprint abhi lagaya nahi hai — pehle fingerprint lock lagao');
    return {
      challenge: makeWebauthnChallenge(owner, 'auth'),
      credentials: rows.map((r) => ({
        id: r.credential_id,
        transports: r.transports ? r.transports.split(',') : [],
      })),
    };
  },

  passkeyAuthVerify(args, req) {
    const owner = requireOwner(tokenField(args.token));
    const rpId = effectiveRpId(req, args.rpId);
    const credentialId = b64urlField(args.credentialId);
    const clientDataJSON = b64urlDecode(b64urlField(args.clientDataJSON));
    const authenticatorData = b64urlDecode(b64urlField(args.authenticatorData));
    const signature = b64urlDecode(b64urlField(args.signature));
    const attemptKey = `admin-unlock:${owner.id}`;
    assertNotRateLimited(attemptKey, 'payment');
    try {
      const cred = get('SELECT * FROM owner_passkeys WHERE credential_id=? AND user_id=?',
        credentialId, owner.id);
      if (!cred) fail('Ye fingerprint is Admin ke liye registered nahi hai');
      const challenge = consumeWebauthnChallenge(owner, 'auth', clientDataJSON);
      checkClientData(clientDataJSON, 'webauthn.get', challenge, rpId);
      const auth = parseAuthData(authenticatorData);
      checkRpIdHash(auth, rpId);
      if (!auth.userPresent || !auth.userVerified) fail('Fingerprint verify nahi hua — dobara try karo');
      if (auth.signCount !== 0 && cred.sign_count !== 0 && auth.signCount <= cred.sign_count) {
        fail('Fingerprint dobara use hua lagta hai — suraksha ke liye Admin band karke dobara try karo');
      }
      const jwk = JSON.parse(cred.public_key_jwk);
      if (!verifyAssertionSignature(jwk, authenticatorData, clientDataJSON, signature)) {
        fail('Fingerprint match nahi hua — dobara try karo');
      }
      run('UPDATE owner_passkeys SET sign_count=?, last_used_at=? WHERE id=?',
        auth.signCount, now(), cred.id);
      clearAttempts(attemptKey);
      return issueAdminUnlock(owner);
    } catch (e) {
      recordAttempt(attemptKey);
      throw e;
    }
  },

  passkeyRegisterOptions(args) {
    const owner = requireOwner(tokenField(args.token));
    const adminPassword = passwordField(args.adminPassword, 1, 'Admin password daalo');
    const rows = ownerPasskeyRows(owner);
    if (rows.length > 0) {
      if (!args.unlockToken) fail('Admin lock hai — fingerprint se dobara kholo');
      requireAdmin(args.token, unlockTokenField(args.unlockToken));
    }
    verifyAdminPassword(owner, adminPassword);
    return {
      challenge: makeWebauthnChallenge(owner, 'register'),
      userId: b64urlEncode(Buffer.from(`owner-${owner.id}`)),
      userName: owner.username,
      displayName: owner.display_name,
      excludeCredentialIds: rows.map((r) => r.credential_id),
    };
  },

  passkeyRegisterVerify(args, req) {
    const owner = requireOwner(tokenField(args.token));
    const adminPassword = passwordField(args.adminPassword, 1, 'Admin password daalo');
    const rpId = effectiveRpId(req, args.rpId);
    const credentialId = b64urlField(args.credentialId);
    const clientDataJSON = b64urlDecode(b64urlField(args.clientDataJSON));
    const attestationObject = b64urlDecode(b64urlField(args.attestationObject));
    const transports = args.transports === undefined ? [] : args.transports;
    if (!Array.isArray(transports) || transports.length > 6
      || transports.some((t) => typeof t !== 'string' || t.length > 20)) {
      fail('Fingerprint data galat hai');
    }
    const existing = ownerPasskeyRows(owner);
    if (existing.length > 0) {
      if (!args.unlockToken) fail('Admin lock hai — fingerprint se dobara kholo');
      requireAdmin(args.token, unlockTokenField(args.unlockToken));
    }
    verifyAdminPassword(owner, adminPassword);
    const challenge = consumeWebauthnChallenge(owner, 'register', clientDataJSON);
    checkClientData(clientDataJSON, 'webauthn.create', challenge, rpId);
    const auth = parseAttestation(attestationObject);
    checkRpIdHash(auth, rpId);
    if (!auth.userPresent || !auth.userVerified) {
      fail('Fingerprint verify nahi hua — device par fingerprint/face lock chalu karke dobara try karo');
    }
    if (!auth.credentialId || !auth.cosePublicKey) fail('Fingerprint credential adhoora hai, dobara try karo');
    if (b64urlEncode(auth.credentialId) !== credentialId) {
      fail('Fingerprint credential match nahi hua, dobara try karo');
    }
    const jwk = coseToJwk(auth.cosePublicKey);
    run(`INSERT INTO owner_passkeys(user_id,credential_id,public_key_jwk,sign_count,transports,created_at)
      VALUES(?,?,?,?,?,?)
      ON CONFLICT(credential_id) DO UPDATE SET user_id=excluded.user_id,
      public_key_jwk=excluded.public_key_jwk, sign_count=excluded.sign_count,
      transports=excluded.transports`,
    owner.id, credentialId, JSON.stringify(jwk), auth.signCount, transports.join(','), now());
    return { ...adminLockStatus(owner), ...issueAdminUnlock(owner) };
  },

  removePasskeys(args) {
    const owner = requireAdmin(tokenField(args.token), unlockTokenField(args.unlockToken));
    verifyAdminPassword(owner, passwordField(args.adminPassword, 1, 'Admin password daalo'));
    run('DELETE FROM owner_passkeys WHERE user_id=?', owner.id);
    return adminLockStatus(owner);
  },

  adminUsers(args) {
    requireAdmin(tokenField(args.token), unlockTokenField(args.unlockToken));
    const allUsers = all('SELECT * FROM users ORDER BY created_at DESC, id DESC LIMIT 500');
    const users = allUsers.map((u) => applyPlanExpiry(u));
    const sessionCutoff = now() - 180 * 24 * 60 * 60 * 1000;
    const activeSessions = all('SELECT * FROM sessions WHERE created_at>?', sessionCutoff);
    const historyRows = all('SELECT * FROM login_history ORDER BY created_at DESC, id DESC LIMIT 2000');
    const linkRows = all('SELECT user_id FROM links');
    const sessionsByUser = new Map();
    for (const s of activeSessions) {
      if (!sessionsByUser.has(s.user_id)) sessionsByUser.set(s.user_id, []);
      sessionsByUser.get(s.user_id).push(s);
    }
    const historyByUser = new Map();
    for (const h of historyRows) {
      if (!historyByUser.has(h.user_id)) historyByUser.set(h.user_id, []);
      historyByUser.get(h.user_id).push(h);
    }
    const linksByUser = new Map();
    for (const l of linkRows) linksByUser.set(l.user_id, (linksByUser.get(l.user_id) || 0) + 1);
    const rows = users.map((u) => {
      const sessions = sessionsByUser.get(u.id) || [];
      const history = historyByUser.get(u.id) || [];
      const google = !!u.google_sub;
      const password = !u.password_hash.startsWith('google:');
      return {
        id: u.id,
        displayName: u.display_name,
        username: u.username,
        email: u.email,
        loginMethod: google && password ? 'both' : google ? 'google' : 'password',
        plan: u.plan,
        paid: u.plan !== 'free',
        planExpiresAt: iso(u.plan_expires_at),
        published: u.published === 1,
        views: u.views,
        linksCount: linksByUser.get(u.id) || 0,
        isOwner: isOwnerUser(u),
        createdAt: iso(u.created_at) || new Date(0).toISOString(),
        lastLoginAt: iso(u.last_login_at),
        activeSessions: sessions.length,
        lastSessionAt: sessions.length
          ? iso(Math.max(...sessions.map((s) => s.created_at))) : null,
        loginCount: history.length,
        history: history.slice(0, 20).map((h) => ({
          method: h.method, event: h.event, createdAt: iso(h.created_at),
        })),
      };
    });
    return {
      totalUsers: rows.length,
      paidUsers: rows.filter((r) => r.paid).length,
      freeUsers: rows.filter((r) => !r.paid).length,
      loggedInUsers: rows.filter((r) => r.activeSessions > 0).length,
      googleUsers: rows.filter((r) => r.loginMethod !== 'password').length,
      passwordUsers: rows.filter((r) => r.loginMethod !== 'google').length,
      users: rows,
    };
  },

  stats() {
    return {
      creators: get('SELECT COUNT(*) AS c FROM users').c,
      links: get('SELECT COUNT(*) AS c FROM links').c,
    };
  },
};

/* ---------------- HTTP: POST /actions + public/ static + SPA fallback ---------------- */
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff': 'font/woff',
  '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8',
  '.mp3': 'audio/mpeg', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.mp4': 'video/mp4', '.webmanifest': 'application/manifest+json',
};
const ASSET_EXTS = new Set(Object.keys(MIME));
function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(body);
}
function serveFile(req, res, file) { const gz = /gzip/.test(req.headers['accept-encoding'] || '') && ['.html','.js','.mjs','.css','.json','.svg','.txt','.xml','.webmanifest'].includes(path.extname(file).toLowerCase());
  const ext = path.extname(file).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.html' && !/(theme[45]-preview|sahil-profile-part-2-theme-5)\.html$/.test(file) ? 'no-store, no-cache, must-revalidate' : 'public, max-age=3600', ...(gz ? { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' } : {}),
  });
  if (req.method === 'HEAD') return res.end();
  const stream = fs.createReadStream(file); if (gz) stream.pipe(zlib.createGzip()).pipe(res); else stream.pipe(res);
}
const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy',
    'publickey-credentials-get=(self), publickey-credentials-create=(self)');
  res.setHeader('Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://accounts.google.com https://checkout.razorpay.com; "
    + "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
    + "font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; "
    + "connect-src 'self' https://accounts.google.com https://*.razorpay.com; "
    + "frame-src 'self' https://accounts.google.com https://*.razorpay.com; "
    + "object-src 'none'; base-uri 'self'; form-action 'self' https://*.razorpay.com");
  let url;
  try { url = new URL(req.url, 'http://localhost'); } catch (e) {
    return sendJson(res, 400, { error: 'Galat address hai' });
  }
  const pathname = url.pathname;

  if (pathname === '/actions') {
    if (req.method !== 'POST') return sendJson(res, 405, { error: 'Sirf POST chalega' });
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 6_500_000) return sendJson(res, 413, { error: 'Data bahut bada hai' });
      chunks.push(chunk);
    }
    let body;
    try { body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch (e) {
      return sendJson(res, 400, { error: 'Galat data bheja gaya' });
    }
    const action = body && body.action;
    const handler = typeof action === 'string' ? Actions[action] : null;
    if (!handler) return sendJson(res, 404, { error: 'Ye action nahi hai' });
    let args = body.args;
    if (args === undefined) { const { action: _a, ...rest } = body; args = rest; }
    if (!args || typeof args !== 'object' || Array.isArray(args)) {
      return sendJson(res, 400, { error: 'Galat data bheja gaya' });
    }
    try {
      const result = await handler(args, req);
      /* Result fields at top level and under "result" — client may use either. */
      return sendJson(res, 200, { ...result, result });
    } catch (e) {
      return sendJson(res, 400, { error: e instanceof Error ? e.message : 'Kuch galat ho gaya, dobara try karo' });
    }
  }

  if (pathname === '/healthz') return sendJson(res, 200, { ok: true });
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return sendJson(res, 404, { error: 'Page nahi mila' });
  }
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch (e) { decoded = pathname; }
  let rel = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, ''); if (rel === 'theme5-preview.html') rel = 'sahil-profile-part-2-theme-5.html'; /* Theme 5 website copy name; original file */
  const file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (file.startsWith(PUBLIC_DIR + path.sep) || file === PUBLIC_DIR) {
    try {
      if (fs.statSync(file).isFile()) return serveFile(req, res, file);
    } catch (e) { /* fall through to SPA fallback */ }
  }
  /* SPA fallback: /username public pages (and any non-asset path) get index.html.
     Usernames may contain dots, so only known asset extensions 404. */
  const ext = path.extname(decoded).toLowerCase();
  if (!ASSET_EXTS.has(ext)) {
    const index = path.join(PUBLIC_DIR, 'index.html');
    if (fs.existsSync(index)) return serveFile(req, res, index);
  }
  return sendJson(res, 404, { error: 'Page nahi mila' });
});
server.listen(PORT, () => console.log(`Link Tree Bio server on port ${PORT} (owner: ${OWNER})`));

/* Live env Razorpay key takes priority over saved test settings. */
async function razorpayKeys(){const envId=process.env.RAZORPAY_KEY_ID,envSecret=process.env.RAZORPAY_KEY_SECRET;if(envId&&envSecret&&envId.startsWith('rzp_live_'))return{keyId:envId,keySecret:envSecret};const saved=await getSetting('payment_settings');if(saved&&saved.keyId&&saved.keySecret)return saved;if(envId&&envSecret)return{keyId:envId,keySecret:envSecret};return null;}

/* Synchronous live env Razorpay keys (callers are sync). */
function razorpayKeys(){const envId=process.env.RAZORPAY_KEY_ID,envSecret=process.env.RAZORPAY_KEY_SECRET;if(envId&&envSecret&&envId.startsWith('rzp_live_'))return{keyId:envId.trim(),keySecret:envSecret.trim()};const saved=storedRazorpayKeys();if(saved&&saved.keyId&&saved.keySecret)return saved;if(envId&&envSecret)return{keyId:envId.trim(),keySecret:envSecret.trim()};return null;}

/* Simple Theme gallery background photo. */
addCol('users','bg_image_data_url','TEXT');
Actions.setBackgroundImage=async(args)=>{const user=await authUser(args&&args.token);if(!user)throw new Error('Pehle login karo');const img=args&&args.image;if(typeof img!=='string'||!/^data:image\/(jpeg|png|webp);base64,/.test(img))throw new Error('Photo sahi nahi hai');if(img.length>2500000)throw new Error('Photo bahut badi hai');await run('UPDATE users SET bg_image_data_url=?,updated_at=? WHERE id=?',[img,now(),user.id]);return{ok:true,bgImageUrl:img};};
Actions.removeBackgroundImage=async(args)=>{const user=await authUser(args&&args.token);if(!user)throw new Error('Pehle login karo');await run('UPDATE users SET bg_image_data_url=NULL,updated_at=? WHERE id=?',[now(),user.id]);return{ok:true};};
const _bgGetPublic=Actions.getPublicPage;Actions.getPublicPage=async(args,req)=>{const r=await _bgGetPublic(args,req);try{if(r&&r.profile&&r.profile.username){const row=await get('SELECT bg_image_data_url FROM users WHERE lower(username)=lower(?)',[r.profile.username]);if(row)r.profile.bgImageUrl=row.bg_image_data_url||null;}}catch(e){}return r;};
const _bgMe=Actions.me;Actions.me=async(args,req)=>{const r=await _bgMe(args,req);try{if(r&&r.profile&&r.profile.username){const row=await get('SELECT bg_image_data_url FROM users WHERE lower(username)=lower(?)',[r.profile.username]);if(row)r.profile.bgImageUrl=row.bg_image_data_url||null;}}catch(e){}return r;};
