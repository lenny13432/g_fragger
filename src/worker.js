// =====================================================================
//  G_Fragger – Website + Team-Panel
//  Cloudflare Worker: /api/... = Schnittstelle zur D1-Datenbank,
//  alles andere = Seiten aus "public".
//
//  Variablen/Geheimnisse (Cloudflare → Worker → Einstellungen → Variablen):
//    SETUP_KEY   Geheimes Wort für die Ersteinrichtung (Pflicht, Typ "Geheimnis")
// =====================================================================

const COOKIE = 'gf_session';
const SESSION_HOURS = 24 * 7;
const ROLES = ['owner', 'admin', 'member'];
const ROLE_LABEL = { owner: 'Owner', admin: 'Admin', member: 'Mitglied' };
const PLATFORMS = ['TikTok', 'YouTube', 'Instagram', 'Twitch', 'X', 'Discord'];
const FORMATS = ['Clip', 'Reel / Short', 'Video', 'Post', 'Story', 'Stream-Ankündigung'];
const STATUSES = ['idee', 'arbeit', 'freigabe', 'geplant', 'live'];
const GAMES = ['Rainbow Six Siege', 'EA Sports FC 27'];
const DEAL_ST = ['anfrage', 'verhandlung', 'aktiv', 'erledigt', 'abgelehnt'];
const COLORS = ['#a855f7', '#3fe3ff', '#ff5fd2', '#ffb020', '#3be8a0', '#ff5d6c', '#7c8bff'];

