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
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_posts_date ON posts(date)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_act_time ON activity(created_at)`)
  ]);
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
  const r = await env.DB.prepare(`SELECT u.id,u.name,u.display,u.role,u.title,u.color,u.active FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?`).bind(th, now()).first();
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
const publicUser = (u) => ({ id: u.id, name: u.name, display: u.display || u.name, role: u.role, roleLabel: ROLE_LABEL[u.role], title: u.title || '', color: u.color || COLORS[0], active: !!u.active, last_login: u.last_login || null });

// ---------------------------------------------------------------- Entitäten (CRUD)
const V = {
  text: (max, req) => (v, cur) => { const s = str(v, max); if (req && !s) throw new HttpError('Pflichtfeld fehlt.'); return s; },
  oneOf: (list, def) => (v) => (list.includes(v) ? v : def),
  date: () => (v) => { const s = str(v, 10); return isDate(s) ? s : null; },
  time: () => (v) => { const s = str(v, 5); return isTime(s) ? s : null; },
  int: () => (v) => { const n = parseInt(v, 10); return Number.isFinite(n) && n >= 0 ? n : null; },
  color: () => (v) => (/^#[0-9a-fA-F]{6}$/.test(v) ? v : COLORS[0]),
  checklist: () => (v) => JSON.stringify(Array.from({ length: 5 }, (_, i) => !!(Array.isArray(v) && v[i])))
};
const ENT = {
  posts: { label: 'Beitrag', name: 'title', fields: { title: V.text(140, true), platform: V.oneOf(PLATFORMS, 'TikTok'), format: V.oneOf(FORMATS, 'Clip'), status: V.oneOf(STATUSES, 'idee'), date: V.date(), time: V.time(), campaign_id: V.int(), caption: V.text(3000), checklist: V.checklist(), assignee_id: V.int() }, stamps: true },
  campaigns: { label: 'Kampagne', name: 'name', fields: { name: V.text(60, true), goal: V.text(100), start: V.date(), end: V.date(), color: V.color() } },
  ideas: { label: 'Idee', name: 'text', fields: { text: V.text(200, true), platform: V.oneOf(PLATFORMS, 'TikTok') } },
  kpis: { label: 'Kennzahl', name: 'platform', fields: { date: (v) => { const s = str(v, 10); if (!isDate(s)) throw new HttpError('Datum fehlt.'); return s; }, platform: V.oneOf(PLATFORMS, 'TikTok'), followers: (v) => { const n = parseInt(v, 10); if (!(n >= 0)) throw new HttpError('Follower-Zahl fehlt.'); return Math.min(n, 1e9); }, views: V.int() } },
  templates: { label: 'Vorlage', name: 'name', fields: { name: V.text(60, true), text: V.text(2000, true) } },
  notes: { label: 'Notiz', name: 'text', fields: { text: V.text(500, true), pinned: (v) => (v ? 1 : 0) } }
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
  d.created_by = u.id; d.created_at = now(); if (spec.stamps) d.updated_at = d.created_at;
  if (ent === 'ideas') d.votes = '[]';
  const keys = Object.keys(d);
  const r = await env.DB.prepare(`INSERT INTO ${ent} (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`).bind(...keys.map((k) => d[k])).run();
  const id = r.meta.last_row_id;
  await log(env, u.id, `${spec.label} angelegt`, d[spec.name]);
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
  else await log(env, u.id, `${spec.label} bearbeitet`, next[spec.name]);
  return norm(next);
}
async function deleteEnt(env, u, ent, id) {
  const spec = ENT[ent], cur = await env.DB.prepare(`SELECT * FROM ${ent} WHERE id=?`).bind(id).first();
  if (!cur) return null;
  await env.DB.prepare(`DELETE FROM ${ent} WHERE id=?`).bind(id).run();
  if (ent === 'campaigns') await env.DB.prepare('UPDATE posts SET campaign_id=NULL WHERE campaign_id=?').bind(id).run();
  await log(env, u.id, `${spec.label} gelöscht`, cur[spec.name]);
  return cur;
}

// ---------------------------------------------------------------- Routen
async function route(req, env, url) {
  const p = url.pathname.replace(/\/+$/, ''), m = req.method;
  const seg = p.split('/').slice(2); // nach /api
  if (m !== 'GET' && m !== 'HEAD' && req.headers.get('X-GF') !== '1') throw new HttpError('Ungültige Anfrage.', 403);
  await ensureSchema(env.DB);

  // ---- öffentlich
  if (p === '/api/public' && m === 'GET') {
    const [schedule, socials, team, announcement, about] = await Promise.all(['schedule', 'socials', 'team', 'announcement', 'about'].map((k) => getSetting(env.DB, k)));
    return json({ schedule, socials, team, announcement: announcement.active ? announcement : null, about }, 200, { 'Cache-Control': 'public, max-age=60' });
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
  const u = await requireUser(req, env);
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
  if (p === '/api/bootstrap' && m === 'GET') {
    const q = (sql) => env.DB.prepare(sql).all().then((r) => r.results);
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
    return json({ me: publicUser(u), posts, campaigns, ideas, kpis, templates, notes, users: users.map(publicUser), activity, settings, meta: { PLATFORMS, FORMATS, STATUSES, COLORS, serverTime: now() } });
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
      const role = ['admin', 'member'].includes(b.role) ? b.role : 'member';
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
      if (t.role === 'owner' && id !== owner.id) throw new HttpError('Der Owner kann nicht geändert werden.', 403);
      const sets = [], vals = [];
      if ('title' in b) { sets.push('title=?'); vals.push(str(b.title, 40)); }
      if ('display' in b) { sets.push('display=?'); vals.push(str(b.display, 30) || t.name); }
      if ('color' in b) { sets.push('color=?'); vals.push(V.color()(b.color)); }
      if ('role' in b && t.role !== 'owner') { sets.push('role=?'); vals.push(['admin', 'member'].includes(b.role) ? b.role : 'member'); }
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
    if (m === 'POST' && !id) return json({ ok: true, item: await createEnt(env, u, ent, await readBody(req)) });
    if (m === 'PUT' && id) return json({ ok: true, item: await updateEnt(env, u, ent, id, await readBody(req)) });
    if (m === 'DELETE' && id) return json({ ok: true, item: await deleteEnt(env, u, ent, id) });
  }
  throw new HttpError('Nicht gefunden.', 404);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      try {
        if (!env.DB) throw new HttpError('Datenbank fehlt: In wrangler.toml die database_id eintragen.', 500);
        return await route(request, env, url);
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
  }
};
