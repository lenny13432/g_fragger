/* =====================================================================
   G_Fragger Team-Panel
   ===================================================================== */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pdate = (s) => { const [y, m, d] = String(s || '').split('-').map(Number); return y ? new Date(y, m - 1, d) : null; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const monday = (d = new Date()) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const fmtN = (n) => Number(n || 0).toLocaleString('de-DE');
const fmtD = (s, o = { day: '2-digit', month: '2-digit' }) => { const d = pdate(s); return d ? d.toLocaleDateString('de-DE', o) : ''; };
const ago = (t) => { const s = (Date.now() - new Date(t)) / 1000; if (s < 60) return 'gerade eben'; if (s < 3600) return `vor ${Math.floor(s / 60)} Min.`; if (s < 86400) return `vor ${Math.floor(s / 3600)} Std.`; if (s < 172800) return 'gestern'; return new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: 'short' }); };
const initials = (n) => (String(n || '?').trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2) || '?').toUpperCase();
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const ST = { idee: { l: 'Idee', c: '#b48aff' }, arbeit: { l: 'In Arbeit', c: '#ffb020' }, freigabe: { l: 'Freigabe', c: '#ff8a4c' }, geplant: { l: 'Geplant', c: '#3fe3ff' }, live: { l: 'Veröffentlicht', c: '#3be8a0' } };
const STO = ['idee', 'arbeit', 'freigabe', 'geplant', 'live'];
const PC = { TikTok: '#3fe3ff', YouTube: '#ff5d6c', Instagram: '#ff5fd2', Twitch: '#a970ff', X: '#e8e8f0', Discord: '#7c8bff' };
const LIMIT = { TikTok: 2200, Instagram: 2200, X: 280, YouTube: 5000, Twitch: 300, Discord: 2000 };
const CHECK = ['Idee / Skript', 'Aufnahme', 'Schnitt', 'Thumbnail', 'Caption & Hashtags'];
const GAMES = ['Rainbow Six Siege', 'EA Sports FC 27'];
const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], DAYL = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

const P = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  dash: P('<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>'),
  board: P('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/>'),
  cal: P('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  camps: P('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'),
  ideas: P('<path d="M9 18h6M10 22h4M12 2a7 7 0 00-4 12.7V17h8v-2.3A7 7 0 0012 2z"/>'),
  kpi: P('<path d="M3 20h18M5 16l4-5 4 3 6-8"/>'),
  tpl: P('<path d="M5 9h14M5 15h14M10 3L8 21M16 3l-2 18"/>'),
  web: P('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/>'),
  team: P('<circle cx="9" cy="8" r="3.5"/><path d="M2 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5c3 0 5 1.7 6 4.5"/>'),
  act: P('<path d="M3 12h4l3-8 4 16 3-8h4"/>'),
  plus: P('<path d="M12 5v14M5 12h14"/>'),
  search: P('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
  x: P('<path d="M6 6l12 12M18 6L6 18"/>'),
  menu: P('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  dots: P('<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>'),
  edit: P('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
  trash: P('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  pin: P('<path d="M12 17v5M8 3h8l-1 6 3 4H6l3-4z"/>'),
  check: P('<path d="M5 12l5 5L20 7"/>'),
  copy: P('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 012-2h10"/>'),
  up: P('<path d="M12 19V5M5 12l7-7 7 7"/>'),
  ext: P('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/>'),
  out: P('<path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l-5-5 5-5M5 12h12"/>'),
  user: P('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>'),
  clock: P('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>'),
  live: P('<rect x="2" y="5" width="20" height="13" rx="2"/><path d="M10 9l5 2.5-5 2.5z" fill="currentColor"/><path d="M8 21h8"/>'),
  list: P('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
  left: P('<path d="M15 18l-6-6 6-6"/>'), right: P('<path d="M9 18l6-6-6-6"/>'),
  send: P('<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>'),
  fire: P('<path d="M12 22c4 0 7-3 7-7 0-5-5-7-5-12-3 2-5 5-5 8-1-1-2-2-2-4-2 2-2 5-2 8 0 4 3 7 7 7z"/>'),
  grip: P('<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>')
};

// ------------------------------------------------------------------ API
async function api(path, { method = 'GET', body } = {}) {
  let r;
  try { r = await fetch('/api' + path, { method, headers: { 'Content-Type': 'application/json', 'X-GF': '1' }, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' }); }
  catch { throw new Error('Keine Verbindung zum Server.'); }
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && !['/login', '/setup'].includes(path)) { S = null; showAuth(); throw new Error(d.error || 'Bitte neu einloggen.'); }
  if (!r.ok) throw new Error(d.error || 'Fehler ' + r.status);
  return d;
}

// ------------------------------------------------------------------ UI-Helfer
function toast(msg, { err = false, undo = null } = {}) {
  const t = document.createElement('div');
  t.className = 'toast' + (err ? ' err' : '');
  t.innerHTML = `<i>${err ? '!' : '✓'}</i><span></span>${undo ? '<button class="btn sm ghost">Rückgängig</button>' : ''}`;
  t.querySelector('span').textContent = msg;
  if (undo) t.querySelector('button').onclick = () => { undo(); t.remove(); };
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), undo ? 6000 : 3200);
}
const fail = (e) => toast(e.message || 'Fehler', { err: true });
let layer = null;
function closeLayer() { if (layer) { layer.forEach((n) => n.remove()); layer = null; } }
function openLayer(nodes) { closeLayer(); layer = nodes; nodes.forEach((n) => document.body.appendChild(n)); }
function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
function modal({ title, text = '', body = '', ok = 'Speichern', danger = false, onOk, wide = false }) {
  const ov = el('<div class="ov"></div>');
  const m = el(`<form class="modal" style="${wide ? 'width:min(640px,calc(100% - 28px))' : ''}"><div class="mh"><h2>${esc(title)}</h2>${text ? `<p>${text}</p>` : ''}</div>${body ? `<div class="mb">${body}</div>` : '<div style="height:14px"></div>'}<div class="mf"><button type="button" class="btn ghost" data-x>Abbrechen</button><button class="btn ${danger ? 'danger' : 'p'}">${esc(ok)}</button></div></form>`);
  ov.onclick = closeLayer; m.querySelector('[data-x]').onclick = closeLayer;
  m.onsubmit = async (e) => { e.preventDefault(); const b = m.querySelector('.mf .btn:last-child'); b.disabled = true; try { if ((await onOk?.(m)) !== false) closeLayer(); } catch (er) { fail(er); } b.disabled = false; };
  openLayer([ov, m]);
  setTimeout(() => m.querySelector('input,textarea,select')?.focus(), 30);
  return m;
}
const confirmDlg = (title, text, ok = 'Löschen') => new Promise((res) => { modal({ title, text: esc(text), ok, danger: true, onOk: () => { res(true); } }); const ov = $('.ov'); const x = $('[data-x]'); const no = () => res(false); ov.addEventListener('click', no); x.addEventListener('click', no); });
function popMenu(anchor, items) {
  const r = anchor.getBoundingClientRect();
  const m = el(`<div class="menu">${items.map((it, i) => it === '-' ? '<hr>' : `<button data-i="${i}">${it.icon || ''}${esc(it.label)}</button>`).join('')}</div>`);
  const ov = el('<div style="position:fixed;inset:0;z-index:79"></div>');
  ov.onclick = closeLayer;
  m.onclick = (e) => { const b = e.target.closest('[data-i]'); if (!b) return; closeLayer(); items[+b.dataset.i].run(); };
  openLayer([ov, m]);
  const w = m.offsetWidth, h = m.offsetHeight;
  m.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + 'px';
  m.style.top = (r.bottom + h + 8 > innerHeight ? r.top - h - 6 : r.bottom + 6) + 'px';
}
function confetti() {
  if (reduce) return;
  const cols = ['#8b3dff', '#b48aff', '#3fe3ff', '#ff5fd2', '#3be8a0', '#fff'];
  for (let i = 0; i < 70; i++) { const s = document.createElement('i'); s.className = 'conf'; s.style.cssText = `left:${innerWidth / 2}px;top:${innerHeight * .45}px;background:${cols[i % 6]};--dx:${(Math.random() - .5) * innerWidth}px;--dy:${(Math.random() - .65) * innerHeight}px;--r:${Math.random() * 900}deg`; document.body.appendChild(s); setTimeout(() => s.remove(), 1500); }
}

// ------------------------------------------------------------------ State
let S = null, view = 'dash', lastJSON = '', lastSync = 0, syncErr = false;
const V = { board: { mode: 'board', q: '', plat: '', who: '', camp: '', sort: 'date', dir: 1 }, cal: { m: new Date(new Date().getFullYear(), new Date().getMonth(), 1) }, web: 'schedule' };
const me = () => S.me;
const isAdmin = () => ['owner', 'admin'].includes(S.me.role);
const isOwner = () => S.me.role === 'owner';
const userById = (id) => S.users.find((u) => u.id === id);
const campById = (id) => S.campaigns.find((c) => c.id === id);
const uname = (id) => userById(id)?.display || 'Unbekannt';
const ava = (id, cls = '') => { const u = userById(id); return u ? `<span class="ava ${cls}" style="--c:${esc(u.color)}" title="${esc(u.display)}">${esc(initials(u.display))}</span>` : ''; };

async function load(silent = false) {
  try {
    const d = await api('/bootstrap');
    const j = JSON.stringify(d.posts) + JSON.stringify(d.ideas) + JSON.stringify(d.campaigns) + JSON.stringify(d.kpis) + JSON.stringify(d.templates) + JSON.stringify(d.notes) + JSON.stringify(d.users) + JSON.stringify(d.settings) + (d.activity[0]?.id || '');
    const changed = j !== lastJSON; lastJSON = j;
    S = d; lastSync = Date.now(); syncErr = false;
    if (!silent || changed) { if (!$('.app')) renderShell(); render(); }
    syncUi();
  } catch (e) { syncErr = true; syncUi(); if (!silent) throw e; }
}
function syncUi() {
  const s = $('#sync'); if (!s) return;
  s.classList.toggle('err', syncErr);
  s.querySelector('span').textContent = syncErr ? 'Offline' : `Synchronisiert ${ago(lastSync)}`;
}
setInterval(() => { if (S && document.visibilityState === 'visible' && !layer && !$('.drawer')) load(true); else syncUi(); }, 20000);
setInterval(syncUi, 15000);
document.addEventListener('visibilitychange', () => { if (S && document.visibilityState === 'visible' && Date.now() - lastSync > 15000 && !$('.drawer')) load(true); });

// ------------------------------------------------------------------ Auth
async function boot() {
  try {
    const st = await api('/setup');
    if (st.needed) return showSetup(st.keySet);
    await load();
  } catch (e) { if (!$('.auth')) showAuth(e.message); }
}
function authFrame(inner) {
  $('#root').innerHTML = `<div class="auth"><div class="art"><div class="q"><img src="/img/wordmark.png" alt="G_Fragger" style="width:min(420px,100%);margin-bottom:6px"><span>Das interne Team-Panel von G_Fragger – Content planen, Kampagnen steuern und die Website pflegen.</span></div></div><div class="side">${inner}</div></div>`;
}
const brand = `<div class="brand"><img src="/img/logo.png" alt=""><div><b>G_Fragger</b><small>Team-Panel</small></div></div>`;
function showAuth(msg) {
  closeLayer();
  authFrame(`<form id="lf">${brand}<h1>Willkommen zurück</h1><p class="lead">Melde dich mit deinem Team-Konto an.</p>
    <div class="err" id="lerr" ${msg && msg !== 'Bitte neu einloggen.' ? '' : 'hidden'}>${esc(msg || '')}</div>
    <label class="f">Benutzername<input id="lu" autocomplete="username" required maxlength="30"></label>
    <label class="f">Passwort<input id="lp" type="password" autocomplete="current-password" required></label>
    <button class="btn p">Einloggen</button>
    <div class="foot"><a href="/">← Zur Website</a><span>Passwort vergessen? Owner fragen.</span></div></form>`);
  $('#lu').focus();
  $('#lf').onsubmit = async (e) => {
    e.preventDefault(); const b = $('#lf .btn'); b.disabled = true; $('#lerr').hidden = true;
    try {
      const body = { name: $('#lu').value, password: $('#lp').value }; if ($('#lc')) body.code = $('#lc').value;
      const r = await api('/login', { method: 'POST', body });
      if (r.need2fa) { if (!$('#lc')) $('#lp').closest('label').insertAdjacentHTML('afterend', '<label class="f">2FA-Code <small>aus deiner Authenticator-App</small><input id="lc" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required placeholder="123 456" style="font:700 20px var(--mono);letter-spacing:.2em;text-align:center"></label>'); $('#lc').focus(); b.disabled = false; return; }
      lastJSON = ''; $('#root').innerHTML = '<div class="boot"><span class="spin"></span></div>'; await load();
    }
    catch (er) { $('#lerr').textContent = er.message; $('#lerr').hidden = false; b.disabled = false; if ($('#lc')) { $('#lc').value = ''; $('#lc').focus(); } else { $('#lp').value = ''; $('#lp').focus(); } }
  };
}
function showSetup(keySet) {
  authFrame(`<form id="sf">${brand}<h1>Ersteinrichtung</h1><p class="lead">Lege das Owner-Konto an. Den Einrichtungsschlüssel hast du in Cloudflare als <b>SETUP_KEY</b> hinterlegt.</p>
    <div class="err" id="serr" ${keySet ? 'hidden' : ''}>${keySet ? '' : 'In Cloudflare ist noch kein SETUP_KEY gesetzt. Siehe Anleitung (README).'}</div>
    <label class="f">Einrichtungsschlüssel<input id="sk" type="password" required autocomplete="off"></label>
    <label class="f">Benutzername<input id="su" required maxlength="30" placeholder="z. B. G_Fragger" autocomplete="username"></label>
    <label class="f">Passwort <small>mindestens 8 Zeichen</small><input id="sp" type="password" required minlength="8" autocomplete="new-password"></label>
    <button class="btn p">Owner-Konto anlegen</button></form>`);
  $('#sf').onsubmit = async (e) => {
    e.preventDefault(); const b = $('#sf .btn'); b.disabled = true;
    try {
      await api('/setup', { method: 'POST', body: { key: $('#sk').value, name: $('#su').value, password: $('#sp').value } });
      await api('/login', { method: 'POST', body: { name: $('#su').value, password: $('#sp').value } });
      await load(); toast('Willkommen! Dein Owner-Konto ist bereit.');
    } catch (er) { $('#serr').textContent = er.message; $('#serr').hidden = false; b.disabled = false; }
  };
}

// ------------------------------------------------------------------ Shell
const NAV = [
  ['Übersicht', [['dash', 'Dashboard'], ['report', 'Wochenbericht']]],
  ['Content', [['board', 'Redaktionsplan'], ['cal', 'Content-Kalender'], ['clips', 'Clip-Queue'], ['gallery', 'Clip-Galerie'], ['camps', 'Kampagnen'], ['ideas', 'Ideen-Pool']]],
  ['Stream', [['onair', 'Stream-Manager'], ['obs', 'OBS-Steuerung', 'admin'], ['streams', 'Stream-Log & Twitch'], ['ranks', 'Ranked-Tracker']]],
  ['Community', [['news', 'News'], ['gw', 'Giveaways'], ['req', 'Anfragen'], ['viewers', 'Zuschauer & Coins']]],
  ['Business & Tools', [['deals', 'Sponsoren & Deals'], ['kpi', 'Kennzahlen'], ['files', 'Dateien'], ['tpl', 'Hashtags & Vorlagen']]],
  ['Verwaltung', [['web', 'Website', 'admin'], ['integ', 'Integrationen', 'admin'], ['team', 'Team & Rechte'], ['act', 'Aktivität']]]
];
const allowed = (x) => !x[2] || (x[2] === 'admin' ? isAdmin() : isOwner());
const TITLES = Object.fromEntries(NAV.flatMap((g) => g[1]).map((x) => [x[0], x[1]]));
function renderShell() {
  $('#root').innerHTML = `<div class="app" id="app">
    <aside class="sb"><a class="brand" href="/" target="_blank" rel="noopener"><img src="/img/logo.png" alt=""><div><b>G_Fragger</b><small>Team-Panel</small></div></a><nav id="nav"></nav>
      <button class="me" id="mebtn"></button></aside>
    <div class="main"><header class="top"><button class="btn icon ghost burger" id="burger" aria-label="Menü">${I.menu}</button>
      <div class="crumb"><span>Team-Panel</span>/<b id="crumb"></b></div>
      <button class="search" id="searchbtn">${I.search}<span>Suchen oder Befehl …</span><span class="kbd">Strg K</span></button>
      <div class="sync" id="sync"><i></i><span></span></div>
      <button class="btn p" data-act="new-post">${I.plus}<span>Beitrag</span></button></header>
      <main class="content" id="content"></main></div></div>`;
  $('#burger').onclick = () => { $('#app').classList.add('nav-open'); const s = el('<div class="scrim"></div>'); s.onclick = () => { $('#app').classList.remove('nav-open'); s.remove(); }; document.body.appendChild(s); };
  $('#searchbtn').onclick = palette;
  $('#mebtn').onclick = (e) => popMenu(e.currentTarget, [
    { label: 'Profil & Passwort', icon: I.user, run: profile },
    { label: 'Website öffnen', icon: I.ext, run: () => window.open('/', '_blank', 'noopener') },
    '-', { label: 'Ausloggen', icon: I.out, run: logout }
  ]);
  const [h, q] = location.hash.slice(1).split('?'); if (TITLES[h]) view = h;
  const tw = new URLSearchParams(q || '').get('tw');
  if (tw) { history.replaceState(null, '', '#' + view); setTimeout(() => tw.startsWith('ok') ? (toast('Twitch verbunden ✓' + (tw.includes(':') ? ` · Live-Events: ${tw.split(':')[1]}` : '')), confetti()) : toast(tw, { err: true }), 400); }
}
function renderNav() {
  const cnt = { board: S.posts.filter((p) => p.status !== 'live').length, ideas: S.ideas.length, camps: S.campaigns.length, tpl: S.templates.length, clips: S.clips.filter((c) => c.status !== 'fertig').length, news: S.news.length, gw: S.giveaways.filter((g) => g.active).length, files: S.files.length, deals: S.deals.filter((d) => ['anfrage', 'verhandlung', 'aktiv'].includes(d.status)).length };
  const hot = { req: S.requests.filter((r) => r.status === 'neu').length, onair: TW?.live ? 'LIVE' : 0 };
  const mine = S.posts.filter((p) => p.assignee_id === me().id && p.status !== 'live').length;
  $('#nav').innerHTML = NAV.map(([g, items]) => `<div class="grp">${g}</div>` + items.filter(allowed).map(([k, l]) => `<button class="nv${view === k ? ' on' : ''}" data-nav="${k}">${I[k]}${l}${k === 'dash' && mine ? `<span class="ct hot" title="Dir zugewiesen">${mine}</span>` : hot[k] ? `<span class="ct hot">${hot[k]}</span>` : cnt[k] != null ? `<span class="ct">${cnt[k]}</span>` : ''}</button>`).join('')).join('');
  const u = me();
  $('#mebtn').innerHTML = `${ava(u.id, 'lg')}<div style="min-width:0"><b>${esc(u.display)}</b><small>${esc(u.title || u.roleLabel)}</small></div>${I.dots}`;
  $('#crumb').textContent = TITLES[view];
}
function go(v) { if (['web', 'integ', 'obs'].includes(v) && !isAdmin()) v = 'dash'; view = v; history.replaceState(null, '', '#' + v); $('#app')?.classList.remove('nav-open'); $('.scrim')?.remove(); render(); scrollTo(0, 0); }
async function logout() { try { await api('/logout', { method: 'POST' }); } catch {} S = null; lastJSON = ''; showAuth(); }

// ------------------------------------------------------------------ Render
function render() {
  if (!S || !$('#content')) return;
  if (view === 'onair' && $('#oaplayer')) { mgrUpdate(); return; }
  if (view === 'obs' && $('#obsbody')) { renderNav(); return; }
  renderNav();
  const fn = { dash: vDash, board: vBoard, cal: vCal, camps: vCamps, ideas: vIdeas, kpi: vKpi, tpl: vTpl, web: vWeb, team: vTeam, act: vAct, clips: vClips, onair: vOnair, streams: vStreams, ranks: vRanks, news: vNews, gw: vGw, req: vReq, files: vFiles, deals: vDeals, report: vReport, integ: vInteg, viewers: vViewers, gallery: vGallery, obs: vObs }[view] || vDash;
  const keepFocus = document.activeElement?.id;
  const caret = document.activeElement?.selectionStart;
  $('#content').innerHTML = fn();
  if (keepFocus && $('#' + keepFocus) && /^(bq|vwq)$/.test(keepFocus)) { const f = $('#' + keepFocus); f.focus(); try { f.setSelectionRange(caret, caret); } catch {} }
  after[view]?.();
}
const after = {};
const ph = (title, sub, actions = '') => `<div class="ph"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="row">${actions}</div></div>`;
const emptyBox = (icon, t, s, btn = '') => `<div class="empty">${icon}<b>${t}</b><span>${s}</span>${btn}</div>`;
const platPill = (p) => `<span class="pill plat" style="--c:${PC[p] || '#888'}">${esc(p)}</span>`;
const stPill = (s) => `<span class="pill" style="color:${ST[s]?.c}"><i></i>${ST[s]?.l || s}</span>`;

// ---- Streams
function nextStream() {
  const sch = S.settings.schedule || [], now = new Date();
  for (let k = 0; k < 8; k++) {
    const d = addDays(now, k), i = (d.getDay() + 6) % 7, e = sch.find((x) => x.day === i); if (!e || !e.time) continue;
    const [h, m] = e.time.split(':').map(Number), st = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m || 0);
    if (now >= st && now - st < 3 * 36e5) return { live: true, st, i, e }; if (st > now) return { st, i, e };
  }
  return null;
}
const streamOn = (date) => { const i = (date.getDay() + 6) % 7; return (S.settings.schedule || []).find((x) => x.day === i && x.time); };

// ---- Dashboard
function vDash() {
  const u = me(), h = new Date().getHours(), greet = h < 5 ? 'Noch wach' : h < 11 ? 'Guten Morgen' : h < 18 ? 'Hey' : 'Guten Abend';
  const mon = monday(), wS = iso(mon), wE = iso(addDays(mon, 6)), today = iso(new Date());
  const week = S.posts.filter((p) => p.date >= wS && p.date <= wE && p.status !== 'idee');
  const month = Date.now() - 30 * 864e5;
  const k = [
    ['Diese Woche geplant', week.length, `${week.filter((p) => p.status === 'live').length} davon veröffentlicht`, '#b48aff', I.cal],
    ['In Arbeit', S.posts.filter((p) => p.status === 'arbeit').length, 'Aufnahme & Schnitt', '#ffb020', I.edit],
    ['Warten auf Freigabe', S.posts.filter((p) => p.status === 'freigabe').length, 'Bitte checken', '#ff8a4c', I.check],
    ['Veröffentlicht (30 Tage)', S.posts.filter((p) => p.status === 'live' && new Date(p.updated_at) > month).length, `${S.posts.length} Beiträge insgesamt`, '#3be8a0', I.send]
  ];
  const late = S.posts.filter((p) => p.date && p.date < today && !['live', 'idee'].includes(p.status)).length;
  const fr = k[2][1];
  const sub = [`Diese Woche sind <b>${week.length}</b> Beiträge eingeplant`, fr ? `<b>${fr}</b> warten auf Freigabe` : '', late ? `<b style="color:var(--rd)">${late}</b> sind überfällig` : ''].filter(Boolean).join(', ') + '.';
  const ns = nextStream();
  const mine = S.posts.filter((p) => p.assignee_id === u.id && p.status !== 'live').sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
  const ideas = S.ideas.slice().sort((a, b) => b.votes.length - a.votes.length).slice(0, 3);
  return `<div class="hello"><h1>${greet}, ${esc(u.display)}!</h1><p>${sub}</p><div class="row"><button class="btn p" data-act="new-post">${I.plus}Neuer Beitrag</button><button class="btn" data-nav="board">${I.board}Redaktionsplan</button><a class="btn ghost" href="/" target="_blank" rel="noopener">${I.ext}Website</a></div></div>
  <div class="kpis">${k.map(([l, n, s, c, ic]) => `<div class="kpi" style="--c:${c}"><small>${ic}${l}</small><b>${n}</b><span>${s}</span></div>`).join('')}</div>
  ${(() => { const nr = S.requests.filter((r) => r.status === 'neu').length, co = S.clips.filter((c) => c.status === 'offen').length, ga = S.giveaways.find((g) => g.active);
    const chips = [nr ? `<button class="btn sm" data-nav="req">${I.req}${nr} neue Anfrage${nr > 1 ? 'n' : ''}</button>` : '', co ? `<button class="btn sm" data-nav="clips">${I.clips}${co} Clip${co > 1 ? 's' : ''} in der Queue</button>` : '', ga ? `<button class="btn sm" data-nav="gw">${I.gw}Giveaway läuft · ${S.entries.filter((e) => e.giveaway_id === ga.id).length} Teilnehmer</button>` : ''].filter(Boolean);
    return chips.length ? `<div class="row" style="margin-bottom:20px">${chips.join('')}</div>` : ''; })()}
  <div id="dtw" style="margin-bottom:20px">${TW?.live ? liveBanner() : twCard(TW)}</div>
  <div class="dgrid"><div class="dcol">
    <div class="card"><div class="bd next"><div class="ic">${I.live}</div><div><small>${ns ? (ns.live ? 'Laut Streamplan gerade live' : `Nächster Stream · ${DAYL[ns.i]}, ${ns.e.time} Uhr`) : 'Kein Stream geplant'}</small><b id="dcd">${ns ? (ns.live ? 'LIVE' : '–') : '–'}</b><small>${esc(ns?.e.game || '')}</small></div>${isAdmin() ? `<button class="btn sm" data-nav="web">Streamplan</button>` : ''}</div></div>
    <div class="card"><div class="hd"><h3>Diese Woche</h3><small>${fmtD(wS)} – ${fmtD(wE)}</small></div><div class="agenda">${[0, 1, 2, 3, 4, 5, 6].map((i) => { const d = addDays(mon, i), key = iso(d), ps = S.posts.filter((p) => p.date === key).sort((a, b) => (a.time || '').localeCompare(b.time || '')), s = streamOn(d);
      return `<div class="ag${key === today ? ' today' : ''}"><div class="dt"><small>${DAYS[i]}</small><b>${d.getDate()}</b></div><div class="its">${s ? `<div class="stream">● Stream ${esc(s.time)} Uhr${s.game ? ' · ' + esc(s.game) : ''}</div>` : ''}${ps.map((p) => `<div class="it" data-post="${p.id}">${platPill(p.platform)}<b>${esc(p.title)}</b>${p.time ? `<em>${esc(p.time)}</em>` : ''}${stPill(p.status)}</div>`).join('')}${!ps.length && !s ? '<span class="none">Nichts geplant</span>' : ''}</div></div>`; }).join('')}</div></div>
    <div class="card"><div class="hd"><h3>Meine Aufgaben</h3><small>${mine.length} offen</small></div>${mine.length ? mine.map((p) => `<div class="task" data-post="${p.id}">${stPill(p.status)}<b>${esc(p.title)}</b>${platPill(p.platform)}<small class="muted">${p.date ? fmtD(p.date) : 'ohne Datum'}</small></div>`).join('') : `<div class="bd">${emptyBox(I.check, 'Alles erledigt', 'Dir ist gerade nichts zugewiesen.')}</div>`}</div>
  </div><div class="dcol">
    <div class="card"><div class="hd"><h3>Pinnwand</h3><small>fürs ganze Team</small></div><form class="bd" id="noteform" style="display:grid;gap:10px;border-bottom:1px solid var(--line)"><textarea id="notetxt" placeholder="Notiz fürs Team … (Strg + Enter)" maxlength="500" style="min-height:70px"></textarea><div class="row" style="justify-content:flex-end"><button class="btn sm p">${I.plus}Posten</button></div></form>
      <div>${S.notes.length ? S.notes.map((n) => `<div class="note${n.pinned ? ' pin' : ''}"><div><p>${esc(n.text)}</p><small>${esc(uname(n.created_by))} · ${ago(n.created_at)}${n.pinned ? ' · 📌 angepinnt' : ''}</small></div><div class="acts"><button class="btn sm icon ghost" data-act="pin-note" data-id="${n.id}" title="${n.pinned ? 'Lösen' : 'Anpinnen'}">${I.pin}</button><button class="btn sm icon ghost" data-act="del-note" data-id="${n.id}" title="Löschen">${I.trash}</button></div></div>`).join('') : '<div class="bd muted">Noch keine Notizen.</div>'}</div></div>
    <div class="card"><div class="hd"><h3>Top-Ideen</h3><button class="btn sm ghost" data-nav="ideas">Alle</button></div>${ideas.length ? ideas.map((i) => `<div class="task" data-nav="ideas"><span class="pill" style="color:var(--v2)">🔥 ${i.votes.length}</span><b>${esc(i.text)}</b>${platPill(i.platform)}</div>`).join('') : '<div class="bd muted">Noch keine Ideen.</div>'}</div>
    <div class="card"><div class="hd"><h3>Aktivität</h3><button class="btn sm ghost" data-nav="act">Alle</button></div><div class="feed">${feed(S.activity.slice(0, 8))}</div></div>
  </div></div>`;
}
function feed(list) {
  return list.length ? list.map((a) => `<div class="fe">${ava(a.user_id) || '<span class="ava">?</span>'}<div><p><b>${esc(uname(a.user_id))}</b> · ${esc(a.action)}${a.detail ? `: <b>${esc(a.detail)}</b>` : ''}</p><small>${ago(a.created_at)}</small></div></div>`).join('') : '<div class="bd muted">Noch nichts passiert.</div>';
}
let cdTimer = null;
after.dash = () => {
  clearInterval(cdTimer);
  const t = () => { const n = nextStream(), e = $('#dcd'); if (!e || !n || n.live) return; let ms = n.st - new Date(); const d = Math.floor(ms / 864e5); ms -= d * 864e5; e.textContent = (d ? d + 'T ' : '') + `${pad(Math.floor(ms / 36e5))}:${pad(Math.floor(ms % 36e5 / 6e4))}:${pad(Math.floor(ms % 6e4 / 1e3))}`; };
  t(); cdTimer = setInterval(t, 1000);
  $('#noteform').onsubmit = async (e) => { e.preventDefault(); const v = $('#notetxt').value.trim(); if (!v) return; try { await api('/notes', { method: 'POST', body: { text: v } }); await load(); } catch (er) { fail(er); } };
  $('#notetxt').onkeydown = (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('#noteform').requestSubmit(); };
  if (S.integrations?.twitch && (!TW || Date.now() - twAt > 60000)) getTW().then(() => { if (view === 'dash' && $('#dtw')) { $('#dtw').innerHTML = TW?.live ? liveBanner() : twCard(TW); renderNav(); } });
};

// ---- Redaktionsplan
function filtered() {
  const f = V.board, q = f.q.toLowerCase();
  return S.posts.filter((p) => (!f.plat || p.platform === f.plat) && (!f.who || String(p.assignee_id) === f.who) && (!f.camp || String(p.campaign_id) === f.camp) && (!q || `${p.title} ${p.caption}`.toLowerCase().includes(q)));
}
function card(p) {
  const n = (p.checklist || []).filter(Boolean).length, c = campById(p.campaign_id), late = p.date && p.date < iso(new Date()) && !['live', 'idee'].includes(p.status);
  return `<div class="pc" draggable="true" data-post="${p.id}">${c ? `<span class="camp" style="--cc:${esc(c.color)}" title="${esc(c.name)}"></span>` : ''}<div class="tg">${platPill(p.platform)}${p.format ? `<span class="pill">${esc(p.format)}</span>` : ''}</div><h4>${esc(p.title)}</h4>
    <div class="ft"><span class="${late ? 'late' : ''}">${p.date ? fmtD(p.date, { weekday: 'short', day: '2-digit', month: '2-digit' }) + (p.time ? ' · ' + esc(p.time) : '') : 'ohne Datum'}</span><span class="ck${n === 5 ? ' done' : ''}">${I.check}${n}/5</span>${p.assignee_id ? ava(p.assignee_id) : ''}</div></div>`;
}
function vBoard() {
  const f = V.board, L = filtered();
  const opts = (arr, sel, all) => `<option value="">${all}</option>` + arr.map(([v, l]) => `<option value="${esc(v)}"${String(sel) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('');
  const tools = `<div class="tools"><div class="s">${I.search}<input id="bq" type="search" placeholder="Beiträge durchsuchen …" value="${esc(f.q)}"></div>
    <select id="bplat">${opts(S.meta.PLATFORMS.map((p) => [p, p]), f.plat, 'Alle Plattformen')}</select>
    <select id="bwho">${opts(S.users.map((u) => [u.id, u.display]), f.who, 'Alle Personen')}</select>
    <select id="bcamp">${opts(S.campaigns.map((c) => [c.id, c.name]), f.camp, 'Alle Kampagnen')}</select>
    <div class="seg" style="margin-left:auto"><button class="${f.mode === 'board' ? 'on' : ''}" data-act="mode" data-v="board">${I.board}Board</button><button class="${f.mode === 'list' ? 'on' : ''}" data-act="mode" data-v="list">${I.list}Liste</button></div></div>`;
  let body;
  if (f.mode === 'board') {
    body = `<div class="board">${STO.map((s) => { const r = L.filter((p) => p.status === s).sort((a, b) => (a.date || '9').localeCompare(b.date || '9') || (a.time || '').localeCompare(b.time || ''));
      return `<div class="col" data-col="${s}" style="--c:${ST[s].c}"><div class="ch"><i></i>${ST[s].l}<span>${r.length}</span><button class="btn sm icon ghost" data-act="new-post" data-status="${s}" title="Beitrag in ${ST[s].l}">${I.plus}</button></div><div class="cl">${r.map(card).join('')}</div></div>`; }).join('')}</div>`;
  } else {
    const key = f.sort, dir = f.dir, val = (p) => ({ title: p.title.toLowerCase(), status: STO.indexOf(p.status), platform: p.platform, date: (p.date || '9999') + (p.time || ''), camp: campById(p.campaign_id)?.name || '~', who: uname(p.assignee_id), check: (p.checklist || []).filter(Boolean).length }[key]);
    const rows = L.slice().sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * dir);
    const th = (k, l) => `<th data-act="sort" data-k="${k}">${l}${key === k ? (dir > 0 ? ' ↑' : ' ↓') : ''}</th>`;
    body = rows.length ? `<div class="card tscroll"><table class="tbl"><thead><tr>${th('title', 'Titel')}${th('status', 'Status')}${th('platform', 'Plattform')}${th('date', 'Datum')}${th('camp', 'Kampagne')}${th('who', 'Zuständig')}${th('check', 'Checkliste')}</tr></thead><tbody>${rows.map((p) => { const c = campById(p.campaign_id), n = (p.checklist || []).filter(Boolean).length;
      return `<tr class="click" data-post="${p.id}"><td><b>${esc(p.title)}</b></td><td>${stPill(p.status)}</td><td>${platPill(p.platform)}</td><td>${p.date ? fmtD(p.date, { weekday: 'short', day: '2-digit', month: '2-digit' }) + (p.time ? ' · ' + esc(p.time) : '') : '<span class="muted">–</span>'}</td><td>${c ? `<span class="pill" style="color:${esc(c.color)}"><i></i>${esc(c.name)}</span>` : '<span class="muted">–</span>'}</td><td>${p.assignee_id ? `<div class="row" style="gap:8px">${ava(p.assignee_id)}${esc(uname(p.assignee_id))}</div>` : '<span class="muted">–</span>'}</td><td style="min-width:110px"><div class="prog" style="--c:${n === 5 ? 'var(--gr)' : 'var(--v)'}"><i style="width:${n * 20}%"></i></div></td></tr>`; }).join('')}</tbody></table></div>` : emptyBox(I.board, 'Keine Beiträge', 'Für diesen Filter gibt es nichts.', `<button class="btn p" data-act="new-post">${I.plus}Beitrag anlegen</button>`);
  }
  return ph('Redaktionsplan', `${S.posts.length} Beiträge · ziehe Karten zwischen die Spalten, um den Status zu ändern.`, `<button class="btn p" data-act="new-post">${I.plus}Neuer Beitrag</button>`) + tools + body;
}
after.board = () => {
  $('#bq').oninput = (e) => { V.board.q = e.target.value; render(); };
  $('#bplat').onchange = (e) => { V.board.plat = e.target.value; render(); };
  $('#bwho').onchange = (e) => { V.board.who = e.target.value; render(); };
  $('#bcamp').onchange = (e) => { V.board.camp = e.target.value; render(); };
};

// ---- Drag & Drop (Board + Kalender)
let dragId = null;
document.addEventListener('dragstart', (e) => { const c = e.target.closest?.('[data-post]'); if (!c) return; dragId = +c.dataset.post; c.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(dragId)); } catch {} });
document.addEventListener('dragend', (e) => { e.target.classList?.remove('drag'); $$('.over').forEach((x) => x.classList.remove('over')); });
document.addEventListener('dragover', (e) => { const t = e.target.closest?.('.col,.cday'); if (!t || dragId == null) return; e.preventDefault(); $$('.over').forEach((x) => x !== t && x.classList.remove('over')); t.classList.add('over'); });
document.addEventListener('drop', async (e) => {
  const t = e.target.closest?.('.col,.cday'); if (!t || dragId == null) return; e.preventDefault(); t.classList.remove('over');
  const p = S.posts.find((x) => x.id === dragId); dragId = null; if (!p) return;
  const patch = t.dataset.col ? { status: t.dataset.col } : { date: t.dataset.date };
  if ((patch.status && patch.status === p.status) || (patch.date && patch.date === p.date)) return;
  const prev = { status: p.status, date: p.date }; Object.assign(p, patch); render();
  try { await api('/posts/' + p.id, { method: 'PUT', body: patch }); if (patch.status === 'live') { confetti(); toast('Veröffentlicht! 🎉'); } await load(true); }
  catch (er) { Object.assign(p, prev); render(); fail(er); }
});

// ---- Kalender
function vCal() {
  const m = V.cal.m, first = new Date(m.getFullYear(), m.getMonth(), 1), start = monday(first), today = iso(new Date());
  let cells = '';
  for (let i = 0; i < 42; i++) {
    const d = addDays(start, i), key = iso(d), ps = S.posts.filter((p) => p.date === key).sort((a, b) => (a.time || '').localeCompare(b.time || '')), s = streamOn(d);
    cells += `<div class="cday${d.getMonth() !== m.getMonth() ? ' out' : ''}${key === today ? ' tod' : ''}" data-date="${key}"><div class="n"><b>${d.getDate()}</b>${s ? `<span class="sm" title="Stream ${esc(s.time)}${s.game ? ' · ' + esc(s.game) : ''}">● ${esc(s.time)}</span>` : ''}</div>${ps.map((p) => `<div class="chip${p.status === 'live' ? ' live' : ''}" draggable="true" data-post="${p.id}" style="--c:${PC[p.platform] || '#888'}" title="${esc(p.title)} · ${ST[p.status].l}">${p.time ? `<em>${esc(p.time)}</em>` : ''}${esc(p.title)}</div>`).join('')}</div>`;
  }
  return ph('Content-Kalender', 'Klick auf einen Tag legt dort einen Beitrag an · Beiträge auf andere Tage ziehen · ● = Stream laut Plan', `<button class="btn p" data-act="new-post">${I.plus}Neuer Beitrag</button>`) +
    `<div class="calh"><button class="btn icon" data-act="cal" data-v="-1" aria-label="Vorheriger Monat">${I.left}</button><button class="btn icon" data-act="cal" data-v="1" aria-label="Nächster Monat">${I.right}</button><h2>${m.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}</h2><button class="btn sm" data-act="cal" data-v="0">Heute</button>
    <div class="row" style="margin-left:auto;gap:6px">${Object.entries(PC).map(([k, c]) => `<span class="pill plat" style="--c:${c}">${k}</span>`).join('')}</div></div>
    <div class="cal">${DAYS.map((d) => `<div class="dn">${d}</div>`).join('')}${cells}</div>`;
}

// ---- Kampagnen
function vCamps() {
  const today = iso(new Date());
  return ph('Kampagnen', 'Bündle Beiträge zu Aktionen – z. B. Subathon, Follower-Ziel oder Turnier.', `<button class="btn p" data-act="camp-form">${I.plus}Neue Kampagne</button>`) +
    (S.campaigns.length ? `<div class="cards">${S.campaigns.map((c) => { const ps = S.posts.filter((p) => p.campaign_id === c.id), done = ps.filter((p) => p.status === 'live').length, pc = ps.length ? Math.round(done / ps.length * 100) : 0;
      const left = c.end ? Math.ceil((pdate(c.end) - pdate(today)) / 864e5) : null;
      return `<div class="card cc" style="--c:${esc(c.color)}"><div class="acts"><button class="btn sm icon ghost" data-act="camp-form" data-id="${c.id}" title="Bearbeiten">${I.edit}</button><button class="btn sm icon ghost" data-act="camp-del" data-id="${c.id}" title="Löschen">${I.trash}</button></div>
        <h3>${esc(c.name)}</h3><div class="meta">${c.goal ? `<span>🎯 ${esc(c.goal)}</span>` : ''}${c.start || c.end ? `<span>📅 ${fmtD(c.start) || '…'} – ${fmtD(c.end) || '…'}</span>` : ''}${left != null ? `<span style="color:${left < 0 ? 'var(--muted)' : left <= 3 ? 'var(--or)' : 'var(--gr)'}">${left < 0 ? 'beendet' : left === 0 ? 'endet heute' : `noch ${left} Tage`}</span>` : ''}</div>
        <div class="prog" style="--c:${esc(c.color)}"><i style="width:${pc}%"></i></div><div class="nums"><span><b>${done}</b> von <b>${ps.length}</b> Beiträgen veröffentlicht</span><b>${pc}%</b></div>
        <div class="row"><button class="btn sm" data-act="camp-show" data-id="${c.id}">${I.board}Beiträge ansehen</button><button class="btn sm ghost" data-act="new-post" data-camp="${c.id}">${I.plus}Beitrag</button></div></div>`; }).join('')}</div>`
      : emptyBox(I.camps, 'Noch keine Kampagne', 'Leg die erste an und ordne ihr Beiträge zu.', `<button class="btn p" data-act="camp-form">${I.plus}Kampagne anlegen</button>`));
}
function campForm(id) {
  const c = id ? campById(id) : { name: '', goal: '', start: '', end: '', color: S.meta.COLORS[S.campaigns.length % S.meta.COLORS.length] };
  modal({ title: id ? 'Kampagne bearbeiten' : 'Neue Kampagne', ok: id ? 'Speichern' : 'Anlegen',
    body: `<label class="f">Name<input id="cn" required maxlength="60" value="${esc(c.name)}" placeholder="z. B. Subathon März"></label><label class="f">Ziel<input id="cg" maxlength="100" value="${esc(c.goal || '')}" placeholder="z. B. 1.000 Follower"></label>
      <div class="g2"><label class="f">Start<input id="cs" type="date" value="${esc(c.start || '')}"></label><label class="f">Ende<input id="ce" type="date" value="${esc(c.end || '')}"></label></div>
      <label class="f">Farbe<div class="row">${S.meta.COLORS.map((col) => `<label style="cursor:pointer"><input type="radio" name="cc" value="${col}" ${col === c.color ? 'checked' : ''} hidden><span class="ava" style="--c:${col};outline:${col === c.color ? '2px solid #fff' : 'none'};outline-offset:2px" data-col></span></label>`).join('')}</div></label>`,
    onOk: async (m) => { const body = { name: $('#cn', m).value, goal: $('#cg', m).value, start: $('#cs', m).value, end: $('#ce', m).value, color: $('input[name=cc]:checked', m)?.value }; await api('/campaigns' + (id ? '/' + id : ''), { method: id ? 'PUT' : 'POST', body }); toast(id ? 'Kampagne gespeichert' : 'Kampagne angelegt'); await load(); }
  });
  $$('.modal [data-col]').forEach((s) => s.parentElement.onclick = () => { $$('.modal [data-col]').forEach((x) => x.style.outline = 'none'); s.style.outline = '2px solid #fff'; });
}

// ---- Ideen
function vIdeas() {
  const L = S.ideas.slice().sort((a, b) => b.votes.length - a.votes.length || b.id - a.id);
  return ph('Ideen-Pool', 'Ideen sammeln, mit 🔥 abstimmen und die besten direkt in den Redaktionsplan schieben.') +
    `<form class="card bd" id="ideaform" style="display:grid;grid-template-columns:minmax(0,1fr) 170px auto;gap:10px;margin-bottom:18px"><input id="itxt" required maxlength="200" placeholder="Neue Idee … z. B. Reaction auf die lustigsten Ranked-Fails"><select id="iplat">${S.meta.PLATFORMS.map((p) => `<option>${p}</option>`).join('')}</select><button class="btn p">${I.plus}Hinzufügen</button></form>` +
    (L.length ? `<div style="display:grid;gap:10px">${L.map((i) => { const on = i.votes.includes(me().id), canDel = i.created_by === me().id || isAdmin();
      return `<div class="card idea"><button class="vote${on ? ' on' : ''}" data-act="vote" data-id="${i.id}" title="${on ? 'Stimme zurücknehmen' : 'Abstimmen'}">${I.fire}${i.votes.length}</button><div><p>${esc(i.text)}</p><div class="meta">${platPill(i.platform)}${ava(i.created_by)}<span>${esc(uname(i.created_by))} · ${ago(i.created_at)}</span>${i.votes.length ? `<span>· Stimmen: ${i.votes.map((v) => esc(uname(v))).join(', ')}</span>` : ''}</div></div>
        <div class="row"><button class="btn sm" data-act="convert" data-id="${i.id}">${I.right}In den Plan</button>${canDel ? `<button class="btn sm icon ghost" data-act="idea-del" data-id="${i.id}" title="Löschen">${I.trash}</button>` : ''}</div></div>`; }).join('')}</div>`
      : emptyBox(I.ideas, 'Noch keine Ideen', 'Schreib oben die erste Idee rein.'));
}
after.ideas = () => { $('#ideaform').onsubmit = async (e) => { e.preventDefault(); try { await api('/ideas', { method: 'POST', body: { text: $('#itxt').value, platform: $('#iplat').value } }); toast('Idee hinzugefügt'); await load(); $('#itxt')?.focus(); } catch (er) { fail(er); } }; };
// ---- Kennzahlen
function vKpi() {
  const by = {}; S.kpis.forEach((k) => (by[k.platform] = by[k.platform] || []).push(k));
  Object.values(by).forEach((a) => a.sort((x, y) => x.date.localeCompare(y.date)));
  const tiles = Object.entries(by).map(([p, a]) => { const l = a[a.length - 1], pr = a[a.length - 2], d = pr ? l.followers - pr.followers : null;
    return `<div class="card kt" style="--c:${PC[p] || '#888'}"><small>${esc(p)}</small><b>${fmtN(l.followers)}</b>${d != null ? `<span class="${d >= 0 ? 'up' : 'dn'}">${d >= 0 ? '▲ +' : '▼ '}${fmtN(d)} seit ${fmtD(pr.date)}</span>` : '<span class="muted">Erster Eintrag</span>'}${l.views != null ? `<span class="muted">${fmtN(l.views)} Aufrufe/Woche</span>` : ''}</div>`; }).join('');
  return ph('Kennzahlen', 'Trag regelmäßig (z. B. jeden Montag) die Follower pro Plattform ein – daraus entsteht der Verlauf.') +
    `<form class="card bd" id="kpiform" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;align-items:end;margin-bottom:18px">
      <label class="f">Datum<input id="kd" type="date" required value="${iso(new Date())}"></label><label class="f">Plattform<select id="kp">${S.meta.PLATFORMS.map((p) => `<option${V.kpiPlat === p ? ' selected' : ''}>${p}</option>`).join('')}</select></label>
      <label class="f">Follower<input id="kf" type="number" min="0" inputmode="numeric" required></label><label class="f">Aufrufe / Woche <small>optional</small><input id="kv" type="number" min="0" inputmode="numeric"></label><button class="btn p">${I.plus}Eintragen</button></form>` +
    (S.kpis.length ? `<div class="ktiles">${tiles}</div><div class="card" style="margin-bottom:18px"><div class="hd"><h3>Follower-Verlauf</h3><small>alle Plattformen</small></div><div class="bd"><svg id="chart" role="img" aria-label="Follower-Verlauf"></svg></div></div>
      <div class="card tscroll"><table class="tbl"><thead><tr><th>Datum</th><th>Plattform</th><th>Follower</th><th>Aufrufe</th><th>Von</th><th></th></tr></thead><tbody>${S.kpis.slice().sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id).map((k) => `<tr><td>${fmtD(k.date, { day: '2-digit', month: '2-digit', year: 'numeric' })}</td><td>${platPill(k.platform)}</td><td><b>${fmtN(k.followers)}</b></td><td>${k.views != null ? fmtN(k.views) : '–'}</td><td>${esc(uname(k.created_by))}</td><td style="text-align:right"><button class="btn sm icon ghost" data-act="kpi-del" data-id="${k.id}" title="Löschen">${I.trash}</button></td></tr>`).join('')}</tbody></table></div>`
      : emptyBox(I.kpi, 'Noch keine Zahlen', 'Trag oben den ersten Stand ein.'));
}
let chartRO = null;
after.kpi = () => {
  $('#kpiform').onsubmit = async (e) => { e.preventDefault(); V.kpiPlat = $('#kp').value; try { await api('/kpis', { method: 'POST', body: { date: $('#kd').value, platform: $('#kp').value, followers: $('#kf').value, views: $('#kv').value } }); toast('Eingetragen'); await load(); } catch (er) { fail(er); } };
  const svg = $('#chart'); if (!svg) return;
  const draw = () => {
    const W = svg.clientWidth || 700, H = 300, P = { l: 56, r: 100, t: 14, b: 30 }; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const by = {}; S.kpis.forEach((k) => (by[k.platform] = by[k.platform] || []).push(k)); Object.values(by).forEach((a) => a.sort((x, y) => x.date.localeCompare(y.date)));
    const all = S.kpis, ts = all.map((k) => pdate(k.date).getTime()), t0 = Math.min(...ts), t1 = Math.max(...ts), mx = Math.max(...all.map((k) => k.followers)) * 1.12 || 10;
    const X = (t) => P.l + (t1 === t0 ? (W - P.l - P.r) / 2 : (t - t0) / (t1 - t0) * (W - P.l - P.r)), Y = (v) => H - P.b - v / mx * (H - P.t - P.b);
    let g = '';
    for (let i = 0; i <= 4; i++) { const v = mx * i / 4, y = Y(v); g += `<line x1="${P.l}" x2="${W - P.r}" y1="${y}" y2="${y}" stroke="#271d42"/><text x="${P.l - 10}" y="${y + 4}" fill="#8e80ad" font-size="11" text-anchor="end">${fmtN(Math.round(v))}</text>`; }
    g += `<text x="${P.l}" y="${H - 8}" fill="#8e80ad" font-size="11">${new Date(t0).toLocaleDateString('de-DE')}</text><text x="${W - P.r}" y="${H - 8}" fill="#8e80ad" font-size="11" text-anchor="end">${new Date(t1).toLocaleDateString('de-DE')}</text>`;
    const ends = [];
    for (const [p, a] of Object.entries(by)) { const c = PC[p] || '#888', pts = a.map((k) => [X(pdate(k.date).getTime()), Y(k.followers), k]);
      if (pts.length > 1) g += `<path d="M${pts.map((q) => q[0] + ' ' + q[1]).join('L')}L${pts[pts.length - 1][0]} ${H - P.b}L${pts[0][0]} ${H - P.b}Z" fill="${c}" opacity=".07"/>`;
      g += `<polyline points="${pts.map((q) => q[0] + ',' + q[1]).join(' ')}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round"/>` + pts.map((q) => `<circle cx="${q[0]}" cy="${q[1]}" r="4" fill="${c}" stroke="#161027" stroke-width="2"><title>${esc(p)} · ${fmtD(q[2].date)}: ${fmtN(q[2].followers)}</title></circle>`).join('');
      ends.push({ p, c, y: pts[pts.length - 1][1] }); }
    ends.sort((a, b) => a.y - b.y); let last = -99; for (const e of ends) { const y = Math.max(e.y, last + 16); last = y; g += `<text x="${W - P.r + 10}" y="${y + 4}" fill="${e.c}" font-size="12" font-weight="700">${esc(e.p)}</text>`; }
    svg.innerHTML = g;
  };
  chartRO?.disconnect(); chartRO = new ResizeObserver(draw); chartRO.observe(svg);
};

// ---- Vorlagen
function vTpl() {
  return ph('Hashtags & Vorlagen', 'Standard-Hashtags, Captions und Texte – mit einem Klick kopieren oder im Beitrag einfügen.', `<button class="btn p" data-act="tpl-form">${I.plus}Neue Vorlage</button>`) +
    (S.templates.length ? `<div class="cards">${S.templates.map((t) => `<div class="card tpl"><div class="row" style="justify-content:space-between"><h3 style="font-size:16px">${esc(t.name)}</h3><div class="row" style="gap:2px"><button class="btn sm icon ghost" data-act="tpl-form" data-id="${t.id}" title="Bearbeiten">${I.edit}</button><button class="btn sm icon ghost" data-act="tpl-del" data-id="${t.id}" title="Löschen">${I.trash}</button></div></div><pre>${esc(t.text)}</pre><button class="btn" data-act="tpl-copy" data-id="${t.id}">${I.copy}Kopieren</button></div>`).join('')}</div>`
      : emptyBox(I.tpl, 'Noch keine Vorlagen', 'Zum Beispiel eure Standard-Hashtags für TikTok.', `<button class="btn p" data-act="tpl-form">${I.plus}Vorlage anlegen</button>`));
}
function tplForm(id) {
  const t = id ? S.templates.find((x) => x.id === id) : { name: '', text: '' };
  modal({ title: id ? 'Vorlage bearbeiten' : 'Neue Vorlage', wide: true, body: `<label class="f">Name<input id="tn" required maxlength="60" value="${esc(t.name)}" placeholder="z. B. Hashtags R6 TikTok"></label><label class="f">Text<textarea id="tt" required maxlength="2000" style="min-height:180px" placeholder="#rainbowsixsiege #r6 #gfragger …">${esc(t.text)}</textarea></label>`,
    onOk: async (m) => { await api('/templates' + (id ? '/' + id : ''), { method: id ? 'PUT' : 'POST', body: { name: $('#tn', m).value, text: $('#tt', m).value } }); toast('Vorlage gespeichert'); await load(); } });
}

// ---- Website
function vWeb() {
  if (!isAdmin()) return emptyBox(I.web, 'Keine Rechte', 'Nur Owner und Admins können die Website bearbeiten.');
  const t = V.web, s = S.settings;
  const tabs = [['schedule', 'Streamplan'], ['socials', 'Social-Links'], ['team', 'Team-Seite'], ['about', 'Über mich'], ['announcement', 'Ankündigung']];
  let body = '';
  if (t === 'schedule') body = `<div class="card"><div class="hd"><h3>Streamplan</h3><small>daraus laufen Countdown & „Live laut Plan“</small></div><div class="bd" id="wsched">${s.schedule.map((e) => `<div class="srow" data-day="${e.day}"><b>${DAYL[e.day]}</b><input type="time" class="wt" value="${esc(e.time)}" aria-label="Uhrzeit ${DAYL[e.day]}"><div class="row" style="flex-wrap:nowrap"><select class="wg" aria-label="Spiel ${DAYL[e.day]}"><option value="">– Spiel –</option>${GAMES.map((g) => `<option${e.game === g ? ' selected' : ''}>${g}</option>`).join('')}${e.game && !GAMES.includes(e.game) ? `<option selected>${esc(e.game)}</option>` : ''}<option value="__custom">Anderes …</option></select><button class="btn sm ghost" data-act="sched-clear" title="Frei">${I.x}</button></div></div>`).join('')}</div></div>`;
  if (t === 'socials') body = `<div class="card"><div class="hd"><h3>Social-Links</h3><small>leer = „bald“ auf der Website</small></div><div class="bd g2">${[['twitch', 'Twitch'], ['youtube', 'YouTube'], ['tiktok', 'TikTok'], ['instagram', 'Instagram'], ['discord', 'Discord (Einladungslink)'], ['x', 'X / Twitter']].map(([k, l]) => `<label class="f">${l}<input class="wl" data-k="${k}" type="url" placeholder="https://…" value="${esc(s.socials[k] || '')}"></label>`).join('')}</div></div>`;
  if (t === 'team') body = `<div class="card"><div class="hd"><h3>Team auf der Website</h3><small>Rolle „Streamer“ bekommt das Logo als Bild</small></div><div class="bd"><div id="wteam">${s.team.map((m, i) => teamRow(m, i)).join('')}</div><button class="btn sm" data-act="wteam-add" style="margin-top:10px">${I.plus}Mitglied</button></div></div>`;
  if (t === 'about') body = `<div class="card"><div class="hd"><h3>Über-mich-Text</h3><small>Abschnitt „Hi, ich bin G_Fragger“</small></div><div class="bd"><textarea id="wabout" maxlength="1200" style="min-height:180px">${esc(s.about?.text || '')}</textarea><div class="cnt" id="waboutc"></div></div></div>`;
  if (t === 'announcement') body = `<div class="card"><div class="hd"><h3>Ankündigungsleiste</h3><small>erscheint ganz oben auf der Website</small></div><div class="bd" style="display:grid;gap:14px"><label class="row" style="gap:12px;font-weight:600"><span class="switch"><input type="checkbox" id="wannon" ${s.announcement?.active ? 'checked' : ''}><span></span></span>Leiste anzeigen</label><label class="f">Text<input id="wann" maxlength="160" value="${esc(s.announcement?.text || '')}" placeholder="z. B. Heute 20 Uhr: Subathon-Start! 🎉"></label></div></div>`;
  return ph('Website', 'Inhalte der öffentlichen Website ändern – nach dem Speichern sofort online.', `<a class="btn" href="/" target="_blank" rel="noopener">${I.ext}Website ansehen</a><button class="btn p" data-act="web-save">${I.check}Speichern</button>`) +
    `<div class="tabs">${tabs.map(([k, l]) => `<button class="${t === k ? 'on' : ''}" data-act="web-tab" data-v="${k}">${l}</button>`).join('')}</div>` + body;
}
const teamRow = (m, i) => `<div class="trow" data-i="${i}"><input class="tn" placeholder="Name" maxlength="40" value="${esc(m.name)}" aria-label="Name"><input class="tr" placeholder="Rolle" maxlength="40" value="${esc(m.role)}" aria-label="Rolle"><input class="tt" placeholder="Kurzer Text" maxlength="160" value="${esc(m.text)}" aria-label="Text"><button class="btn sm icon ghost" data-act="wteam-del" title="Entfernen">${I.trash}</button></div>`;
after.web = () => {
  $$('.wg').forEach((s) => s.onchange = () => { if (s.value === '__custom') { const v = prompt('Welches Spiel?'); if (v && v.trim()) { const o = new Option(v.trim().slice(0, 40), v.trim().slice(0, 40), true, true); s.add(o, s.options.length - 1); } else s.value = ''; } });
  const a = $('#wabout'); if (a) { const c = () => $('#waboutc').textContent = `${a.value.length}/1200`; a.oninput = c; c(); }
};
function collectWeb() {
  const t = V.web;
  if (t === 'schedule') return $$('#wsched .srow').map((r) => ({ day: +r.dataset.day, time: $('.wt', r).value, game: $('.wg', r).value === '__custom' ? '' : $('.wg', r).value }));
  if (t === 'socials') { const o = {}; for (const i of $$('.wl')) { const v = i.value.trim(); if (v && !/^https:\/\//.test(v)) throw new Error(`Link für ${i.dataset.k} muss mit https:// anfangen.`); o[i.dataset.k] = v; } return o; }
  if (t === 'team') return $$('#wteam .trow').map((r) => ({ name: $('.tn', r).value, role: $('.tr', r).value, text: $('.tt', r).value }));
  if (t === 'about') return { text: $('#wabout').value };
  if (t === 'announcement') return { text: $('#wann').value, active: $('#wannon').checked };
}

// ---- Team & Rechte
function vTeam() {
  const rights = `<div class="card" style="margin-top:18px"><div class="hd"><h3>Wer darf was?</h3></div><div class="bd g3">
    <div><span class="role owner">Owner</span><p class="muted" style="margin:8px 0 0">Alles – inklusive Teammitglieder anlegen, Rollen vergeben und Passwörter zurücksetzen. Es kann mehrere Owner geben.</p></div>
    <div><span class="role admin">Admin</span><p class="muted" style="margin:8px 0 0">Content planen und die Website bearbeiten (Streamplan, Links, Team-Seite, Ankündigung).</p></div>
    <div><span class="role member">Mitglied</span><p class="muted" style="margin:8px 0 0">Content planen: Redaktionsplan, Kalender, Kampagnen, Ideen, Kennzahlen und Vorlagen.</p></div></div></div>`;
  return ph('Team & Rechte', `${S.users.filter((u) => u.active).length} aktive Mitglieder`, isOwner() ? `<button class="btn p" data-act="user-form">${I.plus}Mitglied hinzufügen</button>` : '') +
    `<div class="card">${S.users.map((u) => { const open = S.posts.filter((p) => p.assignee_id === u.id && p.status !== 'live').length;
      return `<div class="urow${u.active ? '' : ' off'}">${ava(u.id, 'lg')}<div><b>${esc(u.display)}${u.id === me().id ? ' <span class="muted" style="font-weight:500">(du)</span>' : ''}</b><small>@${esc(u.name)}${u.title ? ' · ' + esc(u.title) : ''}</small></div><div class="hide-m"><span class="role ${u.role}">${u.roleLabel}</span>${u.active ? '' : ' <span class="pill">deaktiviert</span>'}</div><div class="hide-m"><small>${open} offene Aufgaben<br>${u.last_login ? 'zuletzt ' + ago(u.last_login) : 'noch nie eingeloggt'}</small></div>
        <div>${isOwner() && u.role !== 'owner' ? `<button class="btn sm icon ghost" data-act="user-menu" data-id="${u.id}" aria-label="Optionen">${I.dots}</button>` : u.id === me().id ? `<button class="btn sm" data-act="profile">Profil</button>` : ''}</div></div>`; }).join('')}</div>` + rights;
}
function userForm(id) {
  const u = id ? userById(id) : { name: '', display: '', title: '', role: 'member', color: S.meta.COLORS[S.users.length % S.meta.COLORS.length] };
  modal({ title: id ? `${u.display} bearbeiten` : 'Mitglied hinzufügen', text: id ? '' : 'Das Mitglied loggt sich mit Benutzername und Start-Passwort ein und kann das Passwort danach selbst ändern.',
    body: `${id ? '' : `<label class="f">Benutzername <small>für den Login</small><input id="un" required maxlength="30" pattern="[A-Za-z0-9._ \\-]{2,30}" placeholder="z. B. Lenny"></label>`}
      <div class="g2"><label class="f">Anzeigename<input id="ud" maxlength="30" value="${esc(u.display)}" placeholder="wie im Panel angezeigt"></label><label class="f">Aufgabe<input id="ut" maxlength="40" value="${esc(u.title || '')}" placeholder="z. B. Cutter"></label></div>
      <div class="g2"><label class="f">Rolle<select id="ur"><option value="member"${u.role === 'member' ? ' selected' : ''}>Mitglied</option><option value="admin"${u.role === 'admin' ? ' selected' : ''}>Admin</option><option value="owner"${u.role === 'owner' ? ' selected' : ''}>Owner (volle Rechte)</option></select></label><label class="f">Farbe<input id="uc" type="color" value="${esc(u.color)}"></label></div>
      <label class="f">${id ? 'Neues Passwort <small>leer lassen = unverändert</small>' : 'Start-Passwort <small>mindestens 8 Zeichen</small>'}<input id="up" type="text" ${id ? '' : 'required'} minlength="8" autocomplete="new-password"></label>`,
    ok: id ? 'Speichern' : 'Hinzufügen',
    onOk: async (m) => { const body = { display: $('#ud', m).value, title: $('#ut', m).value, role: $('#ur', m).value, color: $('#uc', m).value }; if ($('#up', m).value) body.password = $('#up', m).value; if (!id) body.name = $('#un', m).value;
      await api('/users' + (id ? '/' + id : ''), { method: id ? 'PUT' : 'POST', body }); toast(id ? 'Gespeichert' : 'Mitglied hinzugefügt'); await load(); }
  });
}
function profile() {
  const u = me();
  modal({ title: 'Profil & Passwort', body: `<div class="row" style="gap:14px">${ava(u.id, 'xl')}<div><b style="font-size:16px">${esc(u.display)}</b><div class="muted">@${esc(u.name)} · <span class="role ${u.role}">${u.roleLabel}</span></div></div></div>
    <div class="g2"><label class="f">Anzeigename<input id="pd" maxlength="30" value="${esc(u.display)}"></label><label class="f">Farbe<input id="pc" type="color" value="${esc(u.color)}"></label></div>
    <hr style="border:0;border-top:1px solid var(--line);margin:4px 0"><b>Passwort ändern <small class="muted" style="font-weight:400">optional</small></b>
    <div class="g2"><label class="f">Aktuelles Passwort<input id="po" type="password" autocomplete="current-password"></label><label class="f">Neues Passwort<input id="pn" type="password" minlength="8" autocomplete="new-password"></label></div>
    <hr style="border:0;border-top:1px solid var(--line);margin:4px 0"><div class="row" style="justify-content:space-between"><div class="row" style="gap:10px">${I.shield}<div><b>2-Faktor-Login</b><div class="muted" style="font-size:13px">${u.totp_on ? 'Aktiv – beim Login wird ein Code abgefragt.' : 'Extra-Schutz mit einer Authenticator-App.'}</div></div></div>${u.totp_on ? '<button type="button" class="btn sm danger" data-act="2fa-off">Ausschalten</button>' : '<button type="button" class="btn sm p" data-act="2fa-on">Einrichten</button>'}</div>`,
    onOk: async (m) => { await api('/me', { method: 'PUT', body: { display: $('#pd', m).value, color: $('#pc', m).value } }); if ($('#pn', m).value) await api('/me/password', { method: 'POST', body: { old: $('#po', m).value, password: $('#pn', m).value } }); toast('Profil gespeichert'); await load(); } });
}

// ---- Aktivität
function vAct() {
  const groups = {}; S.activity.forEach((a) => { const k = new Date(a.created_at).toLocaleDateString('de-DE', { weekday: 'long', day: '2-digit', month: 'long' }); (groups[k] = groups[k] || []).push(a); });
  return ph('Aktivität', 'Wer hat wann was geändert – die letzten 60 Einträge.') + (S.activity.length ? Object.entries(groups).map(([d, l]) => `<div class="card" style="margin-bottom:14px"><div class="hd"><h3>${esc(d)}</h3><small>${l.length} Einträge</small></div><div class="feed">${feed(l)}</div></div>`).join('') : emptyBox(I.act, 'Noch keine Aktivität', ''));
}

// ------------------------------------------------------------------ Beitrag-Editor (Drawer)
function openPost(id, preset = {}) {
  const p = id ? S.posts.find((x) => x.id === id) : null; if (id && !p) return;
  const v = p ? structuredClone(p) : { title: '', platform: 'TikTok', format: 'Clip', status: 'idee', date: '', time: '', campaign_id: null, caption: '', checklist: [], assignee_id: me().id, ...preset };
  const ov = el('<div class="ov"></div>');
  const d = el(`<form class="drawer" role="dialog" aria-label="Beitrag"><div class="dh"><span class="pill" style="color:${ST[v.status].c}" id="dst"><i></i>${ST[v.status].l}</span><h2>${p ? 'Beitrag bearbeiten' : 'Neuer Beitrag'}</h2><button type="button" class="btn icon ghost" data-x aria-label="Schließen">${I.x}</button></div>
    <div class="db"><input class="ttl" id="pt" required maxlength="140" placeholder="Titel des Beitrags …" value="${esc(v.title)}">
      <div><div class="muted" style="font-size:13px;font-weight:600;margin-bottom:8px">Status</div><div class="sts" id="psts">${STO.map((s) => `<button type="button" data-s="${s}" class="${v.status === s ? 'on' : ''}" style="--c:${ST[s].c}"><i></i>${ST[s].l}</button>`).join('')}</div></div>
      <div class="g2"><label class="f">Plattform<select id="pp">${S.meta.PLATFORMS.map((x) => `<option${x === v.platform ? ' selected' : ''}>${x}</option>`).join('')}</select></label><label class="f">Format<select id="pf">${S.meta.FORMATS.map((x) => `<option${x === v.format ? ' selected' : ''}>${x}</option>`).join('')}</select></label></div>
      <div class="g2"><label class="f">Datum<input id="pd" type="date" value="${esc(v.date || '')}"></label><label class="f">Uhrzeit<input id="pti" type="time" value="${esc(v.time || '')}"></label></div>
      <div class="g2"><label class="f">Kampagne<select id="pc"><option value="">Keine</option>${S.campaigns.map((c) => `<option value="${c.id}"${c.id === v.campaign_id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label><label class="f">Zuständig<select id="pa"><option value="">Niemand</option>${S.users.filter((u) => u.active).map((u) => `<option value="${u.id}"${u.id === v.assignee_id ? ' selected' : ''}>${esc(u.display)}</option>`).join('')}</select></label></div>
      <label class="f">Caption / Notizen<textarea id="pcap" maxlength="3000" style="min-height:150px" placeholder="Text, Hashtags, Links, Ideen zum Schnitt …">${esc(v.caption || '')}</textarea><div class="row" style="justify-content:space-between"><select id="ptpl" style="width:auto;height:32px;font-size:13px"><option value="">+ Vorlage einfügen</option>${S.templates.map((t) => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select><span class="cnt" id="pcnt"></span></div></label>
      <div><div class="muted" style="font-size:13px;font-weight:600;margin-bottom:8px">Checkliste <span id="pckn"></span></div><div class="checks">${CHECK.map((c, i) => `<label><input type="checkbox" data-c="${i}" ${v.checklist?.[i] ? 'checked' : ''}><span>${c}</span></label>`).join('')}</div></div>
      ${p ? `<div><div class="muted" style="font-size:13px;font-weight:600;margin-bottom:8px">Kommentare & Feedback</div><div class="cms" id="pcm">${commentsHtml(p.id)}</div><div class="row" style="margin-top:8px;flex-wrap:nowrap"><input id="pctxt" maxlength="1000" placeholder="Feedback schreiben … (Enter = senden)"><button type="button" class="btn" id="pcadd">${I.send}</button></div></div>` : ''}
      ${p ? `<div class="muted" style="font-size:12.5px">Angelegt von ${esc(uname(p.created_by))} · ${ago(p.created_at)} · zuletzt geändert ${ago(p.updated_at)}</div>` : ''}
    </div><div class="df">${p ? `<button type="button" class="btn danger" id="pdel">${I.trash}Löschen</button>` : '<span></span>'}<div class="row"><button type="button" class="btn ghost" data-x>Abbrechen</button><button class="btn p" id="psave">${I.check}${p ? 'Speichern' : 'Anlegen'}</button></div></div></form>`);
  let status = v.status;
  const close = () => { closeLayer(); };
  ov.onclick = close; $$('[data-x]', d).forEach((b) => b.onclick = close);
  $('#psts', d).onclick = (e) => { const b = e.target.closest('[data-s]'); if (!b) return; status = b.dataset.s; $$('#psts button', d).forEach((x) => x.classList.toggle('on', x === b)); $('#dst', d).style.color = ST[status].c; $('#dst', d).innerHTML = `<i></i>${ST[status].l}`; };
  const cnt = () => { const n = $('#pcap', d).value.length, lim = LIMIT[$('#pp', d).value] || 3000; $('#pcnt', d).textContent = `${n} / ${lim} (${$('#pp', d).value})`; $('#pcnt', d).classList.toggle('over', n > lim); };
  const ck = () => { const n = $$('[data-c]:checked', d).length; $('#pckn', d).textContent = `· ${n}/5`; };
  $('#pcap', d).oninput = cnt; $('#pp', d).onchange = cnt; $$('[data-c]', d).forEach((c) => c.onchange = ck); cnt(); ck();
  $('#ptpl', d).onchange = (e) => { const t = S.templates.find((x) => x.id === +e.target.value); if (t) { const a = $('#pcap', d); a.value = (a.value ? a.value.trimEnd() + '\n\n' : '') + t.text; cnt(); } e.target.value = ''; };
  d.onkeydown = (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); d.requestSubmit(); } };
  d.onsubmit = async (e) => {
    e.preventDefault(); const b = $('#psave', d); b.disabled = true;
    const body = { title: $('#pt', d).value, status, platform: $('#pp', d).value, format: $('#pf', d).value, date: $('#pd', d).value, time: $('#pti', d).value, campaign_id: $('#pc', d).value || null, assignee_id: $('#pa', d).value || null, caption: $('#pcap', d).value, checklist: CHECK.map((_, i) => $(`[data-c="${i}"]`, d).checked) };
    try { await api('/posts' + (p ? '/' + p.id : ''), { method: p ? 'PUT' : 'POST', body }); if (status === 'live' && p?.status !== 'live') confetti(); toast(p ? 'Beitrag gespeichert' : 'Beitrag angelegt'); close(); await load(); }
    catch (er) { fail(er); b.disabled = false; }
  };
  if (p) $('#pdel', d).onclick = async () => { close(); if (!(await confirmDlg('Beitrag löschen?', `„${p.title}“ wird endgültig gelöscht.`))) return; try { await api('/posts/' + p.id, { method: 'DELETE' }); const back = structuredClone(p); toast('Beitrag gelöscht', { undo: async () => { try { await api('/posts', { method: 'POST', body: back }); await load(); } catch (er) { fail(er); } } }); await load(); } catch (er) { fail(er); } };
  openLayer([ov, d]);
  if (p) wireComments(d, p.id);
  setTimeout(() => (p ? d : $('#pt', d)).focus?.(), 40);
}

// ------------------------------------------------------------------ Befehlspalette
function palette() {
  const ov = el('<div class="ov"></div>');
  const box = el(`<div class="pal" role="dialog" aria-label="Suche"><div class="pi">${I.search}<input id="pq" placeholder="Suchen oder Befehl eingeben …" autocomplete="off"></div><div class="pl" id="pl"></div><div class="pf"><span><span class="kbd">↑↓</span> auswählen</span><span><span class="kbd">Enter</span> öffnen</span><span><span class="kbd">Esc</span> schließen</span></div></div>`);
  ov.onclick = closeLayer; openLayer([ov, box]);
  const cmds = [
    { g: 'Aktionen', l: 'Neuer Beitrag', i: I.plus, k: 'N', run: () => openPost() },
    { g: 'Aktionen', l: 'Neue Idee', i: I.ideas, run: () => go('ideas') },
    { g: 'Aktionen', l: 'Neue Kampagne', i: I.camps, run: () => { go('camps'); campForm(); } },
    { g: 'Aktionen', l: 'Kennzahlen eintragen', i: I.kpi, run: () => go('kpi') },
    ...NAV.flatMap((g) => g[1]).filter(allowed).map(([k, l]) => ({ g: 'Gehe zu', l, i: I[k], run: () => go(k) })),
    { g: 'Gehe zu', l: 'Website öffnen', i: I.ext, run: () => window.open('/', '_blank', 'noopener') },
    { g: 'Konto', l: 'Profil & Passwort', i: I.user, run: profile },
    { g: 'Konto', l: 'Ausloggen', i: I.out, run: logout }
  ];
  let sel = 0, items = [];
  const draw = () => {
    const q = $('#pq').value.trim().toLowerCase();
    items = cmds.filter((c) => !q || c.l.toLowerCase().includes(q));
    if (q) {
      items.push(...S.posts.filter((p) => `${p.title} ${p.caption}`.toLowerCase().includes(q)).slice(0, 8).map((p) => ({ g: 'Beiträge', l: p.title, i: I.board, s: `${ST[p.status].l} · ${p.platform}`, run: () => openPost(p.id) })));
      items.push(...S.ideas.filter((x) => x.text.toLowerCase().includes(q)).slice(0, 5).map((x) => ({ g: 'Ideen', l: x.text, i: I.ideas, s: `🔥 ${x.votes.length}`, run: () => go('ideas') })));
      items.push(...S.campaigns.filter((x) => x.name.toLowerCase().includes(q)).slice(0, 5).map((x) => ({ g: 'Kampagnen', l: x.name, i: I.camps, run: () => { V.board.camp = String(x.id); go('board'); } })));
    }
    sel = Math.min(sel, Math.max(0, items.length - 1));
    let g = '', h = '';
    items.forEach((it, i) => { if (it.g !== g) { g = it.g; h += `<div class="pg">${g}</div>`; } h += `<div class="po${i === sel ? ' sel' : ''}" data-i="${i}">${it.i}<span>${esc(it.l)}</span>${it.s ? `<small>${esc(it.s)}</small>` : it.k ? `<small class="kbd">${it.k}</small>` : ''}</div>`; });
    $('#pl').innerHTML = h || '<div class="po muted">Nichts gefunden.</div>';
    $('#pl .sel')?.scrollIntoView({ block: 'nearest' });
  };
  const runSel = () => { const it = items[sel]; if (!it) return; closeLayer(); it.run(); };
  $('#pq').oninput = () => { sel = 0; draw(); };
  $('#pq').onkeydown = (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); draw(); } if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); draw(); } if (e.key === 'Enter') { e.preventDefault(); runSel(); } };
  $('#pl').onclick = (e) => { const o = e.target.closest('[data-i]'); if (o) { sel = +o.dataset.i; runSel(); } };
  draw(); $('#pq').focus();
}

// ------------------------------------------------------------------ Klick-Aktionen
const A = {
  'new-post': (b) => openPost(null, { ...(b.dataset.status ? { status: b.dataset.status } : {}), ...(b.dataset.camp ? { campaign_id: +b.dataset.camp } : {}), ...(view === 'cal' ? { status: 'geplant' } : {}) }),
  mode: (b) => { V.board.mode = b.dataset.v; render(); },
  sort: (b) => { const k = b.dataset.k; if (V.board.sort === k) V.board.dir *= -1; else { V.board.sort = k; V.board.dir = 1; } render(); },
  cal: (b) => { const v = +b.dataset.v; V.cal.m = v ? new Date(V.cal.m.getFullYear(), V.cal.m.getMonth() + v, 1) : new Date(new Date().getFullYear(), new Date().getMonth(), 1); render(); },
  'camp-form': (b) => campForm(b.dataset.id ? +b.dataset.id : null),
  'camp-del': async (b) => { const c = campById(+b.dataset.id); if (!(await confirmDlg('Kampagne löschen?', `„${c.name}“ wird gelöscht. Die Beiträge bleiben erhalten.`))) return; try { await api('/campaigns/' + c.id, { method: 'DELETE' }); toast('Kampagne gelöscht'); await load(); } catch (e) { fail(e); } },
  'camp-show': (b) => { V.board = { ...V.board, camp: b.dataset.id, q: '', plat: '', who: '' }; go('board'); },
  vote: async (b) => { try { await api(`/ideas/${b.dataset.id}/vote`, { method: 'POST' }); await load(); } catch (e) { fail(e); } },
  convert: async (b) => { try { await api(`/ideas/${b.dataset.id}/convert`, { method: 'POST' }); toast('Ab in den Redaktionsplan (Spalte „Idee“)'); await load(); } catch (e) { fail(e); } },
  'idea-del': async (b) => { const i = S.ideas.find((x) => x.id === +b.dataset.id); if (!(await confirmDlg('Idee löschen?', i.text))) return; try { await api('/ideas/' + i.id, { method: 'DELETE' }); await load(); } catch (e) { fail(e); } },
  'kpi-del': async (b) => { if (!(await confirmDlg('Eintrag löschen?', 'Der Kennzahlen-Eintrag wird entfernt.'))) return; try { await api('/kpis/' + b.dataset.id, { method: 'DELETE' }); await load(); } catch (e) { fail(e); } },
  'tpl-form': (b) => tplForm(b.dataset.id ? +b.dataset.id : null),
  'tpl-del': async (b) => { const t = S.templates.find((x) => x.id === +b.dataset.id); if (!(await confirmDlg('Vorlage löschen?', t.name))) return; try { await api('/templates/' + t.id, { method: 'DELETE' }); await load(); } catch (e) { fail(e); } },
  'tpl-copy': (b) => { const t = S.templates.find((x) => x.id === +b.dataset.id); navigator.clipboard.writeText(t.text).then(() => { b.innerHTML = `${I.check}Kopiert`; setTimeout(() => b.innerHTML = `${I.copy}Kopieren`, 1500); }, () => toast('Kopieren nicht möglich', { err: true })); },
  'pin-note': async (b) => { const n = S.notes.find((x) => x.id === +b.dataset.id); try { await api('/notes/' + n.id, { method: 'PUT', body: { pinned: !n.pinned } }); await load(); } catch (e) { fail(e); } },
  'del-note': async (b) => { const n = S.notes.find((x) => x.id === +b.dataset.id); try { await api('/notes/' + n.id, { method: 'DELETE' }); toast('Notiz gelöscht', { undo: async () => { await api('/notes', { method: 'POST', body: { text: n.text, pinned: n.pinned } }); await load(); } }); await load(); } catch (e) { fail(e); } },
  'web-tab': (b) => { V.web = b.dataset.v; render(); },
  'web-save': async (b) => { try { const v = collectWeb(); b.disabled = true; await api('/settings/' + V.web, { method: 'PUT', body: v }); toast('Website aktualisiert'); await load(); } catch (e) { fail(e); } b.disabled = false; },
  'sched-clear': (b) => { const r = b.closest('.srow'); $('.wt', r).value = ''; $('.wg', r).value = ''; },
  'wteam-add': () => { const w = $('#wteam'); w.insertAdjacentHTML('beforeend', teamRow({ name: '', role: '', text: '' }, w.children.length)); w.lastElementChild.querySelector('input').focus(); },
  'wteam-del': (b) => b.closest('.trow').remove(),
  'user-form': (b) => userForm(b.dataset.id ? +b.dataset.id : null),
  'user-menu': (b) => { const u = userById(+b.dataset.id); popMenu(b, [
    { label: 'Bearbeiten', icon: I.edit, run: () => userForm(u.id) },
    { label: u.active ? 'Deaktivieren' : 'Aktivieren', icon: I.user, run: async () => { try { await api('/users/' + u.id, { method: 'PUT', body: { active: !u.active } }); toast(u.active ? `${u.display} deaktiviert` : `${u.display} aktiviert`); await load(); } catch (e) { fail(e); } } },
    '-', { label: 'Löschen', icon: I.trash, run: async () => { if (!(await confirmDlg(`${u.display} löschen?`, 'Das Konto wird entfernt. Beiträge bleiben erhalten.'))) return; try { await api('/users/' + u.id, { method: 'DELETE' }); toast('Mitglied gelöscht'); await load(); } catch (e) { fail(e); } } }
  ]); },
  profile: () => profile()
};
document.addEventListener('click', (e) => {
  if (!S) return;
  const nav = e.target.closest('[data-nav]'); if (nav && !e.target.closest('[data-act],[data-post]')) { go(nav.dataset.nav); return; }
  const a = e.target.closest('[data-act]'); if (a && A[a.dataset.act]) { e.preventDefault(); A[a.dataset.act](a); return; }
  const p = e.target.closest('[data-post]'); if (p && !e.target.closest('.drawer')) { openPost(+p.dataset.post); return; }
  const day = e.target.closest('.cday'); if (day && view === 'cal') openPost(null, { date: day.dataset.date, status: 'geplant' });
});
document.addEventListener('keydown', (e) => {
  if (!S || !$('.app')) return;
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
  if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (!layer) palette(); return; }
  if (e.key === 'Escape' && layer) { closeLayer(); return; }
  if (typing || layer) return;
  if (e.key === 'n' || e.key === 'N') { e.preventDefault(); openPost(); }
  if (e.key === '/') { e.preventDefault(); palette(); }
});
// =====================================================================
//  Erweiterungen: Clips, Stream-Log, Ranked, News, Giveaways, Anfragen,
//  Dateien, Deals, Wochenbericht, Integrationen, 2FA, Kommentare
// =====================================================================
const CLIP_ST = { offen: { l: 'Offen', c: '#b48aff' }, schnitt: { l: 'Im Schnitt', c: '#ffb020' }, fertig: { l: 'Fertig', c: '#3be8a0' } };
const DEAL = { anfrage: { l: 'Anfrage', c: '#b48aff' }, verhandlung: { l: 'Verhandlung', c: '#ffb020' }, aktiv: { l: 'Aktiv', c: '#3be8a0' }, erledigt: { l: 'Erledigt', c: '#7c8bff' }, abgelehnt: { l: 'Abgelehnt', c: '#ff5d6c' } };
const REQ = { neu: { l: 'Neu', c: '#ff5fd2' }, offen: { l: 'In Bearbeitung', c: '#ffb020' }, erledigt: { l: 'Erledigt', c: '#3be8a0' } };
const GC = { 'Rainbow Six Siege': '#b48aff', 'EA Sports FC 27': '#3be8a0' };
const gamePill = (g) => g ? `<span class="pill plat" style="--c:${GC[g] || '#8e80ad'}">${esc(g)}</span>` : '';
const fmtSize = (b) => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
const tsToTwitch = (t) => { const p = String(t || '').split(':').map(Number).filter((n) => !isNaN(n)); if (!p.length) return ''; while (p.length < 3) p.unshift(0); return `${p[0]}h${p[1]}m${p[2]}s`; };
const vodLink = (c) => c.vod_url ? c.vod_url + (c.timestamp && /twitch\.tv\/videos/.test(c.vod_url) ? (c.vod_url.includes('?') ? '&' : '?') + 't=' + tsToTwitch(c.timestamp) : '') : '';
const durMin = (d) => { const m = String(d || '').match(/(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?/); return m ? (+m[1] || 0) * 60 + (+m[2] || 0) + Math.round((+m[3] || 0) / 60) : 0; };
const gameOpts = (sel) => `<option value="">– Spiel –</option>${S.meta.GAMES.map((g) => `<option${g === sel ? ' selected' : ''}>${g}</option>`).join('')}${sel && !S.meta.GAMES.includes(sel) ? `<option selected>${esc(sel)}</option>` : ''}`;
const tile = (label, val, sub, c, ic = '') => `<div class="kpi" style="--c:${c}"><small>${ic}${label}</small><b>${val}</b><span>${sub}</span></div>`;
Object.assign(I, {
  report: P('<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>'),
  obs: P('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6M4.2 16.5l5.2-3M19.8 16.5l-5.2-3"/>'),
  gallery: P('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9.5v5l4-2.5z" fill="currentColor"/>'),
  viewers: P('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0"/><circle cx="18" cy="9" r="2.5"/><path d="M16 14.5a5 5 0 016 4.5"/>'),
  clips: P('<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.1 7.9L20 20M8.1 16.1L20 4M14 12h0"/>'),
  streams: I.live,
  ranks: P('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0zM17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3"/>'),
  news: P('<path d="M4 5h13v14a2 2 0 01-2 2H6a2 2 0 01-2-2zM17 9h3v10a2 2 0 01-2 2M8 9h5M8 13h5M8 17h3"/>'),
  gw: P('<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M5 12v9h14v-9M12 8c-2-4-6-4-6-1s4 1 6 1zm0 0c2-4 6-4 6-1s-4 1-6 1z"/>'),
  req: P('<path d="M3 7l9 6 9-6"/><rect x="3" y="5" width="18" height="14" rx="2"/>'),
  deals: P('<path d="M3 12l4-4 4 3 3-3 7 6M3 12l6 6 3-2 3 3 6-5"/>'),
  files: P('<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>'),
  integ: P('<path d="M9 7V3M15 7V3M7 7h10v4a5 5 0 01-10 0zM12 16v5"/>'),
  onair: P('<circle cx="12" cy="12" r="2.5" fill="currentColor"/><path d="M7.8 7.8a6 6 0 000 8.4M16.2 7.8a6 6 0 010 8.4M4.9 4.9a10 10 0 000 14.2M19.1 4.9a10 10 0 010 14.2"/>'),
  shield: P('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'),
  dl: P('<path d="M12 4v12M6 11l6 6 6-6M4 20h16"/>'),
  play: P('<path d="M8 5v14l11-7z" fill="currentColor"/>')
});

// ---- Twitch-Daten (lazy)
let TW = null, twAt = 0;
async function getTW(fresh = false) {
  if (!S.integrations?.twitch) return null;
  if (!fresh && TW && Date.now() - twAt < 60000) return TW;
  try { TW = (await api('/twitch' + (fresh ? '?fresh=1' : ''))).twitch; twAt = Date.now(); } catch { TW = { error: 'Twitch nicht erreichbar' }; }
  return TW;
}
function twCard(t, full = false) {
  if (!S.integrations?.twitch) return `<div class="card bd row" style="justify-content:space-between"><div class="row" style="gap:12px">${I.live}<div><b>Twitch verbinden</b><div class="muted" style="font-size:13px">Live-Status, Follower und VODs automatisch abrufen.</div></div></div>${isOwner() ? `<button class="btn sm" data-nav="integ">Einrichten</button>` : '<span class="muted" style="font-size:13px">Owner fragen</span>'}</div>`;
  if (!t) return `<div class="card bd row"><span class="spin"></span><span class="muted">Lade Twitch …</span></div>`;
  if (t.error) return `<div class="card bd row" style="justify-content:space-between"><span style="color:var(--rd)">Twitch: ${esc(t.error)}</span>${isOwner() ? `<button class="btn sm" data-nav="integ">Prüfen</button>` : ''}</div>`;
  const head = `<div class="row" style="gap:14px">${t.avatar ? `<img src="${esc(t.avatar)}" alt="" style="width:48px;height:48px;border-radius:50%;box-shadow:0 0 0 2px ${t.live ? '#ff3b5c' : 'var(--line2)'}">` : ''}<div style="flex:1;min-width:0"><div class="row" style="gap:8px"><b style="font-size:16px">twitch.tv/${esc(t.login)}</b>${t.live ? '<span class="pill" style="color:#ff5d6c;border-color:#ff5d6c55;background:#ff5d6c14"><i></i>LIVE</span>' : '<span class="pill">Offline</span>'}</div><div class="muted" style="font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${t.live ? `${esc(t.game)} · ${fmtN(t.viewers)} Zuschauer · „${esc(t.title)}“` : 'Gerade nicht live'}</div></div>${t.followers != null ? `<div style="text-align:right"><b style="font:800 22px var(--disp)">${fmtN(t.followers)}</b><div class="muted" style="font-size:12px">Follower</div></div>` : ''}<a class="btn sm" href="https://www.twitch.tv/${esc(t.login)}" target="_blank" rel="noopener">${I.ext}</a></div>`;
  if (!full) return `<div class="card bd">${head}</div>`;
  const vods = (t.vods || []).map((v) => { const dt = v.created_at.slice(0, 10), have = S.streams.some((s) => s.date === dt && s.title === v.title);
    return `<div class="vod"><a href="${esc(v.url)}" target="_blank" rel="noopener" class="th" style="background-image:url('${esc(v.thumb)}')"><span>${esc(v.duration)}</span></a><div style="min-width:0"><b>${esc(v.title)}</b><small class="muted">${fmtD(dt, { weekday: 'short', day: '2-digit', month: '2-digit' })} · ${fmtN(v.views)} Aufrufe</small></div>${have ? '<span class="pill" style="color:var(--gr)">im Log</span>' : `<button class="btn sm" data-act="vod-import" data-date="${dt}" data-title="${esc(v.title)}" data-min="${durMin(v.duration)}" data-url="${esc(v.url)}">${I.plus}Ins Log</button>`}</div>`; }).join('');
  return `<div class="card"><div class="bd">${head}</div>${vods ? `<div class="hd" style="border-top:1px solid var(--line)"><h3>Letzte VODs</h3><button class="btn sm ghost" data-act="tw-refresh">Aktualisieren</button></div><div class="vods">${vods}</div>` : ''}</div>`;
}

// ---- Stream-Manager (wie Twitch, mit echten Aktionen)
const host = () => encodeURIComponent(location.hostname || 'localhost');
const chan = () => (TW?.login || S.integrations?.twitch_login || 'g_fragger').toLowerCase();
let MGR = null, mgrAt = 0;
async function getMGR(fresh = false) {
  if (!S.integrations?.twitch) return null;
  try { MGR = await api('/twitch/manager' + (fresh ? '?fresh=1' : '')); mgrAt = Date.now(); if (MGR.twitch && !MGR.twitch.error) { TW = MGR.twitch; twAt = Date.now(); } } catch (e) { MGR = { error: e.message }; }
  return MGR;
}
const syncAgo = () => { const s = Math.round((Date.now() - (mgrAt || Date.now())) / 1000); return s < 3 ? 'gerade synchron' : `vor ${s} s`; };
function uptime() { if (!TW?.live || !TW.started_at) return '0:00:00'; const s = Math.max(0, Math.floor((Date.now() - new Date(TW.started_at)) / 1000)); return `${Math.floor(s / 3600)}:${pad(Math.floor(s % 3600 / 60))}:${pad(s % 60)}`; }
function liveBanner() {
  return `<div class="card bd row live-b" style="justify-content:space-between"><div class="row" style="gap:14px">${TW.avatar ? `<img src="${esc(TW.avatar)}" alt="" style="width:48px;height:48px;border-radius:50%;box-shadow:0 0 0 2px #ff3b5c">` : ''}<div><div class="row" style="gap:8px"><span class="pill onair"><i></i>LIVE</span><b>${esc(TW.login)} ist gerade live</b></div><div class="muted" style="font-size:13px">${esc(TW.game)} · ${fmtN(TW.viewers)} Zuschauer · „${esc(TW.title)}“</div></div></div><button class="btn p" data-nav="onair">${I.onair}Stream-Manager</button></div>`;
}
const canBC = () => !!MGR?.connected;
function mgrTop() {
  const t = TW, sess = MGR?.session, live = !!t?.live, sm = MGR?.summary || {};
  const box = (v, l, cls = '') => `<div class="mt ${cls}"><b>${v}</b><small>${l}</small></div>`;
  return `${box(`<span id="oaup">${uptime()}</span>`, 'Sitzung')}${box(live ? fmtN(t.viewers) : '0', 'Zuschauer', live ? 'red' : '')}${box(t?.followers != null ? fmtN(t.followers) : '–', sess?.new_followers ? `Follower <em>+${sess.new_followers}</em>` : 'Follower')}${box(sess?.peak != null ? fmtN(sess.peak) : '–', 'Peak')}${box(sess?.avg != null ? fmtN(sess.avg) : '–', 'Ø Zuschauer')}
    ${box(live ? fmtN(sm.subs || 0) : '–', 'Subs (Stream)')}${box(live ? fmtN(sm.bits || 0) : '–', 'Bits (Stream)')}${box(live ? fmtN(sm.raids || 0) : '–', 'Raids (Stream)')}
    <div class="mt st ${live ? 'on' : ''}"><b>${live ? '● LIVE' : 'Offline'}</b><small>${live ? esc(mapG(t.game) || '') : 'Twitch'} · <span id="mgr-sync">${syncAgo()}</span></small></div>`;
}
function mgrInfo() {
  const c = MGR?.channel, t = TW;
  const title = c?.title || t?.title || '–', game = c?.game_name || t?.game || '–', tags = c?.tags || [];
  return `<div class="card"><div class="hd"><h3>Stream-Info</h3>${canBC() && isAdmin() ? `<button class="btn sm" data-act="m-info">${I.edit}Bearbeiten</button>` : ''}</div><div class="bd" style="display:grid;gap:8px"><b style="font-size:15px;line-height:1.4">${esc(title)}</b><div class="row" style="gap:6px">${gamePill(mapG(game)) || `<span class="pill">${esc(game)}</span>`}${tags.slice(0, 8).map((x) => `<span class="pill">${esc(x)}</span>`).join('')}</div></div></div>`;
}
const mapG = (g) => /rainbow\s*six/i.test(g || '') ? 'Rainbow Six Siege' : /fc\s*2\d|fifa/i.test(g || '') ? 'EA Sports FC 27' : g;

// Zuschauer-Diagramm
function mgrChart() {
  const pts = (MGR?.samples || []).map((s) => ({ t: new Date(s.at).getTime(), v: s.viewers }));
  if (TW?.live) pts.push({ t: Date.now(), v: TW.viewers });
  if (pts.length < 2) return `<div class="card"><div class="hd"><h3>Zuschauer-Verlauf</h3><small>dieser Stream</small></div><div class="bd muted" style="font-size:13px">${TW?.live ? 'Sammle Daten … (alle 5 Minuten ein Messpunkt)' : 'Erscheint, sobald der Stream läuft.'}</div></div>`;
  const W = 600, H = 150, t0 = pts[0].t, t1 = pts[pts.length - 1].t, mx = Math.max(...pts.map((p) => p.v)) * 1.15 || 10;
  const X = (t) => (t - t0) / Math.max(1, t1 - t0) * W, Y = (v) => H - v / mx * (H - 10);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.t).toFixed(1)} ${Y(p.v).toFixed(1)}`).join(' ');
  const pk = pts.reduce((a, b) => (b.v > a.v ? b : a));
  return `<div class="card"><div class="hd"><h3>Zuschauer-Verlauf</h3><small>Peak ${fmtN(pk.v)} um ${new Date(pk.t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}</small></div><div class="bd"><div class="vchart"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="Zuschauer-Verlauf"><defs><linearGradient id="vg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff3b5c" stop-opacity=".35"/><stop offset="1" stop-color="#ff3b5c" stop-opacity="0"/></linearGradient></defs><path d="${d} L${W} ${H} L0 ${H} Z" fill="url(#vg)"/><path d="${d}" fill="none" stroke="#ff5d6c" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg><span class="ymax">${fmtN(Math.round(mx))}</span><span class="x0">${new Date(t0).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}</span><span class="x1">jetzt</span></div></div></div>`;
}

// Steuerung (Tabs)
const TABS = [['act', 'Aktionen'], ['poll', 'Umfrage'], ['pred', 'Vorhersage'], ['chat', 'Chat'], ['pts', 'Kanalpunkte'], ['ads', 'Werbung'], ['mod', 'Moderation'], ['clips', 'Clips']];
let CTL = {};
const needBC = () => `<div class="cta-bc">${I.shield}<div><b>Twitch-Freigabe fehlt</b><span>G_Fragger muss unter Integrationen einmal „Mit Twitch verbinden“ klicken.</span></div>${isOwner() ? `<button class="btn sm p" data-nav="integ">Einrichten</button>` : ''}</div>`;
const needNew = () => MGR?.missing?.length && canBC() ? `<div class="cta-bc" style="margin-bottom:12px">${I.shield}<div><b>Neue Funktionen freischalten</b><span>${MGR.missing.length} neue Twitch-Rechte nötig – einmal neu verbinden.</span></div>${isOwner() ? `<a class="btn sm p" href="/api/twitch/connect">Neu verbinden</a>` : ''}</div>` : '';
function ctlCard() { const t = V.mtab || 'act'; return `<div class="card ctl"><div class="tabs ctlt">${TABS.map(([k, l]) => `<button class="${t === k ? 'on' : ''}" data-act="m-tab" data-v="${k}">${l}</button>`).join('')}</div><div class="bd" id="ctl-body">${ctlBody()}</div></div>`; }
function ctlBody() {
  const t = V.mtab || 'act', live = !!TW?.live, ad = isAdmin();
  if (t === 'act') {
    const a = canBC();
    const tile = (act, icon, label, color, on = true, hint = '') => `<button class="qa" style="--c:${color}" data-act="${act}" ${on ? '' : 'disabled'} title="${esc(hint)}">${icon}<span>${label}</span></button>`;
    return needNew() + `<div class="qas">${tile('m-info', I.edit, 'Stream-Info bearbeiten', '#9147ff', a && ad)}${tile('m-marker', I.pin, 'Marker setzen', '#ff5fd2', a && live)}${tile('m-clip', I.clips, 'Clip erstellen', '#3fe3ff', a && live)}${tile('m-raid', I.right, 'Kanal raiden', '#ff8a4c', a && ad && live)}${tile('m-ad', I.live, 'Werbung schalten', '#ffb020', a && ad && live)}${tile('m-so', I.up, 'Shoutout', '#3be8a0', a && ad && live)}${tile('oa-mark', I.fire, 'Moment → Clip-Queue', '#b48aff', live)}<a class="qa" style="--c:#7c8bff" href="https://dashboard.twitch.tv/u/${esc(chan())}/stream-manager" target="_blank" rel="noopener">${I.ext}<span>Twitch-Dashboard</span></a></div>${a ? '' : needBC()}`;
  }
  if (!canBC()) return needBC();
  const lock = !ad ? '<p class="muted" style="font-size:13px">Nur Owner und Admins können hier etwas ändern.</p>' : '';
  if (t === 'poll') return needNew() + lock + `<form class="ctlf" id="pollf"><label class="f">Frage <small>max. 60 Zeichen</small><input id="pq" maxlength="60" required placeholder="z. B. Welche Map als Nächstes?"></label><div class="opts" id="popts">${[0, 1].map((i) => `<input class="po2" maxlength="25" placeholder="Antwort ${i + 1}" ${i < 2 ? 'required' : ''}>`).join('')}</div><div class="row"><button type="button" class="btn sm ghost" data-act="m-addopt" data-max="5">${I.plus}Antwort</button><select id="pdur" style="width:auto"><option value="60">1 Min.</option><option value="120" selected>2 Min.</option><option value="180">3 Min.</option><option value="300">5 Min.</option><option value="600">10 Min.</option></select><input id="ppts" type="number" min="0" placeholder="Extra-Stimmen für Kanalpunkte (optional)" style="width:280px"><button class="btn p" ${ad ? '' : 'disabled'}>${I.send}Umfrage starten</button></div></form><div id="ctl-live">${pollLive()}</div>`;
  if (t === 'pred') return needNew() + lock + `<form class="ctlf" id="predf"><label class="f">Frage <small>max. 45 Zeichen</small><input id="prq" maxlength="45" required placeholder="z. B. Gewinnen wir die Runde?"></label><div class="opts" id="popts"><input class="po2" maxlength="25" value="Ja" required><input class="po2" maxlength="25" value="Nein" required></div><div class="row"><button type="button" class="btn sm ghost" data-act="m-addopt" data-max="10">${I.plus}Antwort</button><select id="prw" style="width:auto"><option value="60">1 Min. Tippzeit</option><option value="120" selected>2 Min. Tippzeit</option><option value="300">5 Min. Tippzeit</option><option value="600">10 Min. Tippzeit</option></select><button class="btn p" ${ad ? '' : 'disabled'}>${I.send}Vorhersage starten</button></div></form><div id="ctl-live">${predLive()}</div>`;
  if (t === 'chat') { const cs = CTL.chat;
    const sw = (k, l, extra = '') => `<label class="row cs" style="gap:12px;flex-wrap:nowrap"><span class="switch"><input type="checkbox" data-cm="${k}" ${cs?.[k] ? 'checked' : ''} ${ad && cs ? '' : 'disabled'}><span></span></span><span style="flex:1">${l}</span>${extra}</label>`;
    return needNew() + lock + `<div class="g2"><div style="display:grid;gap:10px"><b>Chat-Modi</b>${cs ? '' : '<span class="muted"><span class="spin"></span> Lade …</span>'}
      ${sw('emote_mode', 'Nur Emotes')}${sw('follower_mode', 'Nur Follower', `<select data-cmv="follower_mode_duration" style="width:auto;height:32px;font-size:13px" ${ad ? '' : 'disabled'}>${[[0, 'sofort'], [10, '10 Min.'], [60, '1 Std.'], [1440, '1 Tag'], [10080, '1 Woche']].map(([v, l]) => `<option value="${v}"${(cs?.follower_mode_duration ?? 0) == v ? ' selected' : ''}>${l}</option>`).join('')}</select>`)}
      ${sw('subscriber_mode', 'Nur Subs')}${sw('slow_mode', 'Slow-Mode', `<select data-cmv="slow_mode_wait_time" style="width:auto;height:32px;font-size:13px" ${ad ? '' : 'disabled'}>${[3, 5, 10, 20, 30, 60, 120].map((v) => `<option value="${v}"${(cs?.slow_mode_wait_time || 30) == v ? ' selected' : ''}>${v} s</option>`).join('')}</select>`)}${sw('unique_chat_mode', 'Keine Wiederholungen (Unique)')}
      <button class="btn danger sm" data-act="m-clear" style="justify-self:start" ${ad ? '' : 'disabled'}>${I.trash}Chat leeren</button></div>
      <div style="display:grid;gap:14px;align-content:start"><form class="ctlf" id="sendf"><label class="f">Nachricht als ${esc(MGR?.bc_login || 'G_Fragger')} senden<div class="row" style="flex-wrap:nowrap"><input id="smsg" maxlength="500" required placeholder="z. B. Danke für den Raid! ❤️"><button class="btn p" ${ad ? '' : 'disabled'}>${I.send}</button></div></label></form>
      <form class="ctlf" id="annf"><label class="f">Ankündigung (farbige Box im Chat)<input id="amsg" maxlength="500" required placeholder="z. B. Giveaway läuft – Link auf der Website!"></label><div class="row">${['primary', 'purple', 'blue', 'green', 'orange'].map((c, i) => `<label class="acol"><input type="radio" name="acol" value="${c}" ${i ? '' : 'checked'}><span style="--c:${{ primary: '#9147ff', purple: '#a970ff', blue: '#3fa9ff', green: '#3be8a0', orange: '#ffb020' }[c]}"></span></label>`).join('')}<button class="btn" style="margin-left:auto" ${ad ? '' : 'disabled'}>${I.send}Ankündigen</button></div></form></div></div>`; }
  if (t === 'pts') { const R = CTL.pts;
    if (!R) return '<span class="muted"><span class="spin"></span> Lade Kanalpunkte …</span>';
    const open = R.redemptions.filter((e) => !e.done);
    return needNew() + lock + `<div class="g2"><div style="display:grid;gap:8px;align-content:start"><div class="row" style="justify-content:space-between"><b>Belohnungen</b><button class="btn sm" data-act="m-rnew" ${ad ? '' : 'disabled'}>${I.plus}Neu</button></div>${R.rewards.length ? R.rewards.map((r) => `<div class="rw" style="--c:${esc(r.color || '#8b3dff')}"><span class="rc">${r.image ? `<img src="${esc(r.image)}" alt="">` : '🎯'}</span><div style="min-width:0;flex:1"><b>${esc(r.title)}</b><small>${fmtN(r.cost)} Punkte${r.manageable ? '' : ' · nur bei Twitch änderbar'}</small></div><span class="switch"><input type="checkbox" data-rw="${esc(r.id)}" ${r.enabled ? 'checked' : ''} ${r.manageable && ad ? '' : 'disabled'}><span></span></span>${r.manageable && ad ? `<button class="btn sm icon ghost" data-act="m-rdel" data-id="${esc(r.id)}" title="Löschen">${I.trash}</button>` : ''}</div>`).join('') : '<span class="muted">Noch keine Belohnungen.</span>'}</div>
      <div style="display:grid;gap:8px;align-content:start"><b>Einlösungen <span class="muted" style="font-weight:500">${open.length} offen</span></b>${R.redemptions.length ? R.redemptions.slice(0, 25).map((e) => redRow(e)).join('') : '<span class="muted">Noch nichts eingelöst. Neue Einlösungen erscheinen live.</span>'}</div></div>`; }
  if (t === 'ads') return needNew() + lock + `<div id="ctl-live">${adsLive()}</div><div class="row" style="margin-top:14px">${[30, 60, 90, 180].map((x) => `<button class="btn" data-act="m-adnow" data-v="${x}" ${ad && live ? '' : 'disabled'}>${x} s Werbung</button>`).join('')}<button class="btn p" data-act="m-snooze" ${ad && live ? '' : 'disabled'}>⏰ Nächste Werbung +5 Min.</button></div>`;
  if (t === 'mod') { const D = CTL.mod;
    if (!D) return '<span class="muted"><span class="spin"></span> Lade Chatter …</span>';
    const q = (V.modq || '').toLowerCase(), L = D.chatters.filter((c) => !q || c.login.includes(q) || c.name.toLowerCase().includes(q)).sort((a, b) => (b.me - a.me) || (b.mod - a.mod) || (b.vip - a.vip) || a.login.localeCompare(b.login));
    return needNew() + lock + `<div class="g2"><div style="display:grid;gap:8px;align-content:start"><div class="row" style="justify-content:space-between"><b>Im Chat <span class="muted" style="font-weight:500">${fmtN(D.total)}</span></b><button class="btn sm ghost" data-act="m-modref">Aktualisieren</button></div><input id="modq" placeholder="Nutzer suchen …" value="${esc(V.modq || '')}"><div class="chl">${L.slice(0, 200).map((c) => `<div class="chu"><span class="nm">${c.me ? '👑 ' : c.mod ? '🗡️ ' : c.vip ? '💎 ' : ''}<b>${esc(c.name)}</b></span>${!c.me && !c.mod && ad ? `<span class="row" style="gap:4px"><button class="btn sm ghost" data-act="m-to" data-id="${esc(c.id)}" data-l="${esc(c.login)}" data-d="60" title="1 Minute Timeout">1m</button><button class="btn sm ghost" data-act="m-to" data-id="${esc(c.id)}" data-l="${esc(c.login)}" data-d="600" title="10 Minuten Timeout">10m</button><button class="btn sm ghost" data-act="m-to" data-id="${esc(c.id)}" data-l="${esc(c.login)}" data-d="0" title="Bannen" style="color:var(--rd)">Bann</button></span>` : `<small class="muted">${c.me ? 'Streamer' : c.mod ? 'Mod' : c.vip ? 'VIP' : ''}</small>`}</div>`).join('') || '<span class="muted">Niemand gefunden.</span>'}</div>
      <form class="row ctlf" id="unbanf" style="flex-wrap:nowrap"><input id="unl" placeholder="Bann aufheben: Nutzername" maxlength="30"><button class="btn sm" ${ad ? '' : 'disabled'}>Entbannen</button></form></div>
      <div style="display:grid;gap:8px;align-content:start"><b>Blockierte Begriffe <span class="muted" style="font-weight:500">${D.terms.length}</span></b><form class="row ctlf" id="termf" style="flex-wrap:nowrap"><input id="tterm" maxlength="100" placeholder="Wort oder Phrase sperren"><button class="btn sm" ${ad ? '' : 'disabled'}>${I.plus}</button></form><div class="row" style="gap:6px">${D.terms.map((x) => `<span class="pill">${esc(x.text)}${ad ? `<button class="btn sm icon ghost" style="width:18px;height:18px" data-act="m-tdel" data-id="${esc(x.id)}" title="Entfernen">${I.x}</button>` : ''}</span>`).join('') || '<span class="muted">Keine.</span>'}</div><small class="muted">Legende: 👑 Streamer · 🗡️ Mod · 💎 VIP</small></div></div>`; }
  if (t === 'clips') { const C = CTL.clips;
    if (!C) return '<span class="muted"><span class="spin"></span> Lade Clips …</span>';
    return `<div class="row" style="justify-content:space-between;margin-bottom:10px"><b>Clips ${TW?.live ? 'aus diesem Stream' : 'der letzten 24 Std.'} <span class="muted" style="font-weight:500">${C.clips.length}</span></b><button class="btn sm ghost" data-act="m-clipref">Aktualisieren</button></div>${C.clips.length ? `<div class="vods" style="border-radius:12px;overflow:hidden">${C.clips.map((c) => `<div class="vod"><a href="${esc(c.url)}" target="_blank" rel="noopener" class="th" style="background-image:url('${esc(c.thumb)}')"><span>${Math.round(c.duration)}s</span></a><div style="min-width:0"><b>${esc(c.title)}</b><small class="muted">von ${esc(c.creator)} · ${ago(c.created_at)} · ${fmtN(c.views)} Aufrufe</small></div>${c.inQueue ? '<span class="pill" style="color:var(--gr)">in Queue</span>' : `<button class="btn sm" data-act="m-clipq" data-url="https://clips.twitch.tv/${esc(c.id)}" data-t="${esc(c.title)}" data-by="${esc(c.creator)}">${I.plus}Queue</button>`}</div>`).join('')}</div>` : '<span class="muted">Noch keine Clips. Clips von Zuschauern erscheinen hier automatisch.</span>'}`; }
  return '';
}
function redRow(e) { const d = e.data || {}; return `<div class="rd${e.done ? ' done' : ''}"><div style="min-width:0;flex:1"><b>${esc(e.user_name)}</b> <span class="muted">→ ${esc(d.reward?.title || 'Belohnung')}</span>${d.user_input ? `<small>„${esc(d.user_input)}“</small>` : ''}<small class="muted">${ago(e.created_at)}</small></div>${e.done ? `<button class="btn sm ghost" data-act="m-red" data-id="${e.id}" data-s="OPEN" title="Wieder öffnen">↺</button>` : `<button class="btn sm" data-act="m-red" data-id="${e.id}" data-s="FULFILLED" title="Erledigt">${I.check}</button><button class="btn sm ghost" data-act="m-red" data-id="${e.id}" data-s="CANCELED" title="Ablehnen (Punkte zurück, wenn möglich)">${I.x}</button>`}</div>`; }
const left = (end) => { const s = Math.max(0, Math.round((new Date(end) - Date.now()) / 1000)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
function pollLive() {
  const p = CTL.poll; if (!p) return '<p class="muted" style="font-size:13px;margin:14px 0 0">Keine laufende Umfrage.</p>';
  const tot = p.choices.reduce((a, c) => a + (c.votes || 0), 0), act = p.status === 'ACTIVE', end = new Date(new Date(p.started_at).getTime() + p.duration * 1000);
  const mx = Math.max(...p.choices.map((c) => c.votes || 0));
  return `<div class="live-box"><div class="row" style="justify-content:space-between"><b>${esc(p.title)}</b><span class="pill" style="${act ? 'color:#ff5d6c' : ''}">${act ? `läuft · noch <span data-end="${end.toISOString()}">${left(end)}</span>` : { COMPLETED: 'beendet', TERMINATED: 'beendet', ARCHIVED: 'archiviert' }[p.status] || p.status}</span></div>
    ${p.choices.map((c) => { const pc = tot ? Math.round((c.votes || 0) / tot * 100) : 0; return `<div class="pb${!act && c.votes === mx && mx ? ' win' : ''}"><div class="row" style="justify-content:space-between"><span>${esc(c.title)}</span><b>${pc}% <small class="muted">(${fmtN(c.votes || 0)})</small></b></div><div class="prog" style="height:10px"><i style="width:${pc}%"></i></div></div>`; }).join('')}
    <div class="row" style="justify-content:space-between"><small class="muted">${fmtN(tot)} Stimmen</small>${act && isAdmin() ? `<button class="btn sm danger" data-act="m-pollend" data-id="${esc(p.id)}">Beenden</button>` : ''}</div></div>`;
}
function predLive() {
  const p = CTL.pred; if (!p) return '<p class="muted" style="font-size:13px;margin:14px 0 0">Keine laufende Vorhersage.</p>';
  const tot = p.outcomes.reduce((a, o) => a + (o.channel_points || 0), 0), st = p.status, end = new Date(new Date(p.created_at).getTime() + p.prediction_window * 1000);
  const label = { ACTIVE: `Tippen läuft · noch <span data-end="${end.toISOString()}">${left(end)}</span>`, LOCKED: 'gesperrt – wartet auf Ergebnis', RESOLVED: 'aufgelöst', CANCELED: 'abgebrochen' }[st] || st;
  return `<div class="live-box"><div class="row" style="justify-content:space-between"><b>${esc(p.title)}</b><span class="pill" style="${st === 'ACTIVE' ? 'color:#ff5d6c' : st === 'LOCKED' ? 'color:var(--or)' : ''}">${label}</span></div>
    ${p.outcomes.map((o) => { const pc = tot ? Math.round((o.channel_points || 0) / tot * 100) : 0; return `<div class="pb${p.winning_outcome_id === o.id ? ' win' : ''}" style="--c:${o.color === 'PINK' ? '#ff5fd2' : '#3fa9ff'}"><div class="row" style="justify-content:space-between"><span>${esc(o.title)}${p.winning_outcome_id === o.id ? ' 🏆' : ''}</span><b>${pc}% <small class="muted">· ${fmtN(o.users || 0)} Tipps · ${fmtN(o.channel_points || 0)} Punkte</small></b></div><div class="prog" style="height:10px;--c:${o.color === 'PINK' ? '#ff5fd2' : '#3fa9ff'}"><i style="width:${pc}%"></i></div>${(st === 'ACTIVE' || st === 'LOCKED') && isAdmin() ? `<button class="btn sm" data-act="m-predwin" data-id="${esc(p.id)}" data-w="${esc(o.id)}" data-t="${esc(o.title)}" style="margin-top:6px">🏆 „${esc(o.title)}“ hat gewonnen</button>` : ''}</div>`; }).join('')}
    ${(st === 'ACTIVE' || st === 'LOCKED') && isAdmin() ? `<div class="row">${st === 'ACTIVE' ? `<button class="btn sm" data-act="m-predst" data-id="${esc(p.id)}" data-s="LOCKED">🔒 Tippen sperren</button>` : ''}<button class="btn sm danger" data-act="m-predst" data-id="${esc(p.id)}" data-s="CANCELED">Abbrechen (Punkte zurück)</button></div>` : ''}</div>`;
}
function adsLive() {
  const a = CTL.ads; if (!a) return '<span class="muted"><span class="spin"></span> Lade Werbe-Infos …</span>';
  const nx = a.next_ad_at ? new Date(+a.next_ad_at * 1000) : null, la = a.last_ad_at ? new Date(+a.last_ad_at * 1000) : null;
  const pre = +a.preroll_free_time || 0, sz = a.snooze_refresh_at ? new Date(+a.snooze_refresh_at * 1000) : null;
  const box = (l, v, sub = '') => `<div class="oas"><small>${l}</small><b>${v}</b>${sub ? `<small class="muted">${sub}</small>` : ''}</div>`;
  return `<div class="adg">${box('Nächste Werbung', nx && nx > Date.now() ? `<span data-end="${nx.toISOString()}">${left(nx)}</span>` : 'nicht geplant', nx ? nx.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr' : '')}${box('Länge', a.duration ? a.duration + ' s' : '–')}${box('Letzte Werbung', la ? la.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : '–')}${box('Pre-Roll-frei', pre ? Math.round(pre / 60) + ' Min.' : '0 Min.', 'neue Zuschauer ohne Werbung')}${box('Snoozes übrig', a.snooze_count ?? '–', sz ? 'nächster ab ' + sz.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : '')}</div>`;
}
async function loadCtl(force = false) {
  const t = V.mtab || 'act'; if (!canBC() || t === 'act') return;
  try {
    if (t === 'poll') CTL.poll = (await api('/twitch/x/poll')).poll;
    if (t === 'pred') CTL.pred = (await api('/twitch/x/prediction')).prediction;
    if (t === 'chat' && (force || !CTL.chat)) { CTL.chat = (await api('/twitch/x/chat')).settings; $('#ctl-body').innerHTML = ctlBody(); wireCtl(); return; }
    if (t === 'pts' && (force || !CTL.pts)) { CTL.pts = await api('/twitch/x/rewards'); $('#ctl-body').innerHTML = ctlBody(); wireCtl(); return; }
    if (t === 'ads') CTL.ads = (await api('/twitch/x/ads')).ads;
    if (t === 'mod' && (force || !CTL.mod)) { CTL.mod = await api('/twitch/x/mod'); $('#ctl-body').innerHTML = ctlBody(); wireCtl(); return; }
    if (t === 'clips' && (force || !CTL.clips)) { CTL.clips = await api('/twitch/x/clips'); $('#ctl-body').innerHTML = ctlBody(); wireCtl(); return; }
    const lv = $('#ctl-live'); if (lv) lv.innerHTML = t === 'poll' ? pollLive() : t === 'pred' ? predLive() : t === 'ads' ? adsLive() : '';
  } catch (e) { const lv = $('#ctl-live') || $('#ctl-body'); if (lv) lv.innerHTML = `<div class="cta-bc" style="margin-top:12px">${I.shield}<div><b>Geht gerade nicht</b><span>${esc(e.message)}</span></div></div>`; }
}
function wireCtl() {
  const t = V.mtab || 'act';
  const opts = () => $$('#popts .po2').map((x) => x.value.trim()).filter(Boolean);
  if ($('#pollf')) $('#pollf').onsubmit = async (e) => { e.preventDefault(); try { CTL.poll = (await api('/twitch/x/poll', { method: 'POST', body: { title: $('#pq').value, choices: opts(), duration: $('#pdur').value, points: $('#ppts').value } })).poll; toast('Umfrage läuft 📊'); $('#pollf').reset(); $('#ctl-live').innerHTML = pollLive(); } catch (er) { fail(er); } };
  if ($('#predf')) $('#predf').onsubmit = async (e) => { e.preventDefault(); try { CTL.pred = (await api('/twitch/x/prediction', { method: 'POST', body: { title: $('#prq').value, outcomes: opts(), window: $('#prw').value } })).prediction; toast('Vorhersage läuft 🔮'); $('#ctl-live').innerHTML = predLive(); } catch (er) { fail(er); } };
  $$('[data-cm]').forEach((c) => c.onchange = async () => { const body = { [c.dataset.cm]: c.checked }; const v = c.closest('.cs').querySelector('[data-cmv]'); if (v && c.checked) body[v.dataset.cmv] = +v.value; try { CTL.chat = (await api('/twitch/x/chat', { method: 'PATCH', body })).settings; toast('Chat-Modus geändert'); } catch (er) { c.checked = !c.checked; fail(er); } });
  $$('[data-cmv]').forEach((s) => s.onchange = async () => { const c = s.closest('.cs').querySelector('[data-cm]'); if (!c.checked) return; try { CTL.chat = (await api('/twitch/x/chat', { method: 'PATCH', body: { [c.dataset.cm]: true, [s.dataset.cmv]: +s.value } })).settings; toast('Gespeichert'); } catch (er) { fail(er); } });
  if ($('#sendf')) $('#sendf').onsubmit = async (e) => { e.preventDefault(); try { await api('/twitch/x/send', { method: 'POST', body: { message: $('#smsg').value } }); $('#smsg').value = ''; toast('Nachricht gesendet 💬'); } catch (er) { fail(er); } };
  if ($('#annf')) $('#annf').onsubmit = async (e) => { e.preventDefault(); try { await api('/twitch/x/announce', { method: 'POST', body: { message: $('#amsg').value, color: $('input[name=acol]:checked').value } }); $('#amsg').value = ''; toast('Ankündigung gesendet 📢'); } catch (er) { fail(er); } };
  $$('[data-rw]').forEach((c) => c.onchange = async () => { try { await api('/twitch/x/rewards/' + encodeURIComponent(c.dataset.rw), { method: 'PATCH', body: { enabled: c.checked } }); toast(c.checked ? 'Belohnung an' : 'Belohnung aus'); } catch (er) { c.checked = !c.checked; fail(er); } });
  if ($('#modq')) $('#modq').oninput = (e) => { V.modq = e.target.value; const pos = e.target.selectionStart; $('#ctl-body').innerHTML = ctlBody(); wireCtl(); const f = $('#modq'); f.focus(); f.setSelectionRange(pos, pos); };
  if ($('#unbanf')) $('#unbanf').onsubmit = async (e) => { e.preventDefault(); const l = $('#unl').value.trim(); if (!l) return; try { await api('/twitch/x/ban', { method: 'DELETE', body: { login: l } }); toast(`${l} entbannt`); $('#unl').value = ''; } catch (er) { fail(er); } };
  if ($('#termf')) $('#termf').onsubmit = async (e) => { e.preventDefault(); try { await api('/twitch/x/terms', { method: 'POST', body: { text: $('#tterm').value } }); toast('Begriff gesperrt'); await loadCtl(true); } catch (er) { fail(er); } };
}

// Hype-Erkennung (liest den Chat mit, setzt automatisch Marker)
const HY = { ws: null, times: [], kw: [], base: 0, warm: 0, last: 0, rate: 0, peak: 0, log: [], on: (() => { try { return localStorage.getItem('gf-hype') !== '0'; } catch { return true; } })(), status: 'aus', sample: [] };
const HYPE_RE = /\b(kekw|lul|omegalul|pog\w*|wtf|clip|xd+|haha\w*|gg+|ez|wow|krass|digga|was\s*geht|alter|monka\w*|pepega)\b|[!?]{3,}/i;
function hypeStart() {
  if (HY.ws && HY.ws.readyState <= 1) return;
  try {
    const ws = new WebSocket('wss://irc-ws.chat.twitch.tv:443'); HY.ws = ws; HY.status = 'verbinde …';
    ws.onopen = () => { ws.send('CAP REQ :twitch.tv/tags twitch.tv/commands'); ws.send('PASS SCHMOOPIIE'); ws.send('NICK justinfan' + Math.floor(10000 + Math.random() * 80000)); ws.send('JOIN #' + chan()); HY.status = 'verbunden'; };
    ws.onmessage = (ev) => { for (const line of String(ev.data).split('\r\n')) { if (line.startsWith('PING')) { ws.send('PONG :tmi.twitch.tv'); continue; } if (/ USERNOTICE #/.test(line) || /[@;]bits=\d/.test(line.slice(0, 600))) mgrSoon();
          const m = line.match(/^(?:@\S+ )?:(\w+)!\S+ PRIVMSG #\w+ :(.*)$/); if (!m) continue; const t = Date.now(); HY.times.push(t); if (HYPE_RE.test(m[2])) HY.kw.push(t); HY.sample.push(`${m[1]}: ${m[2]}`.slice(0, 120)); if (HY.sample.length > 30) HY.sample.shift(); } };
    ws.onclose = () => { HY.status = 'getrennt'; HY.ws = null; };
    ws.onerror = () => { HY.status = 'Fehler'; };
  } catch { HY.status = 'nicht möglich'; }
}
// Sofort nachladen, wenn im Chat ein Sub/Raid/Bits passiert (EventSub braucht 1–3 s)
let mgrSoonT = null;
function mgrSoon() { clearTimeout(mgrSoonT); mgrSoonT = setTimeout(async () => { await getMGR(true); mgrUpdate(); }, 2500); }
function hypeStop() { try { HY.ws?.close(); } catch {} HY.ws = null; HY.status = 'aus'; }
function hypeTick() {
  const now = Date.now(); HY.times = HY.times.filter((t) => now - t < 10000); HY.kw = HY.kw.filter((t) => now - t < 10000);
  HY.rate = HY.times.length; HY.peak = Math.max(HY.peak, HY.rate); HY.warm++;
  const thr = Math.max(10, Math.round(HY.base * 3));
  const spike = HY.warm > 45 && (HY.rate >= thr || (HY.kw.length >= 6 && HY.rate >= Math.max(6, HY.base * 2)));
  if (!spike) HY.base = HY.warm < 30 ? (HY.base * (HY.warm - 1) + HY.rate) / Math.max(1, HY.warm) : HY.base * 0.985 + HY.rate * 0.015;
  if (spike && now - HY.last > 90000 && TW?.live) {
    HY.last = now; const ts = uptime();
    HY.log.unshift({ at: now, rate: HY.rate, ts }); HY.log = HY.log.slice(0, 6);
    if (HY.on && canBC()) api('/twitch/marker', { method: 'POST', body: { auto: true, toQueue: true, description: `Auto-Hype: ${HY.rate} Nachrichten in 10 s`, note: 'Chat-Ausschnitt:\n' + HY.sample.slice(-8).join('\n') } }).then((r) => { if (!r.skipped) { toast(`🔥 Hype erkannt (${ts}) – Marker gesetzt`); load(true); } }).catch(() => {});
  }
  const el = $('#hype'); if (el) el.innerHTML = hypeHtml(thr);
}
function hypeHtml(thr = Math.max(10, Math.round(HY.base * 3))) {
  const pc = Math.min(100, Math.round(HY.rate / thr * 100)), hot = pc >= 100;
  return `<div class="row" style="justify-content:space-between"><div class="row" style="gap:10px"><span class="hyf${hot ? ' hot' : ''}">🔥</span><div><b style="font:800 22px var(--disp)">${HY.rate}</b> <span class="muted" style="font-size:13px">Nachr. / 10 s · normal ~${Math.round(HY.base)}</span></div></div><label class="row" style="gap:8px;font-size:13px;font-weight:600;flex-wrap:nowrap"><span class="switch"><input type="checkbox" id="hyon" ${HY.on ? 'checked' : ''}><span></span></span>Auto-Marker</label></div>
    <div class="hyb"><i style="width:${pc}%"></i><span style="left:100%"></span></div>
    <div class="row" style="justify-content:space-between;font-size:12px" class="muted"><span class="muted">Chat: ${esc(HY.status)}${HY.warm < 45 && HY.ws ? ' · lernt noch …' : ''}</span><span class="muted">${HY.log.length ? 'Zuletzt: ' + HY.log.map((l) => `${l.ts} (${l.rate})`).join(', ') : 'Noch kein Hype erkannt'}</span></div>
    ${!canBC() ? '<small class="muted">Marker brauchen die Twitch-Freigabe – ohne sie wird nur angezeigt.</small>' : ''}`;
}

let FEEDF = 'all';
function mgrFeed() {
  const ev = (MGR?.events || []).filter((e) => !(e.type === 'channel.subscribe' && e.data?.is_gift));
  const follows = (MGR?.followers || []).map((f) => ({ type: 'channel.follow', user_name: f.name, created_at: f.at, data: {} }));
  const seen = new Set(), all = [...ev, ...follows].filter((e) => { const k = e.type + e.user_name + String(e.created_at).slice(0, 15); if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  const K = { 'channel.follow': ['follow', '❤️', '#ff5fd2'], 'channel.subscribe': ['sub', '⭐', '#a970ff'], 'channel.subscription.message': ['sub', '⭐', '#a970ff'], 'channel.subscription.gift': ['sub', '🎁', '#a970ff'], 'channel.cheer': ['bits', '💎', '#3fe3ff'], 'channel.raid': ['raid', '🚀', '#ff8a4c'], 'channel.channel_points_custom_reward_redemption.add': ['pts', '🎯', '#ffb020'] };
  const L = all.filter((e) => FEEDF === 'all' || K[e.type]?.[0] === FEEDF).slice(0, 60);
  const detail = (e) => { const d = e.data || {};
    if (e.type === 'channel.subscribe') return `hat abonniert · Tier ${String(d.tier || '1000')[0]}`;
    if (e.type === 'channel.subscription.message') return `Resub · ${d.cumulative_months} Monate${d.message?.text ? ' · „' + esc(d.message.text) + '“' : ''}`;
    if (e.type === 'channel.subscription.gift') return `verschenkt ${d.total} Subs`;
    if (e.type === 'channel.cheer') return `${fmtN(d.bits)} Bits${d.message ? ' · „' + esc(d.message) + '“' : ''}`;
    if (e.type === 'channel.raid') return `raidet mit ${fmtN(d.viewers)} Zuschauern`;
    if (e.type.includes('redemption')) return `löst „${esc(d.reward?.title || 'Belohnung')}“ ein${d.user_input ? ' · „' + esc(d.user_input) + '“' : ''}`;
    return 'folgt jetzt'; };
  return `<div class="card hypec"><div class="hd"><h3>Hype-Meter</h3><small>setzt bei Chat-Explosion automatisch Marker</small></div><div class="bd" id="hype">${hypeHtml()}</div></div>
    <div class="card feedc"><div class="hd"><h3>Aktivitätsfeed</h3><div class="seg sm">${[['all', 'Alle'], ['follow', 'Follows'], ['sub', 'Subs'], ['bits', 'Bits'], ['raid', 'Raids'], ['pts', 'Punkte']].map(([k, l]) => `<button class="${FEEDF === k ? 'on' : ''}" data-act="m-feed" data-v="${k}">${l}</button>`).join('')}</div></div>
    <div class="feedl">${L.length ? L.map((e) => { const k = K[e.type] || ['', '•', '#888'], red = e.type.includes('redemption') && e.id; return `<div class="fi2${e.done ? ' done' : ''}" style="--c:${k[2]}"><span class="ic">${k[1]}</span><div style="min-width:0"><b>${esc(e.user_name || 'Jemand')}</b><small>${detail(e)}</small></div><div style="display:grid;justify-items:end;gap:4px"><time>${ago(e.created_at)}</time>${red && !e.done && isAdmin() ? `<button class="btn sm" data-act="m-red" data-id="${e.id}" data-s="FULFILLED" title="Erledigt" style="height:26px">${I.check}</button>` : red && e.done ? '<small class="muted">✓ erledigt</small>' : ''}</div></div>`; }).join('')
      : `<div class="quiet"><b>Es ist ruhig. Zu ruhig …</b><span>${canBC() ? 'Hier erscheinen neue Follower, Subs, Bits, Raids und Kanalpunkte – live.' : 'Sobald G_Fragger Twitch verbunden hat, erscheinen hier Follower, Subs, Bits und Raids live.'}</span></div>`}</div></div>`;
}
function vOnair() {
  if (!S.integrations?.twitch) return ph('Stream-Manager', 'Alles für den Stream an einem Ort.') + twCard(null);
  const c = chan(), chat = V.oachat !== false;
  return `<div class="mgr-h"><div><h1>Stream-Manager</h1><p class="muted">Vorschau, Chat, Live-Events und Steuerung – wie bei Twitch, nur fürs Team.</p></div><div class="row"><div class="seg"><button class="${chat ? 'on' : ''}" data-act="oa-chat" data-v="1">Mit Chat</button><button class="${chat ? '' : 'on'}" data-act="oa-chat" data-v="0">Ohne Chat</button></div><button class="btn" data-act="m-refresh">${I.left}Aktualisieren</button></div></div>
    <div class="mtop" id="mgr-top">${mgrTop()}</div>
    <div class="mgrid${chat ? '' : ' nochat'}" id="oaplayer">
      <div class="mcol"><div class="card prev"><div class="hd"><h3>Stream-Vorschau</h3>${TW?.live ? '<span class="pill onair"><i></i>LIVE</span>' : '<span class="pill">OFFLINE</span>'}</div><div class="oaplay"><iframe src="https://player.twitch.tv/?channel=${encodeURIComponent(c)}&parent=${host()}&muted=true&autoplay=true" allowfullscreen allow="autoplay; fullscreen; picture-in-picture" title="Twitch-Stream ${esc(c)}"></iframe></div></div>
        <div id="mgr-ctl">${ctlCard()}</div><div id="mgr-chart">${mgrChart()}</div><div id="mgr-info">${mgrInfo()}</div></div>
      <div class="mcol" id="mgr-feed">${mgrFeed()}</div>
      ${chat ? `<div class="mcol chatcol"><div class="card chatc"><div class="hd"><h3>Chat</h3><a class="btn sm ghost" href="https://www.twitch.tv/popout/${encodeURIComponent(c)}/chat?popout=" target="_blank" rel="noopener">${I.ext}</a></div><div class="chatf"><iframe src="https://www.twitch.tv/embed/${encodeURIComponent(c)}/chat?parent=${host()}&darkpopout" title="Twitch-Chat ${esc(c)}"></iframe></div></div></div>` : ''}
    </div>`;
}
function mgrUpdate() {
  if (!$('#oaplayer')) return;
  $('#mgr-top').innerHTML = mgrTop(); $('#mgr-info').innerHTML = mgrInfo(); $('#mgr-chart').innerHTML = mgrChart();
  const fl = $('#mgr-feed .feedl'), st = fl?.scrollTop || 0; $('#mgr-feed').innerHTML = mgrFeed(); if ($('#mgr-feed .feedl')) $('#mgr-feed .feedl').scrollTop = st; wireHype();
  if ((V.mtab || 'act') === 'act') { $('#ctl-body').innerHTML = ctlBody(); }
  renderNav();
}
function wireHype() { const c = $('#hyon'); if (c) c.onchange = () => { HY.on = c.checked; try { localStorage.setItem('gf-hype', HY.on ? '1' : '0'); } catch {} toast(HY.on ? 'Auto-Marker an' : 'Auto-Marker aus'); }; }
let oaTimer = null, mgrBusy = false;
after.onair = () => {
  clearInterval(oaTimer); hypeStart(); wireHype(); wireCtl(); loadCtl();
  let n = 0;
  const tick = async () => {
    if (view !== 'onair' || !$('#oaplayer')) { clearInterval(oaTimer); hypeStop(); return; }
    hypeTick();
    if (n % 5 === 0 && !mgrBusy) { mgrBusy = true; try { await getMGR(); mgrUpdate(); } finally { mgrBusy = false; } }
    if (n % 5 === 0 && ['poll', 'pred', 'ads'].includes(V.mtab)) loadCtl();
    if ($('#oaup')) $('#oaup').textContent = uptime(); if ($('#mgr-sync')) $('#mgr-sync').textContent = syncAgo();
    $$('[data-end]').forEach((x) => x.textContent = left(x.dataset.end));
    n++;
  };
  tick(); oaTimer = setInterval(tick, 1000);
};
A['oa-chat'] = (b) => { V.oachat = b.dataset.v === '1'; $('#oaplayer')?.remove(); render(); };
A['m-refresh'] = async () => { await getMGR(true); mgrUpdate(); CTL = {}; $('#ctl-body').innerHTML = ctlBody(); wireCtl(); loadCtl(true); toast('Aktualisiert'); };
A['m-feed'] = (b) => { FEEDF = b.dataset.v; $('#mgr-feed').innerHTML = mgrFeed(); wireHype(); };
A['m-tab'] = (b) => { V.mtab = b.dataset.v; $$('.ctlt button').forEach((x) => x.classList.toggle('on', x === b)); $('#ctl-body').innerHTML = ctlBody(); wireCtl(); loadCtl(true); };
A['m-addopt'] = (b) => { const box = $('#popts'), n = box.children.length; if (n >= +b.dataset.max) return toast(`Maximal ${b.dataset.max} Antworten`, { err: true }); box.insertAdjacentHTML('beforeend', `<input class="po2" maxlength="25" placeholder="Antwort ${n + 1}">`); box.lastElementChild.focus(); };
A['m-pollend'] = async (b) => { try { CTL.poll = (await api('/twitch/x/poll', { method: 'PATCH', body: { id: b.dataset.id } })).poll; $('#ctl-live').innerHTML = pollLive(); toast('Umfrage beendet'); } catch (e) { fail(e); } };
A['m-predst'] = async (b) => { if (b.dataset.s === 'CANCELED' && !(await confirmDlg('Vorhersage abbrechen?', 'Alle bekommen ihre Kanalpunkte zurück.', 'Abbrechen'))) return; try { CTL.pred = (await api('/twitch/x/prediction', { method: 'PATCH', body: { id: b.dataset.id, status: b.dataset.s } })).prediction; $('#ctl-live') && ($('#ctl-live').innerHTML = predLive()); toast(b.dataset.s === 'LOCKED' ? 'Tippen gesperrt 🔒' : 'Vorhersage abgebrochen'); } catch (e) { fail(e); } };
A['m-predwin'] = async (b) => { if (!(await confirmDlg('Ergebnis festlegen?', `„${b.dataset.t}“ hat gewonnen – die Punkte werden verteilt. Das lässt sich nicht rückgängig machen.`, 'Festlegen'))) return; try { CTL.pred = (await api('/twitch/x/prediction', { method: 'PATCH', body: { id: b.dataset.id, status: 'RESOLVED', winner: b.dataset.w } })).prediction; $('#ctl-live') && ($('#ctl-live').innerHTML = predLive()); confetti(); toast('Vorhersage aufgelöst 🏆'); } catch (e) { fail(e); } };
A['m-clear'] = async () => { if (!(await confirmDlg('Chat leeren?', 'Alle Nachrichten im Twitch-Chat werden für alle ausgeblendet.', 'Leeren'))) return; try { await api('/twitch/x/clear', { method: 'POST' }); toast('Chat geleert 🧹'); } catch (e) { fail(e); } };
A['m-rnew'] = () => modal({ title: 'Neue Kanalpunkte-Belohnung', body: `<label class="f">Titel<input id="rwt" required maxlength="45" placeholder="z. B. Map aussuchen"></label><div class="g2"><label class="f">Kosten<input id="rwc" type="number" min="1" value="1000" required></label><label class="f">Farbe<input id="rwf" type="color" value="#8b3dff"></label></div><label class="f">Beschreibung <small>optional</small><input id="rwp" maxlength="200"></label><label class="row" style="gap:12px;font-weight:600;flex-wrap:nowrap"><span class="switch"><input type="checkbox" id="rwi"><span></span></span>Zuschauer muss Text eingeben</label>`,
  ok: 'Anlegen', onOk: async (m) => { await api('/twitch/x/rewards', { method: 'POST', body: { title: $('#rwt', m).value, cost: $('#rwc', m).value, color: $('#rwf', m).value, prompt: $('#rwp', m).value, input: $('#rwi', m).checked } }); toast('Belohnung angelegt 🎯'); await loadCtl(true); } });
A['m-rdel'] = async (b) => { if (!(await confirmDlg('Belohnung löschen?', 'Sie verschwindet sofort bei Twitch.'))) return; try { await api('/twitch/x/rewards/' + encodeURIComponent(b.dataset.id), { method: 'DELETE' }); await loadCtl(true); } catch (e) { fail(e); } };
A['m-red'] = async (b) => { const body = { event_id: +b.dataset.id, status: b.dataset.s, twitch: b.dataset.s !== 'OPEN' };
  try { await api('/twitch/x/redemption', { method: 'POST', body }); } catch (e) { try { await api('/twitch/x/redemption', { method: 'POST', body: { ...body, twitch: false } }); } catch (e2) { return fail(e2); } }
  toast(b.dataset.s === 'FULFILLED' ? 'Erledigt ✓' : b.dataset.s === 'CANCELED' ? 'Abgelehnt' : 'Wieder offen'); await getMGR(); mgrUpdate(); if (V.mtab === 'pts') loadCtl(true); };
A['m-adnow'] = async (b) => { b.disabled = true; try { await api('/twitch/ad', { method: 'POST', body: { length: b.dataset.v } }); toast(`${b.dataset.v} s Werbung läuft 📺`); setTimeout(() => loadCtl(), 1500); } catch (e) { fail(e); } b.disabled = false; };
A['m-snooze'] = async (b) => { b.disabled = true; try { CTL.ads = (await api('/twitch/x/ads', { method: 'POST' })).ads; $('#ctl-live').innerHTML = adsLive(); toast('Nächste Werbung um 5 Min. verschoben ⏰'); } catch (e) { fail(e); } b.disabled = false; };
A['m-modref'] = () => loadCtl(true);
A['m-to'] = async (b) => { const d = +b.dataset.d, l = b.dataset.l; if (!d && !(await confirmDlg(`${l} bannen?`, 'Der Nutzer kann dann nicht mehr im Chat schreiben, bis der Bann aufgehoben wird.', 'Bannen'))) return;
  try { await api('/twitch/x/ban', { method: 'POST', body: { user_id: b.dataset.id, login: l, duration: d, reason: 'Über das Team-Panel' } }); toast(d ? `${l}: ${d >= 600 ? '10 Min.' : '1 Min.'} Timeout` : `${l} gebannt`); } catch (e) { fail(e); } };
A['m-tdel'] = async (b) => { try { await api('/twitch/x/terms', { method: 'DELETE', body: { id: b.dataset.id } }); await loadCtl(true); } catch (e) { fail(e); } };
A['m-clipref'] = () => loadCtl(true);
A['m-clipq'] = async (b) => { try { await api('/clips', { method: 'POST', body: { title: b.dataset.t, vod_url: b.dataset.url, game: mapG(TW?.game) || '', note: 'Clip von ' + b.dataset.by, stream_id: MGR?.session?.id || null } }); toast('In der Clip-Queue ✂️'); await load(true); await loadCtl(true); } catch (e) { fail(e); } };

A['oa-mark'] = () => {
  const ts = uptime();
  modal({ title: 'Moment in die Clip-Queue', text: `Stelle im Stream: <b>${esc(ts)}</b>`, ok: 'In die Queue',
    body: `<label class="f">Was ist passiert?<input id="omt" required maxlength="140" placeholder="z. B. 1v3 Clutch mit dem letzten Schuss"></label><label class="f">Notiz <small>optional</small><input id="omn" maxlength="800"></label>`,
    onOk: async (m) => { await api('/clips', { method: 'POST', body: { title: $('#omt', m).value, timestamp: ts, game: mapG(TW?.game) || '', note: $('#omn', m).value, stream_id: MGR?.session?.id || null } }); toast('Moment in der Clip-Queue 🎯'); await load(true); } });
};
A['m-marker'] = () => modal({ title: 'Marker setzen', text: 'Setzt einen Marker im Twitch-VOD an der aktuellen Stelle.', ok: 'Marker setzen',
  body: `<label class="f">Beschreibung<input id="mkd" maxlength="140" placeholder="z. B. Ace auf Clubhouse"></label><label class="row" style="gap:12px;font-weight:600"><span class="switch"><input type="checkbox" id="mkq" checked><span></span></span>Auch in die Clip-Queue legen</label>`,
  onOk: async (m) => { await api('/twitch/marker', { method: 'POST', body: { description: $('#mkd', m).value, toQueue: $('#mkq', m).checked } }); toast('Marker gesetzt 📍'); await load(true); } });
A['m-clip'] = async (b) => { b.disabled = true; try { const r = await api('/twitch/clip', { method: 'POST', body: {} }); toast('Clip erstellt ✂️ – liegt in der Clip-Queue'); window.open(r.edit_url, '_blank', 'noopener'); await load(true); } catch (e) { fail(e); } b.disabled = false; };
A['m-raid'] = () => modal({ title: 'Kanal raiden', text: 'Der Raid startet nach ca. 10 Sekunden Countdown bei Twitch.', ok: 'Raid starten', body: `<label class="f">Kanal<input id="rto" required maxlength="40" placeholder="z. B. befreundeter_streamer"></label>`,
  onOk: async (m) => { const r = await api('/twitch/raid', { method: 'POST', body: { to: $('#rto', m).value } }); toast(`Raid zu ${r.to} läuft 🚀`, { undo: async () => { try { await api('/twitch/raid', { method: 'DELETE' }); toast('Raid abgebrochen'); } catch (e) { fail(e); } } }); } });
A['m-ad'] = () => modal({ title: 'Werbung schalten', ok: 'Werbung starten', body: `<label class="f">Länge<select id="adl">${[30, 60, 90, 120, 180].map((x) => `<option value="${x}">${x} Sekunden</option>`).join('')}</select></label>`,
  onOk: async (m) => { await api('/twitch/ad', { method: 'POST', body: { length: $('#adl', m).value } }); toast('Werbung läuft 📺'); } });
A['m-so'] = () => modal({ title: 'Shoutout', text: 'Zeigt im Chat eine Shoutout-Karte für den Kanal.', ok: 'Shoutout senden', body: `<label class="f">Kanal<input id="sot" required maxlength="40"></label>`,
  onOk: async (m) => { const r = await api('/twitch/shoutout', { method: 'POST', body: { to: $('#sot', m).value } }); toast(`Shoutout an ${r.to} 📣`); } });
A['m-info'] = () => {
  const c = MGR?.channel || {}; let gid = c.game_id || '', gname = c.game_name || '';
  const m = modal({ title: 'Stream-Info bearbeiten', wide: true, ok: 'Auf Twitch speichern',
    body: `<label class="f">Titel <small id="mtc"></small><input id="mtt" required maxlength="140" value="${esc(c.title || TW?.title || '')}"></label>
      <div class="f" style="display:grid;gap:6px;font-size:13px;font-weight:600;color:var(--fg2)">Kategorie<div class="row" style="flex-wrap:nowrap"><input id="mcq" placeholder="Spiel suchen …" value="${esc(gname)}" autocomplete="off"></div><div class="row" style="gap:6px">${['Rainbow Six Siege', 'EA Sports FC 27', 'Just Chatting'].map((g) => `<button type="button" class="btn sm ghost" data-q="${esc(g)}">${esc(g)}</button>`).join('')}</div><div class="cats" id="mcr"></div></div>
      <label class="f">Tags <small>mit Komma trennen, max. 10</small><input id="mtg" value="${esc((c.tags || []).join(', '))}" placeholder="Deutsch, Ranked, Chill"></label>`,
    onOk: async (mm) => { await api('/twitch/channel', { method: 'PUT', body: { title: $('#mtt', mm).value, game_id: gid || undefined, tags: $('#mtg', mm).value.split(',').map((x) => x.trim()).filter(Boolean) } }); toast('Stream-Info auf Twitch aktualisiert ✓'); await getMGR(true); mgrUpdate(); } });
  const cnt = () => $('#mtc', m).textContent = `${$('#mtt', m).value.length}/140`; $('#mtt', m).oninput = cnt; cnt();
  let tmr; const search = (q) => { clearTimeout(tmr); tmr = setTimeout(async () => { try { const r = await api('/twitch/categories?q=' + encodeURIComponent(q)); $('#mcr', m).innerHTML = r.data.map((x) => `<button type="button" class="cat${x.id === gid ? ' on' : ''}" data-id="${x.id}" data-n="${esc(x.name)}"><img src="${esc(x.img)}" alt="">${esc(x.name)}</button>`).join('') || '<span class="muted">Nichts gefunden.</span>'; } catch (e) { $('#mcr', m).innerHTML = `<span class="muted">${esc(e.message)}</span>`; } }, 300); };
  $('#mcq', m).oninput = (e) => search(e.target.value);
  m.querySelectorAll('[data-q]').forEach((b) => b.onclick = () => { $('#mcq', m).value = b.dataset.q; search(b.dataset.q); });
  $('#mcr', m).onclick = (e) => { const b = e.target.closest('.cat'); if (!b) return; gid = b.dataset.id; gname = b.dataset.n; $('#mcq', m).value = gname; $$('.cat', m).forEach((x) => x.classList.toggle('on', x === b)); };
  if (gname) search(gname);
};

// ---- Clip-Queue
function vClips() {
  const col = (k) => { const L = S.clips.filter((c) => c.status === k);
    return `<div class="col" style="--c:${CLIP_ST[k].c};max-height:none"><div class="ch"><i></i>${CLIP_ST[k].l}<span>${L.length}</span></div><div class="cl">${L.map((c) => { const link = vodLink(c), nxt = { offen: 'schnitt', schnitt: 'fertig' }[k];
      return `<div class="pc" style="cursor:default"><div class="tg">${gamePill(c.game)}${c.timestamp ? `<span class="pill" style="font-family:var(--mono)">${esc(c.timestamp)}</span>` : ''}</div><h4>${esc(c.title)}</h4>${c.note ? `<div class="muted" style="font-size:13px;white-space:pre-wrap">${esc(c.note)}</div>` : ''}
        <div class="ft">${ava(c.created_by)}<span>${esc(uname(c.created_by))} · ${ago(c.created_at)}</span></div>
        <div class="row" style="gap:6px">${link ? `<a class="btn sm" href="${esc(link)}" target="_blank" rel="noopener">${I.play}VOD</a>` : ''}${nxt ? `<button class="btn sm" data-act="clip-next" data-id="${c.id}" data-v="${nxt}">${nxt === 'schnitt' ? 'Schneiden' : 'Fertig'} →</button>` : ''}${!c.post_id ? `<button class="btn sm ghost" data-act="clip-post" data-id="${c.id}" title="Beitrag daraus machen">${I.board}Beitrag</button>` : `<button class="btn sm ghost" data-post="${c.post_id}">${I.board}Zum Beitrag</button>`}<button class="btn sm icon ghost" data-act="clip-del" data-id="${c.id}" title="Löschen" style="margin-left:auto">${I.trash}</button></div></div>`; }).join('')}</div></div>`; };
  return ph('Clip-Queue', 'Zeitstempel aus dem Stream sammeln – daraus werden Clips, Shorts und TikToks.') +
    `<form class="card bd" id="clipform" style="display:grid;grid-template-columns:minmax(0,2fr) minmax(0,2fr) 110px 170px auto;gap:10px;margin-bottom:18px;align-items:end">
      <label class="f">Was passiert?<input id="clt" required maxlength="140" placeholder="z. B. 1v4 Clutch auf Bank"></label><label class="f">VOD-Link <small>optional</small><input id="clu" type="url" placeholder="https://www.twitch.tv/videos/…"></label>
      <label class="f">Zeit<input id="cls" maxlength="20" placeholder="1:23:40"></label><label class="f">Spiel<select id="clg">${gameOpts('')}</select></label><button class="btn p">${I.plus}In die Queue</button>
      <label class="f" style="grid-column:1/-1">Notiz für den Schnitt <small>optional</small><input id="cln" maxlength="800" placeholder="z. B. mit Zoom auf den letzten Kill, Musik drunter"></label></form>
    <div class="board" style="grid-template-columns:repeat(3,minmax(260px,1fr))">${['offen', 'schnitt', 'fertig'].map(col).join('')}</div>`;
}
after.clips = () => {
  $('#clipform').onsubmit = async (e) => { e.preventDefault(); try { await api('/clips', { method: 'POST', body: { title: $('#clt').value, vod_url: $('#clu').value, timestamp: $('#cls').value, game: $('#clg').value, note: $('#cln').value } }); toast('Clip in der Queue'); await load(); $('#clt')?.focus(); } catch (er) { fail(er); } };
};

// ---- Stream-Log & Twitch
function vStreams() {
  const since = iso(addDays(new Date(), -30)), L = S.streams.filter((s) => s.date >= since);
  const mins = L.reduce((a, s) => a + (s.duration_min || 0), 0), pk = L.filter((s) => s.peak != null);
  const games = {}; S.streams.forEach((s) => { const g = s.game || 'Sonstiges'; (games[g] = games[g] || []).push(s); });
  const gstat = Object.entries(games).map(([g, a]) => ({ g, n: a.length, avg: Math.round(a.reduce((x, s) => x + (s.avg || s.peak || 0), 0) / a.length), fol: a.reduce((x, s) => x + (s.new_followers || 0), 0) })).sort((a, b) => b.avg - a.avg);
  const mx = Math.max(1, ...gstat.map((x) => x.avg));
  const auto = S.integrations?.twitch && S.integrations?.auto_log;
  return ph('Stream-Log & Twitch', auto ? '✓ Streams werden automatisch von Twitch erfasst (alle 5 Minuten) – Dauer, Zuschauer, Follower, Spiel und VOD.' : 'Nach jedem Stream kurz eintragen – so seht ihr, welche Tage und Spiele am besten laufen.', `<button class="btn ${auto ? '' : 'p'}" data-act="stream-form">${I.plus}Manuell eintragen</button>`) +
    `<div id="twbox" style="margin-bottom:18px">${twCard(TW, true)}</div>
    <div class="kpis">${tile('Streams (30 Tage)', L.length, `${S.streams.length} insgesamt`, '#b48aff', I.live)}${tile('Stunden live', Math.round(mins / 6) / 10, 'letzte 30 Tage', '#3fe3ff', I.clock)}${tile('Ø Peak-Zuschauer', pk.length ? Math.round(pk.reduce((a, s) => a + s.peak, 0) / pk.length) : '–', `Rekord: ${Math.max(0, ...S.streams.map((s) => s.peak || 0)) || '–'}`, '#ff5fd2', I.up)}${tile('Neue Follower', '+' + L.reduce((a, s) => a + (s.new_followers || 0), 0), 'letzte 30 Tage', '#3be8a0', I.team)}</div>
    ${gstat.length ? `<div class="card" style="margin-bottom:18px"><div class="hd"><h3>Spiele im Vergleich</h3><small>Ø Zuschauer pro Stream</small></div><div class="bd" style="display:grid;gap:12px">${gstat.map((x) => `<div><div class="row" style="justify-content:space-between;margin-bottom:6px"><span class="row" style="gap:8px">${gamePill(x.g)}<span class="muted" style="font-size:13px">${x.n} Streams · +${x.fol} Follower</span></span><b>${x.avg}</b></div><div class="prog" style="--c:${GC[x.g] || 'var(--v)'};height:10px"><i style="width:${x.avg / mx * 100}%"></i></div></div>`).join('')}</div></div>` : ''}
    ${S.streams.length ? `<div class="card tscroll"><table class="tbl"><thead><tr><th>Datum</th><th>Spiel</th><th>Titel</th><th>Dauer</th><th>Peak</th><th>Ø</th><th>Follower</th><th></th></tr></thead><tbody>${S.streams.map((s) => `<tr class="click" data-act="stream-form" data-id="${s.id}"><td>${fmtD(s.date, { weekday: 'short', day: '2-digit', month: '2-digit' })}</td><td>${gamePill(s.game) || '–'}</td><td><b>${esc(s.title || '–')}</b> ${s.live ? '<span class="pill onair"><i></i>LIVE</span>' : s.auto ? '<span class="pill" style="color:var(--cy)">auto</span>' : ''}${s.vod_url ? ` <a href="${esc(s.vod_url)}" target="_blank" rel="noopener" class="pill" style="color:var(--v2);text-decoration:none" onclick="event.stopPropagation()">VOD ↗</a>` : ''}${s.highlights ? `<div class="muted" style="font-size:12.5px;max-width:340px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(s.highlights)}</div>` : ''}</td><td>${s.duration_min ? `${Math.floor(s.duration_min / 60)}:${pad(s.duration_min % 60)} h` : '–'}</td><td>${s.peak ?? '–'}</td><td>${s.avg ?? '–'}</td><td>${s.new_followers != null ? '+' + s.new_followers : '–'}</td><td style="text-align:right"><button class="btn sm icon ghost" data-act="stream-del" data-id="${s.id}" title="Löschen">${I.trash}</button></td></tr>`).join('')}</tbody></table></div>`
      : emptyBox(I.live, 'Noch keine Streams eingetragen', 'Trag nach dem nächsten Stream die Zahlen ein – oder übernimm VODs von Twitch.', `<button class="btn p" data-act="stream-form">${I.plus}Stream eintragen</button>`)}`;
}
after.streams = async () => { if (S.integrations?.twitch && !TW) { await getTW(); if (view === 'streams' && $('#twbox')) $('#twbox').innerHTML = twCard(TW, true); } };
function streamForm(id, preset = {}) {
  const s = id ? S.streams.find((x) => x.id === id) : { date: iso(new Date()), game: '', title: '', duration_min: '', peak: '', avg: '', new_followers: '', highlights: '', ...preset };
  modal({ title: id ? 'Stream bearbeiten' : 'Stream eintragen', wide: true, ok: id ? 'Speichern' : 'Eintragen',
    body: `<div class="g3"><label class="f">Datum<input id="sd" type="date" required value="${esc(s.date)}"></label><label class="f">Spiel<select id="sg">${gameOpts(s.game)}</select></label><label class="f">Dauer <small>Minuten</small><input id="sm" type="number" min="0" inputmode="numeric" value="${s.duration_min ?? ''}"></label></div>
      <label class="f">Titel<input id="st" maxlength="140" value="${esc(s.title || '')}" placeholder="z. B. Ranked Grind bis Diamond"></label>
      <div class="g3"><label class="f">Peak-Zuschauer<input id="sp" type="number" min="0" inputmode="numeric" value="${s.peak ?? ''}"></label><label class="f">Ø Zuschauer<input id="sa" type="number" min="0" inputmode="numeric" value="${s.avg ?? ''}"></label><label class="f">Neue Follower<input id="sf" type="number" min="0" inputmode="numeric" value="${s.new_followers ?? ''}"></label></div>
      <label class="f">Highlights <small>landen auch gut in der Clip-Queue</small><textarea id="sh" maxlength="1500" placeholder="z. B. 1:23:40 Ace auf Oregon, 2:10:00 Rage-Moment">${esc(s.highlights || '')}</textarea></label>`,
    onOk: async (m) => { const body = { date: $('#sd', m).value, game: $('#sg', m).value, title: $('#st', m).value, duration_min: $('#sm', m).value, peak: $('#sp', m).value, avg: $('#sa', m).value, new_followers: $('#sf', m).value, highlights: $('#sh', m).value };
      await api('/streams' + (id ? '/' + id : ''), { method: id ? 'PUT' : 'POST', body }); toast(id ? 'Gespeichert' : 'Stream eingetragen'); await load(); } });
}

// ---- Ranked-Tracker
function vRanks() {
  const card = (g) => { const L = S.ranks.filter((r) => r.game === g), cur = L[0];
    return `<div class="card cc" style="--c:${GC[g]}"><div class="row" style="justify-content:space-between">${gamePill(g)}<button class="btn sm" data-act="rank-form" data-g="${esc(g)}">${I.plus}Neuer Stand</button></div>
      ${cur ? `<div><div class="muted" style="font-size:13px">Aktueller Rang · ${fmtD(cur.date, { day: '2-digit', month: '2-digit', year: 'numeric' })}</div><h3 style="font-size:34px;margin-top:4px">${esc(cur.rank)}</h3>${cur.points != null ? `<div class="muted">${fmtN(cur.points)} Punkte</div>` : ''}${cur.public ? '<span class="pill" style="color:var(--gr);margin-top:8px">auf der Website sichtbar</span>' : '<span class="pill" style="margin-top:8px">nur intern</span>'}</div>
        <div style="display:grid;gap:0;border-top:1px solid var(--line);margin:0 -20px -20px">${L.slice(0, 8).map((r, i) => { const prev = L[i + 1], d = r.points != null && prev?.points != null ? r.points - prev.points : null;
          return `<div class="row" style="padding:10px 20px;border-bottom:1px solid var(--line);gap:10px"><span class="muted" style="width:70px;font-size:13px">${fmtD(r.date)}</span><b style="flex:1">${esc(r.rank)}</b>${r.points != null ? `<span>${fmtN(r.points)}</span>` : ''}${d != null ? `<span class="${d >= 0 ? 'up' : 'dn'}" style="font-size:12.5px;font-weight:700;width:60px;text-align:right">${d >= 0 ? '+' : ''}${fmtN(d)}</span>` : '<span style="width:60px"></span>'}<button class="btn sm icon ghost" data-act="rank-del" data-id="${r.id}" title="Löschen">${I.trash}</button></div>`; }).join('')}</div>`
        : emptyBox(I.ranks, 'Noch kein Rang', 'Trag den aktuellen Stand ein.')}</div>`; };
  return ph('Ranked-Tracker', 'Rang-Verlauf für Rainbow Six Siege und EA Sports FC 27 – auf Wunsch auch auf der Website.') + `<div class="cards" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,420px),1fr))">${S.meta.GAMES.map(card).join('')}</div>`;
}
function rankForm(g) {
  modal({ title: 'Neuer Rang-Stand', ok: 'Eintragen', body: `<div class="g2"><label class="f">Spiel<select id="rg">${S.meta.GAMES.map((x) => `<option${x === g ? ' selected' : ''}>${x}</option>`).join('')}</select></label><label class="f">Datum<input id="rd" type="date" required value="${iso(new Date())}"></label></div>
    <div class="g2"><label class="f">Rang<input id="rr" required maxlength="40" placeholder="${g === 'EA Sports FC 27' ? 'z. B. Division 3' : 'z. B. Platinum II'}"></label><label class="f">Punkte <small>optional</small><input id="rp" type="number" min="0" inputmode="numeric" placeholder="${g === 'EA Sports FC 27' ? 'z. B. Siege/Punkte' : 'z. B. 3420'}"></label></div>
    <label class="f">Notiz <small>optional</small><input id="rn" maxlength="200"></label><label class="row" style="gap:12px;font-weight:600"><span class="switch"><input type="checkbox" id="rpub" checked><span></span></span>Auf der Website zeigen</label>`,
    onOk: async (m) => { await api('/ranks', { method: 'POST', body: { game: $('#rg', m).value, date: $('#rd', m).value, rank: $('#rr', m).value, points: $('#rp', m).value, note: $('#rn', m).value, public: $('#rpub', m).checked } }); toast('Rang eingetragen'); await load(); } });
}

// ---- News
function vNews() {
  return ph('News', 'Updates schreiben, die auf der Website im News-Bereich erscheinen.', `<button class="btn p" data-act="news-form">${I.plus}Neue News</button>`) +
    (S.news.length ? `<div style="display:grid;gap:12px">${S.news.map((n) => `<div class="card bd" style="display:grid;gap:10px"><div class="row" style="justify-content:space-between"><div class="row" style="gap:8px">${n.published ? '<span class="pill" style="color:var(--gr)"><i></i>Online</span>' : '<span class="pill"><i></i>Entwurf</span>'}${n.pinned ? '<span class="pill" style="color:var(--v2)">📌 angepinnt</span>' : ''}<span class="muted" style="font-size:13px">${esc(uname(n.created_by))} · ${ago(n.created_at)}</span></div>
      <div class="row" style="gap:4px"><button class="btn sm" data-act="news-pub" data-id="${n.id}">${n.published ? 'Offline nehmen' : 'Veröffentlichen'}</button><button class="btn sm icon ghost" data-act="news-pin" data-id="${n.id}" title="Anpinnen">${I.pin}</button><button class="btn sm icon ghost" data-act="news-form" data-id="${n.id}" title="Bearbeiten">${I.edit}</button><button class="btn sm icon ghost" data-act="news-del" data-id="${n.id}" title="Löschen">${I.trash}</button></div></div>
      <h3 style="font:800 20px var(--disp)">${esc(n.title)}</h3><p style="margin:0;color:var(--fg2);white-space:pre-wrap">${esc(n.text)}</p></div>`).join('')}</div>`
      : emptyBox(I.news, 'Noch keine News', 'Schreib die erste Meldung – z. B. zum nächsten Event.', `<button class="btn p" data-act="news-form">${I.plus}News schreiben</button>`));
}
function newsForm(id) {
  const n = id ? S.news.find((x) => x.id === id) : { title: '', text: '', published: 0, pinned: 0 };
  modal({ title: id ? 'News bearbeiten' : 'Neue News', wide: true, body: `<label class="f">Überschrift<input id="nt" required maxlength="120" value="${esc(n.title)}" placeholder="z. B. Subathon am 27.12.!"></label><label class="f">Text<textarea id="nx" required maxlength="4000" style="min-height:180px">${esc(n.text)}</textarea></label>
    <div class="row" style="gap:24px"><label class="row" style="gap:12px;font-weight:600"><span class="switch"><input type="checkbox" id="np" ${n.published ? 'checked' : ''}><span></span></span>Auf der Website zeigen</label><label class="row" style="gap:12px;font-weight:600"><span class="switch"><input type="checkbox" id="nn" ${n.pinned ? 'checked' : ''}><span></span></span>Oben anpinnen</label></div>`,
    onOk: async (m) => { await api('/news' + (id ? '/' + id : ''), { method: id ? 'PUT' : 'POST', body: { title: $('#nt', m).value, text: $('#nx', m).value, published: $('#np', m).checked, pinned: $('#nn', m).checked } }); toast('News gespeichert'); await load(); } });
}

// ---- Giveaways
function vGw() {
  const today = iso(new Date());
  return ph('Giveaways', 'Gewinnspiel anlegen – Zuschauer tragen sich auf der Website mit ihrem Twitch-Namen ein, ihr zieht per Zufall.', `<button class="btn p" data-act="gw-form">${I.plus}Neues Giveaway</button>`) +
    (S.giveaways.length ? `<div class="cards">${S.giveaways.map((g) => { const es = S.entries.filter((e) => e.giveaway_id === g.id), over = g.ends && g.ends < today;
      return `<div class="card cc" style="--c:${g.active ? '#ffb020' : '#5e5080'}"><div class="acts"><button class="btn sm icon ghost" data-act="gw-form" data-id="${g.id}" title="Bearbeiten">${I.edit}</button><button class="btn sm icon ghost" data-act="gw-del" data-id="${g.id}" title="Löschen">${I.trash}</button></div>
        <div class="row" style="gap:8px">${g.active ? '<span class="pill" style="color:var(--or)"><i></i>Läuft · auf der Website</span>' : '<span class="pill">Beendet</span>'}${over && g.active ? '<span class="pill" style="color:var(--rd)">Enddatum vorbei</span>' : ''}</div>
        <h3>${esc(g.title)}</h3><div class="meta">${g.prize ? `<span>🎁 ${esc(g.prize)}</span>` : ''}${g.ends ? `<span>⏰ bis ${fmtD(g.ends, { day: '2-digit', month: '2-digit', year: 'numeric' })}</span>` : ''}<span>👥 ${es.length} Teilnehmer</span></div>
        ${g.winner ? `<div style="padding:14px;border-radius:12px;background:#ffb02014;border:1px solid #ffb02055;text-align:center"><div class="muted" style="font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase">Gewinner</div><b style="font:800 24px var(--disp);color:var(--or)">🏆 ${esc(g.winner)}</b></div>` : ''}
        <div class="row"><button class="btn sm ${g.winner ? '' : 'p'}" data-act="gw-draw" data-id="${g.id}" ${es.length ? '' : 'disabled'}>${g.winner ? 'Neu ziehen' : '🎲 Gewinner ziehen'}</button><button class="btn sm" data-act="gw-toggle" data-id="${g.id}">${g.active ? 'Beenden' : 'Wieder starten'}</button><button class="btn sm ghost" data-act="gw-add" data-id="${g.id}">${I.plus}Teilnehmer</button></div>
        ${es.length ? `<details><summary class="muted" style="cursor:pointer;font-size:13px">Teilnehmer anzeigen</summary><div class="row" style="gap:6px;margin-top:10px">${es.map((e) => `<span class="pill">${esc(e.name)}<button class="btn sm icon ghost" style="width:18px;height:18px" data-act="entry-del" data-id="${e.id}" title="Entfernen">${I.x}</button></span>`).join('')}</div></details>` : ''}</div>`; }).join('')}</div>`
      : emptyBox(I.gw, 'Noch kein Giveaway', 'Leg eins an – es erscheint dann automatisch auf der Website.', `<button class="btn p" data-act="gw-form">${I.plus}Giveaway anlegen</button>`));
}
function gwForm(id) {
  const g = id ? S.giveaways.find((x) => x.id === id) : { title: '', prize: '', text: '', ends: '', active: 1 };
  modal({ title: id ? 'Giveaway bearbeiten' : 'Neues Giveaway', body: `<label class="f">Titel<input id="gt" required maxlength="100" value="${esc(g.title)}" placeholder="z. B. Weihnachts-Giveaway"></label><label class="f">Preis<input id="gp" maxlength="120" value="${esc(g.prize || '')}" placeholder="z. B. 2x R6 Credits-Pack"></label>
    <label class="f">Text auf der Website <small>optional</small><textarea id="gx" maxlength="600" style="min-height:80px">${esc(g.text || '')}</textarea></label><div class="g2"><label class="f">Endet am<input id="ge" type="date" value="${esc(g.ends || '')}"></label><label class="row" style="gap:12px;font-weight:600;align-self:end;height:40px"><span class="switch"><input type="checkbox" id="ga" ${g.active ? 'checked' : ''}><span></span></span>Läuft (Website)</label></div>`,
    onOk: async (m) => { await api('/giveaways' + (id ? '/' + id : ''), { method: id ? 'PUT' : 'POST', body: { title: $('#gt', m).value, prize: $('#gp', m).value, text: $('#gx', m).value, ends: $('#ge', m).value, active: $('#ga', m).checked } }); toast('Giveaway gespeichert'); await load(); } });
}

// ---- Anfragen
function vReq() {
  const f = V.req || 'neu', L = S.requests.filter((r) => f === 'alle' || r.status === f);
  const cnt = (k) => S.requests.filter((r) => r.status === k).length;
  return ph('Anfragen', 'Nachrichten aus dem Kontaktformular der Website – Kooperationen, Sponsoring und mehr.') +
    `<div class="seg" style="margin-bottom:16px">${[['neu', 'Neu'], ['offen', 'In Bearbeitung'], ['erledigt', 'Erledigt'], ['alle', 'Alle']].map(([k, l]) => `<button class="${f === k ? 'on' : ''}" data-act="req-filter" data-v="${k}">${l}${k !== 'alle' ? ` <span class="muted">${cnt(k)}</span>` : ''}</button>`).join('')}</div>` +
    (L.length ? `<div style="display:grid;gap:12px">${L.map((r) => `<div class="card bd" style="display:grid;gap:10px"><div class="row" style="justify-content:space-between"><div class="row" style="gap:10px"><span class="ava lg" style="--c:${REQ[r.status].c}">${esc(initials(r.name))}</span><div><b>${esc(r.name)}</b><div class="muted" style="font-size:13px">${esc(r.email)} · ${ago(r.created_at)}</div></div></div><div class="row" style="gap:6px">${r.kind ? `<span class="pill">${esc(r.kind)}</span>` : ''}<span class="pill" style="color:${REQ[r.status].c}"><i></i>${REQ[r.status].l}</span></div></div>
      <p style="margin:0;white-space:pre-wrap;color:var(--fg2)">${esc(r.message)}</p>
      <div class="row" style="gap:6px"><button class="btn sm" data-act="req-copy" data-v="${esc(r.email)}">${I.copy}E-Mail kopieren</button>${r.status !== 'offen' ? `<button class="btn sm" data-act="req-st" data-id="${r.id}" data-v="offen">In Bearbeitung</button>` : ''}${r.status !== 'erledigt' ? `<button class="btn sm" data-act="req-st" data-id="${r.id}" data-v="erledigt">${I.check}Erledigt</button>` : ''}<button class="btn sm icon ghost" data-act="req-del" data-id="${r.id}" title="Löschen" style="margin-left:auto">${I.trash}</button></div></div>`).join('')}</div>`
      : emptyBox(I.req, 'Keine Anfragen', f === 'neu' ? 'Alles abgearbeitet.' : 'Hier ist nichts.'));
}

// ---- Dateien
function vFiles() {
  const folders = [...new Set(S.files.map((f) => f.folder).filter(Boolean))].sort(), f = V.folder || '';
  const L = S.files.filter((x) => !f || x.folder === f), total = S.files.reduce((a, x) => a + x.size, 0);
  return ph('Dateien', `Thumbnails, Overlays, Logos, Sounds – ${S.files.length} Dateien · ${fmtSize(total)} (max. 20 MB pro Datei)`) +
    `<label class="card drop" id="dropzone"><input type="file" id="fin" multiple hidden>${I.up}<b>Dateien hierher ziehen oder klicken</b><span class="muted">Bilder, Videos, Audio, PDFs …</span><div class="row" style="gap:8px;margin-top:6px" onclick="event.preventDefault()"><input id="ffold" list="folds" placeholder="Ordner (optional), z. B. Thumbnails" maxlength="40" style="width:280px;height:36px" value="${esc(f)}"><datalist id="folds">${folders.map((x) => `<option value="${esc(x)}">`).join('')}</datalist></div><div class="prog" id="fprog" hidden style="width:min(400px,100%);margin-top:8px"><i style="width:0"></i></div></label>
    ${folders.length ? `<div class="seg" style="margin:16px 0">${[['', 'Alle'], ...folders.map((x) => [x, x])].map(([k, l]) => `<button class="${f === k ? 'on' : ''}" data-act="folder" data-v="${esc(k)}">${I.files}${esc(l)}</button>`).join('')}</div>` : '<div style="height:16px"></div>'}
    ${L.length ? `<div class="fgrid">${L.map((x) => { const img = /^image\/(png|jpe?g|gif|webp|avif)$/.test(x.type);
      return `<div class="card fc"><a class="fp" href="/api/files/${x.id}" target="_blank" rel="noopener">${img ? `<img src="/api/files/${x.id}" alt="" loading="lazy">` : `<span>${/video/.test(x.type) ? I.play : /audio/.test(x.type) ? I.live : I.files}<em>${esc((x.name.split('.').pop() || '').toUpperCase().slice(0, 5))}</em></span>`}</a>
        <div class="fi"><b title="${esc(x.name)}">${esc(x.name)}</b><small class="muted">${fmtSize(x.size)}${x.folder ? ' · ' + esc(x.folder) : ''} · ${esc(uname(x.created_by))}</small></div><div class="row" style="gap:4px;padding:0 12px 12px"><a class="btn sm" href="/api/files/${x.id}?dl=1">${I.dl}Laden</a><button class="btn sm icon ghost" data-act="file-del" data-id="${x.id}" title="Löschen" style="margin-left:auto">${I.trash}</button></div></div>`; }).join('')}</div>`
      : emptyBox(I.files, 'Noch keine Dateien', 'Lade das erste Thumbnail oder Overlay hoch.')}`;
}
function uploadOne(file, folder, onProg) {
  return new Promise((res, rej) => {
    if (file.size > 20 * 1048576) return rej(new Error(`${file.name}: größer als 20 MB`));
    const x = new XMLHttpRequest();
    x.open('PUT', `/api/files?name=${encodeURIComponent(file.name)}&folder=${encodeURIComponent(folder)}`);
    x.setRequestHeader('X-GF', '1'); x.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    x.upload.onprogress = (e) => e.lengthComputable && onProg(e.loaded / e.total);
    x.onload = () => { let d = {}; try { d = JSON.parse(x.responseText); } catch {} x.status < 300 ? res(d) : rej(new Error(d.error || 'Upload fehlgeschlagen')); };
    x.onerror = () => rej(new Error('Keine Verbindung'));
    x.send(file);
  });
}
async function uploadFiles(list) {
  const files = [...list]; if (!files.length) return;
  const folder = $('#ffold')?.value.trim() || '', pr = $('#fprog');
  if (pr) pr.hidden = false;
  let ok = 0;
  for (let i = 0; i < files.length; i++) {
    try { await uploadOne(files[i], folder, (p) => { if (pr) pr.firstElementChild.style.width = ((i + p) / files.length * 100) + '%'; }); ok++; } catch (e) { fail(e); }
  }
  if (ok) toast(`${ok} Datei${ok > 1 ? 'en' : ''} hochgeladen`);
  V.folder = folder; await load();
}
after.files = () => {
  const dz = $('#dropzone'), fin = $('#fin');
  fin.onchange = () => uploadFiles(fin.files);
  dz.ondragover = (e) => { if (dragId != null) return; e.preventDefault(); dz.classList.add('over'); };
  dz.ondragleave = () => dz.classList.remove('over');
  dz.ondrop = (e) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); dz.classList.remove('over'); uploadFiles(e.dataTransfer.files); };
  $('#ffold').onclick = (e) => e.stopPropagation();
};

// ---- Sponsoren & Deals
function vDeals() {
  return ph('Sponsoren & Deals', 'Kooperationen im Blick: wer, was, bis wann.', `<button class="btn p" data-act="deal-form">${I.plus}Neuer Deal</button>`) +
    `<div class="board">${S.meta.DEAL_ST.map((k) => { const L = S.deals.filter((d) => d.status === k);
      return `<div class="col" style="--c:${DEAL[k].c};max-height:none"><div class="ch"><i></i>${DEAL[k].l}<span>${L.length}</span><button class="btn sm icon ghost" data-act="deal-form" data-st="${k}" title="Neu">${I.plus}</button></div><div class="cl">${L.map((d) => { const soon = d.end && d.status === 'aktiv' && d.end <= iso(addDays(new Date(), 7));
        return `<div class="pc" data-act="deal-form" data-id="${d.id}" style="cursor:pointer"><h4>${esc(d.partner)}</h4><div class="tg">${d.kind ? `<span class="pill">${esc(d.kind)}</span>` : ''}${d.value ? `<span class="pill" style="color:var(--gr)">${esc(d.value)}</span>` : ''}</div>${d.start || d.end ? `<div class="ft"><span class="${soon ? 'late' : ''}">📅 ${fmtD(d.start) || '…'} – ${fmtD(d.end) || '…'}${soon ? ' · endet bald' : ''}</span></div>` : ''}</div>`; }).join('')}</div></div>`; }).join('')}</div>`;
}
function dealForm(id, st) {
  const d = id ? S.deals.find((x) => x.id === id) : { partner: '', kind: '', value: '', status: st || 'anfrage', start: '', end: '', contact: '', note: '' };
  modal({ title: id ? d.partner : 'Neuer Deal', wide: true, ok: id ? 'Speichern' : 'Anlegen',
    body: `<div class="g2"><label class="f">Partner / Firma<input id="dp" required maxlength="80" value="${esc(d.partner)}"></label><label class="f">Status<select id="ds">${S.meta.DEAL_ST.map((k) => `<option value="${k}"${k === d.status ? ' selected' : ''}>${DEAL[k].l}</option>`).join('')}</select></label></div>
      <div class="g2"><label class="f">Art<input id="dk" maxlength="60" value="${esc(d.kind || '')}" placeholder="z. B. Werbung im Stream, Affiliate-Code"></label><label class="f">Wert<input id="dv" maxlength="60" value="${esc(d.value || '')}" placeholder="z. B. 200 €, 10 % Provision"></label></div>
      <div class="g3"><label class="f">Start<input id="da" type="date" value="${esc(d.start || '')}"></label><label class="f">Ende<input id="de" type="date" value="${esc(d.end || '')}"></label><label class="f">Kontakt<input id="dc" maxlength="160" value="${esc(d.contact || '')}" placeholder="Name / E-Mail"></label></div>
      <label class="f">Notizen<textarea id="dn" maxlength="1500" placeholder="Was ist vereinbart? Pflichten, Termine, Code …">${esc(d.note || '')}</textarea></label>${id ? `<button type="button" class="btn danger sm" id="ddel" style="justify-self:start">${I.trash}Deal löschen</button>` : ''}`,
    onOk: async (m) => { const body = { partner: $('#dp', m).value, status: $('#ds', m).value, kind: $('#dk', m).value, value: $('#dv', m).value, start: $('#da', m).value, end: $('#de', m).value, contact: $('#dc', m).value, note: $('#dn', m).value };
      await api('/deals' + (id ? '/' + id : ''), { method: id ? 'PUT' : 'POST', body }); toast('Deal gespeichert'); await load(); } });
  if (id) $('#ddel').onclick = async () => { closeLayer(); if (!(await confirmDlg('Deal löschen?', d.partner))) return; try { await api('/deals/' + id, { method: 'DELETE' }); await load(); } catch (e) { fail(e); } };
}

// ---- Wochenbericht
let REP = null;
function vReport() {
  const head = ph('Wochenbericht', 'Die letzten 7 Tage auf einen Blick. Jeden Montag um 8 Uhr landet er automatisch in Discord (wenn verbunden).', `<button class="btn" data-act="rep-copy">${I.copy}Als Text kopieren</button>${isAdmin() && S.integrations?.discord ? `<button class="btn p" data-act="rep-send">${I.send}In Discord posten</button>` : ''}`);
  if (!REP) return head + '<div class="card bd row"><span class="spin"></span><span class="muted">Bericht wird erstellt …</span></div>';
  const r = REP.report;
  return head + `<div class="kpis">${tile('Veröffentlicht', r.published.length, 'Beiträge in 7 Tagen', '#3be8a0', I.send)}${tile('Geplant', r.planned.length, 'für die nächsten 7 Tage', '#3fe3ff', I.cal)}${tile('Streams', r.streams.count, `${r.streams.hours} Std. · Peak ${r.streams.peak}`, '#b48aff', I.live)}${tile('Neue Follower', '+' + r.streams.new_followers, 'laut Stream-Log', '#ff5fd2', I.team)}</div>
    <div class="dgrid"><div class="dcol">
      <div class="card"><div class="hd"><h3>Veröffentlicht</h3><small>${fmtD(r.from)} – ${fmtD(r.to)}</small></div>${r.published.length ? r.published.map((p) => `<div class="task" data-post="${p.id}">${platPill(p.platform)}<b>${esc(p.title)}</b></div>`).join('') : '<div class="bd muted">Diese Woche nichts veröffentlicht.</div>'}</div>
      <div class="card"><div class="hd"><h3>Kommt als Nächstes</h3><small>nächste 7 Tage</small></div>${r.planned.length ? r.planned.map((p) => `<div class="task" data-post="${p.id}">${stPill(p.status)}<b>${esc(p.title)}</b>${platPill(p.platform)}<small class="muted">${fmtD(p.date, { weekday: 'short', day: '2-digit', month: '2-digit' })}${p.time ? ' · ' + esc(p.time) : ''}</small></div>`).join('') : '<div class="bd muted">Noch nichts geplant.</div>'}</div>
    </div><div class="dcol">
      <div class="card"><div class="hd"><h3>Follower-Entwicklung</h3><small>aus den Kennzahlen</small></div>${r.growth.length ? r.growth.map((g) => `<div class="task" style="cursor:default">${platPill(g.platform)}<b>${fmtN(g.followers)}</b><span class="${g.delta >= 0 ? 'up' : 'dn'}" style="font-weight:700">${g.delta >= 0 ? '+' : ''}${fmtN(g.delta)}</span></div>`).join('') : '<div class="bd muted">Noch keine Kennzahlen eingetragen.</div>'}</div>
      <div class="card"><div class="hd"><h3>Sonst noch</h3></div><div class="bd" style="display:grid;gap:8px"><div>✂️ Clips: <b>${r.clips.offen}</b> offen · <b>${r.clips.schnitt}</b> im Schnitt · <b>${r.clips.fertig}</b> fertig</div><div>💡 <b>${r.ideas}</b> neue Ideen · 📨 <b>${r.requests}</b> neue Anfragen</div>${r.deals_ending.length ? `<div style="color:var(--or)">⚠️ Deals enden bald: ${r.deals_ending.map((d) => `<b>${esc(d.partner)}</b> (${fmtD(d.end)})`).join(', ')}</div>` : ''}</div></div>
    </div></div>`;
}
after.report = async () => { if (REP && Date.now() - REP.at < 30000) return; try { const d = await api('/report'); REP = { ...d, at: Date.now() }; if (view === 'report') render(); } catch (e) { fail(e); } };

// ---- Integrationen
const EVENTS = [['Freigabe', 'Beitrag wartet auf Freigabe'], ['Veröffentlicht', 'Beitrag veröffentlicht'], ['Kommentar', 'Neuer Kommentar an einem Beitrag'], ['Neuer Clip', 'Neuer Clip in der Queue'], ['Clip fertig', 'Clip fertig geschnitten'], ['News veröffentlicht', 'News online gestellt'], ['Neue Anfrage', 'Neue Anfrage über die Website'], ['Giveaway', 'Giveaway-Gewinner gezogen'], ['Wochenbericht', 'Wochenbericht (montags)'], ['Live', 'Stream startet / endet (mit Zusammenfassung)'], ['Twitch-Event', 'Raids, Subs, Bits (Live-Events)']];
function vInteg() {
  const it = S.integrations || {}, ev = it.discord_events || {}, own = isOwner(), dis = own ? '' : 'disabled';
  return ph('Integrationen', own ? 'Discord und Twitch verbinden.' : 'Nur Owner können Integrationen ändern.') +
    `<div class="dgrid"><div class="dcol">
      <div class="card"><div class="hd"><h3>Discord-Benachrichtigungen</h3>${it.discord ? '<span class="pill" style="color:var(--gr)"><i></i>Verbunden</span>' : '<span class="pill"><i></i>Nicht verbunden</span>'}</div><div class="bd" style="display:grid;gap:14px">
        <label class="f">Webhook-URL <small>${it.discord ? 'gespeichert: ' + esc(it.discord_hint) + ' – leer lassen = behalten' : 'Discord → Kanal-Einstellungen → Integrationen → Webhooks → Neuer Webhook → URL kopieren'}</small><input id="iw" type="url" ${dis} placeholder="https://discord.com/api/webhooks/…"></label>
        <div style="display:grid;gap:8px">${EVENTS.map(([k, l]) => `<label class="row" style="gap:12px"><span class="switch"><input type="checkbox" class="iev" data-k="${esc(k)}" ${ev[k] === false ? '' : 'checked'} ${dis}><span></span></span>${l}</label>`).join('')}</div>
        ${own ? `<div class="row"><button class="btn p" data-act="integ-discord">${I.check}Speichern</button><button class="btn" data-act="integ-test" ${it.discord ? '' : 'disabled'}>${I.send}Test senden</button>${it.discord ? `<button class="btn ghost" data-act="integ-dclear">Trennen</button>` : ''}</div>` : ''}</div></div>
    </div><div class="dcol">
      <div class="card"><div class="hd"><h3>Twitch</h3>${it.twitch ? '<span class="pill" style="color:var(--gr)"><i></i>Verbunden</span>' : '<span class="pill"><i></i>Nicht verbunden</span>'}</div><div class="bd" style="display:grid;gap:14px">
        <label class="f">Kanal<input id="tl" value="${esc(it.twitch_login || 'g_fragger')}" ${dis} maxlength="40"></label>
        <div class="g2"><label class="f">Client-ID<input id="tc" value="${esc(it.twitch_client_id || '')}" ${dis} autocomplete="off"></label><label class="f">Client-Secret <small>${it.twitch ? 'gespeichert – leer = behalten' : ''}</small><input id="ts" type="password" ${dis} autocomplete="new-password"></label></div>
        ${own ? `<div class="row"><button class="btn p" data-act="integ-twitch">${I.check}Speichern & prüfen</button>${it.twitch ? `<button class="btn ghost" data-act="integ-tclear">Trennen</button>` : ''}</div>` : ''}
        <div id="twstat">${it.twitch ? twCard(TW) : ''}</div>
        ${it.twitch ? `<div class="bcbox"><div class="row" style="justify-content:space-between"><div class="row" style="gap:10px">${I.shield}<div><b>Broadcaster-Freigabe</b><div class="muted" style="font-size:13px">${it.bc_connected ? `Verbunden als <b>${esc(it.bc_login)}</b> · Live-Events ${it.eventsub ? 'aktiv' : 'aus'}` : 'Für Titel/Kategorie, Clips, Marker, Raids, Werbung und Live-Events (Follows, Subs, Bits, Raids).'}</div></div></div>${it.bc_connected ? '<span class="pill" style="color:var(--gr)"><i></i>Verbunden</span>' : ''}</div>
          ${own ? (it.bc_connected ? `<div class="row"><button class="btn sm" data-act="bc-es">Live-Events neu einrichten</button><button class="btn sm ghost" data-act="bc-off">Trennen</button></div>` : `<ol style="margin:0;padding-left:20px;color:var(--fg2);display:grid;gap:8px;font-size:13.5px"><li>In der <a href="https://dev.twitch.tv/console/apps" target="_blank" rel="noopener">Twitch-Konsole</a> bei deiner App unter <b>OAuth Redirect URLs</b> diese Adresse hinzufügen und speichern:<div class="row" style="margin-top:6px;flex-wrap:nowrap"><input readonly value="${esc(location.origin)}/api/twitch/callback" style="font:13px var(--mono)"><button class="btn sm" data-act="bc-copy">${I.copy}</button></div></li><li>Auf <b>Mit Twitch verbinden</b> klicken und dich mit dem Twitch-Konto <b>${esc(it.twitch_login)}</b> anmelden (G_Fragger muss sein Login eingeben oder dabei sein).</li></ol><a class="btn p" href="/api/twitch/connect" style="justify-self:start">${I.live}Mit Twitch verbinden</a>`) : ''}</div>
        <label class="row" style="gap:12px;font-weight:600;flex-wrap:nowrap"><span class="switch"><input type="checkbox" id="alog" ${it.auto_log ? 'checked' : ''} ${dis}><span></span></span>Streams automatisch erfassen (Stream-Log + tägliche Follower-Zahl)</label>${own ? `<div class="row"><button class="btn sm ghost" data-act="bc-track">Jetzt prüfen</button></div>` : ''}` : ''}
        <details><summary class="muted" style="cursor:pointer">So bekommst du Client-ID und Secret</summary><ol style="margin:10px 0 0;padding-left:20px;color:var(--fg2);display:grid;gap:6px"><li><a href="https://dev.twitch.tv/console/apps" target="_blank" rel="noopener">dev.twitch.tv/console/apps</a> öffnen und mit dem Twitch-Konto anmelden (2FA bei Twitch muss an sein).</li><li><b>Register Your Application</b> → Name z. B. „G_Fragger Website“, OAuth Redirect URL: <code>http://localhost</code>, Kategorie: <b>Website Integration</b>, Client-Typ: <b>Confidential</b>.</li><li>Auf <b>Manage</b> → <b>Client-ID</b> kopieren → <b>New Secret</b> klicken und das Secret kopieren.</li><li>Beides hier eintragen und speichern.</li></ol></details>
      </div></div>
      <div class="card"><div class="hd"><h3>Wochenbericht</h3></div><div class="bd muted">Läuft automatisch jeden Montag um 8 Uhr (Winterzeit) und wird in Discord gepostet, wenn der Webhook verbunden und „Wochenbericht“ aktiv ist.</div></div>
    </div></div>`;
}
after.integ = async () => {
  const al = $('#alog'); if (al && isOwner()) al.onchange = async () => { try { await api('/integrations', { method: 'PUT', body: { auto_log: al.checked } }); toast(al.checked ? 'Auto-Log an' : 'Auto-Log aus'); await load(); } catch (e) { fail(e); } }; if (S.integrations?.twitch && !TW) { await getTW(); if (view === 'integ' && $('#twstat')) $('#twstat').innerHTML = twCard(TW); } };

// ---- Kommentare im Beitrag-Editor
function commentsHtml(pid) {
  const L = S.comments.filter((c) => c.post_id === pid);
  return `${L.length ? L.map((c) => `<div class="cm">${ava(c.created_by)}<div style="min-width:0;flex:1"><div><b>${esc(uname(c.created_by))}</b> <span class="muted" style="font-size:12px">${ago(c.created_at)}</span></div><p>${esc(c.text)}</p></div>${c.created_by === me().id || isAdmin() ? `<button type="button" class="btn sm icon ghost" data-cdel="${c.id}" title="Löschen">${I.trash}</button>` : ''}</div>`).join('') : '<div class="muted" style="font-size:13px">Noch keine Kommentare.</div>'}`;
}
function wireComments(d, pid) {
  const box = $('#pcm', d); if (!box) return;
  const redraw = () => { box.innerHTML = commentsHtml(pid); };
  $('#pcadd', d).onclick = async () => { const t = $('#pctxt', d).value.trim(); if (!t) return; $('#pcadd', d).disabled = true; try { await api('/comments', { method: 'POST', body: { post_id: pid, text: t } }); $('#pctxt', d).value = ''; await load(true); redraw(); } catch (e) { fail(e); } $('#pcadd', d).disabled = false; };
  $('#pctxt', d).onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey) { e.preventDefault(); e.stopPropagation(); $('#pcadd', d).click(); } };
  box.onclick = async (e) => { const b = e.target.closest('[data-cdel]'); if (!b) return; try { await api('/comments/' + b.dataset.cdel, { method: 'DELETE' }); await load(true); redraw(); } catch (er) { fail(er); } };
}

// ---- 2-Faktor
function loadQR() { return window.QRCode ? Promise.resolve() : new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
async function twofaSetup() {
  let d; try { d = await api('/me/2fa/setup', { method: 'POST' }); } catch (e) { return fail(e); }
  const m = modal({ title: '2-Faktor-Login einrichten', text: 'Scanne den QR-Code mit einer Authenticator-App (z. B. Google Authenticator, Microsoft Authenticator, Authy) und gib den 6-stelligen Code ein.', ok: 'Aktivieren',
    body: `<div style="display:grid;justify-items:center;gap:12px"><div id="qr" style="background:#fff;padding:12px;border-radius:12px;width:224px;height:224px;display:grid;place-items:center"></div><div class="muted" style="font-size:12.5px;text-align:center">Kein Scan möglich? Schlüssel manuell eingeben:<br><code style="font:600 13px var(--mono);color:var(--fg);word-break:break-all">${esc(d.secret.replace(/(.{4})/g, '$1 ').trim())}</code></div></div><label class="f">Code aus der App<input id="tfc" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required placeholder="123 456" style="font:700 20px var(--mono);letter-spacing:.2em;text-align:center"></label>`,
    onOk: async (mm) => { await api('/me/2fa/enable', { method: 'POST', body: { code: $('#tfc', mm).value } }); toast('2-Faktor-Login ist aktiv 🔒'); await load(); } });
  try { await loadQR(); new window.QRCode($('#qr', m), { text: d.uri, width: 200, height: 200 }); } catch { $('#qr', m).innerHTML = '<span style="color:#333;font-size:13px;text-align:center">QR-Code konnte nicht geladen werden – nutze den Schlüssel unten.</span>'; }
}
function twofaOff() {
  modal({ title: '2-Faktor-Login ausschalten?', text: 'Zur Sicherheit dein Passwort eingeben.', ok: 'Ausschalten', danger: true, body: `<label class="f">Passwort<input id="tfp" type="password" required autocomplete="current-password"></label>`,
    onOk: async (m) => { await api('/me/2fa/disable', { method: 'POST', body: { password: $('#tfp', m).value } }); toast('2-Faktor-Login ausgeschaltet'); await load(); } });
}

// ---- Aktionen
Object.assign(A, {
  'clip-next': async (b) => { const c = S.clips.find((x) => x.id === +b.dataset.id); try { await api('/clips/' + c.id, { method: 'PUT', body: { status: b.dataset.v } }); if (b.dataset.v === 'fertig') { confetti(); toast('Clip fertig ✂️'); } await load(); } catch (e) { fail(e); } },
  'clip-post': async (b) => { const c = S.clips.find((x) => x.id === +b.dataset.id); try { const link = vodLink(c);
    const r = await api('/posts', { method: 'POST', body: { title: c.title, platform: 'TikTok', format: 'Clip', status: c.status === 'fertig' ? 'freigabe' : 'arbeit', caption: [c.note, link ? 'VOD: ' + link : ''].filter(Boolean).join('\n\n'), assignee_id: me().id, checklist: [true, true, c.status === 'fertig', false, false] } });
    await api('/clips/' + c.id, { method: 'PUT', body: { post_id: r.item.id, status: c.status === 'offen' ? 'schnitt' : c.status } }); toast('Beitrag angelegt'); await load(); openPost(r.item.id); } catch (e) { fail(e); } },
  'clip-del': async (b) => { const c = S.clips.find((x) => x.id === +b.dataset.id); if (!(await confirmDlg('Clip löschen?', c.title))) return; try { await api('/clips/' + c.id, { method: 'DELETE' }); await load(); } catch (e) { fail(e); } },
  'stream-form': (b) => streamForm(b.dataset.id ? +b.dataset.id : null),
  'stream-del': async (b) => { if (!(await confirmDlg('Eintrag löschen?', 'Der Stream wird aus dem Log entfernt.'))) return; try { await api('/streams/' + b.dataset.id, { method: 'DELETE' }); await load(); } catch (e) { fail(e); } },
  'vod-import': (b) => { const g = TW?.game && TW.live ? TW.game : ''; streamForm(null, { date: b.dataset.date, title: b.dataset.title, duration_min: +b.dataset.min || '', game: S.meta.GAMES.find((x) => x === g) || '', highlights: '' }); },
  'tw-refresh': async () => { await getTW(true); render(); },
  'rank-form': (b) => rankForm(b.dataset.g),
  'rank-del': async (b) => { if (!(await confirmDlg('Eintrag löschen?', 'Der Rang-Eintrag wird entfernt.'))) return; try { await api('/ranks/' + b.dataset.id, { method: 'DELETE' }); await load(); } catch (e) { fail(e); } },
  'news-form': (b) => newsForm(b.dataset.id ? +b.dataset.id : null),
  'news-pub': async (b) => { const n = S.news.find((x) => x.id === +b.dataset.id); try { await api('/news/' + n.id, { method: 'PUT', body: { published: !n.published } }); toast(n.published ? 'News offline' : 'News ist online 🎉'); await load(); } catch (e) { fail(e); } },
  'news-pin': async (b) => { const n = S.news.find((x) => x.id === +b.dataset.id); try { await api('/news/' + n.id, { method: 'PUT', body: { pinned: !n.pinned } }); await load(); } catch (e) { fail(e); } },
  'news-del': async (b) => { const n = S.news.find((x) => x.id === +b.dataset.id); if (!(await confirmDlg('News löschen?', n.title))) return; try { await api('/news/' + n.id, { method: 'DELETE' }); await load(); } catch (e) { fail(e); } },
  'gw-form': (b) => gwForm(b.dataset.id ? +b.dataset.id : null),
  'gw-del': async (b) => { const g = S.giveaways.find((x) => x.id === +b.dataset.id); if (!(await confirmDlg('Giveaway löschen?', `„${g.title}“ und alle Teilnehmer werden gelöscht.`))) return; try { await api('/giveaways/' + g.id, { method: 'DELETE' }); await load(); } catch (e) { fail(e); } },
  'gw-toggle': async (b) => { const g = S.giveaways.find((x) => x.id === +b.dataset.id); try { await api('/giveaways/' + g.id, { method: 'PUT', body: { active: !g.active } }); await load(); } catch (e) { fail(e); } },
  'gw-draw': async (b) => { const g = S.giveaways.find((x) => x.id === +b.dataset.id); if (g.winner && !(await confirmDlg('Neu ziehen?', `Aktueller Gewinner: ${g.winner}. Wirklich neu ziehen?`, 'Neu ziehen'))) return;
    try { const r = await api(`/giveaways/${g.id}/draw`, { method: 'POST' }); confetti(); modal({ title: '🏆 Gewinner gezogen!', body: `<div style="text-align:center;padding:10px 0"><div class="muted">aus ${r.total} Teilnehmern</div><b style="font:900 36px var(--disp);color:var(--or)">${esc(r.winner)}</b></div>`, ok: 'Nice!', onOk: () => {} }); await load(true); } catch (e) { fail(e); } },
  'gw-add': (b) => { modal({ title: 'Teilnehmer hinzufügen', body: `<label class="f">Twitch-Name<input id="en" required maxlength="40"></label>`, ok: 'Hinzufügen', onOk: async (m) => { await api('/entries', { method: 'POST', body: { giveaway_id: +b.dataset.id, name: $('#en', m).value } }); await load(); } }); },
  'entry-del': async (b) => { try { await api('/entries/' + b.dataset.id, { method: 'DELETE' }); await load(); } catch (e) { fail(e); } },
  'req-filter': (b) => { V.req = b.dataset.v; render(); },
  'req-st': async (b) => { try { await api('/requests/' + b.dataset.id, { method: 'PUT', body: { status: b.dataset.v } }); await load(); } catch (e) { fail(e); } },
  'req-del': async (b) => { if (!(await confirmDlg('Anfrage löschen?', 'Die Nachricht wird endgültig gelöscht.'))) return; try { await api('/requests/' + b.dataset.id, { method: 'DELETE' }); await load(); } catch (e) { fail(e); } },
  'req-copy': (b) => navigator.clipboard.writeText(b.dataset.v).then(() => toast('E-Mail kopiert'), () => toast(b.dataset.v)),
  folder: (b) => { V.folder = b.dataset.v; render(); },
  'file-del': async (b) => { const f = S.files.find((x) => x.id === +b.dataset.id); if (!(await confirmDlg('Datei löschen?', f.name))) return; try { await api('/files/' + f.id, { method: 'DELETE' }); await load(); } catch (e) { fail(e); } },
  'deal-form': (b) => dealForm(b.dataset.id ? +b.dataset.id : null, b.dataset.st),
  'rep-copy': () => { if (!REP) return; navigator.clipboard.writeText(REP.text.replace(/\*\*/g, '')).then(() => toast('Bericht kopiert'), () => toast('Kopieren nicht möglich', { err: true })); },
  'rep-send': async (b) => { b.disabled = true; try { await api('/report/send', { method: 'POST' }); toast('Bericht in Discord gepostet'); } catch (e) { fail(e); } b.disabled = false; },
  'integ-discord': async (b) => { const body = { discord_events: Object.fromEntries($$('.iev').map((x) => [x.dataset.k, x.checked])) }; const w = $('#iw').value.trim(); if (w) body.discord_webhook = w;
    b.disabled = true; try { await api('/integrations', { method: 'PUT', body }); toast('Discord gespeichert'); await load(); } catch (e) { fail(e); } b.disabled = false; },
  'integ-dclear': async () => { if (!(await confirmDlg('Discord trennen?', 'Es werden keine Benachrichtigungen mehr gesendet.', 'Trennen'))) return; try { await api('/integrations', { method: 'PUT', body: { discord_webhook: '' } }); await load(); } catch (e) { fail(e); } },
  'integ-test': async (b) => { b.disabled = true; try { await api('/integrations/test', { method: 'POST' }); toast('Testnachricht gesendet – schau in Discord'); } catch (e) { fail(e); } b.disabled = false; },
  'integ-twitch': async (b) => { b.disabled = true; try { const r = await api('/integrations', { method: 'PUT', body: { twitch_login: $('#tl').value, twitch_client_id: $('#tc').value, twitch_client_secret: $('#ts').value } }); TW = r.twitch; twAt = Date.now(); toast(TW && !TW.error ? 'Twitch verbunden ✓' : 'Gespeichert – aber: ' + (TW?.error || 'keine Daten'), { err: !!TW?.error }); await load(); } catch (e) { fail(e); } b.disabled = false; },
  'integ-tclear': async () => { if (!(await confirmDlg('Twitch trennen?', 'Client-ID und Secret werden gelöscht.', 'Trennen'))) return; try { await api('/integrations', { method: 'PUT', body: { clear_twitch: true } }); TW = null; await load(); } catch (e) { fail(e); } },
  '2fa-on': () => twofaSetup(), '2fa-off': () => twofaOff(),
  'bc-copy': (b) => { const v = b.previousElementSibling.value; navigator.clipboard.writeText(v).then(() => toast('Adresse kopiert'), () => toast(v)); },
  'bc-es': async (b) => { b.disabled = true; try { const r = await api('/twitch/eventsub-setup', { method: 'POST' }); toast(r.skipped ? 'Live-Events brauchen eine https-Adresse' : `Live-Events: ${r.ok} von ${r.ok + r.fail} eingerichtet`, { err: !!r.fail }); await load(); } catch (e) { fail(e); } b.disabled = false; },
  'bc-off': async () => { if (!(await confirmDlg('Twitch-Freigabe trennen?', 'Aktionen und Live-Events funktionieren danach nicht mehr.', 'Trennen'))) return; try { await api('/twitch/disconnect', { method: 'POST' }); MGR = null; await load(); } catch (e) { fail(e); } },
  'bc-track': async (b) => { b.disabled = true; try { await api('/twitch/track', { method: 'POST' }); toast('Geprüft – Stream-Log ist aktuell'); await load(); } catch (e) { fail(e); } b.disabled = false; }
});

addEventListener('hashchange', () => { const h = location.hash.slice(1); if (S && TITLES[h] && h !== view) go(h); });

// ---- Zuschauer & Coins
let VW = null, vwAt = 0, VWQ = '';
async function loadVW(force) { if (!force && VW && Date.now() - vwAt < 30000) return; try { VW = await api('/viewers' + (VWQ ? '?q=' + encodeURIComponent(VWQ) : '')); } catch (e) { VW = { error: e.message }; } vwAt = Date.now(); if (view === 'viewers') { const f = document.activeElement?.id, pos = document.activeElement?.selectionStart; $('#content').innerHTML = vViewers(); wireVW(); if (f === 'vwq') { const x = $('#vwq'); x.focus(); try { x.setSelectionRange(pos, pos); } catch {} } } }
const lvlName = (m) => m >= 4800 ? ['Legende', '#ffc94d'] : m >= 1800 ? ['Veteran', '#b77bff'] : m >= 600 ? ['Stammgast', '#3be8a0'] : m >= 120 ? ['Zuschauer', '#3fe3ff'] : ['Neuling', '#a898cb'];
const hm = (m) => m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m || 0} min`;
function vViewers() {
  const ad = isAdmin();
  if (!VW) return ph('Zuschauer & Coins', 'Rangliste und Profile für die Website.') + '<div class="card bd"><span class="spin"></span> Lade …</div>';
  if (VW.error) return ph('Zuschauer & Coins', '') + `<div class="card bd">${esc(VW.error)}</div>`;
  const c = VW.cfg, st = VW.stats, L = VW.viewers;
  const warn = !VW.connected ? `<div class="cta-bc" style="margin-bottom:16px">${I.shield}<div><b>Twitch-Freigabe fehlt</b><span>Coins werden gesammelt, sobald G_Fragger unter Integrationen „Mit Twitch verbinden“ geklickt hat.</span></div></div>`
    : !VW.scope_ok ? `<div class="cta-bc" style="margin-bottom:16px">${I.shield}<div><b>Ein Twitch-Recht fehlt noch</b><span>Zum Zählen der Zuschauer muss G_Fragger einmal neu verbinden.</span></div>${isOwner() ? '<a class="btn sm p" href="/api/twitch/connect">Neu verbinden</a>' : ''}</div>` : '';
  return ph('Zuschauer & Coins', `Wer im Stream ist, sammelt automatisch ${esc(c.coin_name)} – sichtbar in Rangliste und Profil auf der Website.`, `<a class="btn" href="/#community" target="_blank" rel="noopener">${I.ext}Auf der Website ansehen</a>`) + warn +
  `<div class="kp4" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px;margin-bottom:18px">
    <div class="card" style="padding:16px 18px"><small class="muted">Zuschauer erfasst</small><div style="font:800 28px var(--disp)">${fmtN(st.n)}</div></div>
    <div class="card" style="padding:16px 18px"><small class="muted">${esc(c.coin_name)} gesamt</small><div style="font:800 28px var(--disp)">${fmtN(st.c)}</div></div>
    <div class="card" style="padding:16px 18px"><small class="muted">Zuschauzeit gesamt</small><div style="font:800 28px var(--disp)">${fmtN(Math.round(st.mi / 60))} h</div></div>
    <div class="card" style="padding:16px 18px"><small class="muted">Auf der Website</small><label class="row" style="gap:10px;margin-top:8px;font-weight:600;flex-wrap:nowrap"><span class="switch"><input type="checkbox" id="vwshow" ${c.show ? 'checked' : ''} ${ad ? '' : 'disabled'}><span></span></span>${c.show ? 'sichtbar' : 'ausgeblendet'}</label></div></div>
  <div class="g2" style="grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);align-items:start">
    <div class="card"><div class="hd"><h3>Rangliste</h3><input id="vwq" placeholder="Zuschauer suchen …" value="${esc(VWQ)}" style="width:220px;height:36px"></div>
      <div class="tbl" style="overflow-x:auto"><table class="tb" style="width:100%;border-collapse:collapse;font-size:14px"><thead><tr style="text-align:left;color:var(--muted);font-size:12px"><th style="padding:10px 16px">#</th><th>Name</th><th>${esc(c.coin_name)}</th><th>Zeit</th><th>Streams</th><th>Zuletzt</th><th></th></tr></thead><tbody>
      ${L.length ? L.map((v, k) => { const [ln, lc] = lvlName(v.minutes); return `<tr style="border-top:1px solid var(--line);${v.hidden ? 'opacity:.45' : ''}"><td style="padding:10px 16px;font-family:var(--mono);color:var(--muted)">${VWQ ? '' : k + 1}</td><td><b>${esc(v.name || v.login)}</b> <span class="pill" style="color:${lc};font-size:11px">${ln}</span>${v.hidden ? ' <span class="pill" style="font-size:11px">versteckt</span>' : ''}</td><td style="font-family:var(--mono);font-weight:700">${fmtN(v.coins)}</td><td style="white-space:nowrap">${hm(v.minutes)}</td><td>${fmtN(v.streams)}</td><td class="muted" style="white-space:nowrap">${ago(v.last_seen)}</td><td style="text-align:right;padding-right:12px;white-space:nowrap">${ad ? `<button class="btn sm ghost" data-act="vw-coins" data-l="${esc(v.login)}" data-n="${esc(v.name || v.login)}" title="Coins ändern">±</button><button class="btn sm ghost" data-act="vw-hide" data-l="${esc(v.login)}" data-v="${v.hidden ? 0 : 1}" title="${v.hidden ? 'Wieder anzeigen' : 'Auf der Website verstecken'}">${v.hidden ? '👁' : '🙈'}</button><button class="btn sm ghost icon" data-act="vw-del" data-l="${esc(v.login)}" title="Löschen">${I.trash}</button>` : ''}</td></tr>`; }).join('')
        : `<tr><td colspan="7" style="padding:30px;text-align:center" class="muted">${VWQ ? 'Niemand gefunden.' : 'Noch keine Zuschauer erfasst. Beim nächsten Stream werden alle 5 Minuten alle eingeloggten Zuschauer im Chat gezählt.'}</td></tr>`}
      </tbody></table></div></div>
    <form class="card" id="vwcfg"><div class="hd"><h3>So gibt es Coins</h3></div><div class="bd" style="display:grid;gap:12px">
      <label class="f">Name der Währung<input id="vc-name" maxlength="30" value="${esc(c.coin_name)}" ${ad ? '' : 'disabled'}></label>
      <div class="g2"><label class="f">Pro Minute zuschauen<input id="vc-min" type="number" min="0" max="10" step="0.5" value="${c.per_min}" ${ad ? '' : 'disabled'}></label><label class="f">Für einen Follow<input id="vc-fol" type="number" min="0" value="${c.bonus_follow}" ${ad ? '' : 'disabled'}></label></div>
      <div class="g2"><label class="f">Für einen Raid<input id="vc-raid" type="number" min="0" value="${c.bonus_raid}" ${ad ? '' : 'disabled'}></label><label class="f">Für ein Abo <small>ab Affiliate</small><input id="vc-sub" type="number" min="0" value="${c.bonus_sub}" ${ad ? '' : 'disabled'}></label></div>
      <div class="g2"><label class="f">Pro verschenktem Abo<input id="vc-gift" type="number" min="0" value="${c.bonus_gift}" ${ad ? '' : 'disabled'}></label><label class="f">Pro Bit<input id="vc-bits" type="number" min="0" max="10" step="0.1" value="${c.bits_coins}" ${ad ? '' : 'disabled'}></label></div>
      <label class="f">Nicht zählen <small>z. B. eigene Bots, Komma getrennt</small><input id="vc-bots" value="${esc((c.bots || []).join(', '))}" placeholder="meinbot, testaccount" ${ad ? '' : 'disabled'}></label>
      <small class="muted">Gezählt wird alle 5 Minuten, während der Stream läuft: Wer eingeloggt im Chat ist, bekommt Zeit und Coins. Bekannte Bots (Nightbot, StreamElements …) und G_Fragger selbst zählen nicht.</small>
      ${ad ? `<div class="row" style="justify-content:space-between"><button class="btn p">Speichern</button>${isOwner() ? '<button type="button" class="btn sm danger" data-act="vw-reset">Alle Coins auf 0</button>' : ''}</div>` : ''}
    </div></form>
  </div>`;
}
function wireVW() {
  const q = $('#vwq'); if (q) { let t; q.oninput = () => { clearTimeout(t); t = setTimeout(() => { VWQ = q.value.trim(); loadVW(true); }, 300); }; }
  const sh = $('#vwshow'); if (sh) sh.onchange = async () => { try { await api('/viewers-cfg', { method: 'PUT', body: { show: sh.checked } }); toast(sh.checked ? 'Rangliste auf der Website sichtbar' : 'Rangliste ausgeblendet'); loadVW(true); } catch (e) { sh.checked = !sh.checked; fail(e); } };
  const f = $('#vwcfg'); if (f) f.onsubmit = async (e) => { e.preventDefault(); try { await api('/viewers-cfg', { method: 'PUT', body: { coin_name: $('#vc-name').value, per_min: $('#vc-min').value, bonus_follow: $('#vc-fol').value, bonus_raid: $('#vc-raid').value, bonus_sub: $('#vc-sub').value, bonus_gift: $('#vc-gift').value, bits_coins: $('#vc-bits').value, bots: $('#vc-bots').value.split(',').map((x) => x.trim()).filter(Boolean) } }); toast('Gespeichert ✓'); loadVW(true); } catch (er) { fail(er); } };
}
after.viewers = () => { wireVW(); loadVW(); };
A['vw-coins'] = (b) => modal({ title: `Coins für ${b.dataset.n}`, body: `<label class="f">Coins hinzufügen oder abziehen <small>z. B. 500 oder -200</small><input id="vwd" type="number" required autofocus></label><div class="row" style="gap:6px">${[100, 500, 1000, -100].map((x) => `<button type="button" class="btn sm ghost" onclick="document.getElementById('vwd').value=${x}">${x > 0 ? '+' : ''}${x}</button>`).join('')}</div>`, ok: 'Übernehmen',
  onOk: async (m) => { await api('/viewers/' + encodeURIComponent(b.dataset.l), { method: 'PATCH', body: { coins_delta: +$('#vwd', m).value } }); toast('Coins geändert'); await loadVW(true); } });
A['vw-hide'] = async (b) => { try { await api('/viewers/' + encodeURIComponent(b.dataset.l), { method: 'PATCH', body: { hidden: b.dataset.v === '1' } }); toast(b.dataset.v === '1' ? 'Auf der Website versteckt' : 'Wieder sichtbar'); loadVW(true); } catch (e) { fail(e); } };
A['vw-del'] = async (b) => { if (!(await confirmDlg('Zuschauer löschen?', `${b.dataset.l} und alle Coins werden gelöscht. Beim nächsten Stream wird er neu erfasst.`, 'Löschen'))) return; try { await api('/viewers/' + encodeURIComponent(b.dataset.l), { method: 'DELETE' }); loadVW(true); } catch (e) { fail(e); } };
A['vw-reset'] = async () => { if (!(await confirmDlg('Alle Coins zurücksetzen?', 'Alle Zuschauer fangen wieder bei 0 an. Die Zuschauzeit bleibt erhalten. Das lässt sich nicht rückgängig machen.', 'Zurücksetzen'))) return; try { await api('/viewers-reset', { method: 'POST' }); toast('Alle Coins auf 0'); loadVW(true); } catch (e) { fail(e); } };

// ---- Clip-Galerie
let GL = null, glAt = 0, GLF = 'all';
async function loadGL(force) { if (!force && GL && Date.now() - glAt < 60000) return; try { GL = await api('/gallery' + (force === 'fresh' ? '?fresh=1' : '')); } catch (e) { GL = { error: e.message, clips: [] }; } glAt = Date.now(); if (view === 'gallery') { $('#content').innerHTML = vGallery(); wireGL(); } }
function vGallery() {
  const ad = isAdmin(), act = `<a class="btn" href="/#clips" target="_blank" rel="noopener">${I.ext}Auf der Website ansehen</a><button class="btn" data-act="gl-ref">Neu laden</button>`;
  if (!GL) return ph('Clip-Galerie', 'Die beliebtesten Twitch-Clips erscheinen automatisch auf der Website.', act) + '<div class="card bd"><span class="spin"></span> Lade Clips von Twitch …</div>';
  const L = (GL.clips || []).filter((c) => GLF === 'all' || (GLF === 'shown' ? !c.hidden : c.hidden)), shown = (GL.clips || []).filter((c) => !c.hidden).length;
  return ph('Clip-Galerie', 'Die meistgesehenen Twitch-Clips erscheinen automatisch auf der Website (max. 18). Unpassende Clips einfach ausblenden.', act) +
  `<div class="card bd row" style="justify-content:space-between;margin-bottom:16px"><label class="row" style="gap:12px;font-weight:600;flex-wrap:nowrap"><span class="switch"><input type="checkbox" id="glshow" ${GL.show ? 'checked' : ''} ${ad ? '' : 'disabled'}><span></span></span>Galerie auf der Website zeigen</label><div class="seg">${[['all', 'Alle'], ['shown', `Sichtbar (${Math.min(18, shown)})`], ['hidden', 'Ausgeblendet']].map(([k, l]) => `<button class="${GLF === k ? 'on' : ''}" data-act="gl-f" data-v="${k}">${l}</button>`).join('')}</div></div>
  ${GL.error ? `<div class="cta-bc" style="margin-bottom:16px">${I.shield}<div><b>Clips konnten nicht geladen werden</b><span>${esc(GL.error)}</span></div></div>` : ''}
  ${L.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px">${L.map((c) => `<div class="card" style="overflow:hidden;${c.hidden ? 'opacity:.5' : ''}"><a href="${esc(c.url)}" target="_blank" rel="noopener" style="display:block;position:relative;aspect-ratio:16/9;background:#000 url('${esc(c.thumb)}') center/cover"><span class="pill" style="position:absolute;right:8px;top:8px;background:#000b">${c.duration}s</span><span class="pill" style="position:absolute;left:8px;top:8px;background:#000b">👁 ${fmtN(c.views)}</span></a><div class="bd" style="display:grid;gap:6px"><b style="font-size:14px;line-height:1.3">${esc(c.title)}</b><small class="muted">✂️ ${esc(c.creator)} · ${ago(c.created_at)}${c.game ? ' · ' + esc(c.game) : ''}</small>${ad ? `<button class="btn sm${c.hidden ? '' : ' ghost'}" data-act="gl-hide" data-id="${esc(c.id)}" data-v="${c.hidden ? 0 : 1}">${c.hidden ? '👁 Wieder zeigen' : '🙈 Ausblenden'}</button>` : ''}</div></div>`).join('')}</div>`
    : `<div class="card bd muted" style="text-align:center;padding:40px">${GLF === 'hidden' ? 'Keine ausgeblendeten Clips.' : 'Noch keine Clips. Sobald jemand im Stream einen Clip erstellt, taucht er hier auf.'}</div>`}`;
}
function wireGL() { const s = $('#glshow'); if (s) s.onchange = async () => { try { await api('/gallery', { method: 'PUT', body: { show: s.checked } }); toast(s.checked ? 'Galerie sichtbar' : 'Galerie ausgeblendet'); GL.show = s.checked; } catch (e) { s.checked = !s.checked; fail(e); } }; }
after.gallery = () => { wireGL(); loadGL(); };
A['gl-ref'] = () => { GL = null; $('#content').innerHTML = vGallery(); loadGL('fresh'); };
A['gl-f'] = (b) => { GLF = b.dataset.v; $('#content').innerHTML = vGallery(); wireGL(); };
A['gl-hide'] = async (b) => { try { await api('/gallery', { method: 'PUT', body: { id: b.dataset.id, hide: b.dataset.v === '1' } }); const c = GL.clips.find((x) => x.id === b.dataset.id); if (c) c.hidden = b.dataset.v === '1'; $('#content').innerHTML = vGallery(); wireGL(); toast(b.dataset.v === '1' ? 'Clip ausgeblendet' : 'Clip wieder sichtbar'); } catch (e) { fail(e); } };


// ---- OBS-Steuerung (über die OBS-Brücke bei G_Fragger)
const OB = { ws: null, ok: false, bridge: { online: false }, pend: new Map(), id: 0, try: 0, S: null, loaded: false, tab: (() => { try { return localStorage.getItem('gf-obs-tab') || 'items'; } catch { return 'items'; } })(),
  shotOn: true, pgm: '', pvw: '', meters: {}, drag: null, lastBytes: null, kbps: 0, hk: '', keys: (() => { try { return localStorage.getItem('gf-obs-keys') === '1'; } catch { return false; } })(), prevPing: 0 };
const obsUrl = () => `${location.origin}/admin/obs`;
const MON = [['OBS_MONITORING_TYPE_NONE', 'Monitor aus'], ['OBS_MONITORING_TYPE_MONITOR_ONLY', 'Nur Monitor'], ['OBS_MONITORING_TYPE_MONITOR_AND_OUTPUT', 'Monitor + Ausgabe']];
const HK = { 'OBSBasic.StartStreaming': 'Stream starten', 'OBSBasic.StopStreaming': 'Stream beenden', 'OBSBasic.ForceStopStreaming': 'Stream sofort beenden', 'OBSBasic.StartRecording': 'Aufnahme starten', 'OBSBasic.StopRecording': 'Aufnahme stoppen',
  'OBSBasic.PauseRecording': 'Aufnahme pausieren', 'OBSBasic.UnpauseRecording': 'Aufnahme fortsetzen', 'OBSBasic.SplitFile': 'Aufnahme teilen', 'OBSBasic.StartReplayBuffer': 'Replay-Buffer starten', 'OBSBasic.StopReplayBuffer': 'Replay-Buffer stoppen',
  'OBSBasic.StartVirtualCam': 'Virtuelle Kamera an', 'OBSBasic.StopVirtualCam': 'Virtuelle Kamera aus', 'OBSBasic.EnablePreview': 'Vorschau an', 'OBSBasic.DisablePreview': 'Vorschau aus', 'OBSBasic.EnablePreviewProgram': 'Studio-Modus an',
  'OBSBasic.DisablePreviewProgram': 'Studio-Modus aus', 'OBSBasic.ShowContextBar': 'Kontextleiste an', 'OBSBasic.HideContextBar': 'Kontextleiste aus', 'OBSBasic.Transition': 'Übergang', 'OBSBasic.ResetStats': 'Statistik zurücksetzen',
  'OBSBasic.Screenshot': 'Screenshot (Programm)', 'OBSBasic.SelectedSourceScreenshot': 'Screenshot (Quelle)', 'ReplayBuffer.Save': 'Replay speichern', 'OBSBasic.AddChapterMarker': 'Kapitelmarke' };
const hkLabel = (h) => HK[h] || h.replace(/^OBSBasic\./, '').replace(/([a-z])([A-Z])/g, '$1 $2');

function obsConnect() {
  if (OB.ws && OB.ws.readyState <= 1) return;
  OB.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/obs/ws?role=ctl`);
  OB.ws.onopen = () => { OB.ok = true; OB.try = 0; obsPaint(); };
  OB.ws.onmessage = (ev) => { let m; try { m = JSON.parse(ev.data); } catch { return; }
    if (m.t === 'bridge') { const was = OB.bridge.online && OB.bridge.state?.obs && OB.bridge.state?.allow !== false && OB.bridge.state?.ver >= '4'; OB.bridge = m; const now2 = obsLive(); if (now2 && !was) obsLoad(); if (!now2) OB.loaded = false; obsPaint(); }
    else if (m.t === 'res') { const p = OB.pend.get(m.id); if (!p) return; clearTimeout(p.t); OB.pend.delete(m.id); m.ok ? p.res(m.data || {}) : p.rej(new Error(m.error || 'Fehler')); }
    else if (m.t === 'ev') obsEvent(m.type, m.data);
    else if (m.t === 'frame') { const im = $(m.which === 'pvw' ? '#obpvw' : '#obshot'); if (im) im.src = m.img; if (m.which === 'pgm') OB.pgm = m.img; else OB.pvw = m.img; }
    else if (m.t === 'stats') obsStats(m);
    else if (m.t === 'meters') { OB.meters = m.l || {}; for (const [n, db] of Object.entries(OB.meters)) { const el = document.querySelector(`[data-meter="${CSS.escape(n)}"]`); if (el) el.style.width = Math.max(0, Math.min(100, (db + 60) / 60 * 100)) + '%'; } }
  };
  OB.ws.onclose = () => { OB.ok = false; OB.loaded = false; for (const p of OB.pend.values()) { clearTimeout(p.t); p.rej(new Error('Verbindung getrennt')); } OB.pend.clear(); if (view === 'obs') { obsPaint(); if (!OB.key?.paused) setTimeout(obsConnect, Math.min(15000, 500 * 2 ** OB.try++)); } };
}
function obsClose() { try { OB.ws?.close(); } catch {} OB.ws = null; OB.ok = false; }
function oreq(type, data = {}) {
  return new Promise((res, rej) => { if (!OB.ok) return rej(new Error('Nicht verbunden.')); const id = ++OB.id; const t = setTimeout(() => { OB.pend.delete(id); rej(new Error('Keine Antwort von OBS.')); }, 15000);
    OB.pend.set(id, { res, rej, t }); OB.ws.send(JSON.stringify({ t: 'req', id, type, data })); });
}
const obsLive = () => OB.ok && OB.bridge.online && OB.bridge.state?.obs && OB.bridge.state?.allow !== false && (OB.bridge.state?.ver || '0') >= '4';
async function obsLoad() {
  if (!obsLive()) return;
  try { OB.S = await oreq('_snapshot'); OB.loaded = true; OB.lastBytes = null; obsPaint(); obsPreview(true); if (OB.lay?.on) layLoad(); }
  catch (e) { toast('OBS: ' + e.message, { err: true }); }
}
function obsPreview(force) { if (!obsLive() || !OB.loaded) return; const on = OB.shotOn && document.visibilityState === 'visible'; if (!force && Date.now() - OB.prevPing < 5000) return; OB.prevPing = Date.now(); oreq('_preview', { on, width: innerWidth > 1600 ? 960 : 640 }).catch(() => {}); }
async function obsItemsReload() { const S = OB.S; if (!S) return; try { const [a, b] = await Promise.all([oreq('_items', { sceneName: S.program }), S.studio && S.preview ? oreq('_items', { sceneName: S.preview }) : null]); S.items = a.items; S.itemsPreview = b?.items || null; obsPaint('tab'); } catch {} }
function obsStats(m) {
  const S = OB.S; if (!S) return;
  const b = m.stream?.outputBytes; if (m.stream?.outputActive && b != null) { if (OB.lastBytes) { const dt = (m.at - OB.lastBytes.at) / 1000; if (dt > 0) OB.kbps = Math.max(0, Math.round((b - OB.lastBytes.b) * 8 / 1000 / dt)); } OB.lastBytes = { b, at: m.at }; } else { OB.kbps = 0; OB.lastBytes = null; }
  S.stats = m.stats; S.stream = m.stream; S.rec = m.rec; obsPaint('top');
}
function obsEvent(t, d) {
  const S = OB.S; if (!S) return;
  const inp = (n) => S.inputs.find((x) => x.name === n);
  if (t === 'CurrentProgramSceneChanged') { S.program = d.sceneName; obsPaint('scenes'); obsItemsReload(); if (OB.lay?.on && !S.studio) { OB.lay.sel = null; layLoad(); } const pill = $('#obshot')?.parentElement?.querySelector('.pill'); if (pill) pill.innerHTML = `<i></i>${esc(d.sceneName)}`; }
  else if (t === 'CurrentPreviewSceneChanged') { S.preview = d.sceneName; obsPaint('scenes'); obsItemsReload(); if (OB.lay?.on && S.studio) { OB.lay.sel = null; layLoad(); } }
  else if (t === 'StudioModeStateChanged') { S.studio = d.studioModeEnabled; OB.pvw = ''; (S.studio ? oreq('GetCurrentPreviewScene').then((r) => { S.preview = r.currentPreviewSceneName || S.program; }).catch(() => { S.preview = S.program; }) : Promise.resolve()).then(() => { obsPaint(); obsItemsReload(); obsPreview(true); }); }
  else if (t === 'SceneItemEnableStateChanged') { for (const it of [...(S.items || []), ...(S.itemsPreview || [])]) if (it.id === d.sceneItemId && it.scene === d.sceneName) it.on = d.sceneItemEnabled; obsPaint('tab'); }
  else if (t === 'SceneItemLockStateChanged') { for (const it of [...(S.items || []), ...(S.itemsPreview || [])]) if (it.id === d.sceneItemId && it.scene === d.sceneName) it.locked = d.sceneItemLocked; obsPaint('tab'); }
  else if (t === 'InputMuteStateChanged') { const i = inp(d.inputName); if (i) { i.muted = d.inputMuted; obsPaint('tab'); } }
  else if (t === 'InputVolumeChanged') { const i = inp(d.inputName); if (i && OB.drag !== i.name) { i.db = d.inputVolumeDb; obsPaint('tab'); } }
  else if (t === 'InputAudioMonitorTypeChanged') { const i = inp(d.inputName); if (i) { i.mon = d.monitorType; obsPaint('tab'); } }
  else if (t === 'SourceFilterEnableStateChanged') { const f = S.filters.find((x) => x.source === d.sourceName)?.filters.find((x) => x.name === d.filterName); if (f) { f.on = d.filterEnabled; obsPaint('tab'); } }
  else if (t === 'InputSettingsChanged') { const x = S.texts.find((y) => y.name === d.inputName); if (x && d.inputSettings?.text != null && document.activeElement?.dataset?.otext !== x.name) { x.text = d.inputSettings.text; obsPaint('tab'); } }
  else if (/^MediaInput(PlaybackStarted|PlaybackEnded|ActionTriggered)$/.test(t)) { clearTimeout(OB.mt); OB.mt = setTimeout(async () => { try { const r = await oreq('_media'); S.medias = S.medias.map((x) => ({ name: x.name, ...(r.media[x.name] || {}) })); obsPaint('tab'); } catch {} }, 300); }
  else if (t === 'StreamStateChanged') { S.stream.outputActive = d.outputActive; obsPaint('top'); if (d.outputState === 'OBS_WEBSOCKET_OUTPUT_STARTED') toast('🔴 OBS streamt jetzt'); if (d.outputState === 'OBS_WEBSOCKET_OUTPUT_STOPPED') toast('Stream in OBS beendet'); }
  else if (t === 'RecordStateChanged') { S.rec.outputActive = d.outputActive; S.rec.outputPaused = d.outputState === 'OBS_WEBSOCKET_OUTPUT_PAUSED'; obsPaint('top'); }
  else if (t === 'ReplayBufferStateChanged') { S.replay = d.outputActive; obsPaint('top'); }
  else if (t === 'VirtualcamStateChanged') { S.vcam = d.outputActive; obsPaint('top'); }
  else if (t === 'ReplayBufferSaved') toast('💾 Replay gespeichert');
  else if (t === 'RecordFileChanged') toast('Neue Aufnahmedatei');
  else if (t === 'CurrentSceneTransitionChanged') { S.transition = d.transitionName; obsPaint('scenes'); }
  else if (t === 'CurrentSceneTransitionDurationChanged') { S.trDur = d.transitionDuration; }
  else if (/^(Scene(Created|Removed|NameChanged|ListChanged)|SceneItem(Created|Removed|ListReindexed)|Input(Created|Removed|NameChanged)|SourceFilter(Created|Removed|NameChanged))$/.test(t)) { clearTimeout(OB.reT); OB.reT = setTimeout(obsLoad, 350); }
}
const tc = (ms) => { const s = Math.floor((ms || 0) / 1000); return `${Math.floor(s / 3600)}:${pad(Math.floor(s % 3600 / 60))}:${pad(s % 60)}`; };
function obsSetup(msg) {
  return `<div class="card"><div class="hd"><h3>${msg}</h3></div><div class="bd" style="display:grid;gap:14px">
    <p class="muted" style="margin:0"><b>Am einfachsten:</b> unten einen <b>festen OBS-Link</b> erzeugen und als Browser-Quelle in OBS einfügen – dann läuft alles automatisch mit OBS. Für den festen Link braucht G_Fragger nur Schritt 1. Alternativ geht es über ein Dock (Schritt 2–4), das muss dann aber offen bleiben.</p>
    <ol class="obsteps"><li><b>OBS-WebSocket einschalten:</b> In OBS oben auf <b>Werkzeuge → WebSocket-Servereinstellungen</b>. Haken bei „WebSocket-Server aktivieren“, Port 4455 lassen, „Authentifizierung aktivieren“ an und ein Passwort setzen. Übernehmen.</li>
    <li><b>Dock hinzufügen:</b> In OBS oben auf <b>Docks → Benutzerdefinierte Browser-Docks</b>. Name: <code>G_Fragger Panel</code>, URL: <span class="row" style="gap:6px;display:inline-flex"><code>${esc(obsUrl())}</code><button class="btn sm" data-act="obs-copy">${I.copy}Kopieren</button></span> → Anwenden.</li>
    <li><b>Im Dock anmelden:</b> Mit seinem Panel-Login anmelden, dann unter „OBS-Verbindung“ das WebSocket-Passwort aus Schritt 1 eintragen und „Verbinden“.</li>
    <li>Fertig. Im Dock sieht er, wer verbunden ist, und kann die Fernsteuerung jederzeit ausschalten.</li></ol></div></div>`;
}
function obsTopHtml() {
  const S = OB.S, s = S.stream || {}, r = S.rec || {}, st = S.stats || {}, drop = s.outputTotalFrames ? (s.outputSkippedFrames / s.outputTotalFrames * 100) : 0;
  const box = (v, l, cls = '') => `<div class="mt ${cls}"><b>${v}</b><small>${l}</small></div>`;
  const disk = st.availableDiskSpace != null ? (st.availableDiskSpace > 1024 ? (st.availableDiskSpace / 1024).toFixed(0) + ' GB' : Math.round(st.availableDiskSpace) + ' MB') : '–';
  return `${box(s.outputActive ? tc(s.outputDuration) : 'Offline', s.outputActive ? '● Stream läuft' : 'Stream', s.outputActive ? 'red' : '')}${box(s.outputActive ? fmtN(OB.kbps) + ' kb/s' : '–', 'Bitrate', s.outputActive && OB.kbps < 1500 && OB.lastBytes ? 'red' : '')}${box(s.outputActive ? drop.toFixed(1) + '%' : '–', 'Verlorene Frames', drop > 2 || s.outputCongestion > 0.5 ? 'red' : '')}
    ${box(r.outputActive ? (r.outputPaused ? '⏸ ' : '') + tc(r.outputDuration) : 'Aus', 'Aufnahme', r.outputActive ? 'red' : '')}${box(st.activeFps ? Math.round(st.activeFps) : '–', 'FPS', st.activeFps && st.activeFps < 50 ? 'red' : '')}${box(st.cpuUsage != null ? Math.round(st.cpuUsage) + '%' : '–', 'CPU (OBS)', st.cpuUsage > 80 ? 'red' : '')}
    ${box(st.memoryUsage != null ? Math.round(st.memoryUsage) + ' MB' : '–', 'RAM (OBS)')}${box(st.averageFrameRenderTime != null ? st.averageFrameRenderTime.toFixed(1) + ' ms' : '–', 'Renderzeit')}${box(disk, 'Speicher frei', st.availableDiskSpace != null && st.availableDiskSpace < 10240 ? 'red' : '')}`;
}
function obsActsHtml() {
  const S = OB.S, s = S.stream || {}, r = S.rec || {};
  return `<button class="ob big ${s.outputActive ? 'on' : ''}" data-act="obs-stream">${s.outputActive ? '⏹ Stream beenden' : '🔴 Stream starten'}</button>
    <button class="ob ${r.outputActive ? 'on' : ''}" data-act="obs-rec">${r.outputActive ? '⏹ Aufnahme stoppen' : '⏺ Aufnahme starten'}</button>
    ${r.outputActive ? `<button class="ob" data-act="obs-req" data-t="ToggleRecordPause">${r.outputPaused ? '▶ Fortsetzen' : '⏸ Pausieren'}</button><button class="ob sm" data-act="obs-req" data-t="CreateRecordChapter" data-ok="🔖 Kapitelmarke gesetzt">🔖 Kapitelmarke</button><button class="ob sm" data-act="obs-req" data-t="SplitRecordFile" data-ok="Aufnahme geteilt">✂ Datei teilen</button>` : ''}
    ${S.replay == null ? '' : S.replay ? `<button class="ob hot" data-act="obs-save">💾 Replay speichern</button><button class="ob sm" data-act="obs-req" data-t="StopReplayBuffer">Replay-Buffer aus</button>` : `<button class="ob" data-act="obs-req" data-t="StartReplayBuffer" data-ok="Replay-Buffer läuft">Replay-Buffer starten</button>`}
    <button class="ob ${S.studio ? 'on2' : ''}" data-act="obs-studio">🎬 Studio-Modus ${S.studio ? 'an' : 'aus'}</button>
    ${S.vcam == null ? '' : `<button class="ob ${S.vcam ? 'on2' : ''}" data-act="obs-req" data-t="${S.vcam ? 'StopVirtualCam' : 'StartVirtualCam'}">📷 Virtuelle Kamera ${S.vcam ? 'an' : 'aus'}</button>`}
    <button class="ob" data-act="obs-shot">📸 Screenshot</button>`;
}
function obsScenesHtml() {
  const S = OB.S;
  if (OB.scEdit) return `<div class="osc">${S.scenes.map((n) => `<div class="osce${n === S.program ? ' pgm' : ''}"><span>${esc(n)}</span><span class="row" style="gap:4px;flex-wrap:nowrap"><button class="btn sm ghost icon" data-act="obs-scren" data-n="${esc(n)}" title="Umbenennen">✎</button><button class="btn sm ghost icon" data-act="obs-scdel" data-n="${esc(n)}" title="Löschen">🗑</button></span></div>`).join('')}</div><div class="row" style="margin-top:12px"><button class="btn p sm" data-act="obs-scedit">Fertig</button></div>`;
  return `<div class="osc">${S.scenes.map((n, k) => `<button class="${n === S.program ? 'pgm' : ''}${S.studio && n === S.preview ? ' pvw' : ''}" data-act="obs-scene" data-n="${esc(n)}">${n === S.program ? '<i>LIVE</i>' : S.studio && n === S.preview ? '<i class="g">VORSCHAU</i>' : ''}${OB.keys && k < 9 ? `<kbd>${k + 1}</kbd>` : ''}${esc(n)}</button>`).join('') || '<span class="muted">Keine Szenen.</span>'}</div>
    <div class="row" style="margin-top:12px">${S.studio ? `<button class="btn p" data-act="obs-trans">⚡ Übergang${OB.keys ? ' <kbd>Leertaste</kbd>' : ''}</button>` : ''}${S.transitions.length ? `<select id="obtr" style="width:auto">${S.transitions.map((t) => `<option${t === S.transition ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>` : ''}${S.trDur != null ? `<input id="obtrd" type="number" min="0" max="20000" step="50" value="${S.trDur}" style="width:100px" title="Dauer in ms"><small class="muted">ms</small>` : ''}
      <label class="row" style="gap:8px;margin-left:auto;font-size:13px;font-weight:600;flex-wrap:nowrap" title="1–9 = Szene, Leertaste = Übergang, M = Mikro stumm"><span class="switch"><input type="checkbox" id="obkeys" ${OB.keys ? 'checked' : ''}><span></span></span>Tastenkürzel</label></div>`;
}
const TABS_O = [['items', 'Quellen'], ['audio', 'Audio'], ['filter', 'Filter'], ['media', 'Medien'], ['text', 'Texte'], ['hot', 'Hotkeys']];
function obsTabHtml() {
  const S = OB.S, t = OB.tab;
  if (t === 'items') {
    const block = (list, label) => `${label ? `<div class="osub">${label}</div>` : ''}${(list || []).map((it) => `<div class="row oi${it.on ? '' : ' off'}${it.child ? ' ch' : ''}"><span class="switch"><input type="checkbox" data-oitem="${it.id}" data-sc="${esc(it.scene)}" ${it.on ? 'checked' : ''}><span></span></span><span class="nm" data-act="lay-pick" data-id="${it.id}" data-sc="${esc(it.scene)}" style="cursor:pointer">${it.group ? '📁 ' : ''}${esc(it.name)}</span><small class="muted">${esc(String(it.kind).replace(/_/g, ' ').replace(/ v\d$/, ''))}</small>
      ${it.kind === 'browser_source' ? `<button class="btn sm ghost icon" data-act="obs-refresh" data-n="${esc(it.name)}" title="Browser neu laden">↻</button>` : ''}
      <button class="btn sm ghost icon" data-act="obs-edit" data-id="${it.id}" data-sc="${esc(it.scene)}" title="Bearbeiten">⚙</button>
      <button class="btn sm ghost icon" data-act="obs-lock" data-id="${it.id}" data-sc="${esc(it.scene)}" data-v="${it.locked ? 0 : 1}" title="${it.locked ? 'Entsperren' : 'Sperren'}">${it.locked ? '🔒' : '🔓'}</button>
      ${it.child ? '' : `<button class="btn sm ghost icon" data-act="obs-move" data-id="${it.id}" data-sc="${esc(it.scene)}" data-d="1" title="Nach oben">▲</button><button class="btn sm ghost icon" data-act="obs-move" data-id="${it.id}" data-sc="${esc(it.scene)}" data-d="-1" title="Nach unten">▼</button>`}</div>`).join('') || '<span class="muted">Keine Quellen.</span>'}`;
    const add = `<div class="row" style="justify-content:space-between;margin-bottom:8px"><small class="muted">⚙ = Text, Gerät, Position, Größe & mehr</small><button class="btn sm p" data-act="obs-add">${I.plus}Quelle hinzufügen</button></div>`;
    return add + (S.studio && S.itemsPreview ? block(S.itemsPreview, `Vorschau · ${esc(S.preview)}`) + block(S.items, `Live · ${esc(S.program)}`) : block(S.items, ''));
  }
  if (t === 'audio') return `<div class="omixer">${S.inputs.map((i) => `<div class="omx${i.muted ? ' mu' : ''}"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><b class="nm">${esc(i.name)}</b><span class="row" style="gap:6px;flex-wrap:nowrap"><small class="muted" style="font-family:var(--mono)">${i.db <= -99 ? '-∞' : i.db.toFixed(1)} dB</small><button class="btn sm ${i.muted ? 'danger' : 'ghost'}" data-act="obs-mute" data-n="${esc(i.name)}">${i.muted ? '🔇 Stumm' : '🔊'}</button><button class="btn sm ghost icon" data-act="obs-aud" data-n="${esc(i.name)}" title="Gerät, Versatz, Balance, Spuren">⚙</button></span></div>
    <div class="omtr"><i data-meter="${esc(i.name)}" style="width:${Math.max(0, ((OB.meters[i.name] ?? -60) + 60) / 60 * 100)}%"></i></div>
    <div class="row" style="flex-wrap:nowrap;gap:10px"><input type="range" min="-60" max="0" step="0.5" value="${Math.max(-60, i.db)}" data-ovol="${esc(i.name)}" aria-label="Lautstärke ${esc(i.name)}"><select data-omon="${esc(i.name)}" style="width:auto;height:30px;font-size:12px">${MON.map(([v, l]) => `<option value="${v}"${i.mon === v ? ' selected' : ''}>${l}</option>`).join('')}</select></div></div>`).join('') || '<span class="muted">Keine Audioquellen gefunden.</span>'}</div>`;
  if (t === 'filter') return `<div class="row" style="justify-content:flex-end;margin-bottom:8px"><button class="btn sm p" data-act="obs-fadd">${I.plus}Filter hinzufügen</button></div>` + (S.filters.length ? S.filters.map((s) => `<div class="osub">${s.scene ? '🎬 ' : ''}${esc(s.source)}</div>${s.filters.map((f) => `<label class="row oi${f.on ? '' : ' off'}"><span class="switch"><input type="checkbox" data-ofil="${esc(f.name)}" data-src="${esc(s.source)}" ${f.on ? 'checked' : ''}><span></span></span><span class="nm">${esc(f.name)}</span><small class="muted">${esc(f.kind.replace(/_/g, ' ').replace(/ filter( v\d)?$/, ''))}</small><button type="button" class="btn sm ghost icon" data-act="obs-fedit" data-src="${esc(s.source)}" data-f="${esc(f.name)}" title="Einstellen">⚙</button><button type="button" class="btn sm ghost icon" data-act="obs-fdel" data-src="${esc(s.source)}" data-f="${esc(f.name)}" title="Entfernen">🗑</button></label>`).join('')}`).join('') : '<span class="muted">Noch keine Filter.</span>');
  if (t === 'media') {
    const st = { OBS_MEDIA_STATE_PLAYING: '▶ läuft', OBS_MEDIA_STATE_PAUSED: '⏸ pausiert', OBS_MEDIA_STATE_STOPPED: '⏹ gestoppt', OBS_MEDIA_STATE_ENDED: '✓ zu Ende' };
    return `${S.medias.length ? S.medias.map((m) => `<div class="omx"><div class="row" style="justify-content:space-between"><b class="nm">${esc(m.name)}</b><small class="muted">${st[m.mediaState] || ''}${m.mediaDuration ? ` · ${tc(m.mediaCursor)} / ${tc(m.mediaDuration)}` : ''}</small></div>${m.mediaDuration ? `<div class="omtr"><i style="width:${Math.round((m.mediaCursor || 0) / m.mediaDuration * 100)}%;background:var(--v)"></i></div>` : ''}
      <div class="row" style="gap:6px">${[['PLAY', '▶ Play'], ['PAUSE', '⏸ Pause'], ['RESTART', '↺ Neu starten'], ['STOP', '⏹ Stop'], ['PREVIOUS', '⏮'], ['NEXT', '⏭']].map(([a, l]) => `<button class="btn sm ghost" data-act="obs-media" data-n="${esc(m.name)}" data-a="${a}">${l}</button>`).join('')}</div></div>`).join('') : '<p class="muted" style="margin:0 0 10px">Keine Medienquellen (Videos/Sounds) in OBS.</p>'}
      ${S.browsers.length ? `<div class="osub">Browser-Quellen neu laden <small class="muted" style="font-weight:500">z. B. wenn Alerts hängen</small></div><div class="row" style="gap:6px">${S.browsers.map((b) => `<button class="btn sm" data-act="obs-refresh" data-n="${esc(b.name)}">↻ ${esc(b.name)}</button>`).join('')}</div>` : ''}`;
  }
  if (t === 'text') return S.texts.length ? `<div style="display:grid;gap:12px">${S.texts.map((x) => `<div class="omx"><b class="nm">${esc(x.name)}</b><textarea data-otext="${esc(x.name)}" rows="2" maxlength="4000">${esc(x.text)}</textarea><div class="row" style="justify-content:flex-end"><button class="btn sm p" data-act="obs-text" data-n="${esc(x.name)}">Übernehmen</button></div></div>`).join('')}</div>` : '<span class="muted">Keine Text-Quellen in OBS. Lege in OBS eine „Text (GDI+)“-Quelle an, dann kannst du den Text hier live ändern (z. B. „Gleich zurück“ oder Tagesziel).</span>';
  if (t === 'hot') { const q = OB.hk.toLowerCase(), L = S.hotkeys.filter((h) => !q || h.toLowerCase().includes(q) || hkLabel(h).toLowerCase().includes(q));
    return `<input id="obhk" placeholder="Hotkey suchen …" value="${esc(OB.hk)}" style="margin-bottom:10px"><div class="ohk">${L.map((h) => `<button class="btn sm ghost" data-act="obs-hk" data-h="${esc(h)}" title="${esc(h)}">${esc(hkLabel(h))}</button>`).join('') || '<span class="muted">Nichts gefunden.</span>'}</div><small class="muted" style="display:block;margin-top:10px">Löst die Aktion in OBS aus – auch ohne dass eine Taste belegt ist. Plugins (z. B. Move, Advanced Scene Switcher) tauchen hier ebenfalls auf.</small>`; }
  return '';
}
function vObs() {
  const head = ph('OBS-Steuerung', 'G_Fraggers OBS fernsteuern – alles, was er in OBS macht, nur von überall.', `<span class="pill" id="obstat"></span>`);
  return head + `<div id="obsbody"></div><div id="obkey">${obsKeyHtml()}</div>`;
}
function obsPaint(part) {
  if (view !== 'obs' || !$('#obsbody')) return;
  const st = $('#obstat'); if (st) { const on = obsLive(); st.innerHTML = OB.key?.paused ? '⏸ Pausiert' : !OB.ok ? '⚪ Verbinde …' : !OB.bridge.online ? '🔴 OBS offline' : !OB.bridge.state?.obs ? '🟠 OBS nicht verbunden' : OB.bridge.state?.allow === false ? '⏸ Fernsteuerung aus' : `🟢 Verbunden${OB.bridge.by ? ' · ' + esc(OB.bridge.by) : ''}`; st.style.color = on ? 'var(--gr)' : ''; }
  const body = $('#obsbody');
  if (OB.key?.paused) { body.innerHTML = `<div class="card bd" style="text-align:center;padding:40px"><div style="font-size:40px">⏸</div><b>Die OBS-Fernsteuerung ist pausiert.</b><p class="muted">Ein Owner kann sie unten wieder auf „aktiv“ stellen.</p></div>`; return; }
  if (!OB.ok) { body.innerHTML = '<div class="card bd"><span class="spin"></span> Verbinde mit dem Server …</div>'; return; }
  if (!OB.bridge.online) { body.innerHTML = obsSetup('OBS bei G_Fragger ist gerade nicht verbunden'); return; }
  if (!OB.bridge.state?.obs) { body.innerHTML = `<div class="cta-bc" style="margin-bottom:16px">${I.shield}<div><b>Brücke ist da, aber OBS ist nicht verbunden</b><span>Das WebSocket-Passwort im Link/Dock muss stimmen und der WebSocket-Server in OBS an sein.</span></div></div>` + obsSetup('Einrichtung'); return; }
  if (OB.bridge.state?.allow === false) { body.innerHTML = `<div class="card bd" style="text-align:center;padding:40px"><div style="font-size:40px">⏸</div><b>G_Fragger hat die Fernsteuerung im Dock ausgeschaltet.</b><p class="muted">Sobald er sie wieder einschaltet, geht es hier sofort weiter.</p></div>`; return; }
  if ((OB.bridge.state?.ver || '0') < '4') { body.innerHTML = `<div class="cta-bc" style="margin-bottom:16px">${I.shield}<div><b>Die Panel-Brücke in OBS ist veraltet</b><span>Deshalb kommt „Dieser OBS-Befehl ist nicht freigegeben“. In OBS: Rechtsklick auf die Quelle <b>Panel-Brücke</b> → <b>Eigenschaften</b> → <b>„Cache der aktuellen Seite aktualisieren“</b> → OK. Beim Dock: Rechtsklick ins Dock → Neu laden. Ab dieser Version aktualisiert sie sich danach selbst.</span></div></div>`; return; }
  if (!OB.loaded || !OB.S) { body.innerHTML = '<div class="card bd"><span class="spin"></span> Lade alles aus OBS …</div>'; return; }
  const S = OB.S;
  if (!$('#ob-top') || !part) {
    body.innerHTML = `<div class="mtop" id="ob-top">${obsTopHtml()}</div>
      <div class="obg"><div class="mcol"><div class="card"><div class="hd"><h3>${S.studio ? 'Vorschau & Programm' : 'Programm'}</h3><span class="row" style="gap:10px;flex-wrap:nowrap"><button class="btn sm${OB.lay?.on ? ' p' : ''}" id="olaybtn" data-act="lay-toggle">${OB.lay?.on ? '✓ Fertig' : '✥ Anordnen'}</button><label class="row" style="gap:8px;font-size:13px;font-weight:600;flex-wrap:nowrap"><span class="switch"><input type="checkbox" id="obshoton" ${OB.shotOn ? 'checked' : ''}><span></span></span>Live-Bild</label></span></div>
          <div class="${S.studio ? 'obdual' : ''}">${S.studio ? `<div class="obshot pv"><img id="obpvw" ${OB.pvw ? `src="${OB.pvw}"` : ''} alt="Vorschau"><span class="pill" style="color:var(--gr)">VORSCHAU · ${esc(S.preview)}</span></div>` : ''}<div class="obshot"><img id="obshot" ${OB.pgm ? `src="${OB.pgm}"` : ''} alt="Programm"><span class="pill onair"><i></i>${esc(S.program)}</span></div></div></div>
        <div class="card"><div class="hd"><h3>Szenen <small class="muted">${S.scenes.length}</small></h3><span class="row" style="gap:6px"><button class="btn sm ghost" data-act="obs-scedit">✎ Bearbeiten</button><button class="btn sm" data-act="obs-scnew">${I.plus}Szene</button></span></div><div class="bd" id="ob-scenes">${obsScenesHtml()}</div></div></div>
      <div class="mcol"><div class="card"><div class="hd"><h3>Steuerung</h3></div><div class="bd oacts" id="ob-acts">${obsActsHtml()}</div></div>
        <div class="card"><div class="tabs ctlt" id="ob-tabs">${TABS_O.map(([k, l]) => `<button class="${OB.tab === k ? 'on' : ''}" data-act="obs-tab" data-v="${k}">${l}${k === 'filter' && S.filters.length ? ` <small>${S.filters.reduce((a, x) => a + x.filters.length, 0)}</small>` : ''}</button>`).join('')}</div><div class="bd" id="ob-tab">${obsTabHtml()}</div></div></div></div>`;
    obsWire(); if (OB.lay?.on) setTimeout(() => layDraw(), 0); return;
  }
  if (part === 'top') { $('#ob-top').innerHTML = obsTopHtml(); $('#ob-acts').innerHTML = obsActsHtml(); }
  if (part === 'scenes') $('#ob-scenes').innerHTML = obsScenesHtml();
  if (part === 'tab' && !OB.drag && !(document.activeElement?.closest?.('#ob-tab') && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && document.activeElement.type !== 'checkbox')) $('#ob-tab').innerHTML = obsTabHtml();
  obsWire();
}
function obsWire() {
  const so = $('#obshoton'); if (so) so.onchange = () => { OB.shotOn = so.checked; obsPreview(true); };
  const ok = $('#obkeys'); if (ok) ok.onchange = () => { OB.keys = ok.checked; try { localStorage.setItem('gf-obs-keys', OB.keys ? '1' : '0'); } catch {} obsPaint('scenes'); toast(OB.keys ? 'Tastenkürzel an: 1–9 Szene, Leertaste Übergang, M Mikro' : 'Tastenkürzel aus'); };
  const tr = $('#obtr'); if (tr) tr.onchange = async () => { try { await oreq('SetCurrentSceneTransition', { transitionName: tr.value }); OB.S.transition = tr.value; } catch (e) { fail(e); } };
  const td = $('#obtrd'); if (td) td.onchange = async () => { try { await oreq('SetCurrentSceneTransitionDuration', { transitionDuration: Math.max(50, Math.min(20000, +td.value || 300)) }); } catch (e) { fail(e); } };
  const hk = $('#obhk'); if (hk) hk.oninput = () => { OB.hk = hk.value; const p = hk.selectionStart; $('#ob-tab').innerHTML = obsTabHtml(); obsWire(); const n = $('#obhk'); n.focus(); n.setSelectionRange(p, p); };
  $$('[data-oitem]').forEach((c) => c.onchange = async () => { const it = [...(OB.S.items || []), ...(OB.S.itemsPreview || [])].find((x) => x.id === +c.dataset.oitem && x.scene === c.dataset.sc); if (it) it.on = c.checked; c.closest('.oi').classList.toggle('off', !c.checked);
    try { await oreq('SetSceneItemEnabled', { sceneName: c.dataset.sc, sceneItemId: +c.dataset.oitem, sceneItemEnabled: c.checked }); } catch (e) { if (it) it.on = !c.checked; c.checked = !c.checked; c.closest('.oi').classList.toggle('off', !c.checked); fail(e); } });
  $$('[data-ofil]').forEach((c) => c.onchange = async () => { const f = OB.S.filters.find((x) => x.source === c.dataset.src)?.filters.find((x) => x.name === c.dataset.ofil); if (f) f.on = c.checked; c.closest('.oi').classList.toggle('off', !c.checked);
    try { await oreq('SetSourceFilterEnabled', { sourceName: c.dataset.src, filterName: c.dataset.ofil, filterEnabled: c.checked }); } catch (e) { if (f) f.on = !c.checked; c.checked = !c.checked; fail(e); } });
  $$('[data-omon]').forEach((s) => s.onchange = async () => { try { await oreq('SetInputAudioMonitorType', { inputName: s.dataset.omon, monitorType: s.value }); const i = OB.S.inputs.find((x) => x.name === s.dataset.omon); if (i) i.mon = s.value; } catch (e) { fail(e); } });
  $$('[data-ovol]').forEach((r) => { const n = r.dataset.ovol; let t, last = 0;
    const send = () => oreq('SetInputVolume', { inputName: n, inputVolumeDb: +r.value <= -60 ? -100 : +r.value }).catch(fail);
    r.oninput = () => { OB.drag = n; const lab = r.closest('.omx').querySelector('small'); if (lab) lab.textContent = (+r.value <= -60 ? '-∞' : (+r.value).toFixed(1)) + ' dB'; clearTimeout(t); const now = Date.now(); if (now - last > 60) { last = now; send(); } else t = setTimeout(send, 60); };
    r.onchange = () => { const i = OB.S.inputs.find((x) => x.name === n); if (i) i.db = +r.value <= -60 ? -100 : +r.value; send(); setTimeout(() => { OB.drag = null; }, 400); }; });
}
function obsSceneSwitch(n) {
  const S = OB.S; if (!S) return; const prev = S.studio ? S.preview : S.program;
  if (S.studio) S.preview = n; else S.program = n; obsPaint('scenes');
  oreq(S.studio ? 'SetCurrentPreviewScene' : 'SetCurrentProgramScene', { sceneName: n }).then(() => obsItemsReload()).catch((e) => { if (S.studio) S.preview = prev; else S.program = prev; obsPaint('scenes'); fail(e); });
}
function obsMute(n) { const i = OB.S?.inputs.find((x) => x.name === n); if (i) { i.muted = !i.muted; obsPaint('tab'); } oreq('ToggleInputMute', { inputName: n }).catch((e) => { if (i) { i.muted = !i.muted; obsPaint('tab'); } fail(e); }); }
document.addEventListener('keydown', (e) => {
  if (view !== 'obs' || !OB.keys || !OB.S || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || $('.ov')) return;
  if (/^[1-9]$/.test(e.key)) { const n = OB.S.scenes[+e.key - 1]; if (n) { e.preventDefault(); obsSceneSwitch(n); } }
  else if (e.key === ' ' && OB.S.studio) { e.preventDefault(); oreq('TriggerStudioModeTransition').catch(fail); }
  else if (e.key.toLowerCase() === 'm') { const mic = OB.S.inputs.find((i) => /mic|mikro/i.test(i.name) || /input_capture/.test(i.kind)); if (mic) { e.preventDefault(); obsMute(mic.name); toast(`${mic.name} ${mic.muted ? 'stumm' : 'an'}`); } }
});
document.addEventListener('visibilitychange', () => { if (view === 'obs') obsPreview(true); });
after.obs = () => {
  obsConnect(); obsPaint(); obsKeyLoad();
  clearInterval(OB.timer);
  OB.timer = setInterval(() => { if (view !== 'obs') { clearInterval(OB.timer); if (obsLive()) oreq('_preview', { on: false }).catch(() => {}); setTimeout(obsClose, 200); return; } obsPreview(); }, 1000);
};
A['obs-copy'] = async () => { try { await navigator.clipboard.writeText(obsUrl()); toast('Link kopiert'); } catch { prompt('Link kopieren:', obsUrl()); } };
A['obs-tab'] = (b) => { OB.tab = b.dataset.v; try { localStorage.setItem('gf-obs-tab', OB.tab); } catch {} $$('#ob-tabs button').forEach((x) => x.classList.toggle('on', x === b)); $('#ob-tab').innerHTML = obsTabHtml(); obsWire(); };
A['obs-scene'] = (b) => obsSceneSwitch(b.dataset.n);
A['obs-trans'] = () => oreq('TriggerStudioModeTransition').catch(fail);
A['obs-studio'] = () => oreq('SetStudioModeEnabled', { studioModeEnabled: !OB.S.studio }).catch(fail);
A['obs-req'] = async (b) => { b.disabled = true; try { await oreq(b.dataset.t); if (b.dataset.ok) toast(b.dataset.ok); } catch (e) { fail(e); } b.disabled = false; };
A['obs-stream'] = async () => { const on = OB.S.stream.outputActive;
  if (!(await confirmDlg(on ? 'Stream wirklich beenden?' : 'Stream in OBS starten?', on ? 'Der Stream bei G_Fragger wird sofort beendet – für alle Zuschauer.' : 'OBS geht sofort live auf Twitch.', on ? 'Beenden' : 'Live gehen'))) return;
  try { await oreq(on ? 'StopStream' : 'StartStream'); toast(on ? 'Stream wird beendet …' : 'Stream startet …'); } catch (e) { fail(e); } };
A['obs-rec'] = async () => { const on = OB.S.rec.outputActive; if (on && !(await confirmDlg('Aufnahme stoppen?', 'Die Aufnahme wird bei G_Fragger gespeichert und beendet.', 'Stoppen'))) return; try { await oreq(on ? 'StopRecord' : 'StartRecord'); } catch (e) { fail(e); } };
A['obs-save'] = async (b) => { b.disabled = true; try { await oreq('SaveReplayBuffer'); } catch (e) { fail(e); } setTimeout(() => { b.disabled = false; }, 1200); };
A['obs-mute'] = (b) => obsMute(b.dataset.n);
A['obs-lock'] = async (b) => { try { await oreq('SetSceneItemLocked', { sceneName: b.dataset.sc, sceneItemId: +b.dataset.id, sceneItemLocked: b.dataset.v === '1' }); } catch (e) { fail(e); } };
A['obs-move'] = async (b) => { const list = (OB.S.items || []).concat(OB.S.itemsPreview || []).filter((x) => x.scene === b.dataset.sc && !x.child); const it = list.find((x) => x.id === +b.dataset.id); if (!it) return;
  const max = Math.max(...list.map((x) => x.index)); const to = Math.max(0, Math.min(max, it.index + +b.dataset.d)); if (to === it.index) return;
  try { await oreq('SetSceneItemIndex', { sceneName: b.dataset.sc, sceneItemId: it.id, sceneItemIndex: to }); obsItemsReload(); } catch (e) { fail(e); } };
A['obs-refresh'] = async (b) => { try { await oreq('PressInputPropertiesButton', { inputName: b.dataset.n, propertyName: 'refreshnocache' }); toast(`↻ ${b.dataset.n} neu geladen`); } catch (e) { fail(e); } };
A['obs-media'] = async (b) => { try { await oreq('TriggerMediaInputAction', { inputName: b.dataset.n, mediaAction: 'OBS_WEBSOCKET_MEDIA_INPUT_ACTION_' + b.dataset.a }); } catch (e) { fail(e); } };
A['obs-text'] = async (b) => { const ta = document.querySelector(`[data-otext="${CSS.escape(b.dataset.n)}"]`); try { await oreq('SetInputSettings', { inputName: b.dataset.n, inputSettings: { text: ta.value } }); const x = OB.S.texts.find((y) => y.name === b.dataset.n); if (x) x.text = ta.value; toast('Text geändert ✓'); } catch (e) { fail(e); } };
A['obs-hk'] = async (b) => { try { await oreq('TriggerHotkeyByName', { hotkeyName: b.dataset.h }); toast(`⚡ ${hkLabel(b.dataset.h)}`); } catch (e) { fail(e); } };
A['obs-shot'] = async (b) => { b.disabled = true; try { const d = await oreq('GetSourceScreenshot', { sourceName: OB.S.program, imageFormat: 'png', imageWidth: 1920 }); const a = document.createElement('a'); a.href = d.imageData; a.download = `G_Fragger-${OB.S.program.replace(/[^\w-]+/g, '_')}-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.png`; document.body.appendChild(a); a.click(); a.remove(); toast('📸 Screenshot gespeichert'); } catch (e) { fail(e); } b.disabled = false; };


// ---- OBS: Hinzufügen, Bearbeiten, Löschen (alles was man in OBS macht)
const OBK = {
  text: [/^text_gdiplus(_v\d)?$/, /^text_ft2_source(_v\d)?$/], browser: [/^browser_source$/], color: [/^color_source(_v\d)?$/], media: [/^ffmpeg_source$/], image: [/^image_source$/],
  mic: [/^wasapi_input_capture$/, /^coreaudio_input_capture$/, /^pulse_input_capture$/], desk: [/^wasapi_output_capture$/, /^coreaudio_output_capture$/, /^pulse_output_capture$/],
  cam: [/^dshow_input$/, /^av_capture_input(_v\d)?$/, /^macos-avcapture(-fast)?$/, /^v4l2_input$/], game: [/^game_capture$/], window: [/^window_capture$/, /^xcomposite_input$/], monitor: [/^monitor_capture$/, /^screen_capture$/, /^display_capture$/, /^xshm_input(_v\d)?$/]
};
const ADD_TYPES = [['upload', '📁 Eigene Datei hochladen (Bild, GIF, Video, Sound)'], ['myfile', '🗂 Aus „Dateien“ im Panel'], ['text', '🔤 Text'], ['browser', '🌐 Browser / Website'], ['imageurl', '🖼 Bild oder GIF (Link)'], ['color', '🎨 Farbfläche'], ['media', '🎞 Video / Sound'], ['mic', '🎤 Audio-Eingang (Mikrofon)'], ['desk', '🔊 Audio-Ausgang (Desktop)'],
  ['cam', '📷 Kamera', 1], ['game', '🎮 Spielaufnahme', 1], ['window', '🪟 Fensteraufnahme', 1], ['monitor', '🖥 Bildschirmaufnahme', 1], ['existing', '♻ Vorhandene Quelle']];
const DEVPROP = (k) => /input_capture|output_capture/.test(k) ? 'device_id' : k === 'dshow_input' ? 'video_device_id' : /av_capture|avcapture/.test(k) ? 'device' : k === 'v4l2_input' ? 'device_id' : /^(window_capture|game_capture|xcomposite_input)$/.test(k) ? 'window' : /^monitor_capture$/.test(k) ? 'monitor_id' : k === 'display_capture' || k === 'screen_capture' ? 'display' : '';
const kindFor = (t) => (OB.S?.kinds || []).find((k) => (OBK[t] || []).some((re) => re.test(k))) || '';
const capOK = () => !!(OB.S?.cap || OB.bridge.state?.cap);
const hex2abgr = (h) => { const n = parseInt(String(h).replace('#', ''), 16) || 0; const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; return (0xFF000000 + (b << 16) + (g << 8) + r) >>> 0; };
const abgr2hex = (v) => { if (v == null) return '#ffffff'; const n = Number(v) >>> 0; const r = n & 255, g = (n >> 8) & 255, b = (n >> 16) & 255; return '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join(''); };
const ocur = () => (OB.S.studio && OB.S.preview ? OB.S.preview : OB.S.program);
function uniqName(base) { const all = new Set([...(OB.S.allInputs || []).map((x) => x.name), ...OB.S.scenes]); let n = base, k = 2; while (all.has(n)) n = `${base} ${k++}`; return n; }

// Szene anlegen / umbenennen / löschen
A['obs-scnew'] = () => modal({ title: 'Neue Szene', body: `<label class="f">Name<input id="osn" required maxlength="60" value="${esc(uniqName('Neue Szene'))}"></label>`, ok: 'Anlegen', onOk: async (m) => { await oreq('CreateScene', { sceneName: $('#osn', m).value.trim() }); toast('Szene angelegt'); } });
A['obs-scedit'] = () => { OB.scEdit = !OB.scEdit; obsPaint('scenes'); };
A['obs-scren'] = (b) => modal({ title: 'Szene umbenennen', body: `<label class="f">Neuer Name<input id="osn" required maxlength="60" value="${esc(b.dataset.n)}"></label>`, ok: 'Umbenennen', onOk: async (m) => { await oreq('SetSceneName', { sceneName: b.dataset.n, newSceneName: $('#osn', m).value.trim() }); } });
A['obs-scdel'] = async (b) => { if (b.dataset.n === OB.S.program) return toast('Die Live-Szene kann nicht gelöscht werden. Erst auf eine andere wechseln.', { err: true });
  if (!(await confirmDlg(`Szene „${b.dataset.n}“ löschen?`, 'Die Szene verschwindet in OBS. Quellen, die nur in dieser Szene sind, bleiben als Quellen erhalten.', 'Löschen'))) return; try { await oreq('RemoveScene', { sceneName: b.dataset.n }); } catch (e) { fail(e); } };

// Quelle hinzufügen
A['obs-add'] = () => {
  const cur = ocur(), cap = capOK();
  const opts = ADD_TYPES.filter(([t]) => ['existing', 'imageurl', 'upload', 'myfile'].includes(t) || kindFor(t)).map(([t, l, c]) => `<option value="${t}" ${c && !cap ? 'disabled' : ''}>${l}${c && !cap ? ' (nicht freigegeben)' : ''}</option>`).join('');
  const m = modal({ title: 'Quelle hinzufügen', wide: true, body: `<div class="g2"><label class="f">Art<select id="oat">${opts}</select></label><label class="f">In Szene<select id="oas">${OB.S.scenes.map((s) => `<option${s === cur ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></label></div><div id="oaf" style="display:grid;gap:12px;margin-top:12px"></div>
    ${cap ? '' : '<small class="muted" style="display:block;margin-top:10px">Kamera, Spiel-, Fenster- und Bildschirmaufnahme kann G_Fragger im Dock („Aufnahme-Quellen erlauben“) oder beim festen Link freigeben.</small>'}`, ok: 'Hinzufügen',
    onOk: async (m) => {
      const t = $('#oat', m).value, sceneName = $('#oas', m).value, v = (id) => $('#' + id, m)?.value ?? '';
      if (t === 'existing') { await oreq('CreateSceneItem', { sceneName, sourceName: v('oaex'), sceneItemEnabled: true }); toast('Quelle eingefügt'); return; }
      if (t === 'upload' || t === 'myfile') {
        let id, type, w, h, fname;
        if (t === 'upload') { const file = $('#oaup', m).files[0]; if (!file) throw new Error('Bitte eine Datei auswählen.'); type = file.type; fname = file.name; if (!mediaKind(type)) throw new Error('Nur Bilder, GIFs, Videos und Sounds (kein SVG).');
          if (mediaKind(type) === 'image') ({ w, h } = await imgSize(file));
          const pr = $('#oaprog', m); pr.hidden = false; const r = await uploadOne(file, 'OBS', (x) => { pr.firstElementChild.style.width = Math.round(x * 100) + '%'; }); id = r.id; }
        else { const f = S.files.find((x) => x.id === +v('oafile')); if (!f) throw new Error('Bitte eine Datei auswählen.'); id = f.id; type = f.type; fname = f.name; }
        const sh = await api(`/files/${id}/share`, { method: 'POST' });
        if (mediaKind(type) === 'image' && !w) ({ w, h } = await new Promise((res) => { const im = new Image(); im.onload = () => res({ w: im.naturalWidth, h: im.naturalHeight }); im.onerror = () => res({ w: 800, h: 600 }); im.src = sh.url; }));
        const name = v('oan').trim() || uniqName(fname.replace(/\.[^.]+$/, ''));
        await obsCreateFromFile({ sceneName, name, url: sh.url, type, w, h, loop: $('#oalp', m)?.checked, fit: v('oafit') });
        toast(`➕ ${name} in OBS eingefügt`); if (t === 'upload') load(true); return;
      }
      const name = v('oan').trim() || uniqName('Quelle'); let kind = kindFor(t === 'imageurl' ? 'browser' : t), st = {};
      if (t === 'text') st = /gdiplus/.test(kind) ? { text: v('oatx'), font: { face: 'Arial', size: +v('oasz') || 72, style: 'Bold' }, color: hex2abgr(v('oacl')) } : { text: v('oatx'), font: { face: 'Sans Serif', size: +v('oasz') || 72 }, color1: hex2abgr(v('oacl')), color2: hex2abgr(v('oacl')) };
      else if (t === 'browser') st = { url: v('oau'), width: +v('oaw') || 1920, height: +v('oah') || 1080 };
      else if (t === 'imageurl') st = { url: v('oau'), width: +v('oaw') || 800, height: +v('oah') || 600, css: 'body{background:transparent;margin:0;overflow:hidden} img{width:100vw;height:100vh;object-fit:contain}' };
      else if (t === 'color') st = { color: hex2abgr(v('oacl')), width: +v('oaw') || 1920, height: +v('oah') || 1080 };
      else if (t === 'media') st = /^https?:/i.test(v('oau')) ? { is_local_file: false, input: v('oau'), looping: $('#oalp', m).checked, restart_on_activate: true } : { is_local_file: true, local_file: v('oau'), looping: $('#oalp', m).checked, restart_on_activate: true };
      else if (t === 'game') st = { capture_mode: 'any_fullscreen' };
      if (!kind) throw new Error('Diese Quellenart gibt es in seinem OBS nicht.');
      await oreq('CreateInput', { sceneName, inputName: name, inputKind: kind, inputSettings: st, sceneItemEnabled: true });
      toast(`➕ ${name} hinzugefügt`);
      if (DEVPROP(kind)) setTimeout(() => obsEditSource({ name, kind, scene: sceneName }), 800);
    } });
  const f = () => { const t = $('#oat', m).value, box = $('#oaf', m), def = { text: 'Text', browser: 'Browser', imageurl: 'Bild', color: 'Farbe', media: 'Video', mic: 'Mikrofon', desk: 'Desktop-Audio', cam: 'Kamera', game: 'Spielaufnahme', window: 'Fensteraufnahme', monitor: 'Bildschirmaufnahme' }[t];
    if (t === 'upload' || t === 'myfile') { setTimeout(() => { const fi = $('#oaup', m); if (fi) fi.onchange = () => { const n = $('#oan', m); if (n && fi.files[0]) n.value = uniqName(fi.files[0].name.replace(/\.[^.]+$/, '')); }; }, 0); }
    const nm = t === 'existing' ? '' : `<label class="f">Name<input id="oan" maxlength="60" value="${esc(uniqName(def || 'Quelle'))}"></label>`;
    const fitSel = `<label class="f">Platzierung<select id="oafit"><option value="">Originalgröße (oben links)</option><option value="fit">Einpassen</option><option value="full">Vollbild (gestreckt)</option><option value="center">Mitte</option><option value="br">Klein unten rechts</option><option value="bl">Klein unten links</option><option value="tr">Klein oben rechts</option><option value="tl">Klein oben links</option></select></label>`;
    const medFiles = (S.files || []).filter((f) => mediaKind(f.type));
    box.innerHTML = nm + ({
      upload: `<label class="f">Datei <small>max. 20 MB · PNG, JPG, GIF, WebP, MP4, WebM, MP3, WAV, OGG</small><input id="oaup" type="file" accept="image/png,image/jpeg,image/gif,image/webp,video/mp4,video/webm,audio/*" required></label><div class="prog" id="oaprog" hidden style="height:8px"><i style="width:0%"></i></div>${fitSel}<label class="row" style="gap:10px;font-weight:600"><input type="checkbox" id="oalp" style="width:auto">Video/Sound in Schleife</label><small class="muted">Die Datei wird im Panel gespeichert und über einen geheimen Link in OBS geladen – G_Fragger muss nichts herunterladen.</small>`,
      myfile: medFiles.length ? `<label class="f">Datei<select id="oafile">${medFiles.map((f) => `<option value="${f.id}">${esc(f.name)} · ${esc(mediaKind(f.type))}</option>`).join('')}</select></label>${fitSel}<label class="row" style="gap:10px;font-weight:600"><input type="checkbox" id="oalp" style="width:auto">Video/Sound in Schleife</label>` : '<span class="muted">Unter „Dateien“ sind noch keine Bilder, Videos oder Sounds. Nimm „Eigene Datei hochladen“.</span>',
      text: `<label class="f">Text<textarea id="oatx" rows="2">Bin gleich zurück!</textarea></label><div class="g2"><label class="f">Schriftgröße<input id="oasz" type="number" value="72" min="8" max="500"></label><label class="f">Farbe<input id="oacl" type="color" value="#ffffff"></label></div>`,
      browser: `<label class="f">URL<input id="oau" type="url" placeholder="https://…" required></label><div class="g2"><label class="f">Breite<input id="oaw" type="number" value="1920"></label><label class="f">Höhe<input id="oah" type="number" value="1080"></label></div>`,
      imageurl: `<label class="f">Link zum Bild/GIF<input id="oau" type="url" placeholder="https://…/bild.png" required></label><div class="g2"><label class="f">Breite<input id="oaw" type="number" value="800"></label><label class="f">Höhe<input id="oah" type="number" value="600"></label></div><small class="muted">Wird als Browser-Quelle angelegt – funktioniert mit jedem Bild-Link, auch GIFs.</small>`,
      color: `<div class="g2"><label class="f">Farbe<input id="oacl" type="color" value="#8b3dff"></label><span></span><label class="f">Breite<input id="oaw" type="number" value="1920"></label><label class="f">Höhe<input id="oah" type="number" value="1080"></label></div>`,
      media: `<label class="f">Link oder Dateipfad auf seinem PC<input id="oau" required placeholder="https://…/video.mp4 oder C:\\Videos\\intro.mp4"></label><label class="row" style="gap:10px;font-weight:600"><input type="checkbox" id="oalp" style="width:auto">In Schleife abspielen</label>`,
      existing: `<label class="f">Quelle<select id="oaex">${(OB.S.allInputs || []).filter((i) => cap || !/capture|dshow|avcapture|v4l2|xshm|pipewire/.test(i.kind)).map((i) => `<option>${esc(i.name)}</option>`).join('')}</select></label><small class="muted">Fügt eine Quelle, die es schon gibt, zusätzlich in diese Szene ein (gleiche Einstellungen).</small>`
    }[t] || '<small class="muted">Nach dem Hinzufügen kannst du direkt das Gerät/Fenster auswählen.</small>');
  };
  $('#oat', m).onchange = f; f();
};

// Quelle bearbeiten
A['obs-edit'] = (b) => { const it = [...(OB.S.items || []), ...(OB.S.itemsPreview || [])].find((x) => x.id === +b.dataset.id && x.scene === b.dataset.sc); if (it) obsEditSource(it); };
async function obsEditSource(it) {
  const S = OB.S, isInput = !/^(scene|group)$/.test(it.kind);
  let st = {}, devs = null, tf = null, itemId = it.id;
  try {
    if (!itemId) { const l = (await oreq('_items', { sceneName: it.scene })).items; itemId = l.find((x) => x.name === it.name)?.id; }
    const [a, d, t] = await Promise.all([isInput ? oreq('GetInputSettings', { inputName: it.name }).catch(() => ({ inputSettings: {} })) : null, isInput && DEVPROP(it.kind) ? oreq('GetInputPropertiesListPropertyItems', { inputName: it.name, propertyName: DEVPROP(it.kind) }).catch(() => null) : null, itemId ? oreq('GetSceneItemTransform', { sceneName: it.scene, sceneItemId: itemId }).catch(() => null) : null]);
    st = a?.inputSettings || {}; devs = d?.propertyItems || null; tf = t?.sceneItemTransform || null;
  } catch (e) { return fail(e); }
  const k = it.kind, P = DEVPROP(k);
  let sets = '';
  if (/^text_/.test(k)) sets = `<label class="f">Text<textarea id="oe-tx" rows="3">${esc(st.text || '')}</textarea></label><div class="g2"><label class="f">Schriftgröße<input id="oe-sz" type="number" value="${st.font?.size || 72}" min="8" max="500"></label><label class="f">Farbe<input id="oe-cl" type="color" value="${abgr2hex(st.color ?? st.color1)}"></label></div>`;
  else if (k === 'browser_source') sets = `<label class="f">URL <small>${st.url === '••• verborgen •••' ? 'aus Sicherheitsgründen verborgen – leer lassen = bleibt gleich' : ''}</small><input id="oe-url" type="url" value="${st.url === '••• verborgen •••' ? '' : esc(st.url || '')}" placeholder="https://…"></label><div class="g2"><label class="f">Breite<input id="oe-w" type="number" value="${st.width || 800}"></label><label class="f">Höhe<input id="oe-h" type="number" value="${st.height || 600}"></label></div>`;
  else if (/^color_source/.test(k)) sets = `<div class="g2"><label class="f">Farbe<input id="oe-cl" type="color" value="${abgr2hex(st.color)}"></label><span></span><label class="f">Breite<input id="oe-w" type="number" value="${st.width || 1920}"></label><label class="f">Höhe<input id="oe-h" type="number" value="${st.height || 1080}"></label></div>`;
  else if (k === 'ffmpeg_source') sets = `<label class="f">Link oder Dateipfad<input id="oe-med" value="${esc(st.is_local_file === false ? st.input || '' : st.local_file || '')}"></label><label class="row" style="gap:10px;font-weight:600"><input type="checkbox" id="oe-lp" style="width:auto" ${st.looping ? 'checked' : ''}>In Schleife</label>`;
  else if (k === 'image_source') sets = `<label class="f">Dateipfad auf seinem PC<input id="oe-file" value="${esc(st.file || '')}"></label>`;
  if (P && devs) sets += `<label class="f">${/window/.test(P) ? 'Fenster' : /monitor|display/.test(P) ? 'Bildschirm' : 'Gerät'}<select id="oe-dev">${devs.map((d) => `<option value="${esc(d.itemValue)}"${String(d.itemValue) === String(st[P] ?? '') ? ' selected' : ''} ${d.itemEnabled === false ? 'disabled' : ''}>${esc(d.itemName || d.itemValue || 'Standard')}</option>`).join('')}</select></label>`;
  if (k === 'game_capture') sets += `<label class="f">Modus<select id="oe-gm">${[['any_fullscreen', 'Jede Vollbildanwendung'], ['window', 'Bestimmtes Fenster'], ['hotkey', 'Per Hotkey']].map(([v, l]) => `<option value="${v}"${(st.capture_mode || 'any_fullscreen') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`;
  const cv = S.canvas || { w: 1920, h: 1080 };
  const tfh = tf ? `<div class="osub">Position & Größe</div><div class="row" style="gap:6px">${[['full', '⛶ Vollbild'], ['center', '◎ Mitte'], ['tl', '◰ Oben links'], ['tr', '◳ Oben rechts'], ['bl', '◱ Unten links'], ['br', '◲ Unten rechts'], ['reset', '↺ Original']].map(([v, l]) => `<button type="button" class="btn sm ghost" data-lay="${v}">${l}</button>`).join('')}</div>
    <div class="g2" style="grid-template-columns:repeat(4,minmax(0,1fr))"><label class="f">X<input id="oe-x" type="number" value="${Math.round(tf.positionX)}"></label><label class="f">Y<input id="oe-y" type="number" value="${Math.round(tf.positionY)}"></label><label class="f">Größe %<input id="oe-sc" type="number" value="${Math.round((tf.scaleX || 1) * 100)}" min="1" max="1000"></label><label class="f">Drehung °<input id="oe-r" type="number" value="${Math.round(tf.rotation || 0)}" min="-360" max="360"></label></div>
    <div class="g2" style="grid-template-columns:repeat(4,minmax(0,1fr))"><label class="f">Zuschneiden links<input id="oe-cl0" type="number" min="0" value="${tf.cropLeft || 0}"></label><label class="f">rechts<input id="oe-cr0" type="number" min="0" value="${tf.cropRight || 0}"></label><label class="f">oben<input id="oe-ct0" type="number" min="0" value="${tf.cropTop || 0}"></label><label class="f">unten<input id="oe-cb0" type="number" min="0" value="${tf.cropBottom || 0}"></label></div>
    <small class="muted">Leinwand ${cv.w}×${cv.h} · Quelle ${Math.round(tf.sourceWidth)}×${Math.round(tf.sourceHeight)} · Tipp: Mit „✥ Anordnen“ auf dem Live-Bild kannst du Quellen direkt mit der Maus ziehen.</small>` : '';
  const adv = isInput ? `<details><summary class="muted" style="cursor:pointer">Erweitert: alle Einstellungen (JSON)</summary><textarea id="oe-json" rows="8" style="width:100%;font-family:var(--mono);font-size:12px;margin-top:8px">${esc(JSON.stringify(st, null, 2))}</textarea><small class="muted">Für Profis: Hier kannst du jede Einstellung ändern, die OBS für diese Quelle kennt.</small></details>` : '';
  const m = modal({ title: `${it.name} bearbeiten`, wide: true, body: `<label class="f">Name<input id="oe-n" maxlength="60" value="${esc(it.name)}"></label>${sets ? `<div class="osub">Einstellungen</div>${sets}` : ''}${tfh}${adv}
    <div class="osub">Aktionen</div><div class="row" style="gap:6px">${itemId ? `<button type="button" class="btn sm" data-oa="dup">⧉ Duplizieren</button><button type="button" class="btn sm" data-oa="rm">Aus Szene entfernen</button>` : ''}${isInput ? '<button type="button" class="btn sm danger" data-oa="del">🗑 Komplett löschen</button>' : ''}${k === 'browser_source' ? '<button type="button" class="btn sm" data-oa="ref">↻ Neu laden</button>' : ''}</div>`, ok: 'Speichern',
    onOk: async (m) => {
      const v = (id) => $('#' + id, m), ns = {}; let jsonSet = null;
      if (/^text_/.test(k)) { ns.text = v('oe-tx').value; ns.font = { ...(st.font || {}), size: +v('oe-sz').value || 72 }; if (/gdiplus/.test(k)) ns.color = hex2abgr(v('oe-cl').value); else { ns.color1 = ns.color2 = hex2abgr(v('oe-cl').value); } }
      if (k === 'browser_source') { if (v('oe-url').value.trim()) ns.url = v('oe-url').value.trim(); ns.width = +v('oe-w').value; ns.height = +v('oe-h').value; }
      if (/^color_source/.test(k)) { ns.color = hex2abgr(v('oe-cl').value); ns.width = +v('oe-w').value; ns.height = +v('oe-h').value; }
      if (k === 'ffmpeg_source') { const x = v('oe-med').value.trim(); Object.assign(ns, /^https?:/i.test(x) ? { is_local_file: false, input: x } : { is_local_file: true, local_file: x }); ns.looping = v('oe-lp').checked; }
      if (k === 'image_source') ns.file = v('oe-file').value;
      if (v('oe-dev')) ns[P] = v('oe-dev').value;
      if (v('oe-gm')) { ns.capture_mode = v('oe-gm').value; if (ns.capture_mode === 'window' && v('oe-dev')) ns.window = v('oe-dev').value; }
      if (v('oe-json')) { try { const j = JSON.parse(v('oe-json').value); if (JSON.stringify(j) !== JSON.stringify(st)) jsonSet = j; } catch { throw new Error('Das JSON ist ungültig.'); } }
      if (isInput && (Object.keys(ns).length || jsonSet)) await oreq('SetInputSettings', { inputName: it.name, inputSettings: { ...(jsonSet || {}), ...ns } });
      if (tf && itemId) { const sc = (+v('oe-sc').value || 100) / 100; const nt = { positionX: +v('oe-x').value, positionY: +v('oe-y').value, rotation: +v('oe-r').value };
        if (Math.abs(sc - (tf.scaleX || 1)) > 0.001) Object.assign(nt, { scaleX: sc, scaleY: sc, boundsType: 'OBS_BOUNDS_NONE' });
        const crop = { cropLeft: Math.max(0, +v('oe-cl0').value || 0), cropRight: Math.max(0, +v('oe-cr0').value || 0), cropTop: Math.max(0, +v('oe-ct0').value || 0), cropBottom: Math.max(0, +v('oe-cb0').value || 0) };
        if (crop.cropLeft !== (tf.cropLeft || 0) || crop.cropRight !== (tf.cropRight || 0) || crop.cropTop !== (tf.cropTop || 0) || crop.cropBottom !== (tf.cropBottom || 0)) Object.assign(nt, crop);
        if (nt.positionX !== Math.round(tf.positionX) || nt.positionY !== Math.round(tf.positionY) || nt.rotation !== Math.round(tf.rotation || 0) || nt.scaleX || nt.cropLeft != null) await oreq('SetSceneItemTransform', { sceneName: it.scene, sceneItemId: itemId, sceneItemTransform: nt }); }
      const nn = v('oe-n').value.trim(); if (nn && nn !== it.name) await oreq(isInput ? 'SetInputName' : 'SetSceneName', isInput ? { inputName: it.name, newInputName: nn } : { sceneName: it.name, newSceneName: nn });
      toast('Gespeichert ✓'); obsItemsReload(); if (OB.lay.on) setTimeout(layLoad, 200);
    } });
  // Schnell-Layouts
  m.querySelectorAll('[data-lay]').forEach((b) => b.onclick = async () => {
    const sw = tf.sourceWidth || cv.w, sh = tf.sourceHeight || cv.h, mg = Math.round(cv.w * 0.02), s4 = (cv.w * 0.25) / sw, L = b.dataset.lay; let t;
    if (L === 'full') t = { positionX: 0, positionY: 0, alignment: 5, rotation: 0, boundsType: 'OBS_BOUNDS_SCALE_INNER', boundsAlignment: 0, boundsWidth: cv.w, boundsHeight: cv.h };
    else if (L === 'reset') t = { positionX: 0, positionY: 0, alignment: 5, rotation: 0, scaleX: 1, scaleY: 1, boundsType: 'OBS_BOUNDS_NONE', cropLeft: 0, cropRight: 0, cropTop: 0, cropBottom: 0 };
    else if (L === 'center') { const s = tf.scaleX || 1; t = { boundsType: 'OBS_BOUNDS_NONE', alignment: 5, rotation: 0, positionX: Math.round((cv.w - sw * s) / 2), positionY: Math.round((cv.h - sh * s) / 2) }; }
    else { const w = sw * s4, h = sh * s4; t = { boundsType: 'OBS_BOUNDS_NONE', alignment: 5, rotation: 0, scaleX: s4, scaleY: s4, positionX: Math.round(L.endsWith('r') ? cv.w - w - mg : mg), positionY: Math.round(L.startsWith('b') ? cv.h - h - mg : mg) }; }
    try { await oreq('SetSceneItemTransform', { sceneName: it.scene, sceneItemId: itemId, sceneItemTransform: t }); const n = await oreq('GetSceneItemTransform', { sceneName: it.scene, sceneItemId: itemId }); tf = n.sceneItemTransform; $('#oe-x', m).value = Math.round(tf.positionX); $('#oe-y', m).value = Math.round(tf.positionY); $('#oe-sc', m).value = Math.round((tf.scaleX || 1) * 100); $('#oe-r', m).value = Math.round(tf.rotation || 0); toast('Layout gesetzt'); } catch (e) { fail(e); }
  });
  m.querySelectorAll('[data-oa]').forEach((b) => b.onclick = async () => {
    const a = b.dataset.oa;
    try {
      if (a === 'dup') { await oreq('DuplicateSceneItem', { sceneName: it.scene, sceneItemId: itemId }); toast('Dupliziert'); }
      if (a === 'ref') { await oreq('PressInputPropertiesButton', { inputName: it.name, propertyName: 'refreshnocache' }); toast('Neu geladen'); return; }
      if (a === 'rm') { if (!(await confirmDlg(`„${it.name}“ aus der Szene entfernen?`, 'Die Quelle selbst bleibt erhalten und kann wieder eingefügt werden.', 'Entfernen'))) return; await oreq('RemoveSceneItem', { sceneName: it.scene, sceneItemId: itemId }); toast('Entfernt'); }
      if (a === 'del') { if (!(await confirmDlg(`„${it.name}“ komplett löschen?`, 'Die Quelle verschwindet aus ALLEN Szenen in OBS. Das lässt sich nicht rückgängig machen.', 'Löschen'))) return; await oreq('RemoveInput', { inputName: it.name }); toast('Gelöscht'); }
      closeLayer(); obsItemsReload();
    } catch (e) { fail(e); }
  });
}

// Audio: Gerät, Versatz, Balance, Spuren
A['obs-aud'] = async (b) => {
  const i = OB.S.inputs.find((x) => x.name === b.dataset.n); if (!i) return; const P = DEVPROP(i.kind);
  let st = {}, devs = null, off = 0, bal = 0.5, tr = null;
  try { const [a, d, o, ba, t] = await Promise.all([oreq('GetInputSettings', { inputName: i.name }).catch(() => ({})), P ? oreq('GetInputPropertiesListPropertyItems', { inputName: i.name, propertyName: P }).catch(() => null) : null, oreq('GetInputAudioSyncOffset', { inputName: i.name }).catch(() => ({})), oreq('GetInputAudioBalance', { inputName: i.name }).catch(() => ({})), oreq('GetInputAudioTracks', { inputName: i.name }).catch(() => null)]);
    st = a.inputSettings || {}; devs = d?.propertyItems || null; off = o.inputAudioSyncOffset || 0; bal = ba.inputAudioBalance ?? 0.5; tr = t?.inputAudioTracks || null; } catch (e) { return fail(e); }
  modal({ title: `${i.name} – Audio`, body: `${devs ? `<label class="f">Gerät<select id="oad">${devs.map((d) => `<option value="${esc(d.itemValue)}"${String(d.itemValue) === String(st[P] ?? '') ? ' selected' : ''}>${esc(d.itemName || 'Standard')}</option>`).join('')}</select></label>` : ''}
    <div class="g2"><label class="f">Versatz (ms) <small>gegen Lippensync-Probleme</small><input id="oao" type="number" value="${off}" min="-950" max="20000" step="10"></label><label class="f">Balance <small>L ↔ R</small><input id="oab" type="range" min="0" max="1" step="0.05" value="${bal}"></label></div>
    ${tr ? `<div class="f">Audiospuren<div class="row" style="gap:12px">${Object.keys(tr).map((k) => `<label class="row" style="gap:6px;font-weight:600"><input type="checkbox" data-tr="${k}" ${tr[k] ? 'checked' : ''} style="width:auto">${k}</label>`).join('')}</div></div>` : ''}`, ok: 'Speichern',
    onOk: async (m) => { const jobs = [];
      if ($('#oad', m) && $('#oad', m).value !== String(st[P] ?? '')) jobs.push(oreq('SetInputSettings', { inputName: i.name, inputSettings: { [P]: $('#oad', m).value } }));
      if (+$('#oao', m).value !== off) jobs.push(oreq('SetInputAudioSyncOffset', { inputName: i.name, inputAudioSyncOffset: +$('#oao', m).value }));
      if (+$('#oab', m).value !== bal) jobs.push(oreq('SetInputAudioBalance', { inputName: i.name, inputAudioBalance: +$('#oab', m).value }));
      if (tr) { const nt = {}; m.querySelectorAll('[data-tr]').forEach((c) => nt[c.dataset.tr] = c.checked); if (JSON.stringify(nt) !== JSON.stringify(tr)) jobs.push(oreq('SetInputAudioTracks', { inputName: i.name, inputAudioTracks: nt })); }
      await Promise.all(jobs); toast(jobs.length ? 'Audio gespeichert ✓' : 'Nichts geändert'); } });
};

// Filter hinzufügen / einstellen / löschen
const FILTERS = [['noise_suppress_filter_v2', 'Rauschunterdrückung', 'a'], ['noise_gate_filter', 'Noise Gate', 'a'], ['compressor_filter', 'Kompressor', 'a'], ['limiter_filter', 'Limiter', 'a'], ['gain_filter', 'Verstärkung', 'a'], ['expander_filter', 'Expander', 'a'], ['basic_eq_filter', '3-Band-Equalizer', 'a'],
  ['color_filter_v2', 'Farbkorrektur', 'v'], ['chroma_key_filter_v2', 'Chroma Key (Greenscreen)', 'v'], ['color_key_filter_v2', 'Farbschlüssel', 'v'], ['crop_filter', 'Zuschneiden', 'v'], ['sharpness_filter_v2', 'Schärfen', 'v'], ['scroll_filter', 'Scrollen', 'v'], ['clut_filter', 'LUT anwenden', 'v'], ['mask_filter_v2', 'Bildmaske', 'v'], ['luma_key_filter_v2', 'Luma Key', 'v'], ['gpu_delay', 'Rendering-Verzögerung', 'v'], ['async_delay_filter', 'Video-Verzögerung (asynchron)', 'v']];
A['obs-fadd'] = () => {
  const srcs = [...(OB.S.allInputs || []).map((x) => x.name), ...OB.S.scenes];
  modal({ title: 'Filter hinzufügen', body: `<label class="f">Quelle oder Szene<select id="ofs">${srcs.map((s) => `<option>${esc(s)}</option>`).join('')}</select></label><label class="f">Filter<select id="ofk"><optgroup label="Audio">${FILTERS.filter((f) => f[2] === 'a').map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</optgroup><optgroup label="Video">${FILTERS.filter((f) => f[2] === 'v').map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</optgroup></select></label><label class="f">Name<input id="ofn" maxlength="60" placeholder="z. B. Rauschunterdrückung"></label>`, ok: 'Hinzufügen',
    onOk: async (m) => { const k = $('#ofk', m).value, n = $('#ofn', m).value.trim() || FILTERS.find((f) => f[0] === k)[1]; await oreq('CreateSourceFilter', { sourceName: $('#ofs', m).value, filterName: n, filterKind: k, filterSettings: {} }); toast(`Filter „${n}“ hinzugefügt`); } });
};
A['obs-fdel'] = async (b) => { if (!(await confirmDlg(`Filter „${b.dataset.f}“ entfernen?`, `Der Filter wird von „${b.dataset.src}“ gelöscht.`, 'Entfernen'))) return; try { await oreq('RemoveSourceFilter', { sourceName: b.dataset.src, filterName: b.dataset.f }); } catch (e) { fail(e); } };
A['obs-fedit'] = async (b) => {
  let f; try { f = await oreq('GetSourceFilter', { sourceName: b.dataset.src, filterName: b.dataset.f }); } catch (e) { return fail(e); }
  const s = f.filterSettings || {}, k = f.filterKind;
  const quick = k === 'gain_filter' ? `<label class="f">Verstärkung (dB)<input id="ofq" type="range" min="-30" max="30" step="0.5" value="${s.db ?? 0}"></label>`
    : k === 'noise_gate_filter' ? `<div class="g2"><label class="f">Schließen unter (dB)<input id="ofq1" type="number" value="${s.close_threshold ?? -32}"></label><label class="f">Öffnen über (dB)<input id="ofq2" type="number" value="${s.open_threshold ?? -26}"></label></div>`
    : k === 'compressor_filter' ? `<div class="g2"><label class="f">Verhältnis<input id="ofq1" type="number" step="0.5" value="${s.ratio ?? 10}"></label><label class="f">Schwelle (dB)<input id="ofq2" type="number" value="${s.threshold ?? -18}"></label></div>`
    : k === 'noise_suppress_filter_v2' ? `<label class="f">Methode<select id="ofq"><option value="speex"${s.method === 'speex' ? ' selected' : ''}>Speex (wenig CPU)</option><option value="rnnoise"${(s.method || 'rnnoise') === 'rnnoise' ? ' selected' : ''}>RNNoise (besser)</option><option value="nvafx_denoiser"${s.method === 'nvafx_denoiser' ? ' selected' : ''}>NVIDIA Rauschentfernung</option></select></label>` : '';
  modal({ title: `Filter „${b.dataset.f}“`, wide: true, body: `${quick}<details ${quick ? '' : 'open'}><summary class="muted" style="cursor:pointer">Alle Einstellungen (JSON)</summary><textarea id="ofj" rows="8" style="width:100%;font-family:var(--mono);font-size:12px;margin-top:8px">${esc(JSON.stringify(s, null, 2))}</textarea></details>`, ok: 'Speichern',
    onOk: async (m) => { let ns; try { ns = JSON.parse($('#ofj', m).value); } catch { throw new Error('Das JSON ist ungültig.'); }
      if (k === 'gain_filter') ns.db = +$('#ofq', m).value; if (k === 'noise_gate_filter') { ns.close_threshold = +$('#ofq1', m).value; ns.open_threshold = +$('#ofq2', m).value; } if (k === 'compressor_filter') { ns.ratio = +$('#ofq1', m).value; ns.threshold = +$('#ofq2', m).value; } if (k === 'noise_suppress_filter_v2') ns.method = $('#ofq', m).value;
      await oreq('SetSourceFilterSettings', { sourceName: b.dataset.src, filterName: b.dataset.f, filterSettings: ns, overlay: false }); toast('Filter gespeichert ✓'); } });
};


// ---- OBS: eigene Dateien als Quelle
const mediaKind = (t) => /^image\//.test(t) && !/svg/.test(t) ? 'image' : /^video\//.test(t) ? 'video' : /^audio\//.test(t) ? 'audio' : '';
const imgSize = (file) => new Promise((res) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { res({ w: im.naturalWidth, h: im.naturalHeight }); URL.revokeObjectURL(u); }; im.onerror = () => res({ w: 800, h: 600 }); im.src = u; });
async function obsCreateFromFile({ sceneName, name, url, type, w, h, loop, fit }) {
  const mk = mediaKind(type);
  if (mk === 'image') {
    await oreq('CreateInput', { sceneName, inputName: name, inputKind: kindFor('browser') || 'browser_source', sceneItemEnabled: true,
      inputSettings: { url, width: w || 800, height: h || 600, css: 'body{background:transparent;margin:0;overflow:hidden}img{width:100vw;height:100vh;object-fit:contain}', shutdown: false } });
  } else {
    await oreq('CreateInput', { sceneName, inputName: name, inputKind: kindFor('media') || 'ffmpeg_source', sceneItemEnabled: true,
      inputSettings: { is_local_file: false, input: url, looping: !!loop, restart_on_activate: true, close_when_inactive: false } });
  }
  if (fit && mk !== 'audio') { setTimeout(async () => { try { const l = (await oreq('_items', { sceneName })).items; const it = l.find((x) => x.name === name); if (it) await layPreset(fit, { scene: sceneName, id: it.id }); } catch {} }, 700); }
}

// ---- OBS: Layout-Editor (Ziehen, Größe, Einrasten – wie in OBS)
OB.lay = { on: false, scene: '', items: [], canvas: { w: 1920, h: 1080 }, sel: null, snap: (() => { try { return localStorage.getItem('gf-obs-snap') !== '0'; } catch { return true; } })(), drag: null, busy: false };
async function layLoad() { if (!OB.lay.on || OB.lay.drag || !obsLive()) return; const sc = ocur(); try { const r = await oreq('_layout', { sceneName: sc }); if (OB.lay.drag) return; OB.lay.scene = sc; OB.lay.items = r.items; OB.lay.canvas = r.canvas; if (OB.lay.sel && !r.items.some((x) => x.id === OB.lay.sel)) OB.lay.sel = null; layDraw(); } catch (e) { toast('Layout: ' + e.message, { err: true }); } }
function layBox(it) {
  const t = it.t; if (!t) return null; const bw = t.boundsType && t.boundsType !== 'OBS_BOUNDS_NONE';
  const w = bw ? t.boundsWidth : t.width, h = bw ? t.boundsHeight : t.height, a = t.alignment ?? 5;
  let x = t.positionX, y = t.positionY; x -= (a & 1) ? 0 : (a & 2) ? w : w / 2; y -= (a & 4) ? 0 : (a & 8) ? h : h / 2;
  return { x, y, w, h, rot: t.rotation || 0, bw, a };
}
function layHost() { const img = $(OB.S?.studio ? '#obpvw' : '#obshot'); return img ? img.parentElement : null; }
function layGeo() { const host = layHost(); if (!host) return null; const W = host.clientWidth, H = host.clientHeight, cv = OB.lay.canvas, ar = cv.w / cv.h; let dw = W, dh = W / ar; if (dh > H) { dh = H; dw = H * ar; } return { host, k: dw / cv.w, ox: (W - dw) / 2, oy: (H - dh) / 2 }; }
function layDraw(guides) {
  $$('.olay').forEach((x) => x.remove()); $('#olaybar')?.remove();
  if (!OB.lay.on || view !== 'obs') return; const g = layGeo(); if (!g) return;
  const ov = document.createElement('div'); ov.className = 'olay'; ov.style.cssText = `left:${g.ox}px;top:${g.oy}px;width:${OB.lay.canvas.w * g.k}px;height:${OB.lay.canvas.h * g.k}px`;
  ov.innerHTML = OB.lay.items.map((it) => { const b = layBox(it); if (!b) return ''; const sel = it.id === OB.lay.sel;
    const ox = (b.a & 1) ? '0%' : (b.a & 2) ? '100%' : '50%', oy = (b.a & 4) ? '0%' : (b.a & 8) ? '100%' : '50%';
    return `<div class="obox${sel ? ' sel' : ''}${it.on ? '' : ' hid'}${it.locked ? ' lk' : ''}" data-lid="${it.id}" style="left:${b.x * g.k}px;top:${b.y * g.k}px;width:${Math.max(4, b.w * g.k)}px;height:${Math.max(4, b.h * g.k)}px;${b.rot ? `transform:rotate(${b.rot}deg);transform-origin:${ox} ${oy}` : ''}"><span>${it.locked ? '🔒 ' : ''}${esc(it.name)}</span>${sel && !it.locked ? ['nw', 'ne', 'sw', 'se'].map((c) => `<i class="oh ${c}" data-h="${c}"></i>`).join('') : ''}</div>`; }).join('')
    + (guides || []).map((gd) => gd.v != null ? `<b class="oguide v" style="left:${gd.v * g.k}px"></b>` : `<b class="oguide h" style="top:${gd.h * g.k}px"></b>`).join('');
  g.host.appendChild(ov);
  const it = OB.lay.items.find((x) => x.id === OB.lay.sel), b = it && layBox(it);
  const bar = document.createElement('div'); bar.id = 'olaybar'; bar.className = 'olaybar';
  bar.innerHTML = it ? `<b>${esc(it.name)}</b>${b ? `<small class="muted">${Math.round(b.x)}, ${Math.round(b.y)} · ${Math.round(b.w)}×${Math.round(b.h)}</small>` : ''}
    <span class="row" style="gap:4px;margin-left:auto">${[['full', '⛶', 'Vollbild'], ['fit', '▣', 'Einpassen (Seitenverhältnis)'], ['center', '◎', 'Mitte'], ['tl', '◰', 'Oben links'], ['tr', '◳', 'Oben rechts'], ['bl', '◱', 'Unten links'], ['br', '◲', 'Unten rechts'], ['reset', '↺', 'Originalgröße']].map(([v, l, t]) => `<button class="btn sm ghost icon" data-act="lay-p" data-v="${v}" title="${t}">${l}</button>`).join('')}
    <button class="btn sm ghost icon" data-act="lay-z" data-d="1" title="Eine Ebene nach vorne">▲</button><button class="btn sm ghost icon" data-act="lay-z" data-d="-1" title="Eine Ebene nach hinten">▼</button>
    <button class="btn sm ghost icon" data-act="lay-vis" title="${it.on ? 'Ausblenden' : 'Einblenden'}">${it.on ? '👁' : '🚫'}</button><button class="btn sm ghost icon" data-act="lay-lock" title="${it.locked ? 'Entsperren' : 'Sperren'}">${it.locked ? '🔒' : '🔓'}</button><button class="btn sm ghost" data-act="lay-edit">⚙ Mehr</button></span>`
    : `<small class="muted">Quelle anklicken · Alt+Klick = Quelle darunter · Name in „Quellen“ anklicken · ziehen = verschieben · Ecken = Größe (Shift = frei) · Pfeiltasten = 1 px (Shift 10 px) · Doppelklick = bearbeiten</small><label class="row" style="gap:8px;margin-left:auto;font-size:12px;font-weight:600;flex-wrap:nowrap"><span class="switch"><input type="checkbox" id="osnap" ${OB.lay.snap ? 'checked' : ''}><span></span></span>Einrasten</label>`;
  g.host.closest('.card').appendChild(bar);
  const sn = $('#osnap'); if (sn) sn.onchange = () => { OB.lay.snap = sn.checked; try { localStorage.setItem('gf-obs-snap', sn.checked ? '1' : '0'); } catch {} };
  ov.onpointerdown = layDown; ov.ondblclick = (e) => { const el = e.target.closest('[data-lid]'); if (el) { const x = OB.lay.items.find((i) => i.id === +el.dataset.lid); if (x) obsEditSource({ ...x, scene: OB.lay.scene }); } };
}
let layT = 0;
function layDown(e) {
  let el = e.target.closest('[data-lid]'); if (!el) { OB.lay.sel = null; layDraw(); return; }
  if (e.altKey && !e.target.dataset.h) { // Alt-Klick: die Quelle darunter auswählen
    const st = document.elementsFromPoint(e.clientX, e.clientY).map((x) => x.closest?.('[data-lid]')).filter((x, i, a) => x && a.indexOf(x) === i);
    const cur = st.findIndex((x) => +x.dataset.lid === OB.lay.sel); el = st[(cur + 1) % st.length] || el; OB.lay.sel = +el.dataset.lid; layDraw(); return; }
  const it = OB.lay.items.find((x) => x.id === +el.dataset.lid); if (!it) return;
  if (OB.lay.sel !== it.id) { OB.lay.sel = it.id; layDraw(); }
  if (it.locked || !it.t) return;
  e.preventDefault(); const g = layGeo(), b = layBox(it), h = e.target.dataset.h || null;
  if (h && b.rot) { toast('Gedrehte Quellen bitte über ⚙ Mehr skalieren.', { err: true }); return; }
  OB.lay.drag = { it, h, sx: e.clientX, sy: e.clientY, b0: { ...b }, t0: { ...it.t }, k: g.k };
  const mv = (ev) => layMove(ev), up = (ev) => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); layUp(ev); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
}
function laySnap(v, size, cvs, thr, out, axis) {
  if (!OB.lay.snap) return v;
  const cands = [[0, 0], [cvs / 2, size / 2], [cvs, size]]; // Kante links/oben, Mitte, rechts/unten
  for (const [line, off] of cands) for (const edge of [0, size / 2, size]) { if (Math.abs(v + edge - line) < thr) { out.push(axis === 'x' ? { v: line } : { h: line }); return line - edge; } }
  return v;
}
function layMove(ev) {
  const d = OB.lay.drag; if (!d) return; const cv = OB.lay.canvas, dx = (ev.clientX - d.sx) / d.k, dy = (ev.clientY - d.sy) / d.k, thr = 8 / d.k, gd = [];
  const t = d.it.t, b0 = d.b0; let nb;
  if (!d.h) { const nx = laySnap(b0.x + dx, b0.w, cv.w, thr, gd, 'x'), ny = laySnap(b0.y + dy, b0.h, cv.h, thr, gd, 'y');
    nb = { ...b0, x: nx, y: ny }; t.positionX = d.t0.positionX + (nx - b0.x); t.positionY = d.t0.positionY + (ny - b0.y); d.pay = { positionX: t.positionX, positionY: t.positionY }; }
  else { const ar = b0.w / b0.h, left = d.h.includes('w'), top = d.h.includes('n');
    let w = Math.max(8, left ? b0.w - dx : b0.w + dx), hh = Math.max(8, top ? b0.h - dy : b0.h + dy);
    if (!ev.shiftKey) { if (Math.abs(dx) * (b0.h / b0.w) > Math.abs(dy)) hh = w / ar; else w = hh * ar; }
    let x = left ? b0.x + b0.w - w : b0.x, y = top ? b0.y + b0.h - hh : b0.y;
    if (OB.lay.snap) { const ex = left ? x : x + w, ey = top ? y : y + hh; for (const line of [0, cv.w / 2, cv.w]) if (Math.abs(ex - line) < thr) { if (left) { x = line; w = b0.x + b0.w - line; } else w = line - x; gd.push({ v: line }); if (!ev.shiftKey) { hh = w / ar; if (top) y = b0.y + b0.h - hh; } break; }
      for (const line of [0, cv.h / 2, cv.h]) if (ev.shiftKey && Math.abs(ey - line) < thr) { if (top) { y = line; hh = b0.y + b0.h - line; } else hh = line - y; gd.push({ h: line }); break; } }
    nb = { ...b0, x, y, w, h: hh };
    const cw = (d.t0.sourceWidth - (d.t0.cropLeft || 0) - (d.t0.cropRight || 0)) || 1, ch = (d.t0.sourceHeight - (d.t0.cropTop || 0) - (d.t0.cropBottom || 0)) || 1;
    d.pay = { alignment: 5, positionX: x, positionY: y }; t.alignment = 5; t.positionX = x; t.positionY = y;
    if (b0.bw) { d.pay.boundsWidth = w; d.pay.boundsHeight = hh; t.boundsWidth = w; t.boundsHeight = hh; } else { d.pay.scaleX = w / cw; d.pay.scaleY = hh / ch; t.scaleX = d.pay.scaleX; t.scaleY = d.pay.scaleY; t.width = w; t.height = hh; } }
  layDraw(gd);
  const now = Date.now(); if (now - layT > 70 && !OB.lay.busy) { layT = now; laySend(); }
}
function laySend() { const d = OB.lay.drag; if (!d?.pay) return Promise.resolve(); OB.lay.busy = true; const pay = d.pay; return oreq('SetSceneItemTransform', { sceneName: OB.lay.scene, sceneItemId: d.it.id, sceneItemTransform: pay }).catch(fail).finally(() => { OB.lay.busy = false; }); }
async function layUp() { const d = OB.lay.drag; if (!d) return; if (d.pay) await laySend(); OB.lay.drag = null; layDraw(); setTimeout(layLoad, 250); }
async function layPreset(L, target) {
  const sc = target?.scene || OB.lay.scene, id = target?.id || OB.lay.sel; if (!id) return;
  const cv = OB.lay.canvas?.w ? OB.lay.canvas : (OB.S?.canvas || { w: 1920, h: 1080 });
  let tf = OB.lay.items.find((x) => x.id === id && OB.lay.scene === sc)?.t; if (!tf) tf = (await oreq('GetSceneItemTransform', { sceneName: sc, sceneItemId: id })).sceneItemTransform;
  const sw = (tf.sourceWidth - (tf.cropLeft || 0) - (tf.cropRight || 0)) || cv.w, sh = (tf.sourceHeight - (tf.cropTop || 0) - (tf.cropBottom || 0)) || cv.h, mg = Math.round(cv.w * 0.02), s4 = (cv.w * 0.25) / sw; let t;
  if (L === 'full') t = { positionX: 0, positionY: 0, alignment: 5, rotation: 0, boundsType: 'OBS_BOUNDS_STRETCH', boundsAlignment: 0, boundsWidth: cv.w, boundsHeight: cv.h };
  else if (L === 'fit') t = { positionX: 0, positionY: 0, alignment: 5, rotation: 0, boundsType: 'OBS_BOUNDS_SCALE_INNER', boundsAlignment: 0, boundsWidth: cv.w, boundsHeight: cv.h };
  else if (L === 'reset') t = { positionX: 0, positionY: 0, alignment: 5, rotation: 0, scaleX: 1, scaleY: 1, boundsType: 'OBS_BOUNDS_NONE' };
  else if (L === 'center') { const b = layBox({ t: tf }); t = { alignment: 5, positionX: Math.round((cv.w - b.w) / 2), positionY: Math.round((cv.h - b.h) / 2) }; }
  else { const w = sw * s4, h = sh * s4; t = { boundsType: 'OBS_BOUNDS_NONE', alignment: 5, rotation: 0, scaleX: s4, scaleY: s4, positionX: Math.round(L.endsWith('r') ? cv.w - w - mg : mg), positionY: Math.round(L.startsWith('b') ? cv.h - h - mg : mg) }; }
  await oreq('SetSceneItemTransform', { sceneName: sc, sceneItemId: id, sceneItemTransform: t }); if (OB.lay.on) layLoad();
}
A['lay-toggle'] = () => { OB.lay.on = !OB.lay.on; OB.lay.sel = null; const b = $('#olaybtn'); if (b) { b.classList.toggle('p', OB.lay.on); b.innerHTML = OB.lay.on ? '✓ Fertig' : '✥ Anordnen'; } if (OB.lay.on) { if (!OB.shotOn) { OB.shotOn = true; const so = $('#obshoton'); if (so) so.checked = true; obsPreview(true); } layLoad(); } else layDraw(); };
A['lay-p'] = (b) => layPreset(b.dataset.v).catch(fail);
A['lay-z'] = async (b) => { const it = OB.lay.items.find((x) => x.id === OB.lay.sel); if (!it) return; const max = Math.max(...OB.lay.items.map((x) => x.index)); const to = Math.max(0, Math.min(max, it.index + +b.dataset.d)); if (to === it.index) return; try { await oreq('SetSceneItemIndex', { sceneName: OB.lay.scene, sceneItemId: it.id, sceneItemIndex: to }); layLoad(); obsItemsReload(); } catch (e) { fail(e); } };
A['lay-vis'] = async () => { const it = OB.lay.items.find((x) => x.id === OB.lay.sel); if (!it) return; try { await oreq('SetSceneItemEnabled', { sceneName: OB.lay.scene, sceneItemId: it.id, sceneItemEnabled: !it.on }); it.on = !it.on; layDraw(); } catch (e) { fail(e); } };
A['lay-lock'] = async () => { const it = OB.lay.items.find((x) => x.id === OB.lay.sel); if (!it) return; try { await oreq('SetSceneItemLocked', { sceneName: OB.lay.scene, sceneItemId: it.id, sceneItemLocked: !it.locked }); it.locked = !it.locked; layDraw(); } catch (e) { fail(e); } };
A['lay-pick'] = (b) => { if (!OB.lay.on || OB.lay.scene !== b.dataset.sc) return; OB.lay.sel = +b.dataset.id; layDraw(); };
A['lay-edit'] = () => { const it = OB.lay.items.find((x) => x.id === OB.lay.sel); if (it) obsEditSource({ ...it, scene: OB.lay.scene }); };
document.addEventListener('keydown', (e) => {
  if (view !== 'obs' || !OB.lay.on || !OB.lay.sel || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || $('.ov')) return;
  const it = OB.lay.items.find((x) => x.id === OB.lay.sel); if (!it?.t || it.locked) return;
  const st = e.shiftKey ? 10 : 1, m = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key];
  if (e.key === 'Escape') { OB.lay.sel = null; layDraw(); return; }
  if (!m) return; e.preventDefault(); e.stopImmediatePropagation();
  it.t.positionX += m[0]; it.t.positionY += m[1]; layDraw();
  clearTimeout(OB.lay.nt); OB.lay.nt = setTimeout(() => oreq('SetSceneItemTransform', { sceneName: OB.lay.scene, sceneItemId: it.id, sceneItemTransform: { positionX: it.t.positionX, positionY: it.t.positionY } }).catch(fail), 120);
}, true);
addEventListener('resize', () => { if (OB.lay.on) layDraw(); });
setInterval(() => { if (view === 'obs' && OB.lay.on && !OB.lay.drag && document.visibilityState === 'visible') layLoad(); }, 4000);

// ---- OBS: fester Link (Browser-Quelle in OBS, kein Dock nötig)
OB.key = null;
async function obsKeyLoad() { try { OB.key = await api('/obs/key'); } catch { OB.key = null; } const c = $('#obkey'); if (c) c.innerHTML = obsKeyHtml(); obsPaint(); }
function obsKeyHtml() {
  const k = OB.key; if (!k) return '';
  const own = isOwner();
  return `<div class="card" style="margin-top:18px"><div class="hd"><h3>🔗 Fester OBS-Link <span class="pill" style="color:var(--gr);font-size:11px">empfohlen</span></h3>${own ? `<label class="row" style="gap:8px;font-size:13px;font-weight:600;flex-wrap:nowrap"><span class="switch"><input type="checkbox" id="obpause" ${k.paused ? '' : 'checked'}><span></span></span>Fernsteuerung ${k.paused ? 'pausiert' : 'aktiv'}</label>` : ''}</div><div class="bd" style="display:grid;gap:12px">
    <p class="muted" style="margin:0">Einmal erzeugen, als <b>Browser-Quelle</b> in OBS einfügen – fertig. Die Verbindung startet dann automatisch mit OBS, unsichtbar im Hintergrund. Kein Dock, kein Login, nichts mehr öffnen.</p>
    ${k.exists ? `<div class="row" style="justify-content:space-between"><span>✅ Link aktiv · erzeugt ${ago(k.created_at)}${k.created_by ? ' von ' + esc(k.created_by) : ''}</span>${own ? `<span class="row"><button class="btn sm" data-act="obk-new">Neu erzeugen</button><button class="btn sm danger" data-act="obk-del">Sperren</button></span>` : ''}</div>`
      : own ? `<button class="btn p" data-act="obk-new" style="justify-self:start">Link erzeugen</button>` : '<span class="muted">Noch kein Link. Ein Owner kann ihn hier erzeugen.</span>'}
    ${k.paused ? '<small style="color:var(--or)">Pausiert: Niemand kann OBS steuern, bis ein Owner wieder auf „aktiv“ stellt.</small>' : ''}
  </div></div>`;
}
A['obk-new'] = () => modal({ title: 'Festen OBS-Link erzeugen', body: `<p class="muted" style="margin:0 0 12px">Trag hier das Passwort aus OBS (Werkzeuge → WebSocket-Servereinstellungen) ein. Es wird <b>nur in den Link</b> geschrieben und nie an den Server geschickt.${OB.key?.exists ? ' <b>Der alte Link hört sofort auf zu funktionieren.</b>' : ''}</p>
  <label class="f">OBS-WebSocket-Passwort<input id="okpw" type="password" autocomplete="off"></label><label class="f">Port<input id="okport" type="number" value="4455" min="1" max="65535"></label>
  <label class="row" style="gap:10px;font-weight:600;align-items:flex-start;flex-wrap:nowrap"><input type="checkbox" id="okcap" style="width:auto;margin-top:3px"><span>Aufnahme-Quellen erlauben<br><small class="muted" style="font-weight:500">Team darf Bildschirm-, Fenster-, Spiel- und Kameraquellen anlegen/ändern. Nur anhaken, wenn G_Fragger einverstanden ist.</small></span></label>`, ok: 'Erzeugen',
  onOk: async (m) => { const pw = $('#okpw', m).value, port = +$('#okport', m).value || 4455; const r = await api('/obs/key', { method: 'POST' });
    const h = new URLSearchParams({ key: r.key, hidden: '1' }); if (pw) h.set('pw', pw); if ($('#okcap', m).checked) h.set('cap', '1'); if (port !== 4455) h.set('port', String(port));
    const link = `${location.origin}/admin/obs#${h.toString()}`; await obsKeyLoad();
    setTimeout(() => modal({ title: 'Dein fester OBS-Link', body: `<div class="cta-bc" style="margin-bottom:14px">${I.shield}<div><b>Wie ein Schlüssel behandeln</b><span>Wer den Link hat, kann OBS mit dem Panel verbinden. Nicht teilen, nicht im Stream zeigen. Er wird nur jetzt angezeigt.</span></div></div>
      <div class="row" style="flex-wrap:nowrap;gap:8px"><input id="oklink" readonly value="${esc(link)}" style="font-family:var(--mono);font-size:12px"><button type="button" class="btn p" id="okcopy">${I.copy}Kopieren</button></div>
      <ol class="obsteps" style="margin-top:16px"><li>In OBS bei <b>Quellen</b> auf <b>+</b> → <b>Browser</b> → Name <code>Panel-Brücke</code> → OK.</li>
      <li>Bei <b>URL</b> den Link einfügen. Breite <code>10</code>, Höhe <code>10</code>.</li>
      <li>„Quelle herunterfahren, wenn nicht sichtbar“ muss <b>aus</b> sein (ist es normal). OK.</li>
      <li>Die Quelle ist unsichtbar. Am besten in eine eigene Szene packen (z. B. <code>⚙ Technik</code>) – sie läuft trotzdem immer mit.</li></ol>`, ok: 'Fertig', cancel: false }), 50); } });
A['obk-del'] = async () => { if (!(await confirmDlg('OBS-Link sperren?', 'Die Browser-Quelle in OBS kann sich dann nicht mehr verbinden. Das Dock funktioniert weiter.', 'Sperren'))) return; try { await api('/obs/key', { method: 'DELETE' }); toast('Link gesperrt'); obsKeyLoad(); } catch (e) { fail(e); } };
document.addEventListener('change', async (e) => { if (e.target.id !== 'obpause') return; const paused = !e.target.checked; try { await api('/obs/pause', { method: 'PUT', body: { paused } }); toast(paused ? 'Fernsteuerung pausiert' : 'Fernsteuerung aktiv'); await obsKeyLoad(); if (!paused) { obsClose(); obsConnect(); } } catch (er) { e.target.checked = !e.target.checked; fail(er); } });
document.addEventListener('click', async (e) => { if (e.target.id !== 'okcopy') return; const v = $('#oklink').value; try { await navigator.clipboard.writeText(v); e.target.textContent = '✓ Kopiert'; } catch { $('#oklink').select(); } });

boot();

})();