// ---------------------------------------------------------------- Helfer
const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers } });
class HttpError extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }
const now = () => new Date().toISOString();
const str = (v, max = 5000) => String(v ?? '').trim().slice(0, max);
const enc = new TextEncoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function sha256(text) {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function safeEqual(a, b) {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function hashPassword(pw, salt = crypto.getRandomValues(new Uint8Array(16)), iter = 100000) {
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256);
  return `pbkdf2$${iter}$${b64(salt)}$${b64(bits)}`;
}
async function verifyPassword(pw, stored) {
  const [kind, iter, salt, hash] = String(stored).split('$');
  if (kind !== 'pbkdf2') return false;
  const again = await hashPassword(pw, unb64(salt), parseInt(iter, 10));
  return safeEqual(again.split('$')[3], hash);
}
const clientIp = (req) => req.headers.get('CF-Connecting-IP') || req.headers.get('X-Forwarded-For') || '0.0.0.0';
async function readBody(req) {
  const t = await req.text();
  if (t.length > 200000) throw new HttpError('Anfrage zu groß.', 413);
  try { return t ? JSON.parse(t) : {}; } catch { throw new HttpError('Ungültige Daten.'); }
}
function cookieOf(req, name) {
  const m = (req.headers.get('Cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? m[1] : null;
}
function sessionCookie(req, token, maxAge) {
  const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}
const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v);
const isTime = (v) => /^\d{2}:\d{2}$/.test(v);

// ---------------------------------------------------------------- Schema (legt Tabellen selbst an)
let schemaReady = false;
async function ensureSchema(db) {
  if (schemaReady) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE COLLATE NOCASE, display TEXT, pass_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'member', title TEXT, color TEXT, active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, last_login TEXT)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS login_fails (ip_hash TEXT NOT NULL, at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS posts (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, platform TEXT NOT NULL, format TEXT, status TEXT NOT NULL DEFAULT 'idee', date TEXT, time TEXT, campaign_id INTEGER, caption TEXT, checklist TEXT, assignee_id INTEGER, created_by INTEGER, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS campaigns (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, goal TEXT, start TEXT, end TEXT, color TEXT, created_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS ideas (id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT NOT NULL, platform TEXT, votes TEXT NOT NULL DEFAULT '[]', created_by INTEGER, created_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS kpis (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, platform TEXT NOT NULL, followers INTEGER NOT NULL, views INTEGER, created_by INTEGER, created_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS templates (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, text TEXT NOT NULL, created_by INTEGER, created_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT NOT NULL, pinned INTEGER NOT NULL DEFAULT 0, created_by INTEGER, created_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS activity (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, action TEXT NOT NULL, detail TEXT, created_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS clips (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, vod_url TEXT, timestamp TEXT, game TEXT, note TEXT, status TEXT NOT NULL DEFAULT 'offen', post_id INTEGER, created_by INTEGER, created_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS comments (id INTEGER PRIMARY KEY AUTOINCREMENT, post_id INTEGER NOT NULL, text TEXT NOT NULL, created_by INTEGER, created_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS streams (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, game TEXT, title TEXT, duration_min INTEGER, peak INTEGER, avg INTEGER, new_followers INTEGER, highlights TEXT, created_by INTEGER, created_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS ranks (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, game TEXT NOT NULL, rank TEXT NOT NULL, points INTEGER, note TEXT, public INTEGER NOT NULL DEFAULT 1, created_by INTEGER, created_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS news (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, text TEXT NOT NULL, published INTEGER NOT NULL DEFAULT 0, pinned INTEGER NOT NULL DEFAULT 0, created_by INTEGER, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS deals (id INTEGER PRIMARY KEY AUTOINCREMENT, partner TEXT NOT NULL, kind TEXT, value TEXT, status TEXT NOT NULL DEFAULT 'anfrage', start TEXT, end TEXT, contact TEXT, note TEXT, created_by INTEGER, created_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS giveaways (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, prize TEXT, text TEXT, ends TEXT, active INTEGER NOT NULL DEFAULT 1, winner TEXT, created_by INTEGER, created_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS entries (id INTEGER PRIMARY KEY AUTOINCREMENT, giveaway_id INTEGER NOT NULL, name TEXT NOT NULL, created_by INTEGER, created_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS requests (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL, kind TEXT, message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'neu', created_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS files (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, type TEXT, size INTEGER NOT NULL, folder TEXT, chunks INTEGER NOT NULL, created_by INTEGER, created_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS file_chunks (file_id INTEGER NOT NULL, idx INTEGER NOT NULL, data BLOB NOT NULL, PRIMARY KEY (file_id, idx))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS twitch_events (id INTEGER PRIMARY KEY AUTOINCREMENT, msg_id TEXT UNIQUE, type TEXT NOT NULL, user_name TEXT, data TEXT, created_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS stream_samples (stream_id INTEGER NOT NULL, at TEXT NOT NULL, viewers INTEGER NOT NULL)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_samples ON stream_samples(stream_id)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS viewers (login TEXT PRIMARY KEY, user_id TEXT, name TEXT, coins INTEGER NOT NULL DEFAULT 0, minutes INTEGER NOT NULL DEFAULT 0, streams INTEGER NOT NULL DEFAULT 0, last_stream_id INTEGER, first_seen TEXT NOT NULL, last_seen TEXT NOT NULL, follow_at TEXT, follow_checked TEXT, hidden INTEGER NOT NULL DEFAULT 0)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_viewers_coins ON viewers(coins)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS public_hits (ip_hash TEXT NOT NULL, kind TEXT NOT NULL, at TEXT NOT NULL)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_entries_g ON entries(giveaway_id)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_posts_date ON posts(date)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_act_time ON activity(created_at)`)
  ]);
  const cols = (await db.prepare('PRAGMA table_info(users)').all()).results.map((c) => c.name);
  for (const [c, t] of [['totp_secret', 'TEXT'], ['totp_pending', 'TEXT'], ['totp_on', 'INTEGER NOT NULL DEFAULT 0']]) if (!cols.includes(c)) await db.prepare(`ALTER TABLE users ADD COLUMN ${c} ${t}`).run();
  const scols = (await db.prepare('PRAGMA table_info(streams)').all()).results.map((c) => c.name);
  for (const [c, t] of [['twitch_stream_id', 'TEXT'], ['started_at', 'TEXT'], ['ended_at', 'TEXT'], ['samples', 'INTEGER'], ['viewer_sum', 'INTEGER'], ['followers_start', 'INTEGER'], ['followers_end', 'INTEGER'], ['live', 'INTEGER NOT NULL DEFAULT 0'], ['auto', 'INTEGER NOT NULL DEFAULT 0'], ['vod_url', 'TEXT']]) if (!scols.includes(c)) await db.prepare(`ALTER TABLE streams ADD COLUMN ${c} ${t}`).run();
  const ecols = (await db.prepare('PRAGMA table_info(twitch_events)').all()).results.map((c) => c.name);
  if (!ecols.includes('done')) await db.prepare('ALTER TABLE twitch_events ADD COLUMN done INTEGER NOT NULL DEFAULT 0').run();
  const ccols = (await db.prepare('PRAGMA table_info(clips)').all()).results.map((c) => c.name);
  if (!ccols.includes('stream_id')) await db.prepare('ALTER TABLE clips ADD COLUMN stream_id INTEGER').run();
  const fcols = (await db.prepare('PRAGMA table_info(files)').all()).results.map((c) => c.name);
  if (!fcols.includes('pub')) await db.prepare('ALTER TABLE files ADD COLUMN pub TEXT').run();
  schemaReady = true;
}

// ---------------------------------------------------------------- Standardwerte Website
const DEFAULTS = {
  schedule: [
    { day: 0, time: '19:00', game: 'Rainbow Six Siege' }, { day: 1, time: '', game: '' },
    { day: 2, time: '19:00', game: 'EA Sports FC 27' }, { day: 3, time: '', game: '' },
    { day: 4, time: '20:00', game: 'Rainbow Six Siege' }, { day: 5, time: '18:00', game: 'EA Sports FC 27' },
    { day: 6, time: '', game: '' }
  ],
  socials: { twitch: 'https://www.twitch.tv/g_fragger', youtube: '', tiktok: '', instagram: '', discord: '', x: '' },
  team: [
    { name: 'G_Fragger', role: 'Streamer', text: 'Das Gesicht vom Kanal – live auf Twitch.' },
    { name: 'Lenny', role: 'Cutter', text: 'Schneidet Clips, Shorts und Highlights.' }
  ],
  announcement: { text: '', active: false },
  about: { text: 'Willkommen auf meinem Kanal! Hier gibt es taktische Rainbow-Six-Runden, hitzige FC-Matches und eine Community, die zusammenhält. Schau vorbei, lass einen Follow da und sei beim nächsten Stream dabei.' }
};
async function getSetting(db, key) {
  const r = await db.prepare('SELECT value FROM settings WHERE key=?').bind(key).first();
  if (!r) return structuredClone(DEFAULTS[key]);
  try { return JSON.parse(r.value); } catch { return structuredClone(DEFAULTS[key]); }
}
function cleanSetting(key, v) {
  const url = (u) => { u = str(u, 300); return /^https:\/\//.test(u) ? u : ''; };
  if (key === 'schedule') {
    if (!Array.isArray(v)) throw new HttpError('Ungültiger Streamplan.');
    return [0, 1, 2, 3, 4, 5, 6].map((d) => { const e = v.find((x) => +x?.day === d) || {}; const t = str(e.time, 5); return { day: d, time: isTime(t) ? t : '', game: str(e.game, 40) }; });
  }
  if (key === 'socials') { const o = {}; for (const k of Object.keys(DEFAULTS.socials)) o[k] = url(v?.[k]); return o; }
  if (key === 'team') {
    if (!Array.isArray(v)) throw new HttpError('Ungültiges Team.');
    return v.slice(0, 12).map((m) => ({ name: str(m?.name, 40), role: str(m?.role, 40), text: str(m?.text, 160) })).filter((m) => m.name);
  }
  if (key === 'announcement') return { text: str(v?.text, 160), active: !!v?.active };
  if (key === 'about') return { text: str(v?.text, 1200) };
  throw new HttpError('Unbekannte Einstellung.', 404);
}

// ---------------------------------------------------------------- Auth
async function currentUser(req, env) {
  const tok = cookieOf(req, COOKIE);
  if (!tok || !/^[a-f0-9]{64}$/.test(tok)) return null;
  const th = await sha256(tok);
  const r = await env.DB.prepare(`SELECT u.id,u.name,u.display,u.role,u.title,u.color,u.active,u.totp_on,u.totp_secret,u.totp_pending FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?`).bind(th, now()).first();
  if (!r || !r.active) return null;
  return r;
}
async function requireUser(req, env, minRole = 'member') {
  const u = await currentUser(req, env);
  if (!u) throw new HttpError('Bitte neu einloggen.', 401);
  if (ROLES.indexOf(u.role) > ROLES.indexOf(minRole)) throw new HttpError('Dafür fehlen dir die Rechte.', 403);
  return u;
}
const log = (env, uid, action, detail = '') =>
  env.DB.prepare('INSERT INTO activity (user_id,action,detail,created_at) VALUES (?,?,?,?)').bind(uid, action, str(detail, 200), now()).run();
const publicUser = (u) => ({ totp_on: !!u.totp_on, id: u.id, name: u.name, display: u.display || u.name, role: u.role, roleLabel: ROLE_LABEL[u.role], title: u.title || '', color: u.color || COLORS[0], active: !!u.active, last_login: u.last_login || null });

// ---------------------------------------------------------------- Entitäten (CRUD)
const V = {
  text: (max, req) => (v, cur) => { const s = str(v, max); if (req && !s) throw new HttpError('Pflichtfeld fehlt.'); return s; },
  oneOf: (list, def) => (v) => (list.includes(v) ? v : def),
  date: () => (v) => { const s = str(v, 10); return isDate(s) ? s : null; },
  time: () => (v) => { const s = str(v, 5); return isTime(s) ? s : null; },
  int: () => (v) => { const n = parseInt(v, 10); return Number.isFinite(n) && n >= 0 ? n : null; },
  color: () => (v) => (/^#[0-9a-fA-F]{6}$/.test(v) ? v : COLORS[0]),
  bool: () => (v) => (v ? 1 : 0),
  url: () => (v) => { const s = str(v, 400); return /^https:\/\//.test(s) ? s : ''; },
  checklist: () => (v) => JSON.stringify(Array.from({ length: 5 }, (_, i) => !!(Array.isArray(v) && v[i])))
};
const ENT = {
  posts: { label: 'Beitrag', name: 'title', fields: { title: V.text(140, true), platform: V.oneOf(PLATFORMS, 'TikTok'), format: V.oneOf(FORMATS, 'Clip'), status: V.oneOf(STATUSES, 'idee'), date: V.date(), time: V.time(), campaign_id: V.int(), caption: V.text(3000), checklist: V.checklist(), assignee_id: V.int() }, stamps: true },
  campaigns: { label: 'Kampagne', name: 'name', fields: { name: V.text(60, true), goal: V.text(100), start: V.date(), end: V.date(), color: V.color() } },
  ideas: { label: 'Idee', name: 'text', fields: { text: V.text(200, true), platform: V.oneOf(PLATFORMS, 'TikTok') } },
  kpis: { label: 'Kennzahl', name: 'platform', fields: { date: (v) => { const s = str(v, 10); if (!isDate(s)) throw new HttpError('Datum fehlt.'); return s; }, platform: V.oneOf(PLATFORMS, 'TikTok'), followers: (v) => { const n = parseInt(v, 10); if (!(n >= 0)) throw new HttpError('Follower-Zahl fehlt.'); return Math.min(n, 1e9); }, views: V.int() } },
  templates: { label: 'Vorlage', name: 'name', fields: { name: V.text(60, true), text: V.text(2000, true) } },
  notes: { label: 'Notiz', name: 'text', fields: { text: V.text(500, true), pinned: (v) => (v ? 1 : 0) } },
  clips: { label: 'Clip', name: 'title', fields: { title: V.text(140, true), vod_url: V.url(), timestamp: V.text(20), game: V.text(40), note: V.text(800), status: V.oneOf(['offen', 'schnitt', 'fertig'], 'offen'), post_id: V.int(), stream_id: V.int() } },
  comments: { label: 'Kommentar', name: 'text', quiet: true, fields: { post_id: (v) => { const n = parseInt(v, 10); if (!(n > 0)) throw new HttpError('Beitrag fehlt.'); return n; }, text: V.text(1000, true) } },
  streams: { label: 'Stream-Log', name: 'title', fields: { date: (v) => { const s = str(v, 10); if (!isDate(s)) throw new HttpError('Datum fehlt.'); return s; }, game: V.text(40), title: V.text(140), duration_min: V.int(), peak: V.int(), avg: V.int(), new_followers: V.int(), highlights: V.text(1500) } },
  ranks: { label: 'Rang', name: 'rank', fields: { date: (v) => { const s = str(v, 10); if (!isDate(s)) throw new HttpError('Datum fehlt.'); return s; }, game: V.oneOf(GAMES, GAMES[0]), rank: V.text(40, true), points: V.int(), note: V.text(200), public: V.bool() } },
  news: { label: 'News', name: 'title', stamps: true, fields: { title: V.text(120, true), text: V.text(4000, true), published: V.bool(), pinned: V.bool() } },
  deals: { label: 'Deal', name: 'partner', fields: { partner: V.text(80, true), kind: V.text(60), value: V.text(60), status: V.oneOf(DEAL_ST, 'anfrage'), start: V.date(), end: V.date(), contact: V.text(160), note: V.text(1500) } },
  giveaways: { label: 'Giveaway', name: 'title', fields: { title: V.text(100, true), prize: V.text(120), text: V.text(600), ends: V.date(), active: V.bool(), winner: V.text(60) } },
  entries: { label: 'Teilnehmer', name: 'name', quiet: true, fields: { giveaway_id: (v) => { const n = parseInt(v, 10); if (!(n > 0)) throw new HttpError('Giveaway fehlt.'); return n; }, name: V.text(40, true) } },
  requests: { label: 'Anfrage', name: 'name', noCreate: true, noOwner: true, fields: { status: V.oneOf(['neu', 'offen', 'erledigt'], 'offen') } }
};
function norm(row) {
  if (!row) return row;
  for (const k of ['checklist', 'votes']) if (typeof row[k] === 'string') { try { row[k] = JSON.parse(row[k]); } catch { row[k] = []; } }
  return row;
}
function clean(ent, body, partial) {
  const spec = ENT[ent], out = {};
  for (const [k, fn] of Object.entries(spec.fields)) {
    if (partial && !(k in body)) continue;
    out[k] = fn(body[k]);
  }
  return out;
}
async function createEnt(env, u, ent, body) {
  const spec = ENT[ent], d = clean(ent, body, false);
  if (!spec.noOwner) d.created_by = u.id; d.created_at = now(); if (spec.stamps) d.updated_at = d.created_at;
  if (ent === 'ideas') d.votes = '[]';
  const keys = Object.keys(d);
  const r = await env.DB.prepare(`INSERT INTO ${ent} (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`).bind(...keys.map((k) => d[k])).run();
  const id = r.meta.last_row_id;
  if (!spec.quiet) await log(env, u.id, `${spec.label} angelegt`, d[spec.name]);
  return norm(await env.DB.prepare(`SELECT * FROM ${ent} WHERE id=?`).bind(id).first());
}
async function updateEnt(env, u, ent, id, body) {
  const spec = ENT[ent], cur = await env.DB.prepare(`SELECT * FROM ${ent} WHERE id=?`).bind(id).first();
  if (!cur) throw new HttpError('Nicht gefunden.', 404);
  const d = clean(ent, body, true);
  if (spec.stamps) d.updated_at = now();
  const keys = Object.keys(d);
  if (keys.length) await env.DB.prepare(`UPDATE ${ent} SET ${keys.map((k) => k + '=?').join(',')} WHERE id=?`).bind(...keys.map((k) => d[k]), id).run();
  const next = await env.DB.prepare(`SELECT * FROM ${ent} WHERE id=?`).bind(id).first();
  if (ent === 'posts' && d.status && d.status !== cur.status) await log(env, u.id, 'Status geändert', `${next.title} → ${d.status}`);
  else if (!spec.quiet) await log(env, u.id, `${spec.label} bearbeitet`, next[spec.name]);
  return norm(next);
}
async function deleteEnt(env, u, ent, id) {
  const spec = ENT[ent], cur = await env.DB.prepare(`SELECT * FROM ${ent} WHERE id=?`).bind(id).first();
  if (!cur) return null;
  await env.DB.prepare(`DELETE FROM ${ent} WHERE id=?`).bind(id).run();
  if (ent === 'campaigns') await env.DB.prepare('UPDATE posts SET campaign_id=NULL WHERE campaign_id=?').bind(id).run();
  if (ent === 'giveaways') await env.DB.prepare('DELETE FROM entries WHERE giveaway_id=?').bind(id).run();
  if (ent === 'posts') await env.DB.prepare('DELETE FROM comments WHERE post_id=?').bind(id).run();
  if (!spec.quiet) await log(env, u.id, `${spec.label} gelöscht`, cur[spec.name]);
  return cur;
}

// ---------------------------------------------------------------- Integrationen (Discord, Twitch)
async function getInteg(env) {
  const r = await env.DB.prepare("SELECT value FROM settings WHERE key='integrations'").first();
  try { return r ? JSON.parse(r.value) : {}; } catch { return {}; }
}
const mask = (s) => (s ? '••••' + String(s).slice(-4) : '');
async function notify(env, ctx, { title, text = '', color = 0x8b3dff, url = '' }) {
  const p = (async () => {
    const i = await getInteg(env);
    if (!/^https:\/\/(discord|discordapp)\.com\/api\/webhooks\//.test(i.discord_webhook || '')) return;
    if (i.discord_events && i.discord_events[title.split(':')[0]] === false) return;
    await fetch(i.discord_webhook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'G_Fragger Team-Panel', embeds: [{ title: str(title, 240), description: str(text, 3500), color, url: url || undefined, timestamp: now() }] }) });
  })().catch((e) => console.error('discord', e));
  if (ctx?.waitUntil) ctx.waitUntil(p); else await p;
}
let twCache = null, twTok = null;
async function appToken(i) {
  if (!twTok || twTok.exp < Date.now() + 60000 || twTok.id !== i.twitch_client_id) {
    const r = await fetch('https://id.twitch.tv/oauth2/token', { method: 'POST', body: new URLSearchParams({ client_id: i.twitch_client_id, client_secret: i.twitch_client_secret, grant_type: 'client_credentials' }) });
    const j = await r.json();
    if (!j.access_token) throw new Error('Twitch-Zugangsdaten falsch');
    twTok = { tok: j.access_token, exp: Date.now() + j.expires_in * 1000, id: i.twitch_client_id };
  }
  return twTok.tok;
}
// Schnelle Live-Daten (Stream + Follower) – nur 8 s Cache, für den Stream-Manager
let twLive = null, twUser = null;
async function twitchLive(env, force = false) {
  const base = await twitch(env);
  if (!base || base.error) return base;
  if (!force && twLive && Date.now() - twLive.t < 8000) return twLive.d;
  try {
    const i = await getInteg(env), h = { 'Client-Id': i.twitch_client_id, Authorization: 'Bearer ' + (await appToken(i)) };
    const g = (u) => fetch('https://api.twitch.tv/helix/' + u, { headers: h }).then((r) => r.json());
    const [st, fol] = await Promise.all([g('streams?user_id=' + base.user_id), g('channels/followers?broadcaster_id=' + base.user_id).catch(() => ({}))]);
    const s = st.data?.[0];
    const d = { ...base, live: !!s, stream_id: s?.id || null, title: s?.title || base.title, game: s?.game_name || '', game_id: s?.game_id || '', viewers: s?.viewer_count || 0, started_at: s?.started_at || null,
      followers: typeof fol.total === 'number' ? fol.total : base.followers, fetched_at: new Date().toISOString() };
    twLive = { t: Date.now(), d };
    if (twCache && (twCache.d.live !== d.live)) twCache = null;
    return d;
  } catch { return base; }
}
async function twitch(env, force = false) {
  const i = await getInteg(env);
  if (!i.twitch_client_id || !i.twitch_client_secret) return null;
  if (!force && twCache && Date.now() - twCache.t < 60000) return twCache.d;
  try {
    const h = { 'Client-Id': i.twitch_client_id, Authorization: 'Bearer ' + (await appToken(i)) };
    const login = (i.twitch_login || 'g_fragger').toLowerCase();
    const g = (u) => fetch('https://api.twitch.tv/helix/' + u, { headers: h }).then((r) => r.json());
    const user = (await g('users?login=' + encodeURIComponent(login))).data?.[0];
    if (!user) throw new Error('Kanal nicht gefunden');
    const [st, vids, fol] = await Promise.all([g('streams?user_id=' + user.id), g(`videos?user_id=${user.id}&type=archive&first=8`), g('channels/followers?broadcaster_id=' + user.id).catch(() => ({}))]);
    const s = st.data?.[0];
    const d = { live: !!s, stream_id: s?.id || null, user_id: user.id, title: s?.title || '', game: s?.game_name || '', game_id: s?.game_id || '', viewers: s?.viewer_count || 0, started_at: s?.started_at || null,
      followers: typeof fol.total === 'number' ? fol.total : null, avatar: user.profile_image_url, login,
      vods: (vids.data || []).map((v) => ({ id: v.id, title: v.title, url: v.url, duration: v.duration, created_at: v.created_at, views: v.view_count, thumb: (v.thumbnail_url || '').replace('%{width}', '320').replace('%{height}', '180') })) };
    twCache = { t: Date.now(), d };
    return d;
  } catch (e) { const d = { error: e.message || 'Twitch nicht erreichbar' }; twCache = { t: Date.now() - 60000, d }; return d; }
}

// ---------------------------------------------------------------- Twitch: Broadcaster-Login, Aktionen, EventSub, Auto-Tracking
const BC_SCOPES = ['channel:manage:broadcast', 'clips:edit', 'channel:manage:raids', 'channel:edit:commercial', 'moderator:read:followers', 'channel:read:subscriptions', 'bits:read', 'moderator:manage:shoutouts',
  'channel:manage:polls', 'channel:manage:predictions', 'moderator:manage:chat_settings', 'moderator:manage:chat_messages', 'user:write:chat', 'moderator:manage:announcements',
  'channel:manage:redemptions', 'channel:read:ads', 'channel:manage:ads', 'moderator:read:chatters', 'moderator:manage:banned_users', 'moderator:manage:blocked_terms', 'moderation:read', 'channel:read:vips'];
async function saveInteg(env, next) {
  await env.DB.prepare("INSERT INTO settings (key,value,updated_at) VALUES ('integrations',?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at").bind(JSON.stringify(next), now()).run();
}
async function bcToken(env) {
  const i = await getInteg(env);
  if (!i.bc_refresh || !i.twitch_client_id) throw new HttpError('G_Fragger hat Twitch noch nicht verbunden (Integrationen → Broadcaster verbinden).', 412);
  if (i.bc_token && i.bc_exp > Date.now() + 60000) return { i, tok: i.bc_token };
  const r = await fetch('https://id.twitch.tv/oauth2/token', { method: 'POST', body: new URLSearchParams({ client_id: i.twitch_client_id, client_secret: i.twitch_client_secret, grant_type: 'refresh_token', refresh_token: i.bc_refresh }) });
  const j = await r.json();
  if (!j.access_token) { delete i.bc_token; delete i.bc_refresh; await saveInteg(env, i); throw new HttpError('Die Twitch-Verbindung ist abgelaufen – bitte neu verbinden.', 412); }
  i.bc_token = j.access_token; i.bc_refresh = j.refresh_token || i.bc_refresh; i.bc_exp = Date.now() + (j.expires_in || 3600) * 1000;
  await saveInteg(env, i);
  return { i, tok: i.bc_token };
}
async function helixBC(env, path, { method = 'GET', body } = {}) {
  const { i, tok } = await bcToken(env);
  const r = await fetch('https://api.twitch.tv/helix/' + path, { method, headers: { 'Client-Id': i.twitch_client_id, Authorization: 'Bearer ' + tok, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j = {}; try { j = t ? JSON.parse(t) : {}; } catch {}
  if (!r.ok) {
    const msg = String(j.message || r.statusText || r.status);
    if (r.status === 401 || /missing scope|scope/i.test(msg)) throw new HttpError('Dafür fehlt eine Twitch-Freigabe – bitte unter Integrationen neu „Mit Twitch verbinden“.', 412);
    if (/channel points not enabled/i.test(msg)) throw new HttpError('Kanalpunkte sind bei G_Fragger noch nicht aktiv – die gibt es bei Twitch erst ab Affiliate.', 403);
    if (/partner or affiliate|affiliate or partner/i.test(msg)) throw new HttpError('Geht erst ab Twitch-Affiliate: Umfragen, Vorhersagen, Kanalpunkte und Werbung schaltet Twitch nur für Affiliates/Partner frei.', 403);
    if (/commercial/.test(path) && /cooldown/i.test(msg)) throw new HttpError(`Werbung ist noch in der Abklingzeit${j.retry_after ? ` – wieder möglich in ca. ${Math.ceil(j.retry_after / 60)} Min.` : ' – bitte in ein paar Minuten nochmal'}.`, 429);
    if (/not live|offline/i.test(msg)) throw new HttpError('Das geht nur, wenn der Stream live ist.', 400);
    throw new HttpError('Twitch: ' + msg, r.status === 429 ? 429 : 400);
  }
  return j;
}
async function helixApp(env, path, { method = 'GET', body } = {}) {
  const i = await getInteg(env);
  const r = await fetch('https://api.twitch.tv/helix/' + path, { method, headers: { 'Client-Id': i.twitch_client_id, Authorization: 'Bearer ' + (await appToken(i)), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j = {}; try { j = t ? JSON.parse(t) : {}; } catch {}
  if (!r.ok) throw new HttpError('Twitch: ' + (j.message || r.status), 400);
  return j;
}
async function twUserId(env, login) {
  const j = await helixApp(env, 'users?login=' + encodeURIComponent(String(login).replace(/^@/, '').trim().toLowerCase()));
  const u = j.data?.[0]; if (!u) throw new HttpError('Kanal „' + login + '“ nicht gefunden.', 404);
  return u;
}
async function setupEventSub(env) {
  const i = await getInteg(env);
  if (!i.bc_id || !i.site_origin || !/^https:/.test(i.site_origin)) return { ok: 0, fail: 0, skipped: true };
  if (!i.es_secret) { i.es_secret = b32enc(crypto.getRandomValues(new Uint8Array(20))); await saveInteg(env, i); }
  const cb = i.site_origin + '/api/twitch/eventsub';
  try { const ex = await helixApp(env, 'eventsub/subscriptions'); for (const sub of ex.data || []) if (sub.transport?.callback === cb) await helixApp(env, 'eventsub/subscriptions?id=' + sub.id, { method: 'DELETE' }).catch(() => {}); } catch {}
  const b = { broadcaster_user_id: i.bc_id };
  const subs = [['channel.follow', '2', { ...b, moderator_user_id: i.bc_id }], ['channel.subscribe', '1', b], ['channel.subscription.gift', '1', b], ['channel.subscription.message', '1', b], ['channel.cheer', '1', b], ['channel.raid', '1', { to_broadcaster_user_id: i.bc_id }], ['stream.online', '1', b], ['stream.offline', '1', b], ['channel.channel_points_custom_reward_redemption.add', '1', b]];
  let ok = 0, fail = 0;
  for (const [type, version, condition] of subs) {
    try { await helixApp(env, 'eventsub/subscriptions', { method: 'POST', body: { type, version, condition, transport: { method: 'webhook', callback: cb, secret: i.es_secret } } }); ok++; } catch { fail++; }
  }
  return { ok, fail };
}
async function esVerify(req, secret, body) {
  const id = req.headers.get('Twitch-Eventsub-Message-Id') || '', ts = req.headers.get('Twitch-Eventsub-Message-Timestamp') || '', sig = req.headers.get('Twitch-Eventsub-Message-Signature') || '';
  if (!id || !ts || !sig || !secret) return false;
  if (Math.abs(Date.now() - new Date(ts).getTime()) > 10 * 60000) return false;
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(id + ts + body)));
  return safeEqual('sha256=' + [...mac].map((x) => x.toString(16).padStart(2, '0')).join(''), sig);
}
const mapGame = (g) => /rainbow\s*six/i.test(g || '') ? 'Rainbow Six Siege' : /(ea\s*sports\s*)?fc\s*2\d|fifa/i.test(g || '') ? 'EA Sports FC 27' : (g || '');
const berlinDay = (d = new Date()) => new Date(d).toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' });
async function autoTrack(env, ctx) {
  const i = await getInteg(env);
  if (!i.twitch_client_id || i.auto_log === false) return;
  const tw = await twitch(env, true);
  if (!tw || tw.error) return;
  const t = now();
  // Follower als tägliche Kennzahl
  if (tw.followers != null) {
    const day = berlinDay();
    const has = await env.DB.prepare("SELECT id FROM kpis WHERE platform='Twitch' AND date=?").bind(day).first();
    if (has) await env.DB.prepare('UPDATE kpis SET followers=? WHERE id=?').bind(tw.followers, has.id).run();
    else await env.DB.prepare("INSERT INTO kpis (date,platform,followers,views,created_by,created_at) VALUES (?,?,?,?,NULL,?)").bind(day, 'Twitch', tw.followers, null, t).run();
  }
  const open = (await env.DB.prepare('SELECT * FROM streams WHERE live=1').all()).results;
  if (tw.live && tw.stream_id) {
    for (const o of open) if (o.twitch_stream_id !== tw.stream_id) await finishStream(env, ctx, o, tw);
    const row = await env.DB.prepare('SELECT * FROM streams WHERE twitch_stream_id=?').bind(tw.stream_id).first();
    const dur = Math.max(0, Math.round((Date.now() - new Date(tw.started_at)) / 60000));
    if (!row) {
      await env.DB.prepare('INSERT INTO streams (date,game,title,duration_min,peak,avg,new_followers,highlights,created_by,created_at,twitch_stream_id,started_at,samples,viewer_sum,followers_start,live,auto) VALUES (?,?,?,?,?,?,?,?,NULL,?,?,?,?,?,?,1,1)')
        .bind(berlinDay(tw.started_at), mapGame(tw.game), str(tw.title, 140), dur, tw.viewers, tw.viewers, 0, '', t, tw.stream_id, tw.started_at, 1, tw.viewers, tw.followers).run();
      const nr = await env.DB.prepare('SELECT id FROM streams WHERE twitch_stream_id=?').bind(tw.stream_id).first();
      if (nr) await env.DB.prepare('INSERT INTO stream_samples (stream_id,at,viewers) VALUES (?,?,?)').bind(nr.id, t, tw.viewers).run();
      await notify(env, ctx, { title: 'Live: ' + tw.login + ' ist live! 🔴', text: `**${tw.title}**\n${tw.game}`, color: 0xff3b5c, url: 'https://www.twitch.tv/' + tw.login });
    } else {
      const samples = (row.samples || 0) + 1, sum = (row.viewer_sum || 0) + tw.viewers;
      await env.DB.prepare('UPDATE streams SET duration_min=?, peak=MAX(COALESCE(peak,0),?), samples=?, viewer_sum=?, avg=?, game=?, title=?, new_followers=? WHERE id=?')
        .bind(dur, tw.viewers, samples, sum, Math.round(sum / samples), mapGame(tw.game) || row.game, str(tw.title, 140) || row.title, tw.followers != null && row.followers_start != null ? Math.max(0, tw.followers - row.followers_start) : row.new_followers, row.id).run();
      await env.DB.prepare('INSERT INTO stream_samples (stream_id,at,viewers) VALUES (?,?,?)').bind(row.id, t, tw.viewers).run();
    }
    try { const cur = await env.DB.prepare('SELECT id FROM streams WHERE twitch_stream_id=?').bind(tw.stream_id).first(); await trackViewers(env, tw, cur?.id); } catch (e) { console.log('viewers', e.message); }
  } else {
    for (const o of open) await finishStream(env, ctx, o, tw);
  }
  try { await eventBonuses(env); } catch (e) { console.log('bonus', e.message); }
}
async function finishStream(env, ctx, o, tw) {
  const end = now(), dur = o.started_at ? Math.max(0, Math.round((Date.now() - new Date(o.started_at)) / 60000)) : o.duration_min;
  const nf = tw.followers != null && o.followers_start != null ? Math.max(0, tw.followers - o.followers_start) : o.new_followers;
  const vod = (tw.vods || []).find((v) => o.started_at && Math.abs(new Date(v.created_at) - new Date(o.started_at)) < 45 * 60000);
  await env.DB.prepare('UPDATE streams SET live=0, ended_at=?, duration_min=?, followers_end=?, new_followers=?, vod_url=COALESCE(?,vod_url) WHERE id=?').bind(end, dur, tw.followers, nf, vod?.url || null, o.id).run();
  if (vod) await env.DB.prepare("UPDATE clips SET vod_url=? WHERE stream_id=? AND (vod_url IS NULL OR vod_url='')").bind(vod.url, o.id).run();
  await notify(env, ctx, { title: 'Live: Stream beendet', text: `**${o.title || 'Stream'}** · ${o.game || ''}\n⏱️ ${Math.floor(dur / 60)}:${String(dur % 60).padStart(2, '0')} h · 👀 Peak ${o.peak || 0} · Ø ${o.avg || 0} · ➕ ${nf || 0} Follower${vod ? '\n' + vod.url : ''}`, color: 0x8b3dff });
}

// ---------------------------------------------------------------- 2-Faktor (TOTP)
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function b32enc(bytes) { let bits = 0, val = 0, out = ''; for (const b of bytes) { val = (val << 8) | b; bits += 8; while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; } } if (bits > 0) out += B32[(val << (5 - bits)) & 31]; return out; }
function b32dec(s) { s = s.replace(/[\s=]/g, '').toUpperCase(); let bits = 0, val = 0; const out = []; for (const c of s) { const i = B32.indexOf(c); if (i < 0) continue; val = (val << 5) | i; bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } } return new Uint8Array(out); }
async function totpAt(secret, step) {
  const key = await crypto.subtle.importKey('raw', b32dec(secret), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const buf = new ArrayBuffer(8); const dv = new DataView(buf); dv.setUint32(0, Math.floor(step / 2 ** 32)); dv.setUint32(4, step >>> 0);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, buf)); const o = sig[19] & 15;
  return String((((sig[o] & 127) << 24) | (sig[o + 1] << 16) | (sig[o + 2] << 8) | sig[o + 3]) % 1e6).padStart(6, '0');
}
async function totpOk(secret, code) {
  code = String(code || '').replace(/\s/g, ''); if (!/^\d{6}$/.test(code) || !secret) return false;
  const t = Math.floor(Date.now() / 30000);
  for (const d of [-1, 0, 1]) if (safeEqual(await totpAt(secret, t + d), code)) return true;
  return false;
}

// ---------------------------------------------------------------- Dateien (in D1, in Stücken)
const CHUNK = 900 * 1024, MAX_FILE = 20 * 1024 * 1024;
const SAFE_INLINE = /^(image\/(png|jpe?g|gif|webp|avif)|video\/(mp4|webm)|audio\/(mpeg|wav|ogg|mp4)|application\/pdf)$/;

// ---------------------------------------------------------------- Wochenbericht
async function buildReport(env) {
  const since = new Date(Date.now() - 7 * 864e5), sIso = since.toISOString(), sDay = sIso.slice(0, 10), today = now().slice(0, 10);
  const nextWeek = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const q = (sql, ...b) => env.DB.prepare(sql).bind(...b).all().then((r) => r.results);
  const [published, planned, streams, kpis, clips, reqs, deals, ideas] = await Promise.all([
    q("SELECT id,title,platform FROM posts WHERE status='live' AND updated_at>=? ORDER BY updated_at DESC", sIso),
    q("SELECT id,title,platform,date,time,status FROM posts WHERE date>? AND date<=? ORDER BY date,time", today, nextWeek),
    q('SELECT * FROM streams WHERE date>=? ORDER BY date', sDay),
    q('SELECT * FROM kpis ORDER BY date'),
    q("SELECT status FROM clips"),
    q("SELECT id FROM requests WHERE created_at>=?", sIso),
    q("SELECT partner,end FROM deals WHERE status='aktiv'"),
    q("SELECT id FROM ideas WHERE created_at>=?", sIso)
  ]);
  const by = {}; kpis.forEach((k) => (by[k.platform] = by[k.platform] || []).push(k));
  const growth = Object.entries(by).map(([p, a]) => { const last = a[a.length - 1]; const base = [...a].reverse().find((k) => k.date <= sDay) || a[0]; return { platform: p, followers: last.followers, delta: last.followers - base.followers }; });
  const mins = streams.reduce((s, x) => s + (x.duration_min || 0), 0);
  return {
    from: sDay, to: today, published, planned,
    streams: { count: streams.length, hours: Math.round(mins / 6) / 10, peak: Math.max(0, ...streams.map((x) => x.peak || 0)), new_followers: streams.reduce((s, x) => s + (x.new_followers || 0), 0), list: streams },
    growth, clips: { offen: clips.filter((c) => c.status === 'offen').length, schnitt: clips.filter((c) => c.status === 'schnitt').length, fertig: clips.filter((c) => c.status === 'fertig').length },
    requests: reqs.length, ideas: ideas.length, deals_ending: deals.filter((d) => d.end && d.end <= nextWeek && d.end >= today)
  };
}
function reportText(r) {
  const l = [`📅 **${r.from} bis ${r.to}**`, '', `✅ **${r.published.length}** Beiträge veröffentlicht`, `🗓️ **${r.planned.length}** Beiträge für die nächsten 7 Tage geplant`,
    `🎮 **${r.streams.count}** Streams · ${r.streams.hours} Std. · Peak ${r.streams.peak} · +${r.streams.new_followers} Follower`,
    `✂️ Clips: ${r.clips.offen} offen · ${r.clips.schnitt} im Schnitt · ${r.clips.fertig} fertig`, `💡 ${r.ideas} neue Ideen · 📨 ${r.requests} neue Anfragen`];
  if (r.growth.length) l.push('', '📈 ' + r.growth.map((g) => `${g.platform}: ${g.followers} (${g.delta >= 0 ? '+' : ''}${g.delta})`).join(' · '));
  if (r.deals_ending.length) l.push('', '⚠️ Deals enden bald: ' + r.deals_ending.map((d) => `${d.partner} (${d.end})`).join(', '));
  return l.join('\n');
}
async function publicLimit(env, req, kind, max, minutes) {
  const ipH = await sha256(clientIp(req) + '|pub|' + (env.SETUP_KEY || 'gf'));
  const since = new Date(Date.now() - minutes * 60000).toISOString();
  const r = await env.DB.prepare('SELECT COUNT(*) n FROM public_hits WHERE ip_hash=? AND kind=? AND at>?').bind(ipH, kind, since).first();
  if (r.n >= max) throw new HttpError('Zu viele Anfragen. Bitte später nochmal.', 429);
  await env.DB.batch([env.DB.prepare('INSERT INTO public_hits (ip_hash,kind,at) VALUES (?,?,?)').bind(ipH, kind, now()), env.DB.prepare('DELETE FROM public_hits WHERE at<?').bind(new Date(Date.now() - 864e5).toISOString())]);
}

// ---------------------------------------------------------------- Zuschauer, Fragger-Coins, Clip-Galerie
const BOTS = ['nightbot', 'streamelements', 'streamlabs', 'moobot', 'fossabot', 'wizebot', 'soundalerts', 'sery_bot', 'commanderroot', 'lurxx', 'anotherttvviewer', 'streamstickers', 'kofistreambot', 'pokemoncommunitygame', 'blerp', 'own3d', 'tangiabot'];
async function setRaw(env, key, val) {
  await env.DB.prepare('INSERT INTO settings (key,value,updated_at) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at').bind(key, JSON.stringify(val), now()).run();
}
async function getRaw(env, key, def) {
  const r = await env.DB.prepare('SELECT value FROM settings WHERE key=?').bind(key).first();
  if (!r) return structuredClone(def); try { return { ...structuredClone(def), ...JSON.parse(r.value) }; } catch { return structuredClone(def); }
}
const VCFG = { show: true, coin_name: 'Fragger-Coins', per_min: 1, bonus_follow: 50, bonus_sub: 500, bonus_gift: 250, bonus_raid: 200, bits_coins: 1, bots: [] };
const GCFG = { show: true, hidden: [] };
async function trackViewers(env, tw, streamRowId) {
  const i = await getInteg(env), cfg = await getRaw(env, 'viewers_cfg', VCFG);
  if (!i.bc_refresh || !(i.bc_scopes || []).includes('moderator:read:chatters')) return { skipped: 'scope' };
  const list = []; let cursor = '';
  for (let k = 0; k < 10; k++) {
    const j = await helixBC(env, `chat/chatters?broadcaster_id=${i.bc_id}&moderator_id=${i.bc_id}&first=1000${cursor ? '&after=' + cursor : ''}`);
    list.push(...(j.data || [])); cursor = j.pagination?.cursor; if (!cursor) break;
  }
  const skip = new Set([...BOTS, ...(cfg.bots || []).map((b) => String(b).toLowerCase()), (i.bc_login || '').toLowerCase(), (tw.login || '').toLowerCase()]);
  const t = now(), add = Math.max(0, Math.round(5 * (+cfg.per_min || 1))), sid = streamRowId || 0;
  const rows = list.filter((c) => c.user_login && !skip.has(c.user_login.toLowerCase()) && !/bot$/i.test(c.user_login));
  const stmts = rows.map((c) => env.DB.prepare(`INSERT INTO viewers (login,user_id,name,coins,minutes,streams,last_stream_id,first_seen,last_seen) VALUES (?,?,?,?,5,1,?,?,?)
    ON CONFLICT(login) DO UPDATE SET user_id=excluded.user_id, name=excluded.name, coins=coins+?, minutes=minutes+5, streams=streams+(CASE WHEN COALESCE(last_stream_id,0)<>? THEN 1 ELSE 0 END), last_stream_id=?, last_seen=?`)
    .bind(c.user_login.toLowerCase(), c.user_id, c.user_name || c.user_login, add, sid, t, t, add, sid, sid, t));
  for (let k = 0; k < stmts.length; k += 80) await env.DB.batch(stmts.slice(k, k + 80));
  return { counted: rows.length };
}
async function eventBonuses(env) {
  const cfg = await getRaw(env, 'viewers_cfg', VCFG), st = await getRaw(env, 'viewers_state', { last_ev: 0 });
  if (!st.last_ev) { const mx = await env.DB.prepare('SELECT MAX(id) m FROM twitch_events').first(); st.last_ev = mx?.m || 0; await setRaw(env, 'viewers_state', st); return; }
  const ev = (await env.DB.prepare('SELECT * FROM twitch_events WHERE id>? ORDER BY id LIMIT 300').bind(st.last_ev).all()).results;
  if (!ev.length) return;
  const t = now(), stmts = [];
  const give = (login, name, uid, n) => { if (!login || !n) return; stmts.push(env.DB.prepare(`INSERT INTO viewers (login,user_id,name,coins,minutes,streams,first_seen,last_seen) VALUES (?,?,?,?,0,0,?,?) ON CONFLICT(login) DO UPDATE SET coins=coins+?, last_seen=?`).bind(String(login).toLowerCase(), uid || null, name || login, n, t, t, n, t)); };
  for (const e of ev) { let d = {}; try { d = JSON.parse(e.data || '{}'); } catch {}
    if (e.type === 'channel.follow') give(d.user_login, d.user_name, d.user_id, +cfg.bonus_follow);
    else if (e.type === 'channel.subscribe' && !d.is_gift) give(d.user_login, d.user_name, d.user_id, +cfg.bonus_sub);
    else if (e.type === 'channel.subscription.message') give(d.user_login, d.user_name, d.user_id, +cfg.bonus_sub);
    else if (e.type === 'channel.subscription.gift' && !d.is_anonymous) give(d.user_login, d.user_name, d.user_id, (+cfg.bonus_gift) * (d.total || 1));
    else if (e.type === 'channel.cheer' && !d.is_anonymous) give(d.user_login, d.user_name, d.user_id, Math.round((d.bits || 0) * (+cfg.bits_coins || 0)));
    else if (e.type === 'channel.raid') give(d.from_broadcaster_user_login, d.from_broadcaster_user_name, d.from_broadcaster_user_id, +cfg.bonus_raid);
  }
  for (let k = 0; k < stmts.length; k += 80) await env.DB.batch(stmts.slice(k, k + 80));
  st.last_ev = ev[ev.length - 1].id; await setRaw(env, 'viewers_state', st);
}
let clipCache = null;
async function topClips(env, force = false) {
  if (!force && clipCache && Date.now() - clipCache.t < 600000) return clipCache.d;
  const tw = await twitch(env); if (!tw || tw.error) return [];
  // Ohne Zeitraum liefert Twitch die meistgesehenen Clips aller Zeiten (mit started_at allein nur 1 Woche!)
  const j = await helixApp(env, `clips?broadcaster_id=${tw.user_id}&first=100`);
  const games = {};
  const d = (j.data || []).map((c) => ({ id: c.id, title: c.title, views: c.view_count, duration: Math.round(c.duration || 0), creator: c.creator_name, created_at: c.created_at, game_id: c.game_id, thumb: c.thumbnail_url, url: c.url }));
  const gids = [...new Set(d.map((c) => c.game_id).filter(Boolean))].slice(0, 20);
  if (gids.length) { try { const g = await helixApp(env, 'games?' + gids.map((x) => 'id=' + x).join('&')); for (const x of g.data || []) games[x.id] = x.name; } catch {} }
  for (const c of d) c.game = mapGame(games[c.game_id] || '') || games[c.game_id] || '';
  d.sort((a, b) => b.views - a.views);
  clipCache = { t: Date.now(), d };
  return d;
}
const IMG_OK = (h) => h === 'static-cdn.jtvnw.net' || h.endsWith('.jtvnw.net') || h === 'clips-media-assets2.twitch.tv';
const pimg = (u) => (u ? '/api/public/img?u=' + encodeURIComponent(u) : '');
async function imgProxy(u, ttl) {
  let x; try { x = new URL(u); } catch { throw new HttpError('Ungültiges Bild.', 400); }
  if (x.protocol !== 'https:' || !IMG_OK(x.hostname)) throw new HttpError('Bildquelle nicht erlaubt.', 403);
  const r = await fetch(x.toString(), { cf: { cacheTtl: ttl, cacheEverything: true } });
  const ct = r.headers.get('Content-Type') || '';
  if (!r.ok || !/^image\/(jpeg|png|webp|gif)$/.test(ct.split(';')[0])) throw new HttpError('Bild nicht gefunden.', 404);
  return new Response(r.body, { headers: { 'Content-Type': ct, 'Cache-Control': `public, max-age=${ttl}`, 'X-Content-Type-Options': 'nosniff' } });
}
const vPub = (v, rank) => ({ name: v.name || v.login, login: v.login, coins: v.coins, minutes: v.minutes, streams: v.streams, first_seen: v.first_seen, rank });

// ---------------------------------------------------------------- Routen
async function route(req, env, url, ctx) {
  const p = url.pathname.replace(/\/+$/, ''), m = req.method;
  const seg = p.split('/').slice(2); // nach /api
  await ensureSchema(env.DB);
  // Twitch EventSub (von Twitch signiert)
  if (p === '/api/twitch/eventsub' && m === 'POST') {
    const body = await req.text(), i = await getInteg(env);
    if (!(await esVerify(req, i.es_secret, body))) return new Response('bad signature', { status: 403 });
    const j = JSON.parse(body), kind = req.headers.get('Twitch-Eventsub-Message-Type');
    if (kind === 'webhook_callback_verification') return new Response(j.challenge, { headers: { 'Content-Type': 'text/plain' } });
    if (kind === 'notification') {
      const type = j.subscription?.type, e = j.event || {};
      if (type === 'stream.online' || type === 'stream.offline') { ctx.waitUntil(new Promise((r) => setTimeout(r, type === 'stream.online' ? 20000 : 5000)).then(() => autoTrack(env, ctx)).catch(() => {})); return new Response('ok'); }
      const name = e.user_name || e.from_broadcaster_user_name || (e.is_anonymous ? 'Anonym' : '');
      if (type === 'channel.channel_points_custom_reward_redemption.add' && e.status === 'fulfilled') e._auto = 1;
      try { await env.DB.prepare('INSERT INTO twitch_events (msg_id,type,user_name,data,created_at) VALUES (?,?,?,?,?)').bind(req.headers.get('Twitch-Eventsub-Message-Id'), type, name, JSON.stringify(e), now()).run(); } catch {}
      await env.DB.prepare('DELETE FROM twitch_events WHERE id NOT IN (SELECT id FROM twitch_events ORDER BY id DESC LIMIT 500)').run();
      const txt = { 'channel.raid': `🚀 **${name}** raidet mit ${e.viewers} Zuschauern!`, 'channel.subscribe': e.is_gift ? null : `⭐ **${name}** hat abonniert (Tier ${String(e.tier || '1000')[0]})`, 'channel.subscription.message': `⭐ **${name}** abonniert seit ${e.cumulative_months} Monaten${e.message?.text ? ': „' + e.message.text + '“' : ''}`, 'channel.subscription.gift': `🎁 **${name}** verschenkt ${e.total} Subs`, 'channel.cheer': `💎 **${name}** cheert ${e.bits} Bits${e.message ? ': „' + e.message + '“' : ''}` }[type];
      if (txt) await notify(env, ctx, { title: 'Twitch-Event', text: txt, color: 0xa970ff });
    }
    return new Response('ok');
  }
  // Rückkehr vom Twitch-Login (ohne Session-Cookie, über state gesichert)
  if (p === '/api/twitch/callback' && m === 'GET') {
    const back = (msg) => Response.redirect(url.origin + '/admin/#integ?tw=' + encodeURIComponent(msg), 302);
    const st = await env.DB.prepare("SELECT value FROM settings WHERE key='tw_state'").first();
    let state = null; try { state = JSON.parse(st?.value || 'null'); } catch {}
    if (!state || !safeEqual(state.state, url.searchParams.get('state') || '') || state.exp < Date.now()) return back('Sitzung abgelaufen – bitte nochmal verbinden.');
    await env.DB.prepare("DELETE FROM settings WHERE key='tw_state'").run();
    if (url.searchParams.get('error')) return back('Abgebrochen.');
    const i = await getInteg(env);
    const r = await fetch('https://id.twitch.tv/oauth2/token', { method: 'POST', body: new URLSearchParams({ client_id: i.twitch_client_id, client_secret: i.twitch_client_secret, code: url.searchParams.get('code') || '', grant_type: 'authorization_code', redirect_uri: url.origin + '/api/twitch/callback' }) });
    const j = await r.json();
    if (!j.access_token) return back('Twitch hat die Anmeldung abgelehnt: ' + (j.message || 'unbekannt'));
    const v = await (await fetch('https://id.twitch.tv/oauth2/validate', { headers: { Authorization: 'OAuth ' + j.access_token } })).json();
    const want = (i.twitch_login || 'g_fragger').toLowerCase();
    if ((v.login || '').toLowerCase() !== want) return back(`Falsches Konto (${v.login}). Bitte mit dem Twitch-Konto „${want}“ anmelden.`);
    Object.assign(i, { bc_token: j.access_token, bc_refresh: j.refresh_token, bc_exp: Date.now() + j.expires_in * 1000, bc_id: v.user_id, bc_login: v.login, bc_scopes: v.scopes || [], site_origin: url.origin });
    await saveInteg(env, i);
    await log(env, state.uid, 'Twitch-Broadcaster verbunden', v.login);
    const es = await setupEventSub(env);
    return back(es.skipped ? 'ok' : `ok:${es.ok}/${es.ok + es.fail}`);
  }
  if (m !== 'GET' && m !== 'HEAD' && req.headers.get('X-GF') !== '1') throw new HttpError('Ungültige Anfrage.', 403);

  // ---- öffentlich
  if (p === '/api/public' && m === 'GET') {
    const [schedule, socials, team, announcement, about] = await Promise.all(['schedule', 'socials', 'team', 'announcement', 'about'].map((k) => getSetting(env.DB, k)));
    const news = (await env.DB.prepare('SELECT id,title,text,pinned,created_at FROM news WHERE published=1 ORDER BY pinned DESC, created_at DESC LIMIT 6').all()).results;
    const ranks = [];
    for (const g of GAMES) { const r = await env.DB.prepare('SELECT game,rank,points,date FROM ranks WHERE public=1 AND game=? ORDER BY date DESC, id DESC LIMIT 1').bind(g).first(); if (r) ranks.push(r); }
    const ga = await env.DB.prepare("SELECT id,title,prize,text,ends,winner FROM giveaways WHERE active=1 ORDER BY id DESC LIMIT 1").first();
    if (ga) ga.entries = (await env.DB.prepare('SELECT COUNT(*) n FROM entries WHERE giveaway_id=?').bind(ga.id).first()).n;
    const tw = await twitchLive(env), vcfg = await getRaw(env, 'viewers_cfg', VCFG), gcfg = await getRaw(env, 'gallery', GCFG);
    const twitchPub = tw && !tw.error ? { live: tw.live, title: tw.title, game: tw.game, game_name: mapGame(tw.game) || tw.game, viewers: tw.viewers, followers: tw.followers, started_at: tw.started_at, login: tw.login, preview: tw.live ? '/api/public/preview.jpg?t=' + Math.floor(Date.now() / 60000) : '' } : null;
    const features = { clips: !!gcfg.show && !!tw && !tw.error, viewers: !!vcfg.show, coin_name: vcfg.coin_name, coin: { per_min: vcfg.per_min, bonus_follow: vcfg.bonus_follow, bonus_raid: vcfg.bonus_raid, bonus_sub: vcfg.bonus_sub } };
    return json({ features, schedule, socials, team, announcement: announcement.active ? announcement : null, about, news, ranks, giveaway: ga || null, twitch: twitchPub }, 200, { 'Cache-Control': 'public, max-age=30' });
  }
  // Öffentlicher, geheimer Link für eigene OBS-Medien (Bilder, GIFs, Videos, Sounds)
  if (seg[0] === 'public' && seg[1] === 'f' && seg[2] && (m === 'GET' || m === 'HEAD')) {
    const tok = String(seg[2]).replace(/\.[a-z0-9]+$/i, '');
    if (!/^[a-f0-9]{32,64}$/.test(tok)) throw new HttpError('Nicht gefunden.', 404);
    const f = await env.DB.prepare('SELECT * FROM files WHERE pub=?').bind(tok).first();
    if (!f || !/^(image\/(png|jpeg|gif|webp|avif)|video\/(mp4|webm|quicktime)|audio\/(mpeg|mp3|ogg|wav|x-wav|webm|aac|mp4))$/.test(f.type || '')) throw new HttpError('Nicht gefunden.', 404);
    const H = { 'Content-Type': f.type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox", 'Access-Control-Allow-Origin': '*' };
    if (m === 'HEAD') return new Response(null, { headers: { ...H, 'Content-Length': String(f.size) } });
    const rows = (await env.DB.prepare('SELECT data FROM file_chunks WHERE file_id=? ORDER BY idx').bind(f.id).all()).results;
    const out = new Uint8Array(f.size); let o = 0; for (const r of rows) { const d = new Uint8Array(r.data); out.set(d, o); o += d.length; }
    const rg = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('Range') || '');
    if (rg) { let a = rg[1] === '' ? f.size - +rg[2] : +rg[1], b = rg[1] === '' || rg[2] === '' ? f.size - 1 : Math.min(+rg[2], f.size - 1); a = Math.max(0, a);
      if (a > b || a >= f.size) return new Response(null, { status: 416, headers: { ...H, 'Content-Range': `bytes */${f.size}` } });
      return new Response(out.slice(a, b + 1), { status: 206, headers: { ...H, 'Content-Range': `bytes ${a}-${b}/${f.size}`, 'Content-Length': String(b - a + 1) } }); }
    return new Response(out, { headers: { ...H, 'Content-Length': String(f.size) } });
  }
  if (p === '/api/public/preview.jpg' && m === 'GET') {
    const tw = await twitch(env); if (!tw || tw.error) throw new HttpError('Kein Twitch.', 404);
    return imgProxy(`https://static-cdn.jtvnw.net/previews-ttv/live_user_${encodeURIComponent(tw.login)}-1280x720.jpg`, 60);
  }
  if (p === '/api/public/img' && m === 'GET') return imgProxy(url.searchParams.get('u') || '', 3600);
  if (p === '/api/public/clips' && m === 'GET') {
    const g = await getRaw(env, 'gallery', GCFG); if (!g.show) return json({ clips: [] });
    const hid = new Set(g.hidden || []);
    const clips = (await topClips(env)).filter((c) => !hid.has(c.id)).slice(0, 18).map((c) => ({ ...c, thumb: pimg(c.thumb), game_id: undefined }));
    return json({ clips }, 200, { 'Cache-Control': 'public, max-age=120' });
  }
  if (p === '/api/public/leaderboard' && m === 'GET') {
    const cfg = await getRaw(env, 'viewers_cfg', VCFG); if (!cfg.show) return json({ top: [], total: 0 });
    const top = (await env.DB.prepare('SELECT * FROM viewers WHERE hidden=0 ORDER BY coins DESC, minutes DESC LIMIT 10').all()).results.map((v, k) => vPub(v, k + 1));
    const total = (await env.DB.prepare('SELECT COUNT(*) n FROM viewers WHERE hidden=0').first()).n;
    return json({ top, total, coin_name: cfg.coin_name }, 200, { 'Cache-Control': 'public, max-age=60' });
  }
  if (p === '/api/public/viewer' && m === 'GET') {
    const cfg = await getRaw(env, 'viewers_cfg', VCFG); if (!cfg.show) throw new HttpError('Profile sind gerade aus.', 404);
    const name = str(url.searchParams.get('name'), 30).replace(/^@/, '').toLowerCase();
    if (!/^[a-z0-9_]{3,25}$/.test(name)) throw new HttpError('Bitte gib einen gültigen Twitch-Namen ein.');
    await publicLimit(env, req, 'viewer', 40, 10);
    const v = await env.DB.prepare('SELECT * FROM viewers WHERE login=? AND hidden=0').bind(name).first();
    if (!v) return json({ found: false });
    const rank = (await env.DB.prepare('SELECT COUNT(*) n FROM viewers WHERE hidden=0 AND (coins>? OR (coins=? AND minutes>?))').bind(v.coins, v.coins, v.minutes).first()).n + 1;
    const total = (await env.DB.prepare('SELECT COUNT(*) n FROM viewers WHERE hidden=0').first()).n;
    let follow_at = v.follow_at;
    if (v.user_id && (!v.follow_checked || Date.now() - new Date(v.follow_checked) > 864e5)) {
      try { const i = await getInteg(env); if (i.bc_refresh) { const j = await helixBC(env, `channels/followers?broadcaster_id=${i.bc_id}&user_id=${v.user_id}`); follow_at = j.data?.[0]?.followed_at || null;
        await env.DB.prepare('UPDATE viewers SET follow_at=?, follow_checked=? WHERE login=?').bind(follow_at, now(), v.login).run(); } } catch {}
    }
    return json({ found: true, viewer: { ...vPub(v, rank), follow_at, total }, coin_name: cfg.coin_name });
  }
  if (p === '/api/public/contact' && m === 'POST') {
    const b = await readBody(req);
    if (b.website) return json({ ok: true }); // Honeypot
    const name = str(b.name, 80), email = str(b.email, 160), message = str(b.message, 3000), kind = str(b.kind, 40);
    if (name.length < 2) throw new HttpError('Bitte gib deinen Namen an.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new HttpError('Bitte gib eine gültige E-Mail-Adresse an.');
    if (message.length < 10) throw new HttpError('Die Nachricht ist zu kurz.');
    await publicLimit(env, req, 'contact', 3, 60);
    await env.DB.prepare('INSERT INTO requests (name,email,kind,message,status,created_at) VALUES (?,?,?,?,?,?)').bind(name, email, kind, message, 'neu', now()).run();
    await notify(env, ctx, { title: 'Neue Anfrage: ' + (kind || 'Kontakt'), text: `**${name}** (${email})\n\n${message.slice(0, 600)}`, color: 0x3fe3ff });
    return json({ ok: true });
  }
  if (p === '/api/public/giveaway' && m === 'POST') {
    const b = await readBody(req);
    if (b.website) return json({ ok: true });
    const name = str(b.name, 40).replace(/^@/, '');
    if (!/^[A-Za-z0-9_]{3,25}$/.test(name)) throw new HttpError('Bitte gib deinen Twitch-Namen an (3–25 Zeichen, nur Buchstaben, Zahlen, _).');
    const ga = await env.DB.prepare('SELECT * FROM giveaways WHERE active=1 ORDER BY id DESC LIMIT 1').first();
    if (!ga || ga.winner) throw new HttpError('Gerade läuft kein Giveaway.', 404);
    if (ga.ends && ga.ends < now().slice(0, 10)) throw new HttpError('Das Giveaway ist schon vorbei.', 410);
    await publicLimit(env, req, 'giveaway', 5, 60);
    const dup = await env.DB.prepare('SELECT id FROM entries WHERE giveaway_id=? AND name=? COLLATE NOCASE').bind(ga.id, name).first();
    if (dup) throw new HttpError('Mit diesem Namen bist du schon dabei. Viel Glück!', 409);
    await env.DB.prepare('INSERT INTO entries (giveaway_id,name,created_at) VALUES (?,?,?)').bind(ga.id, name, now()).run();
    return json({ ok: true });
  }
  if (p === '/api/setup' && m === 'GET') {
    const n = await env.DB.prepare('SELECT COUNT(*) n FROM users').first();
    return json({ needed: n.n === 0, keySet: !!env.SETUP_KEY });
  }
  if (p === '/api/setup' && m === 'POST') {
    const n = await env.DB.prepare('SELECT COUNT(*) n FROM users').first();
    if (n.n > 0) throw new HttpError('Die Einrichtung ist schon erledigt.', 409);
    if (!env.SETUP_KEY) throw new HttpError('SETUP_KEY ist in Cloudflare nicht gesetzt. Siehe Anleitung.', 500);
    const b = await readBody(req);
    if (!safeEqual(str(b.key, 200), env.SETUP_KEY)) throw new HttpError('Der Einrichtungsschlüssel ist falsch.', 403);
    const name = str(b.name, 30), pw = String(b.password || '');
    if (!/^[\w.\- ]{2,30}$/.test(name)) throw new HttpError('Name: 2–30 Zeichen (Buchstaben, Zahlen, . _ -).');
    if (pw.length < 8) throw new HttpError('Passwort: mindestens 8 Zeichen.');
    await env.DB.prepare('INSERT INTO users (name,display,pass_hash,role,title,color,created_at) VALUES (?,?,?,?,?,?,?)').bind(name, name, await hashPassword(pw), 'owner', 'Streamer', COLORS[0], now()).run();
    return json({ ok: true });
  }
  if (p === '/api/login' && m === 'POST') {
    const ipH = await sha256(clientIp(req) + '|' + (env.SETUP_KEY || 'gf'));
    const since = new Date(Date.now() - 15 * 60000).toISOString();
    const f = await env.DB.prepare('SELECT COUNT(*) n FROM login_fails WHERE ip_hash=? AND at>?').bind(ipH, since).first();
    if (f.n >= 8) throw new HttpError('Zu viele Versuche. Warte 15 Minuten.', 429);
    const b = await readBody(req);
    const u = await env.DB.prepare('SELECT * FROM users WHERE name=?').bind(str(b.name, 30)).first();
    if (!u || !u.active || !(await verifyPassword(String(b.password || ''), u.pass_hash))) {
      await env.DB.prepare('INSERT INTO login_fails (ip_hash,at) VALUES (?,?)').bind(ipH, now()).run();
      throw new HttpError('Name oder Passwort falsch.', 401);
    }
    if (u.totp_on) {
      if (!b.code) return json({ need2fa: true });
      if (!(await totpOk(u.totp_secret, b.code))) { await env.DB.prepare('INSERT INTO login_fails (ip_hash,at) VALUES (?,?)').bind(ipH, now()).run(); throw new HttpError('Der 2FA-Code stimmt nicht.', 401); }
    }
    const tok = [...crypto.getRandomValues(new Uint8Array(32))].map((x) => x.toString(16).padStart(2, '0')).join('');
    const exp = new Date(Date.now() + SESSION_HOURS * 3600e3).toISOString();
    await env.DB.batch([
      env.DB.prepare('INSERT INTO sessions (token_hash,user_id,expires_at) VALUES (?,?,?)').bind(await sha256(tok), u.id, exp),
      env.DB.prepare('UPDATE users SET last_login=? WHERE id=?').bind(now(), u.id),
      env.DB.prepare('DELETE FROM sessions WHERE expires_at<?').bind(now()),
      env.DB.prepare('DELETE FROM login_fails WHERE at<?').bind(since)
    ]);
    await log(env, u.id, 'Eingeloggt');
    return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie(req, tok, SESSION_HOURS * 3600) });
  }
  if (p === '/api/logout' && m === 'POST') {
    const tok = cookieOf(req, COOKIE);
    if (tok) await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await sha256(tok)).run();
    return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie(req, '', 0) });
  }

  // ---- ab hier eingeloggt
  // ---- OBS-Brücke mit Dauer-Link (Browser-Quelle in OBS, ohne Login)
  if (p === '/api/obs/ws' && m === 'GET' && url.searchParams.get('key')) {
    if (req.headers.get('Upgrade') !== 'websocket') throw new HttpError('Nur per WebSocket.', 426);
    const origin = req.headers.get('Origin');
    if (origin && origin !== url.origin) throw new HttpError('Ungültige Herkunft.', 403);
    if (!env.OBS) throw new HttpError('OBS-Relay fehlt.', 500);
    const k = await getRaw(env, 'obs_key', {});
    const given = await sha256(String(url.searchParams.get('key')).slice(0, 100));
    if (!k.hash || !safeEqual(k.hash, given)) throw new HttpError('Dieser OBS-Link ist ungültig oder wurde gesperrt.', 403);
    const h = new Headers(req.headers); h.set('X-Role', 'bridge'); h.set('X-User', 'OBS (fester Link)'); h.set('X-Uid', '0');
    return env.OBS.get(env.OBS.idFromName('main')).fetch(url.origin + '/relay', { headers: h });
  }
  const u = await requireUser(req, env);
  // ---- OBS-Fernsteuerung (WebSocket über Durable Object)
  if (p === '/api/obs/ws' && m === 'GET') {
    if (req.headers.get('Upgrade') !== 'websocket') throw new HttpError('Nur per WebSocket.', 426);
    const origin = req.headers.get('Origin');
    if (origin && origin !== url.origin) throw new HttpError('Ungültige Herkunft.', 403);
    if (!env.OBS) throw new HttpError('OBS-Relay fehlt in wrangler.toml (durable_objects).', 500);
    const role = url.searchParams.get('role') === 'bridge' ? 'bridge' : 'ctl';
    if (!['owner', 'admin'].includes(u.role)) throw new HttpError('OBS steuern dürfen nur Owner und Admins.', 403);
    if (role === 'ctl' && (await getRaw(env, 'obs_key', {})).paused) throw new HttpError('OBS-Fernsteuerung ist pausiert.', 423);
    const h = new Headers(req.headers); h.set('X-Role', role); h.set('X-User', (u.display || u.name).slice(0, 40)); h.set('X-Uid', String(u.id));
    return env.OBS.get(env.OBS.idFromName('main')).fetch(url.origin + '/relay', { headers: h });
  }
  if (p === '/api/obs/key' && m === 'GET') {
    if (!['owner', 'admin'].includes(u.role)) throw new HttpError('Keine Berechtigung.', 403);
    const k = await getRaw(env, 'obs_key', {});
    return json({ exists: !!k.hash, created_at: k.created_at || null, created_by: k.created_by || null, paused: !!k.paused });
  }
  if (p === '/api/obs/key' && m === 'POST') {
    await requireUser(req, env, 'owner');
    const tok = [...crypto.getRandomValues(new Uint8Array(24))].map((x) => x.toString(16).padStart(2, '0')).join('');
    const old = await getRaw(env, 'obs_key', {});
    await setRaw(env, 'obs_key', { hash: await sha256(tok), created_at: now(), created_by: u.display || u.name, paused: !!old.paused });
    if (env.OBS && old.hash) await env.OBS.get(env.OBS.idFromName('main')).fetch(url.origin + '/kick?who=bridge');
    await log(env, u.id, 'OBS-Link erzeugt', '');
    return json({ ok: true, key: tok });
  }
  if (p === '/api/obs/key' && m === 'DELETE') {
    await requireUser(req, env, 'owner');
    const old = await getRaw(env, 'obs_key', {});
    await setRaw(env, 'obs_key', { paused: !!old.paused });
    if (env.OBS) await env.OBS.get(env.OBS.idFromName('main')).fetch(url.origin + '/kick?who=bridge');
    await log(env, u.id, 'OBS-Link gesperrt', '');
    return json({ ok: true });
  }
  if (p === '/api/obs/pause' && m === 'PUT') {
    await requireUser(req, env, 'owner');
    const b = await readBody(req), k = await getRaw(env, 'obs_key', {});
    k.paused = !!b.paused; await setRaw(env, 'obs_key', k);
    if (k.paused && env.OBS) await env.OBS.get(env.OBS.idFromName('main')).fetch(url.origin + '/kick?who=ctl');
    await log(env, u.id, k.paused ? 'OBS-Fernsteuerung pausiert' : 'OBS-Fernsteuerung aktiv', '');
    return json({ ok: true, paused: k.paused });
  }
  if (p === '/api/obs/status' && m === 'GET') {
    if (!env.OBS) return json({ online: false, missing: true });
    const r = await env.OBS.get(env.OBS.idFromName('main')).fetch(url.origin + '/status');
    return json(await r.json());
  }
  if (p === '/api/me' && m === 'GET') return json({ me: publicUser(u) });
  if (p === '/api/me' && m === 'PUT') {
    const b = await readBody(req);
    const display = str(b.display, 30) || u.name, color = V.color()(b.color);
    await env.DB.prepare('UPDATE users SET display=?, color=? WHERE id=?').bind(display, color, u.id).run();
    return json({ ok: true });
  }
  if (p === '/api/me/password' && m === 'POST') {
    const b = await readBody(req);
    const row = await env.DB.prepare('SELECT pass_hash FROM users WHERE id=?').bind(u.id).first();
    if (!(await verifyPassword(String(b.old || ''), row.pass_hash))) throw new HttpError('Altes Passwort stimmt nicht.', 403);
    if (String(b.password || '').length < 8) throw new HttpError('Neues Passwort: mindestens 8 Zeichen.');
    await env.DB.prepare('UPDATE users SET pass_hash=? WHERE id=?').bind(await hashPassword(String(b.password)), u.id).run();
    await log(env, u.id, 'Passwort geändert');
    return json({ ok: true });
  }
  if (p === '/api/me/2fa/setup' && m === 'POST') {
    const secret = b32enc(crypto.getRandomValues(new Uint8Array(20)));
    await env.DB.prepare('UPDATE users SET totp_pending=? WHERE id=?').bind(secret, u.id).run();
    const label = encodeURIComponent('G_Fragger Panel:' + u.name);
    return json({ secret, uri: `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent('G_Fragger Panel')}&digits=6&period=30` });
  }
  if (p === '/api/me/2fa/enable' && m === 'POST') {
    const b = await readBody(req);
    if (!u.totp_pending || !(await totpOk(u.totp_pending, b.code))) throw new HttpError('Der Code stimmt nicht. Prüf die Uhrzeit am Handy und versuch es nochmal.');
    await env.DB.prepare('UPDATE users SET totp_secret=totp_pending, totp_pending=NULL, totp_on=1 WHERE id=?').bind(u.id).run();
    await log(env, u.id, '2-Faktor-Login aktiviert');
    return json({ ok: true });
  }
  if (p === '/api/me/2fa/disable' && m === 'POST') {
    const b = await readBody(req);
    const row = await env.DB.prepare('SELECT pass_hash FROM users WHERE id=?').bind(u.id).first();
    if (!(await verifyPassword(String(b.password || ''), row.pass_hash))) throw new HttpError('Passwort stimmt nicht.', 403);
    await env.DB.prepare('UPDATE users SET totp_secret=NULL, totp_pending=NULL, totp_on=0 WHERE id=?').bind(u.id).run();
    await log(env, u.id, '2-Faktor-Login deaktiviert');
    return json({ ok: true });
  }
  if (p === '/api/twitch' && m === 'GET') return json({ twitch: await twitch(env, url.searchParams.has('fresh')) });
  if (p === '/api/twitch/connect' && m === 'GET') {
    await requireUser(req, env, 'owner');
    const i = await getInteg(env);
    if (!i.twitch_client_id || !i.twitch_client_secret) throw new HttpError('Erst Client-ID und Secret speichern.');
    const state = [...crypto.getRandomValues(new Uint8Array(24))].map((x) => x.toString(16).padStart(2, '0')).join('');
    await env.DB.prepare("INSERT INTO settings (key,value,updated_at) VALUES ('tw_state',?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at").bind(JSON.stringify({ state, uid: u.id, exp: Date.now() + 15 * 60000 }), now()).run();
    const q = new URLSearchParams({ response_type: 'code', client_id: i.twitch_client_id, redirect_uri: url.origin + '/api/twitch/callback', scope: BC_SCOPES.join(' '), state, force_verify: 'true' });
    return Response.redirect('https://id.twitch.tv/oauth2/authorize?' + q, 302);
  }
  if (p === '/api/twitch/manager' && m === 'GET') {
    const i = await getInteg(env), tw = await twitchLive(env, url.searchParams.has('fresh'));
    const out = { twitch: tw, connected: !!i.bc_refresh, bc_login: i.bc_login || '', channel: null, followers: [], events: [], session: null, auto_log: i.auto_log !== false };
    out.events = (await env.DB.prepare('SELECT * FROM twitch_events ORDER BY id DESC LIMIT 60').all()).results.map((e) => { try { e.data = JSON.parse(e.data); } catch { e.data = {}; } return e; });
    out.session = await env.DB.prepare('SELECT * FROM streams WHERE live=1 ORDER BY id DESC LIMIT 1').first();
    if (out.session) {
      out.samples = (await env.DB.prepare('SELECT at,viewers FROM stream_samples WHERE stream_id=? ORDER BY at').bind(out.session.id).all()).results;
      const since = out.session.started_at || out.session.created_at, ev = out.events.filter((e) => e.created_at >= since);
      out.summary = { subs: ev.filter((e) => (e.type === 'channel.subscribe' && !e.data?.is_gift) || e.type === 'channel.subscription.message').length + ev.filter((e) => e.type === 'channel.subscription.gift').reduce((a, e) => a + (e.data?.total || 0), 0),
        bits: ev.filter((e) => e.type === 'channel.cheer').reduce((a, e) => a + (e.data?.bits || 0), 0), raids: ev.filter((e) => e.type === 'channel.raid').length, redemptions: ev.filter((e) => e.type.includes('redemption')).length };
    }
    out.missing = BC_SCOPES.filter((sc) => !(i.bc_scopes || []).includes(sc));
    if (i.bc_refresh) {
      try { out.channel = (await helixBC(env, 'channels?broadcaster_id=' + i.bc_id)).data?.[0] || null; } catch (e) { out.bc_error = e.message; }
      try { out.followers = ((await helixBC(env, `channels/followers?broadcaster_id=${i.bc_id}&first=20`)).data || []).map((f) => ({ name: f.user_name, at: f.followed_at })); } catch {}
    }
    return json(out);
  }
  if (p === '/api/twitch/categories' && m === 'GET') {
    const q = str(url.searchParams.get('q'), 60); if (q.length < 2) return json({ data: [] });
    const j = await helixApp(env, 'search/categories?first=8&query=' + encodeURIComponent(q));
    return json({ data: (j.data || []).map((c) => ({ id: c.id, name: c.name, img: (c.box_art_url || '').replace('52x72', '104x144') })) });
  }
  if (p === '/api/twitch/channel' && m === 'PUT') {
    await requireUser(req, env, 'admin');
    const b = await readBody(req), i = await getInteg(env), body = {};
    if (b.title != null) { const t = str(b.title, 140); if (!t) throw new HttpError('Titel darf nicht leer sein.'); body.title = t; }
    if (b.game_id) body.game_id = str(b.game_id, 20);
    if (Array.isArray(b.tags)) body.tags = b.tags.map((x) => str(x, 25).replace(/[^\p{L}\p{N}]/gu, '')).filter(Boolean).slice(0, 10);
    await helixBC(env, 'channels?broadcaster_id=' + i.bc_id, { method: 'PATCH', body });
    twCache = null; twLive = null;
    await log(env, u.id, 'Stream-Info geändert', body.title || '');
    return json({ ok: true });
  }
  if (p === '/api/twitch/marker' && m === 'POST') {
    const b = await readBody(req), i = await getInteg(env);
    if (b.auto) {
      const last = await env.DB.prepare("SELECT value FROM settings WHERE key='last_auto_marker'").first();
      if (last && Date.now() - +last.value < 90000) return json({ ok: true, skipped: true });
      await env.DB.prepare("INSERT INTO settings (key,value,updated_at) VALUES ('last_auto_marker',?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at").bind(String(Date.now()), now()).run();
    }
    const j = await helixBC(env, 'streams/markers', { method: 'POST', body: { user_id: i.bc_id, description: str(b.description, 140) } });
    const mk = j.data?.[0];
    if (b.toQueue) {
      const tw = await twitch(env), sess = await env.DB.prepare('SELECT id FROM streams WHERE live=1 ORDER BY id DESC LIMIT 1').first();
      const sec = mk?.position_seconds || 0, ts = `${Math.floor(sec / 3600)}:${String(Math.floor(sec % 3600 / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
      await createEnt(env, u, 'clips', { title: str(b.description, 140) || 'Marker', timestamp: ts, game: mapGame(tw?.game), note: b.note || '', stream_id: sess?.id || null });
      await notify(env, ctx, { title: 'Neuer Clip: ' + (str(b.description, 140) || 'Marker'), text: `${u.display || u.name} hat im Stream einen Moment markiert (${ts})`, color: 0xb48aff });
    }
    return json({ ok: true, marker: mk });
  }
  if (p === '/api/twitch/clip' && m === 'POST') {
    const b = await readBody(req), i = await getInteg(env);
    const j = await helixBC(env, 'clips?broadcaster_id=' + i.bc_id, { method: 'POST' });
    const c = j.data?.[0]; if (!c) throw new HttpError('Clip konnte nicht erstellt werden (ist der Stream live?).');
    const link = 'https://clips.twitch.tv/' + c.id, tw = await twitch(env), sess = await env.DB.prepare('SELECT id FROM streams WHERE live=1 ORDER BY id DESC LIMIT 1').first();
    await createEnt(env, u, 'clips', { title: str(b.title, 140) || 'Twitch-Clip ' + new Date().toLocaleTimeString('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' }), vod_url: link, game: mapGame(tw?.game), note: 'Bearbeiten: ' + c.edit_url, stream_id: sess?.id || null });
    return json({ ok: true, url: link, edit_url: c.edit_url });
  }
  if (p === '/api/twitch/raid' && (m === 'POST' || m === 'DELETE')) {
    await requireUser(req, env, 'admin');
    const i = await getInteg(env);
    if (m === 'DELETE') { await helixBC(env, 'raids?broadcaster_id=' + i.bc_id, { method: 'DELETE' }); return json({ ok: true }); }
    const b = await readBody(req), t = await twUserId(env, b.to);
    await helixBC(env, `raids?from_broadcaster_id=${i.bc_id}&to_broadcaster_id=${t.id}`, { method: 'POST' });
    await log(env, u.id, 'Raid gestartet', t.display_name);
    return json({ ok: true, to: t.display_name });
  }
  if (p === '/api/twitch/ad' && m === 'POST') {
    await requireUser(req, env, 'admin');
    const b = await readBody(req), i = await getInteg(env), len = [30, 60, 90, 120, 150, 180].includes(+b.length) ? +b.length : 30;
    const j = await helixBC(env, 'channels/commercial', { method: 'POST', body: { broadcaster_id: i.bc_id, length: len } });
    return json({ ok: true, data: j.data?.[0] });
  }
  if (p === '/api/twitch/shoutout' && m === 'POST') {
    await requireUser(req, env, 'admin');
    const b = await readBody(req), i = await getInteg(env), t = await twUserId(env, b.to);
    await helixBC(env, `chat/shoutouts?from_broadcaster_id=${i.bc_id}&to_broadcaster_id=${t.id}&moderator_id=${i.bc_id}`, { method: 'POST' });
    return json({ ok: true, to: t.display_name });
  }
  // ---- Live-Steuerung
  if (seg[0] === 'twitch' && seg[1] === 'x') {
    const what = seg[2], i = await getInteg(env), B = i.bc_id, q = `broadcaster_id=${B}&moderator_id=${B}`;
    if (!B) throw new HttpError('G_Fragger hat Twitch noch nicht verbunden.', 412);
    if (m !== 'GET') await requireUser(req, env, 'admin');
    const b = m === 'GET' ? {} : await readBody(req);
    const lst = (arr) => (Array.isArray(arr) ? arr : []).map((x) => str(x, 25)).filter(Boolean);
    if (what === 'poll') {
      if (m === 'GET') return json({ poll: (await helixBC(env, `polls?broadcaster_id=${B}&first=1`)).data?.[0] || null });
      if (m === 'POST') { const ch = lst(b.choices); if (ch.length < 2 || ch.length > 5) throw new HttpError('2 bis 5 Antworten angeben.'); const r = await helixBC(env, 'polls', { method: 'POST', body: { broadcaster_id: B, title: str(b.title, 60) || 'Umfrage', choices: ch.map((title) => ({ title })), duration: Math.min(1800, Math.max(15, +b.duration || 120)), ...(b.points ? { channel_points_voting_enabled: true, channel_points_per_vote: Math.max(1, +b.points) } : {}) } }); await log(env, u.id, 'Umfrage gestartet', b.title); return json({ poll: r.data?.[0] }); }
      if (m === 'PATCH') return json({ poll: (await helixBC(env, 'polls', { method: 'PATCH', body: { broadcaster_id: B, id: str(b.id, 80), status: b.status === 'ARCHIVED' ? 'ARCHIVED' : 'TERMINATED' } })).data?.[0] });
    }
    if (what === 'prediction') {
      if (m === 'GET') return json({ prediction: (await helixBC(env, `predictions?broadcaster_id=${B}&first=1`)).data?.[0] || null });
      if (m === 'POST') { const oc = lst(b.outcomes); if (oc.length < 2 || oc.length > 10) throw new HttpError('2 bis 10 Antworten angeben.'); const r = await helixBC(env, 'predictions', { method: 'POST', body: { broadcaster_id: B, title: str(b.title, 45) || 'Vorhersage', outcomes: oc.map((title) => ({ title })), prediction_window: Math.min(1800, Math.max(30, +b.window || 120)) } }); await log(env, u.id, 'Vorhersage gestartet', b.title); return json({ prediction: r.data?.[0] }); }
      if (m === 'PATCH') { const st = ['RESOLVED', 'CANCELED', 'LOCKED'].includes(b.status) ? b.status : 'LOCKED'; return json({ prediction: (await helixBC(env, 'predictions', { method: 'PATCH', body: { broadcaster_id: B, id: str(b.id, 80), status: st, ...(st === 'RESOLVED' ? { winning_outcome_id: str(b.winner, 80) } : {}) } })).data?.[0] }); }
    }
    if (what === 'chat') {
      if (m === 'GET') return json({ settings: (await helixBC(env, 'chat/settings?' + q)).data?.[0] || null });
      if (m === 'PATCH') { const body = {}; for (const k of ['emote_mode', 'follower_mode', 'subscriber_mode', 'slow_mode', 'unique_chat_mode']) if (k in b) body[k] = !!b[k]; if (b.slow_mode_wait_time) body.slow_mode_wait_time = Math.min(120, Math.max(3, +b.slow_mode_wait_time)); if ('follower_mode_duration' in b) body.follower_mode_duration = Math.min(129600, Math.max(0, +b.follower_mode_duration || 0)); return json({ settings: (await helixBC(env, 'chat/settings?' + q, { method: 'PATCH', body })).data?.[0] }); }
    }
    if (what === 'clear' && m === 'POST') { await helixBC(env, 'moderation/chat?' + q, { method: 'DELETE' }); await log(env, u.id, 'Chat geleert'); return json({ ok: true }); }
    if (what === 'send' && m === 'POST') { const msg = str(b.message, 500); if (!msg) throw new HttpError('Nachricht fehlt.'); const r = await helixBC(env, 'chat/messages', { method: 'POST', body: { broadcaster_id: B, sender_id: B, message: msg } }); const d = r.data?.[0]; if (d && d.is_sent === false) throw new HttpError('Twitch hat die Nachricht blockiert' + (d.drop_reason?.message ? ': ' + d.drop_reason.message : '.')); return json({ ok: true }); }
    if (what === 'announce' && m === 'POST') { const msg = str(b.message, 500); if (!msg) throw new HttpError('Text fehlt.'); await helixBC(env, 'chat/announcements?' + q, { method: 'POST', body: { message: msg, color: ['blue', 'green', 'orange', 'purple', 'primary'].includes(b.color) ? b.color : 'primary' } }); return json({ ok: true }); }
    if (what === 'rewards') {
      if (m === 'GET') {
        const [all, mine] = await Promise.all([helixBC(env, `channel_points/custom_rewards?broadcaster_id=${B}`), helixBC(env, `channel_points/custom_rewards?broadcaster_id=${B}&only_manageable_rewards=true`).catch(() => ({ data: [] }))]);
        const own = new Set((mine.data || []).map((r) => r.id));
        const reds = (await env.DB.prepare("SELECT * FROM twitch_events WHERE type LIKE '%redemption%' ORDER BY id DESC LIMIT 50").all()).results.map((e) => { try { e.data = JSON.parse(e.data); } catch { e.data = {}; } return e; });
        return json({ rewards: (all.data || []).map((r) => ({ id: r.id, title: r.title, cost: r.cost, prompt: r.prompt, enabled: r.is_enabled, paused: r.is_paused, color: r.background_color, input: r.is_user_input_required, manageable: own.has(r.id), image: r.image?.url_2x || r.default_image?.url_2x || '' })), redemptions: reds });
      }
      if (m === 'POST' && !seg[3]) { const r = await helixBC(env, `channel_points/custom_rewards?broadcaster_id=${B}`, { method: 'POST', body: { title: str(b.title, 45) || 'Belohnung', cost: Math.max(1, +b.cost || 1000), prompt: str(b.prompt, 200), is_user_input_required: !!b.input, background_color: /^#[0-9a-f]{6}$/i.test(b.color || '') ? b.color : '#8B3DFF' } }); await log(env, u.id, 'Kanalpunkte-Belohnung angelegt', b.title); return json({ reward: r.data?.[0] }); }
      if (m === 'PATCH' && seg[3]) { const body = {}; if ('enabled' in b) body.is_enabled = !!b.enabled; if ('paused' in b) body.is_paused = !!b.paused; return json({ reward: (await helixBC(env, `channel_points/custom_rewards?broadcaster_id=${B}&id=${encodeURIComponent(seg[3])}`, { method: 'PATCH', body })).data?.[0] }); }
      if (m === 'DELETE' && seg[3]) { await helixBC(env, `channel_points/custom_rewards?broadcaster_id=${B}&id=${encodeURIComponent(seg[3])}`, { method: 'DELETE' }); return json({ ok: true }); }
    }
    if (what === 'redemption' && m === 'POST') {
      const ev = await env.DB.prepare('SELECT * FROM twitch_events WHERE id=?').bind(+b.event_id).first();
      if (!ev) throw new HttpError('Nicht gefunden.', 404);
      let d = {}; try { d = JSON.parse(ev.data); } catch {}
      if (b.twitch && d.reward?.id && d.id) await helixBC(env, `channel_points/custom_rewards/redemptions?broadcaster_id=${B}&reward_id=${d.reward.id}&id=${d.id}`, { method: 'PATCH', body: { status: b.status === 'CANCELED' ? 'CANCELED' : 'FULFILLED' } });
      await env.DB.prepare('UPDATE twitch_events SET done=? WHERE id=?').bind(b.status === 'OPEN' ? 0 : 1, ev.id).run();
      return json({ ok: true });
    }
    if (what === 'ads') {
      if (m === 'GET') return json({ ads: (await helixBC(env, `channels/ads?broadcaster_id=${B}`)).data?.[0] || null });
      if (m === 'POST') return json({ ads: (await helixBC(env, `channels/ads/schedule/snooze?broadcaster_id=${B}`, { method: 'POST' })).data?.[0] || null });
    }
    if (what === 'mod') {
      if (m === 'GET') {
        const [ch, mods, vips, terms] = await Promise.all([helixBC(env, 'chat/chatters?first=1000&' + q), helixBC(env, `moderation/moderators?broadcaster_id=${B}&first=100`).catch(() => ({ data: [] })), helixBC(env, `channels/vips?broadcaster_id=${B}&first=100`).catch(() => ({ data: [] })), helixBC(env, 'moderation/blocked_terms?first=100&' + q).catch(() => ({ data: [] }))]);
        const M = new Set((mods.data || []).map((x) => x.user_id)), Vp = new Set((vips.data || []).map((x) => x.user_id));
        return json({ total: ch.total || 0, chatters: (ch.data || []).map((c) => ({ id: c.user_id, login: c.user_login, name: c.user_name, mod: M.has(c.user_id), vip: Vp.has(c.user_id), me: c.user_id === B })), terms: (terms.data || []).map((t) => ({ id: t.id, text: t.text })) });
      }
    }
    if (what === 'ban') {
      let uid = str(b.user_id, 30); if (!uid && b.login) uid = (await twUserId(env, b.login)).id;
      if (!uid) throw new HttpError('Nutzer fehlt.');
      if (uid === B) throw new HttpError('Den eigenen Kanal kann man nicht bannen 😅');
      if (m === 'POST') { const dur = +b.duration || 0; await helixBC(env, 'moderation/bans?' + q, { method: 'POST', body: { data: { user_id: uid, ...(dur ? { duration: Math.min(1209600, Math.max(1, dur)) } : {}), reason: str(b.reason, 200) } } }); await log(env, u.id, dur ? 'Timeout vergeben' : 'Nutzer gebannt', `${b.login || uid}${dur ? ' (' + dur + ' s)' : ''}`); return json({ ok: true }); }
      if (m === 'DELETE') { await helixBC(env, `moderation/bans?${q}&user_id=${uid}`, { method: 'DELETE' }); await log(env, u.id, 'Bann aufgehoben', b.login || uid); return json({ ok: true }); }
    }
    if (what === 'terms') {
      if (m === 'POST') { const t = str(b.text, 500); if (t.length < 2) throw new HttpError('Mindestens 2 Zeichen.'); await helixBC(env, 'moderation/blocked_terms?' + q, { method: 'POST', body: { text: t } }); return json({ ok: true }); }
      if (m === 'DELETE') { await helixBC(env, `moderation/blocked_terms?${q}&id=${encodeURIComponent(str(b.id, 80))}`, { method: 'DELETE' }); return json({ ok: true }); }
    }
    if (what === 'clips' && m === 'GET') {
      const sess = await env.DB.prepare('SELECT started_at FROM streams WHERE live=1 ORDER BY id DESC LIMIT 1').first();
      const since = sess?.started_at || new Date(Date.now() - 24 * 3600e3).toISOString();
      const j = await helixApp(env, `clips?broadcaster_id=${B}&first=100&started_at=${encodeURIComponent(since)}&ended_at=${encodeURIComponent(new Date().toISOString())}`);
      const have = new Set((await env.DB.prepare("SELECT vod_url FROM clips WHERE vod_url LIKE 'https://clips.twitch.tv/%'").all()).results.map((r) => r.vod_url));
      return json({ since, clips: (j.data || []).sort((a, b2) => new Date(b2.created_at) - new Date(a.created_at)).map((c) => ({ id: c.id, url: c.url, title: c.title, creator: c.creator_name, views: c.view_count, created_at: c.created_at, duration: c.duration, thumb: c.thumbnail_url, inQueue: have.has('https://clips.twitch.tv/' + c.id) })) });
    }
    throw new HttpError('Unbekannte Aktion.', 404);
  }
  if (p === '/api/twitch/eventsub-setup' && m === 'POST') { await requireUser(req, env, 'owner'); const r = await setupEventSub(env); return json({ ok: true, ...r }); }
  if (p === '/api/twitch/track' && m === 'POST') { await autoTrack(env, ctx); return json({ ok: true }); }
  if (p === '/api/twitch/disconnect' && m === 'POST') {
    await requireUser(req, env, 'owner');
    const i = await getInteg(env);
    try { const ex = await helixApp(env, 'eventsub/subscriptions'); for (const sub of ex.data || []) if (sub.transport?.callback?.endsWith('/api/twitch/eventsub')) await helixApp(env, 'eventsub/subscriptions?id=' + sub.id, { method: 'DELETE' }).catch(() => {}); } catch {}
    if (i.bc_token) await fetch('https://id.twitch.tv/oauth2/revoke', { method: 'POST', body: new URLSearchParams({ client_id: i.twitch_client_id, token: i.bc_token }) }).catch(() => {});
    for (const k of ['bc_token', 'bc_refresh', 'bc_exp', 'bc_id', 'bc_login', 'bc_scopes']) delete i[k];
    await saveInteg(env, i);
    await log(env, u.id, 'Twitch-Broadcaster getrennt');
    return json({ ok: true });
  }
  if (p === '/api/viewers' && m === 'GET') {
    const q = str(url.searchParams.get('q'), 30).toLowerCase(), cfg = await getRaw(env, 'viewers_cfg', VCFG);
    const rows = (await env.DB.prepare(`SELECT * FROM viewers ${q ? 'WHERE login LIKE ?' : ''} ORDER BY coins DESC, minutes DESC LIMIT 300`).bind(...(q ? ['%' + q.replace(/[%_]/g, '') + '%'] : [])).all()).results;
    const st = await env.DB.prepare('SELECT COUNT(*) n, COALESCE(SUM(coins),0) c, COALESCE(SUM(minutes),0) mi FROM viewers').first();
    const i = await getInteg(env);
    return json({ viewers: rows, stats: st, cfg, scope_ok: (i.bc_scopes || []).includes('moderator:read:chatters'), connected: !!i.bc_refresh });
  }
  if (p === '/api/viewers-cfg' && m === 'PUT') {
    await requireUser(req, env, 'admin');
    const b = await readBody(req), c = await getRaw(env, 'viewers_cfg', VCFG), n = (x, d, mx = 100000) => { const v = Math.round(+x); return Number.isFinite(v) && v >= 0 ? Math.min(v, mx) : d; };
    const next = { show: b.show != null ? !!b.show : c.show, coin_name: str(b.coin_name, 30) || c.coin_name, per_min: b.per_min != null ? Math.min(10, Math.max(0, +b.per_min || 0)) : c.per_min,
      bonus_follow: n(b.bonus_follow, c.bonus_follow), bonus_sub: n(b.bonus_sub, c.bonus_sub), bonus_gift: n(b.bonus_gift, c.bonus_gift), bonus_raid: n(b.bonus_raid, c.bonus_raid), bits_coins: b.bits_coins != null ? Math.min(10, Math.max(0, +b.bits_coins || 0)) : c.bits_coins,
      bots: Array.isArray(b.bots) ? b.bots.map((x) => str(x, 25).toLowerCase().replace(/[^a-z0-9_]/g, '')).filter(Boolean).slice(0, 100) : c.bots };
    await setRaw(env, 'viewers_cfg', next); await log(env, u.id, 'Zuschauer-Einstellungen geändert', '');
    return json({ ok: true, cfg: next });
  }
  if (seg[0] === 'viewers' && seg[1] && (m === 'PATCH' || m === 'DELETE')) {
    await requireUser(req, env, 'admin');
    const login = decodeURIComponent(seg[1]).toLowerCase();
    if (m === 'DELETE') { await env.DB.prepare('DELETE FROM viewers WHERE login=?').bind(login).run(); await log(env, u.id, 'Zuschauer gelöscht', login); return json({ ok: true }); }
    const b = await readBody(req);
    if (b.coins_delta != null) { const d = Math.round(+b.coins_delta); if (!Number.isFinite(d) || Math.abs(d) > 1e6) throw new HttpError('Ungültige Coins.'); await env.DB.prepare('UPDATE viewers SET coins=MAX(0,coins+?) WHERE login=?').bind(d, login).run(); await log(env, u.id, `Coins ${d > 0 ? '+' : ''}${d}`, login); }
    if (b.hidden != null) await env.DB.prepare('UPDATE viewers SET hidden=? WHERE login=?').bind(b.hidden ? 1 : 0, login).run();
    return json({ ok: true, viewer: await env.DB.prepare('SELECT * FROM viewers WHERE login=?').bind(login).first() });
  }
  if (p === '/api/viewers-reset' && m === 'POST') {
    await requireUser(req, env, 'owner');
    await env.DB.prepare('UPDATE viewers SET coins=0').run(); await log(env, u.id, 'Alle Coins zurückgesetzt', ''); return json({ ok: true });
  }
  if (p === '/api/gallery' && m === 'GET') {
    const g = await getRaw(env, 'gallery', GCFG), hid = new Set(g.hidden || []);
    let clips = [], error = ''; try { clips = (await topClips(env, url.searchParams.has('fresh'))).map((c) => ({ ...c, thumb: pimg(c.thumb), hidden: hid.has(c.id) })); } catch (e) { error = e.message; }
    return json({ show: g.show, clips, error });
  }
  if (p === '/api/gallery' && m === 'PUT') {
    await requireUser(req, env, 'admin');
    const b = await readBody(req), g = await getRaw(env, 'gallery', GCFG);
    if (b.show != null) g.show = !!b.show;
    if (b.id) { const id = str(b.id, 120), set = new Set(g.hidden || []); b.hide ? set.add(id) : set.delete(id); g.hidden = [...set].slice(-500); }
    await setRaw(env, 'gallery', g); return json({ ok: true, show: g.show, hidden: g.hidden });
  }
  if (p === '/api/report' && m === 'GET') { const r = await buildReport(env); return json({ report: r, text: reportText(r) }); }
  if (p === '/api/report/send' && m === 'POST') {
    await requireUser(req, env, 'admin');
    const r = await buildReport(env);
    await notify(env, null, { title: 'Wochenbericht', text: reportText(r) });
    return json({ ok: true });
  }
  if (p === '/api/integrations' && m === 'PUT') {
    await requireUser(req, env, 'owner');
    const b = await readBody(req), cur = await getInteg(env), next = { ...cur };
    if ('discord_webhook' in b) { const w = str(b.discord_webhook, 300); if (w && !/^https:\/\/(discord|discordapp)\.com\/api\/webhooks\//.test(w)) throw new HttpError('Das ist kein Discord-Webhook-Link.'); next.discord_webhook = w; }
    if ('discord_events' in b && typeof b.discord_events === 'object') next.discord_events = Object.fromEntries(Object.entries(b.discord_events).map(([k, v]) => [str(k, 40), !!v]));
    if ('twitch_client_id' in b) next.twitch_client_id = str(b.twitch_client_id, 80);
    if ('twitch_client_secret' in b && b.twitch_client_secret) next.twitch_client_secret = str(b.twitch_client_secret, 120);
    if ('twitch_login' in b) next.twitch_login = str(b.twitch_login, 40).replace(/^@/, '') || 'g_fragger';
    if ('auto_log' in b) next.auto_log = !!b.auto_log;
    if (b.clear_twitch) { for (const k of ['twitch_client_id', 'twitch_client_secret', 'bc_token', 'bc_refresh', 'bc_exp', 'bc_id', 'bc_login', 'bc_scopes']) delete next[k]; }
    await saveInteg(env, next);
    twCache = null; twTok = null;
    await log(env, u.id, 'Integrationen geändert');
    return json({ ok: true, twitch: await twitch(env, true) });
  }
  if (p === '/api/integrations/test' && m === 'POST') {
    await requireUser(req, env, 'owner');
    const i = await getInteg(env);
    if (!i.discord_webhook) throw new HttpError('Erst einen Webhook speichern.');
    const r = await fetch(i.discord_webhook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'G_Fragger Team-Panel', embeds: [{ title: 'Test: Verbindung steht ✅', description: `Gesendet von ${u.display || u.name}`, color: 0x3be8a0 }] }) });
    if (!r.ok) throw new HttpError('Discord hat den Webhook abgelehnt (' + r.status + ').');
    return json({ ok: true });
  }
  // Dateien
  if (p === '/api/files' && m === 'PUT') {
    const name = str(url.searchParams.get('name'), 160).replace(/[\\/:*?"<>|]/g, '_') || 'datei';
    const folder = str(url.searchParams.get('folder'), 40);
    const type = str(req.headers.get('Content-Type'), 100) || 'application/octet-stream';
    const len = parseInt(req.headers.get('Content-Length') || '0', 10);
    if (len > MAX_FILE) throw new HttpError('Datei zu groß (max. 20 MB).', 413);
    const buf = new Uint8Array(await req.arrayBuffer());
    if (!buf.length) throw new HttpError('Leere Datei.');
    if (buf.length > MAX_FILE) throw new HttpError('Datei zu groß (max. 20 MB).', 413);
    const n = Math.ceil(buf.length / CHUNK);
    const r = await env.DB.prepare('INSERT INTO files (name,type,size,folder,chunks,created_by,created_at) VALUES (?,?,?,?,?,?,?)').bind(name, type, buf.length, folder, n, u.id, now()).run();
    const id = r.meta.last_row_id;
    try { for (let i = 0; i < n; i++) await env.DB.prepare('INSERT INTO file_chunks (file_id,idx,data) VALUES (?,?,?)').bind(id, i, buf.slice(i * CHUNK, (i + 1) * CHUNK)).run(); }
    catch (e) { await env.DB.batch([env.DB.prepare('DELETE FROM file_chunks WHERE file_id=?').bind(id), env.DB.prepare('DELETE FROM files WHERE id=?').bind(id)]); throw new HttpError('Upload fehlgeschlagen.', 500); }
    await log(env, u.id, 'Datei hochgeladen', name);
    return json({ ok: true, id });
  }
  if (seg[0] === 'files' && seg[1] && seg[2] === 'share' && m === 'POST') {
    await requireUser(req, env, 'admin');
    const f = await env.DB.prepare('SELECT * FROM files WHERE id=?').bind(+seg[1]).first();
    if (!f) throw new HttpError('Nicht gefunden.', 404);
    if (!/^(image|video|audio)\//.test(f.type || '') || /svg/.test(f.type)) throw new HttpError('Nur Bilder, GIFs, Videos und Sounds können in OBS benutzt werden.');
    let tok = f.pub; if (!tok) { tok = [...crypto.getRandomValues(new Uint8Array(20))].map((x) => x.toString(16).padStart(2, '0')).join(''); await env.DB.prepare('UPDATE files SET pub=? WHERE id=?').bind(tok, f.id).run(); }
    const ext = (f.name.match(/\.([a-z0-9]{2,5})$/i) || [])[1] || '';
    return json({ ok: true, url: `${url.origin}/api/public/f/${tok}${ext ? '.' + ext.toLowerCase() : ''}`, type: f.type });
  }
  if (seg[0] === 'files' && seg[1] && m === 'GET') {
    const f = await env.DB.prepare('SELECT * FROM files WHERE id=?').bind(+seg[1]).first();
    if (!f) throw new HttpError('Nicht gefunden.', 404);
    const rows = (await env.DB.prepare('SELECT data FROM file_chunks WHERE file_id=? ORDER BY idx').bind(f.id).all()).results;
    const out = new Uint8Array(f.size); let o = 0;
    for (const r of rows) { const d = new Uint8Array(r.data); out.set(d, o); o += d.length; }
    const inline = SAFE_INLINE.test(f.type) && !url.searchParams.has('dl');
    return new Response(out, { headers: { 'Content-Type': inline ? f.type : 'application/octet-stream', 'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(f.name)}`, 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'; sandbox" } });
  }
  if (seg[0] === 'files' && seg[1] && m === 'DELETE') {
    const f = await env.DB.prepare('SELECT * FROM files WHERE id=?').bind(+seg[1]).first();
    if (f) { await env.DB.batch([env.DB.prepare('DELETE FROM file_chunks WHERE file_id=?').bind(f.id), env.DB.prepare('DELETE FROM files WHERE id=?').bind(f.id)]); await log(env, u.id, 'Datei gelöscht', f.name); }
    return json({ ok: true });
  }
  // Giveaway: Gewinner ziehen
  if (seg[0] === 'giveaways' && seg[2] === 'draw' && m === 'POST') {
    const g = await env.DB.prepare('SELECT * FROM giveaways WHERE id=?').bind(+seg[1]).first();
    if (!g) throw new HttpError('Nicht gefunden.', 404);
    const es = (await env.DB.prepare('SELECT name FROM entries WHERE giveaway_id=?').bind(g.id).all()).results;
    if (!es.length) throw new HttpError('Noch keine Teilnehmer.');
    const pick = es[crypto.getRandomValues(new Uint32Array(1))[0] % es.length].name;
    await env.DB.prepare('UPDATE giveaways SET winner=? WHERE id=?').bind(pick, g.id).run();
    await log(env, u.id, 'Giveaway-Gewinner gezogen', `${g.title}: ${pick}`);
    await notify(env, ctx, { title: 'Giveaway: Gewinner gezogen 🎉', text: `**${g.title}**\nGewinner: **${pick}** (aus ${es.length} Teilnehmern)`, color: 0xffb020 });
    return json({ ok: true, winner: pick, total: es.length });
  }
  if (p === '/api/bootstrap' && m === 'GET') {
    const q = (sql) => env.DB.prepare(sql).all().then((r) => r.results);
    const [clips, comments, streams, ranks, news, deals, giveaways, entries, requests, files] = await Promise.all([
      q('SELECT * FROM clips ORDER BY created_at DESC'), q('SELECT * FROM comments ORDER BY id'), q('SELECT * FROM streams ORDER BY date DESC, id DESC'),
      q('SELECT * FROM ranks ORDER BY date DESC, id DESC'), q('SELECT * FROM news ORDER BY pinned DESC, created_at DESC'), q('SELECT * FROM deals ORDER BY created_at DESC'),
      q('SELECT * FROM giveaways ORDER BY id DESC'), q('SELECT * FROM entries ORDER BY id'), q('SELECT * FROM requests ORDER BY id DESC LIMIT 300'), q('SELECT id,name,type,size,folder,created_by,created_at FROM files ORDER BY id DESC')
    ]);
    const integ = await getInteg(env);
    const integrations = { discord: !!integ.discord_webhook, discord_hint: integ.discord_webhook ? mask(integ.discord_webhook) : '', discord_events: integ.discord_events || {}, twitch: !!(integ.twitch_client_id && integ.twitch_client_secret), twitch_client_id: u.role === 'owner' ? (integ.twitch_client_id || '') : '', twitch_login: integ.twitch_login || 'g_fragger', bc_connected: !!integ.bc_refresh, bc_login: integ.bc_login || '', bc_missing: integ.bc_refresh ? BC_SCOPES.filter((sc) => !(integ.bc_scopes || []).includes(sc)).length : 0, auto_log: integ.auto_log !== false, eventsub: !!integ.es_secret && !!integ.bc_id };
    const [posts, campaigns, ideas, kpis, templates, notes, users, activity] = await Promise.all([
      q('SELECT * FROM posts ORDER BY COALESCE(date,"9999"), COALESCE(time,"")'), q('SELECT * FROM campaigns ORDER BY created_at DESC'),
      q('SELECT * FROM ideas ORDER BY created_at DESC'), q('SELECT * FROM kpis ORDER BY date'), q('SELECT * FROM templates ORDER BY name'),
      q('SELECT * FROM notes ORDER BY pinned DESC, created_at DESC'), q('SELECT * FROM users ORDER BY id'),
      q('SELECT * FROM activity ORDER BY id DESC LIMIT 60')
    ]);
    const settings = {};
    for (const k of Object.keys(DEFAULTS)) settings[k] = await getSetting(env.DB, k);
    posts.forEach((x) => { try { x.checklist = JSON.parse(x.checklist || '[]'); } catch { x.checklist = []; } });
    ideas.forEach((x) => { try { x.votes = JSON.parse(x.votes || '[]'); } catch { x.votes = []; } });
    return json({ me: publicUser(u), posts, campaigns, ideas, kpis, templates, notes, users: users.map(publicUser), activity, settings, clips, comments, streams, ranks, news, deals, giveaways, entries, requests, files, integrations, meta: { PLATFORMS, FORMATS, STATUSES, COLORS, GAMES, DEAL_ST, serverTime: now() } });
  }

  // Einstellungen der Website (Admin+)
  if (seg[0] === 'settings' && seg[1] && m === 'PUT') {
    await requireUser(req, env, 'admin');
    const v = cleanSetting(seg[1], await readBody(req));
    await env.DB.prepare('INSERT INTO settings (key,value,updated_at) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at').bind(seg[1], JSON.stringify(v), now()).run();
    await log(env, u.id, 'Website geändert', { schedule: 'Streamplan', socials: 'Social-Links', team: 'Team-Seite', announcement: 'Ankündigung', about: 'Über-mich-Text' }[seg[1]]);
    return json({ ok: true, value: v });
  }

  // Ideen: abstimmen / in Plan übernehmen
  if (seg[0] === 'ideas' && seg[2] === 'vote' && m === 'POST') {
    const i = await env.DB.prepare('SELECT * FROM ideas WHERE id=?').bind(+seg[1]).first();
    if (!i) throw new HttpError('Nicht gefunden.', 404);
    let v = []; try { v = JSON.parse(i.votes); } catch {}
    v = v.includes(u.id) ? v.filter((x) => x !== u.id) : [...v, u.id];
    await env.DB.prepare('UPDATE ideas SET votes=? WHERE id=?').bind(JSON.stringify(v), i.id).run();
    return json({ ok: true, votes: v });
  }
  if (seg[0] === 'ideas' && seg[2] === 'convert' && m === 'POST') {
    const i = await env.DB.prepare('SELECT * FROM ideas WHERE id=?').bind(+seg[1]).first();
    if (!i) throw new HttpError('Nicht gefunden.', 404);
    const post = await createEnt(env, u, 'posts', { title: i.text, platform: i.platform || 'TikTok', format: 'Clip', status: 'idee', checklist: [] });
    await env.DB.prepare('DELETE FROM ideas WHERE id=?').bind(i.id).run();
    return json({ ok: true, post: norm(post) });
  }

  // Team-Verwaltung
  if (seg[0] === 'users') {
    const owner = await requireUser(req, env, 'owner');
    if (m === 'POST' && !seg[1]) {
      const b = await readBody(req);
      const name = str(b.name, 30), pw = String(b.password || '');
      if (!/^[\w.\- ]{2,30}$/.test(name)) throw new HttpError('Name: 2–30 Zeichen (Buchstaben, Zahlen, . _ -).');
      if (pw.length < 8) throw new HttpError('Start-Passwort: mindestens 8 Zeichen.');
      const role = ROLES.includes(b.role) ? b.role : 'member';
      try {
        await env.DB.prepare('INSERT INTO users (name,display,pass_hash,role,title,color,created_at) VALUES (?,?,?,?,?,?,?)').bind(name, str(b.display, 30) || name, await hashPassword(pw), role, str(b.title, 40), V.color()(b.color), now()).run();
      } catch { throw new HttpError('Den Namen gibt es schon.', 409); }
      await log(env, owner.id, 'Teammitglied angelegt', name);
      return json({ ok: true });
    }
    if (m === 'PUT' && seg[1]) {
      const id = +seg[1], b = await readBody(req);
      const t = await env.DB.prepare('SELECT * FROM users WHERE id=?').bind(id).first();
      if (!t) throw new HttpError('Nicht gefunden.', 404);
      if (t.role === 'owner' && id !== owner.id) throw new HttpError('Andere Owner können nicht geändert werden.', 403);
      const sets = [], vals = [];
      if ('title' in b) { sets.push('title=?'); vals.push(str(b.title, 40)); }
      if ('display' in b) { sets.push('display=?'); vals.push(str(b.display, 30) || t.name); }
      if ('color' in b) { sets.push('color=?'); vals.push(V.color()(b.color)); }
      if ('role' in b && t.role !== 'owner') { sets.push('role=?'); vals.push(ROLES.includes(b.role) ? b.role : 'member'); }
      if ('active' in b && t.role !== 'owner') { sets.push('active=?'); vals.push(b.active ? 1 : 0); }
      if (b.password) { if (String(b.password).length < 8) throw new HttpError('Passwort: mindestens 8 Zeichen.'); sets.push('pass_hash=?'); vals.push(await hashPassword(String(b.password))); }
      if (sets.length) await env.DB.prepare(`UPDATE users SET ${sets.join(',')} WHERE id=?`).bind(...vals, id).run();
      if (b.active === false || b.password) await env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(id).run();
      await log(env, owner.id, 'Teammitglied geändert', t.name);
      return json({ ok: true });
    }
    if (m === 'DELETE' && seg[1]) {
      const id = +seg[1], t = await env.DB.prepare('SELECT * FROM users WHERE id=?').bind(id).first();
      if (!t) return json({ ok: true });
      if (t.role === 'owner') throw new HttpError('Der Owner kann nicht gelöscht werden.', 403);
      await env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(id), env.DB.prepare('DELETE FROM users WHERE id=?').bind(id)]);
      await log(env, owner.id, 'Teammitglied gelöscht', t.name);
      return json({ ok: true });
    }
  }

  // Allgemeines CRUD
  if (ENT[seg[0]]) {
    const ent = seg[0], id = seg[1] ? parseInt(seg[1], 10) : null;
    if (m === 'POST' && !id) {
      if (ENT[ent].noCreate) throw new HttpError('Nicht erlaubt.', 405);
      const item = await createEnt(env, u, ent, await readBody(req));
      const who = u.display || u.name;
      if (ent === 'clips') await notify(env, ctx, { title: 'Neuer Clip: ' + item.title, text: `${who} hat einen Clip in die Queue gelegt${item.timestamp ? ' · ' + item.timestamp : ''}${item.vod_url ? '\n' + item.vod_url : ''}`, color: 0xb48aff });
      if (ent === 'news' && item.published) await notify(env, ctx, { title: 'News veröffentlicht: ' + item.title, text: item.text.slice(0, 400), color: 0x3be8a0 });
      if (ent === 'posts' && item.status === 'freigabe') await notify(env, ctx, { title: 'Freigabe: ' + item.title, text: `${who} bittet um Freigabe (${item.platform})`, color: 0xff8a4c });
      if (ent === 'comments') { const pst = await env.DB.prepare('SELECT title FROM posts WHERE id=?').bind(item.post_id).first(); await notify(env, ctx, { title: 'Kommentar: ' + (pst?.title || 'Beitrag'), text: `**${who}:** ${item.text.slice(0, 500)}`, color: 0x7c8bff }); }
      return json({ ok: true, item });
    }
    if (m === 'PUT' && id) {
      const before = await env.DB.prepare(`SELECT * FROM ${ent} WHERE id=?`).bind(id).first();
      const item = await updateEnt(env, u, ent, id, await readBody(req));
      const who = u.display || u.name;
      if (ent === 'posts' && before && item.status !== before.status) {
        if (item.status === 'freigabe') await notify(env, ctx, { title: 'Freigabe: ' + item.title, text: `${who} bittet um Freigabe (${item.platform})`, color: 0xff8a4c });
        if (item.status === 'live') await notify(env, ctx, { title: 'Veröffentlicht: ' + item.title, text: `${who} hat den Beitrag auf ${item.platform} veröffentlicht 🎉`, color: 0x3be8a0 });
      }
      if (ent === 'news' && before && item.published && !before.published) await notify(env, ctx, { title: 'News veröffentlicht: ' + item.title, text: item.text.slice(0, 400), color: 0x3be8a0 });
      if (ent === 'clips' && before && item.status === 'fertig' && before.status !== 'fertig') await notify(env, ctx, { title: 'Clip fertig: ' + item.title, text: `${who} hat den Clip fertig geschnitten ✂️`, color: 0x3be8a0 });
      return json({ ok: true, item });
    }
    if (m === 'DELETE' && id) return json({ ok: true, item: await deleteEnt(env, u, ent, id) });
  }
  throw new HttpError('Nicht gefunden.', 404);
}

// ---------------------------------------------------------------- OBS-Relay: verbindet das OBS-Dock (bridge) mit dem Panel (ctl)
export class ObsRelay {
  constructor(state) { this.state = state; }
  socks(tag, except) { return this.state.getWebSockets(tag).filter((w) => w !== except && w.readyState === 1); }
  send(w, o) { try { w.send(JSON.stringify(o)); } catch {} }
  att(w) { try { return w.deserializeAttachment() || {}; } catch { return {}; } }
  bridgeInfo(except) { const b = this.socks('bridge', except)[0]; if (!b) return { online: false }; const a = this.att(b); return { online: true, by: a.name, since: a.since, state: a.state || null }; }
  ctlList(except) { return this.socks('ctl', except).map((w) => { const a = this.att(w); return { cid: a.cid, name: a.name, since: a.since }; }); }
  tellBridge(except) { for (const b of this.socks('bridge', except)) this.send(b, { t: 'ctls', list: this.ctlList(except) }); }
  tellCtls(except) { const info = this.bridgeInfo(except); for (const c of this.socks('ctl', except)) this.send(c, { t: 'bridge', ...info }); }
  async fetch(req) {
    const u = new URL(req.url);
    if (u.pathname === '/kick') { const who = u.searchParams.get('who') === 'ctl' ? 'ctl' : 'bridge'; for (const w of this.socks(who)) { this.send(w, { t: 'kicked' }); try { w.close(4001, 'kicked'); } catch {} } return new Response('ok'); }
    if (u.pathname === '/status') return new Response(JSON.stringify({ ...this.bridgeInfo(), ctls: this.ctlList().length }), { headers: { 'Content-Type': 'application/json' } });
    const role = req.headers.get('X-Role') === 'bridge' ? 'bridge' : 'ctl', name = req.headers.get('X-User') || '?';
    const [client, server] = Object.values(new WebSocketPair());
    if (role === 'bridge') for (const old of this.socks('bridge')) { this.send(old, { t: 'replaced' }); try { old.close(4000, 'replaced'); } catch {} }
    this.state.acceptWebSocket(server, [role]);
    server.serializeAttachment({ role, name, uid: req.headers.get('X-Uid'), cid: crypto.randomUUID().slice(0, 8), since: new Date().toISOString() });
    if (role === 'ctl') { this.send(server, { t: 'bridge', ...this.bridgeInfo() }); this.tellBridge(); }
    else { this.send(server, { t: 'ctls', list: this.ctlList() }); this.tellCtls(); }
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 2e6) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    const a = this.att(ws);
    if (m.t === 'ping') return this.send(ws, { t: 'pong' });
    if (a.role === 'ctl') {
      if (m.t !== 'req' || typeof m.type !== 'string') return;
      const b = this.socks('bridge')[0];
      if (!b) return this.send(ws, { t: 'res', id: m.id, ok: false, error: 'Das OBS-Dock bei G_Fragger ist offline.' });
      return this.send(b, { t: 'req', id: m.id, cid: a.cid, by: a.name, type: m.type.slice(0, 60), data: m.data || {} });
    }
    // vom OBS-Dock
    if (m.t === 'res') { const c = this.socks('ctl').find((w) => this.att(w).cid === m.cid); if (c) this.send(c, m); return; }
    if (m.t === 'state') { ws.serializeAttachment({ ...a, state: m }); for (const c of this.socks('ctl')) this.send(c, { t: 'bridge', ...this.bridgeInfo() }); return; }
    if (m.t === 'ev' || m.t === 'meters' || m.t === 'frame' || m.t === 'stats') { const s = raw; for (const c of this.socks('ctl')) { try { c.send(s); } catch {} } }
  }
  webSocketClose(ws) { const a = this.att(ws); if (a.role === 'bridge') this.tellCtls(ws); else this.tellBridge(ws); try { ws.close(1000); } catch {} }
  webSocketError(ws) { this.webSocketClose(ws); }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      try {
        if (!env.DB) throw new HttpError('Datenbank fehlt: In wrangler.toml die database_id eintragen.', 500);
        return await route(request, env, url, ctx);
      } catch (e) {
        const status = e instanceof HttpError ? e.status : 500;
        if (status === 500 && !(e instanceof HttpError)) console.error(e);
        return json({ error: e instanceof HttpError ? e.message : 'Serverfehler. Bitte später nochmal.' }, status);
      }
    }
    if (url.pathname === '/admin') return Response.redirect(url.origin + '/admin/', 301);
    const res = await env.ASSETS.fetch(request);
    const h = new Headers(res.headers);
    h.set('X-Content-Type-Options', 'nosniff');
    h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    if (url.pathname.startsWith('/admin')) { h.set('X-Frame-Options', 'DENY'); h.set('Cache-Control', 'no-store'); }
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
  },
  // Jeden Montag: Wochenbericht nach Discord (Zeitplan in wrangler.toml)
  async scheduled(event, env, ctx) {
    if (!env.DB) return;
    await ensureSchema(env.DB);
    if (event.cron === '0 7 * * 1') {
      const r = await buildReport(env);
      ctx.waitUntil(notify(env, null, { title: 'Wochenbericht', text: reportText(r) }));
    } else {
      ctx.waitUntil(autoTrack(env, ctx).catch((e) => console.error('autoTrack', e)));
    }
  }
};
