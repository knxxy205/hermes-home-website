// Hermes Home phone simulation. Every value below is a local fixture: nothing reaches a shell,
// a server, an AI provider or an account. Dynamic text is always escaped before it is rendered.
const demo = document.querySelector('#demo');
const sim = document.querySelector('#sim');
const BASE = sim.dataset.base;
let en = sim.dataset.lang === 'en';
const tr = (id, e) => (en ? e : id);
const icon = name => `${BASE}image/app/${name}.svg`;
const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const one = (name, size, cls = '') => `<img class="ic ${cls}" src="${icon(name)}" width="${size}" height="${size}" alt="" draggable="false">`;
// Companion art is stacked like CompanionArt in the app: body, then face or prop layers on top.
const LAYERS = {
  'pal-server': [['pal-server', 'pal-server-light'], ['pal-server-face']],
  'pal-folder': [['pal-folder'], ['pal-paper'], ['pal-pocket']],
  'pal-hermes': [['pal-hermes', 'pal-hermes-light'], ['pal-plane', 'pal-plane-light']],
  'pal-gift': [['pal-gift', 'pal-gift-light'], ['pal-lid']],
};
const img = (name, size = 24, cls = '') => {
  const layers = LAYERS[name];
  if (!layers) return one(name, size, cls);
  const light = typeof state !== 'undefined' && state.theme === 'light';
  return `<span class="ic pal-stack ${cls}">${layers.map(([dark, day]) => one(light && day ? day : dark, size)).join('')}</span>`;
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(done => setTimeout(done, reduced ? Math.min(ms, 120) : ms));

// ---------- Fixtures ----------
const HOST = 'demo.local';
const state = {
  tab: 'home',
  termView: 'hosts',
  hosts: [
    { name: 'Home Lab (Wi-Fi)', addr: `demo@${HOST}:22`, art: 'pal-house' },
    { name: 'Di luar (Tailscale)', addr: 'demo@100.64.0.10:22', art: 'pal-cloud' },
  ],
  hostQuery: '',
  theme: 'dark',
  themeChoice: 'system',
  cpu: 27,
  containers: [
    { name: 'web', image: 'nginx:alpine', up: true, ports: '8080 → 80', since: '3 hari' },
    { name: 'db', image: 'mariadb:11', up: true, ports: '3306', since: '3 hari' },
    { name: 'cache', image: 'redis:7', up: true, ports: '6379', since: '1 hari' },
    { name: 'backup', image: 'restic/restic', up: false, ports: '—', since: '' },
    { name: 'media', image: 'jellyfin/jellyfin', up: false, ports: '8096', since: '' },
  ],
  services: [{ name: 'Portainer', port: 9000 }, { name: 'AdGuard Home', port: 3001 }],
  files: {
    backups: { 'db-2026-12-18.sql.gz': { size: '48 MB' }, 'notes.txt': { size: '1 KB', text: 'Backup terakhir  09:30 WIB\nStatus           OK\nTujuan           /mnt/backup' } },
    data: { 'config.json': { size: '2 KB', text: '{\n  "site": "demo",\n  "cache": true,\n  "port": 8080\n}' } },
    logs: { 'web.log': { size: '12 KB', text: '09:41  GET /       200\n09:42  GET /faq    200\n09:44  GET /login  302\n09:45  GET /api    200' }, 'backup.log': { size: '4 KB', text: '09:30  restic backup selesai\n09:30  1.204 file, 0 error' } },
    'compose.yaml': { size: '2 KB', text: 'services:\n  web:\n    image: nginx:alpine\n    ports: ["8080:80"]\n  db:\n    image: mariadb:11\n  cache:\n    image: redis:7' },
    'README.md': { size: '1 KB', text: '# Demo\n\nServer contoh untuk simulasi Hermes Home.\nSemua data di sini palsu.' },
    'server.conf': { size: '1 KB', text: 'listen 8080\nroot /srv/demo/www\ngzip on' },
    'start.sh': { size: '1 KB', text: '#!/bin/sh\ndocker compose up -d\necho "Siap!"' },
  },
  cwd: [],
  query: '',
  sessions: [{ name: 'bash', lines: [] }],
  session: 0,
  history: [],
  fontSize: 13,
  mode: 'provider',
  messages: [],
  draft: '',
  provider: 'chatgpt',
  model: 'gpt-6-luna',
  agentModel: 'coding',
  workdir: '',
  effort: 'default',
  permission: 'supervised',
  chatgpt: false,
  custom: [{ name: 'Server kustom', url: `http://${HOST}:8000/v1` }],
  results: {},
  board: [],
  usage: {},
  lock: false,
  page: [],
};
const providers = [
  { id: 'chatgpt', name: 'ChatGPT · Codex', logo: 'logo-openai', models: ['gpt-6-luna', 'gpt-6-sol', 'gpt-6.3-astra', 'gpt-5.6-luna'] },
  { id: 'claude', name: 'Claude', logo: 'logo-claude', models: ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'] },
  { id: 'gemini', name: 'Google Gemini', logo: 'logo-gemini', models: ['gemini-2.5-pro', 'gemini-2.5-flash'] },
  { id: 'openrouter', name: 'OpenRouter', logo: 'logo-openrouter', models: ['openrouter/auto', 'deepseek/deepseek-chat'] },
  { id: '9router', name: '9Router', logo: 'pal-route', models: ['cx/gpt-6-luna', 'cc/claude-sonnet-5-5'] },
  { id: 'custom', name: 'Server kustom', logo: 'pal-server-mini', models: ['hermes-3-llama-3.1-8b'] },
];
const provider = id => providers.find(p => p.id === id);
const latency = { 'gpt-6-luna': 1100, 'gpt-6-sol': 2600, 'gpt-6.3-astra': 1800, 'gpt-5.6-luna': 1400, 'claude-opus-5-5': 2300, 'claude-sonnet-5-5': 1500, 'claude-haiku-5-5': 800, 'gemini-2.5-pro': 2100, 'gemini-2.5-flash': 900 };

// ---------- Helpers ----------
const fmtMs = ms => `${(ms / 1000).toFixed(1)} s`;
const running = () => state.containers.filter(c => c.up).length;
const folder = path => path.reduce((node, name) => node[name], state.files);
const isFile = node => node && typeof node.size === 'string';
function fileIcon(name) {
  const ext = name.split('.').pop().toLowerCase();
  return { yaml: 'file-config', yml: 'file-config', conf: 'file-config', json: 'file-config', sh: 'file-script', log: 'file-log', gz: 'file-archive', sql: 'file-database', md: 'pal-doc', txt: 'pal-doc' }[ext] || 'file-other';
}
function toast(text) {
  const el = document.createElement('div');
  el.className = 'sim-toast';
  el.setAttribute('role', 'status');
  el.textContent = text;
  sim.append(el);
  setTimeout(() => el.remove(), reduced ? 1600 : 2400);
}

// ---------- Layers (sheet, dialog) ----------
let layer = null;
function closeLayer() {
  layer?.remove();
  layer = null;
}
function openSheet(html, label) {
  closeLayer();
  layer = document.createElement('div');
  layer.className = 'sim-layer';
  layer.innerHTML = `<div class="scrim" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(label)}"><span class="grab" aria-hidden="true"></span>${html}</div>`;
  sim.append(layer);
  layer.querySelector('button, input')?.focus({ preventScroll: true });
}
function openDialog(html, label, kind = '') {
  closeLayer();
  layer = document.createElement('div');
  layer.className = `sim-layer center ${kind}`;
  layer.innerHTML = `<div class="scrim" data-act="close"></div><div class="dialog ${kind}" role="${kind ? 'dialog' : 'alertdialog'}" aria-modal="true" aria-label="${esc(label)}">${html}</div>`;
  sim.append(layer);
  layer.querySelector('input, .dialog button:last-child')?.focus({ preventScroll: true });
}
function confirmDialog({ art, title, text, command, ok, danger, onOk }) {
  openDialog(`<div class="dlg-art">${img(art, 52)}</div><h3>${esc(title)}</h3><p>${esc(text)}</p>
    ${command ? `<div class="cmd"><span>$</span><code>${esc(command)}</code></div>` : ''}
    <div class="dlg-actions"><button type="button" class="text" data-act="close">${tr('Batal', 'Cancel')}</button><button type="button" class="${danger ? 'danger' : 'primary'}" data-act="confirm">${esc(ok)}</button></div>`, title);
  layer.querySelector('[data-act="confirm"]').addEventListener('click', () => { closeLayer(); onOk(); });
}

// ---------- Navigation ----------
const tabs = [['terminal', 'tab-terminal', 'Terminal', 'Terminal'], ['files', 'tab-files', 'Berkas', 'Files'], ['home', 'tab-home', 'Beranda', 'Home'], ['chat', 'tab-chat', 'Hermes', 'Hermes'], ['settings', 'tab-settings', 'Setelan', 'Settings']];
function nav() {
  return `<nav class="sim-nav" aria-label="${tr('Navigasi app', 'App navigation')}">${tabs.map(([id, art, idn, eng]) =>
    `<button type="button" data-act="tab" data-arg="${id}" ${state.tab === id ? 'aria-current="page"' : ''}>${img(art, 28)}<span>${tr(idn, eng)}</span></button>`).join('')}</nav>`;
}
function go(tab) {
  if (state.tab !== tab && tab === 'settings') state.page = [];
  state.tab = tab;
  closeLayer();
  render();
}

// ---------- Home ----------
const RAM = [2.6, 3.7];
const DISK = [7.0, 50.0];
let upSeconds = 3 * 86400 + 2 * 3600 + 14 * 60 + 5;
const clock = () => [upSeconds / 3600 % 24, upSeconds / 60 % 60, upSeconds % 60].map(n => String(Math.floor(n)).padStart(2, '0')).join(':');
const pct = ([used, total]) => Math.round(used / total * 100);
function meter(fraction, ring, large = false) {
  if (ring) {
    const size = large ? 70 : 29, stroke = large ? 6 : 4, r = (size - stroke) / 2, c = 2 * Math.PI * r;
    return `<svg class="meter ring ${large ? 'lg' : ''}" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${stroke}" class="track-c"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${stroke}" stroke-linecap="round" class="mark-c" stroke-dasharray="${(c * fraction).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>`;
  }
  const w = large ? 70 : 42, h = large ? 70 : 29, step = w / 7, sw = step * .64;
  const bars = Array.from({ length: 7 }, (_, i) => {
    const x = step * (i + .5), bottom = h - step / 2, height = h * (.15 + i * .115);
    const portion = Math.min(1, Math.max(0, fraction * 7 - i));
    return `<line x1="${x}" y1="${bottom}" x2="${x}" y2="${bottom - height}" class="track-c" stroke-width="${sw}" stroke-linecap="round"/>${portion > 0 ? `<line x1="${x}" y1="${bottom}" x2="${x}" y2="${bottom - height * portion}" class="mark-c" stroke-width="${sw}" stroke-linecap="round"/>` : ''}`;
  }).join('');
  return `<svg class="meter bars ${large ? 'lg' : ''}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${bars}</svg>`;
}
function home() {
  const up = running();
  const light = state.theme === 'light';
  return `<header class="bar center"><span class="hdr-ic">${img('pal-server-mini', 28)}</span><div><h2>${tr('Beranda', 'Home')}</h2><small>demo@${HOST}:22</small></div><button type="button" class="hdr-ic" data-act="refresh" aria-label="${tr('Muat ulang', 'Refresh')}">${img('pal-refresh', 28)}</button></header>
  <div class="scroll">
    <div class="sim-hero">
      ${img(light ? 'sky-day' : 'sky-night', 365, 'sim-sky')}
      ${img('pal-server', 124, 'sim-art')}
      <div class="hero-top">${img('pal-terminal', 40)}<span class="grow"><b>${tr('SSH aktif', 'SSH connected')}</b><small>${tr('Diperbarui 09.41', 'Updated 9:41')}</small></span>
        <button type="button" class="hero-go" data-act="tab" data-arg="terminal" aria-label="${tr('Buka Terminal', 'Open Terminal')}">↗</button></div>
      <span class="hero-label">${tr('Penggunaan CPU', 'CPU usage')}</span><span class="hero-value" data-cpu>${state.cpu}%</span>
    </div>
    <div class="tiles">
      ${tile('ram', 'pal-server-mini', 'RAM', `${pct(RAM)}%`, `${RAM[0].toFixed(1)} / ${RAM[1].toFixed(1)} GiB`, meter(RAM[0] / RAM[1], false))}
      ${tile('disk', 'pal-folder-mini', 'Disk /', `${pct(DISK)}%`, `${DISK[0].toFixed(1)} / ${DISK[1].toFixed(1)} GiB`, meter(DISK[0] / DISK[1], true))}
      ${tile('uptime', 'pal-house', 'Uptime', tr(`${Math.floor(upSeconds / 86400)} hari`, `${Math.floor(upSeconds / 86400)} days`), `<span data-clock>${clock()}</span>`, '')}
      ${tile('docker', 'pal-container', 'Docker', `${up}/${state.containers.length}`, tr('Container aktif', 'Running containers'), '')}
    </div>
    <button type="button" class="card row svc" data-act="services">${img('pal-world', 36)}<span class="grow"><b>${tr('Layanan web', 'Web services')}</b><small>${state.services.length ? tr(`${state.services.length} pintasan · Ketuk panel untuk buka di browser`, `${state.services.length} shortcuts · Tap a panel to open in your browser`) : tr('Tambah pintasan untuk membuka panel server di browser HP.', 'Add a shortcut to open a server dashboard in your browser.')}</small></span><span class="plus-circle">${img('pal-plus', 24)}</span></button>
    <h3 class="section">${tr('Perintah cepat', 'Quick commands')}</h3>
    <div class="quick">${[['Sys Info', 'uname -sr && uptime'], ['Docker PS', 'docker ps'], ['Disk Space', 'df -h /']].map(([n, c]) => `<button type="button" class="chip" data-act="quick" data-arg="${esc(c)}">${n}</button>`).join('')}</div>
  </div>`;
}
const tile = (id, art, title, value, sub, mark) => `<button type="button" class="tile" data-act="${id === 'docker' ? 'docker' : 'metric'}" data-arg="${id}"><span class="tile-top">${img(art, 28)}<b>${title}</b><span class="chev-s">›</span></span><span class="tile-mid"><span class="tile-value">${value}</span>${mark}</span><small>${sub}</small></button>`;
function metric(id) {
  const close = `<button type="button" class="tonal wide tall" data-act="close">${tr('Tutup', 'Close')}</button>`;
  if (id === 'uptime') {
    openDialog(`<div class="dlg-title">${img('pal-house', 56)}<h3>Uptime</h3></div><p class="dlg-lead">${tr('Waktu sejak server menyala', 'Time since server started')}</p>
      <div class="well"><b class="well-big">${tr(`${Math.floor(upSeconds / 86400)} hari`, `${Math.floor(upSeconds / 86400)} days`)}</b><span class="well-clock" data-clock>${clock()}</span><small>${tr('Jam · Menit · Detik', 'Hours · Minutes · Seconds')}</small></div>${close}`, 'Uptime', 'form');
    return;
  }
  const disk = id === 'disk';
  const v = disk ? DISK : RAM;
  openDialog(`<div class="dlg-title">${img(disk ? 'pal-folder' : 'pal-server', 60)}<h3>${disk ? 'Disk /' : 'RAM'}</h3></div>
    <div class="well row">${meter(v[0] / v[1], disk, true)}<span><b class="well-big">${pct(v)}%</b><small>${tr('Terpakai dari', 'Used out of')} ${v[1].toFixed(1)} GiB</small></span></div>
    <div class="fact-line">${img('pal-used', 24)}<span>${tr('Terpakai', 'Used')}: ${v[0].toFixed(1)} GiB</span></div>
    <div class="fact-line">${img('pal-tick', 24)}<b>${tr('Tersedia', 'Available')}: ${(v[1] - v[0]).toFixed(1)} GiB</b></div>${close}`, disk ? 'Disk' : 'RAM', 'form');
}
function services() {
  openSheet(`<div class="sheet-head">${img('pal-world', 40)}<h3>${tr('Layanan web', 'Web services')}</h3></div>
    ${state.services.map(s => `<button type="button" class="list-row" data-act="service" data-arg="${esc(s.name)}">${img('pal-world', 30)}<span class="grow"><b>${esc(s.name)}</b><small>http://${HOST}:${s.port}</small></span><span class="chev">›</span></button>`).join('')}
    <p class="note">${tr('Di app, pintasan ini membuka panel di browser HP.', 'In the app, a shortcut opens the panel in the phone browser.')}</p>`, tr('Layanan web', 'Web services'));
}

// ---------- Docker ----------
let dockerFilter = 'all';
let dockerQuery = '';
function docker() {
  const list = state.containers.filter(c => (dockerFilter === 'all' || (dockerFilter === 'up') === c.up) && (c.name + c.image).includes(dockerQuery.toLowerCase()));
  const down = state.containers.length - running();
  openDialog(`<div class="dock-head">${img('pal-server', 60)}<span class="grow"><h3>Docker · ${state.containers.length}</h3><small>${tr(`${running()} aktif · ${down} tidak aktif`, `${running()} running · ${down} stopped`)}</small></span><button type="button" class="icon-btn x" data-act="close" aria-label="${tr('Tutup', 'Close')}">✕</button></div>
    <label class="search outlined">${img('pal-search', 28)}<input data-input="docker" value="${esc(dockerQuery)}" placeholder="${tr('Cari nama atau image', 'Search name or image')}" aria-label="${tr('Cari container', 'Search containers')}"></label>
    <div class="filters">${[['all', tr('Semua', 'All')], ['up', tr('Menyala', 'Running')], ['down', tr('Nonaktif', 'Stopped')]].map(([id, n]) => `<button type="button" class="fchip" data-act="dfilter" data-arg="${id}" aria-pressed="${dockerFilter === id}">${n}</button>`).join('')}</div>
    <div class="dock-list">${list.map(c => `<button type="button" class="dock-row" data-act="container" data-arg="${c.name}"><span class="dock-top">${img('pal-container', 30)}<b class="grow">${c.name}</b><span class="state ${c.up ? 'on' : ''}"><i>${c.up ? '▶' : '■'}</i>${c.up ? tr('Aktif', 'Running') : tr('Berhenti', 'Stopped')}</span></span><small>${c.image}</small></button>`).join('') || `<p class="note">${tr('Tidak ada container yang cocok.', 'No matching containers.')}</p>`}</div>`, 'Docker', 'panel');
}
function container(name, view = 'detail') {
  const c = state.containers.find(x => x.name === name);
  const logs = c.up ? [`${tr('siap menerima koneksi', 'ready for connections')}`, 'GET / 200', 'GET /health 200'] : [tr('container berhenti', 'container exited'), 'exit code 0'];
  const body = view === 'logs'
    ? `<pre class="logs" tabindex="0">${logs.map((l, i) => `2026-12-19T09:4${i}:00Z ${esc(l)}`).join('\n')}</pre><p class="note">${tr('Log hanya tampil di HP ini.', 'Logs stay on this phone.')}</p>
       <button type="button" class="outline wide" data-act="container" data-arg="${c.name}">${tr('Kembali ke detail', 'Back to details')}</button>`
    : `<dl class="facts"><div><dt>Image</dt><dd>${c.image}</dd></div><div><dt>Status</dt><dd class="${c.up ? 'ok' : ''}">${c.up ? tr(`Menyala · ${c.since}`, `Running · ${c.since.replace('hari', 'days')}`) : tr('Nonaktif', 'Stopped')}</dd></div><div><dt>Port</dt><dd>${c.ports}</dd></div></dl>
       <button type="button" class="outline wide" data-act="logs" data-arg="${c.name}">${img('pal-doc', 22)} ${tr('Lihat log', 'View logs')}</button>`;
  openDialog(`<div class="sheet-head">${img('pal-container', 40)}<div><h3>${c.name}</h3><small>${c.image}</small></div><button type="button" class="icon-btn" data-act="docker" aria-label="${tr('Kembali', 'Back')}">${img('pal-back', 26)}</button></div>${body}
    <div class="actions3">${[['start', tr('Mulai', 'Start')], ['stop', 'Stop'], ['restart', tr('Ulang', 'Restart')]].map(([a, n]) =>
      `<button type="button" class="tonal" data-act="dact" data-arg="${c.name}|${a}" ${(a === 'start') === c.up ? 'disabled' : ''}>${n}</button>`).join('')}</div>`, c.name, 'panel');
}
function dockerAction(name, action) {
  const c = state.containers.find(x => x.name === name);
  const label = { start: tr('Mulai', 'Start'), stop: 'Stop', restart: tr('Ulang', 'Restart') }[action];
  confirmDialog({
    art: action === 'restart' ? 'pal-refresh' : 'pal-container', title: `${label} ${c.name}?`,
    text: action === 'stop' ? tr('Layanan di container ini akan berhenti.', 'Services in this container will stop.') : tr('Perintah ini dijalankan di server lewat SSH.', 'This command runs on the server over SSH.'),
    command: `docker ${action} ${c.name}`, ok: label, danger: action !== 'start',
    onOk: async () => {
      toast(tr('Menjalankan…', 'Running…'));
      await wait(700);
      c.up = action !== 'stop';
      if (c.up) c.since = tr('baru saja', 'just now');
      render();
      container(name);
      toast(tr(`Berhasil: docker ${action} ${name}`, `Done: docker ${action} ${name}`));
    },
  });
}

// ---------- Terminal ----------
function hostList() {
  const q = state.hostQuery.toLowerCase();
  const list = state.hosts.filter(h => (h.name + h.addr).toLowerCase().includes(q));
  return `<header class="bar center"><button type="button" class="icon-btn" data-act="termprefs" aria-label="${tr('Pengaturan terminal', 'Terminal settings')}">${img('pal-tune', 34)}</button><div><h2>Terminal</h2></div><button type="button" class="icon-btn" data-act="hostsort" aria-label="${tr('Urutkan', 'Sort')}">${img('pal-sort', 34)}</button></header>
  <div class="scroll">
    <label class="search pill-s">${img('pal-search', 30)}<input data-input="hosts" value="${esc(state.hostQuery)}" placeholder="${tr('Cari host atau user@alamat', 'Search host or user@address')}" aria-label="${tr('Cari host', 'Search hosts')}"></label>
    <button type="button" class="host add" data-act="addhost">${img('pal-plus', 44)}<b class="grow">${tr('Tambah host SSH', 'Add SSH host')}</b></button>
    <button type="button" class="host" data-act="connect" data-arg="local">${img('pal-terminal', 56)}<span class="grow"><b>${tr('Terminal HP', 'Device terminal')}</b><small>${tr('Shell Android · tanpa root', 'Android shell · no root')}</small></span></button>
    <h3 class="section">${tr('Host tersimpan', 'Saved hosts')}</h3>
    ${list.map((h, i) => `<div class="host"><button type="button" class="grow plain" data-act="connect" data-arg="${state.hosts.indexOf(h)}">${img(h.art, 50)}<span class="grow"><b>${esc(h.name)}</b><small>${esc(h.addr)}</small></span></button>${i === 0 ? `<button type="button" class="icon-btn dots" data-act="hostmenu" data-arg="${state.hosts.indexOf(h)}" aria-label="${tr('Menu host', 'Host menu')}">•••</button>` : ''}</div>`).join('') || `<p class="note">${tr('Tidak ada host yang cocok.', 'No matching hosts.')}</p>`}
  </div>`;
}
function term() {
  if (state.termView === 'hosts') return hostList();
  const s = state.sessions[state.session];
  return `<div class="term">
    <div class="crumb">${esc(s.host || 'Home Lab')} <span>/</span> ${esc(s.name)}</div>
    <pre class="out" data-out role="log" tabindex="0" aria-label="${tr('Hasil terminal', 'Terminal output')}">${s.lines.map(l => `<span class="${l.k}">${esc(l.t)}</span>`).join('')}</pre>
    <form class="prompt" data-form="term" autocomplete="off"><label for="sim-cmd">demo@home:~$</label><input id="sim-cmd" data-input="term" maxlength="80" spellcheck="false" autocapitalize="off" placeholder="${tr('Coba help', 'Try help')}"></form>
    <div class="sessions"><button type="button" class="icon-btn" data-act="hosts" aria-label="${tr('Kembali', 'Back')}">${img('pal-back', 22)}</button>
      <button type="button" class="session" data-act="sessions">${img('pal-terminal', 26)}<span>${esc(s.name)}</span><small>${state.sessions.length > 1 ? `+${state.sessions.length - 1}` : ''}</small></button>
      <button type="button" class="icon-btn" data-act="newsession" aria-label="${tr('Sesi baru', 'New session')}">${img('pal-plus', 24)}</button>
      <button type="button" class="icon-btn" data-act="sessions" aria-label="${tr('Semua sesi', 'All sessions')}">${img('pal-keys', 24)}</button></div>
    <div class="keys">${['Ctrl+C', 'Tab', 'Esc', '↑', '↓', 'clear'].map(k => `<button type="button" data-act="key" data-arg="${k}">${k}</button>`).join('')}</div>
  </div>`;
}
function print(text, k = '') {
  const s = state.sessions[state.session];
  s.lines.push({ t: text + '\n', k });
  if (s.lines.length > 80) s.lines.splice(0, s.lines.length - 80);
}
function cwdPath() { return ['/srv/demo', ...state.cwd].join('/'); }
function run(raw) {
  const cmd = raw.trim().replace(/\s+/g, ' ');
  if (!cmd) return;
  state.history.push(cmd);
  print(`demo@home:${cwdPath().replace('/srv/demo', '~')}$ ${cmd}`, 'p');
  const [name, ...args] = cmd.split(' ');
  const here = folder(state.cwd);
  const table = rows => rows.map(r => r.join('  ')).join('\n');
  const out = {
    help: () => 'ls  cd  cat  pwd  whoami  uname -sr  uptime  df -h /  free -h\ndocker ps [-a]  docker start|stop|restart <nama>  tmux ls  history  clear',
    ls: () => Object.keys(here).map(n => (isFile(here[n]) ? n : n + '/')).join('   '),
    pwd: () => cwdPath(),
    whoami: () => 'demo',
    uname: () => 'Linux 6.12.0-demo',
    uptime: () => ` 09:45:12 up 3 days,  2:14,  1 user,  load average: 0.42, 0.38, 0.35`,
    df: () => 'Filesystem  Size  Used  Avail  Use%  Mounted on\n/dev/sda2    50G  7.0G   43G   14%  /',
    free: () => '       total   used   free\nMem:    4.0G   3.0G   1.0G\nSwap:   2.0G   0.2G   1.8G',
    tmux: () => 'main: 2 windows (created 09:12)\nbackup: 1 windows (created 08:30)',
    history: () => state.history.map((h, i) => `${String(i + 1).padStart(3)}  ${h}`).join('\n'),
    echo: () => args.join(' '),
    cd: () => {
      const to = args[0] || '';
      if (!to || to === '~') state.cwd = [];
      else if (to === '..') state.cwd.pop();
      else if (here[to] && !isFile(here[to])) state.cwd.push(to);
      else return `cd: ${to}: ${tr('folder tidak ada', 'no such directory')}`;
      return null;
    },
    cat: () => {
      const node = here[args[0]];
      if (!isFile(node)) return `cat: ${args[0] || ''}: ${tr('file tidak ada', 'no such file')}`;
      return node.text ?? tr('(file biner, tidak ditampilkan)', '(binary file, not shown)');
    },
    docker: () => {
      if (args[0] === 'ps') {
        const all = args.includes('-a');
        return table([['NAME   ', 'IMAGE            ', 'STATUS'], ...state.containers.filter(c => all || c.up).map(c => [c.name.padEnd(7), c.image.padEnd(17), c.up ? 'Up' : 'Exited (0)'])]);
      }
      const c = state.containers.find(x => x.name === args[1]);
      if (['start', 'stop', 'restart'].includes(args[0]) && c) { c.up = args[0] !== 'stop'; return c.name; }
      return tr('Perintah docker demo: ps, start, stop, restart', 'Demo docker commands: ps, start, stop, restart');
    },
  };
  if (cmd === 'clear') { state.sessions[state.session].lines = []; return; }
  if (cmd.includes('&&')) { cmd.split('&&').forEach(part => run(part)); state.history.splice(-cmd.split('&&').length, cmd.split('&&').length - 1); return; }
  const result = out[name] ? out[name]() : `${name}: ${tr('perintah demo belum tersedia. Coba help.', 'not available in the demo. Try help.')}`;
  if (result) print(result, out[name] ? '' : 'err');
}
function runInTerminal(cmd) {
  state.termView = 'session';
  go('terminal');
  run(cmd);
  render();
}
function sessions() {
  openSheet(`<div class="sheet-head">${img('pal-terminal', 40)}<h3>${tr('Sesi terminal', 'Terminal sessions')}</h3></div>
    ${state.sessions.map((s, i) => `<div class="list-row ${i === state.session ? 'current' : ''}"><button type="button" class="grow plain" data-act="pick" data-arg="${i}">${img('pal-server-mini', 28)}<span><b>${esc(s.name)}</b><small>SSH · ${HOST}</small></span></button>
      <button type="button" class="icon-btn" data-act="rename" data-arg="${i}" aria-label="${tr('Ganti nama', 'Rename')}">${img('pal-pencil', 24)}</button>
      <button type="button" class="icon-btn" data-act="endsession" data-arg="${i}" aria-label="${tr('Akhiri sesi', 'End session')}" ${state.sessions.length < 2 ? 'disabled' : ''}>${img('pal-trash', 24)}</button></div>`).join('')}
    <h4 class="label">tmux</h4>
    ${['main', 'backup'].map(t => `<button type="button" class="list-row" data-act="tmux" data-arg="${t}">${img('pal-keyboard', 28)}<span class="grow"><b>${t}</b><small>${tr('Sesi tersimpan di server', 'Saved on the server')}</small></span><span class="chev">›</span></button>`).join('')}
    <button type="button" class="primary wide" data-act="newsession">${tr('Sesi baru', 'New session')}</button>`, tr('Sesi terminal', 'Terminal sessions'));
}

// ---------- Files ----------
function files() {
  const here = folder(state.cwd);
  let entries = Object.entries(here);
  if (state.query) {
    const found = [];
    const walk = (node, path) => Object.entries(node).forEach(([n, v]) => {
      if (n.toLowerCase().includes(state.query.toLowerCase())) found.push([n, v, path]);
      if (!isFile(v)) walk(v, [...path, n]);
    });
    walk(state.files, []);
    entries = found;
  }
  const dirs = entries.filter(([, v]) => !isFile(v));
  const docs = entries.filter(([, v]) => isFile(v));
  const row = ([n, v, path]) => `<div class="file"><button type="button" class="grow plain" data-act="${isFile(v) ? 'open' : 'cd'}" data-arg="${esc([...(path ?? state.cwd), n].join('/'))}">${img(isFile(v) ? fileIcon(n) : 'pal-folder-mini', 50)}<span><b>${esc(n)}</b><small>${isFile(v) ? `${v.size} · ` : ''}2026-12-18 07:00</small></span></button>
    <button type="button" class="icon-btn" data-act="fmenu" data-arg="${esc([...(path ?? state.cwd), n].join('/'))}" aria-label="${tr(`Menu ${n}`, `${n} menu`)}"><span class="kebab">⋮</span></button></div>`;
  return `<header class="bar files-bar">${img('pal-folder', 64)}<div class="grow"><h2 class="h-lg">${tr('Berkas', 'Files')}</h2><small>SFTP · ${HOST}</small></div><button type="button" class="icon-btn" data-act="transfers" aria-label="${tr('Riwayat transfer', 'Transfer history')}">${img('pal-history', 40)}</button><button type="button" class="plus-circle big-c" data-act="newfolder" aria-label="${tr('Folder baru', 'New folder')}">${img('pal-plus', 30)}</button></header>
  <div class="scroll">
    <div class="search-row"><label class="search pill-s grow">${img('pal-search', 30)}<input data-input="files" value="${esc(state.query)}" placeholder="${tr('Cari di folder dan subfolder', 'Search folders and subfolders')}" aria-label="${tr('Cari berkas', 'Search files')}"></label><button type="button" class="icon-btn" data-act="fsort" aria-label="${tr('Urutkan', 'Sort')}">${img('pal-sort', 34)}</button></div>
    <div class="crumbs"><button type="button" data-act="crumb" data-arg="0">${img('pal-folder-mini', 28)} <span class="slash">/</span></button><span class="sep">›</span><button type="button" class="here" data-act="crumb" data-arg="0">srv/demo</button>${state.cwd.map((p, i) => `<span class="sep">›</span><button type="button" class="here" data-act="crumb" data-arg="${i + 1}">${esc(p)}</button>`).join('')}<button type="button" class="icon-btn edit" data-act="editpath" aria-label="${tr('Ketik lokasi', 'Type a path')}">${img('pal-pencil', 34)}</button></div>
    ${dirs.length ? `<h3 class="section sm">Folder · ${dirs.length}</h3>${sorted(dirs).map(row).join('')}` : ''}
    ${docs.length ? `<h3 class="section sm">File · ${docs.length}</h3>${sorted(docs).map(row).join('')}` : ''}
    ${!entries.length ? `<p class="note">${tr('Tidak ada yang cocok.', 'Nothing matches.')}</p>` : ''}
  </div>
  <button type="button" class="fab" data-act="upload">${img('pal-cloud', 34)}<svg class="up-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20h14v-2H5v2zm7-16-6 6h4v6h4v-6h4l-6-6z"/></svg> ${tr('Unggah', 'Upload')}</button>`;
}
let fileSort = 'name';
const sorted = list => [...list].sort((a, b) => (fileSort === 'name' ? 1 : -1) * a[0].localeCompare(b[0]));
const nodeAt = path => { const parts = path.split('/'); return [parts, folder(parts.slice(0, -1))[parts.at(-1)]]; };
function openFile(path) {
  const [parts, node] = nodeAt(path);
  openSheet(`<div class="sheet-head">${img(fileIcon(parts.at(-1)), 40)}<div><h3>${esc(parts.at(-1))}</h3><small>${node.size}</small></div></div>
    <pre class="preview" tabindex="0">${esc(node.text ?? tr('File biner. Download untuk membukanya di app lain.', 'Binary file. Download it to open in another app.'))}</pre>
    <button type="button" class="tonal wide" data-act="ask" data-arg="${esc(path)}">${img('pal-headset', 22)} ${tr('Tanya Hermes', 'Ask Hermes')}</button>`, parts.at(-1));
}
function fileMenu(path) {
  const [parts, node] = nodeAt(path);
  const file = isFile(node);
  const items = [
    file ? ['open', 'pal-doc', tr('Buka', 'Open')] : ['cd', 'pal-folder-mini', tr('Buka folder', 'Open folder')],
    ...(file ? [['download', 'pal-pocket', 'Download']] : []),
    ['info', 'pal-info', tr('Informasi', 'Info')],
    ...(file ? [] : [['workdir', 'pal-house', tr('Jadikan folder kerja', 'Set as working folder')]]),
    ...(file ? [['ask', 'pal-headset', tr('Tanya AI', 'Ask AI')]] : []),
    ['rename', 'pal-pencil', tr('Ganti nama', 'Rename')],
    ['delete', 'pal-trash', tr('Hapus', 'Delete')],
  ];
  openSheet(`<div class="sheet-head">${img(file ? fileIcon(parts.at(-1)) : 'pal-folder-mini', 40)}<h3>${esc(parts.at(-1))}</h3></div>
    ${items.map(([a, art, n]) => `<button type="button" class="list-row ${a === 'delete' ? 'danger-row' : ''}" data-act="f-${a}" data-arg="${esc(path)}">${img(art, 28)}<span class="grow"><b>${n}</b></span></button>`).join('')}`, parts.at(-1));
}
function renameEntry(path) {
  const [parts] = nodeAt(path);
  openDialog(`<div class="dlg-art">${img('pal-pencil', 48)}</div><h3>${tr('Ganti nama', 'Rename')}</h3>
    <form data-form="rename"><input class="field" data-input="rename" value="${esc(parts.at(-1))}" maxlength="40" aria-label="${tr('Nama baru', 'New name')}">
    <div class="dlg-actions"><button type="button" class="text" data-act="close">${tr('Batal', 'Cancel')}</button><button type="submit" class="primary">${tr('Simpan', 'Save')}</button></div></form>`, tr('Ganti nama', 'Rename'));
  layer.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    const name = layer.querySelector('input').value.trim().replace(/[/\\]/g, '');
    const parent = folder(parts.slice(0, -1));
    if (name && !parent[name]) { parent[name] = parent[parts.at(-1)]; delete parent[parts.at(-1)]; }
    closeLayer();
    render();
    toast(tr('Nama diganti', 'Renamed'));
  });
}

// ---------- Chat ----------
const prompts = () => [
  ['disk', tr('Cek sisa disk', 'Check free disk space'), 'pal-folder-mini'],
  ['stopped', tr('Container mana yang mati?', 'Which containers are stopped?'), 'pal-container'],
  ['clean', tr('Cari masalah Docker', 'Troubleshoot Docker'), 'pal-spark'],
];
function chat() {
  const p = provider(state.provider);
  const agent = state.mode === 'agent';
  const name = agent ? 'Hermes Agent' : p.name.split(' ·')[0];
  const body = state.messages.length ? state.messages.map(message).join('') : `<div class="greet">${img(agent ? 'pal-hermes' : 'pal-headset', 84)}<h3>${agent ? tr('Hermes Agent siap', 'Hermes Agent is ready') : tr('Mau tanya apa hari ini?', 'What can I help with today?')}</h3><p>${agent ? tr('Agent jalan di server sendiri.', 'The agent runs on your own server.') : tr('Jawaban di simulasi ini contoh, bukan dari AI.', 'Replies in this simulation are samples, not from an AI.')}</p>
    <div class="starters">${prompts().map(([id, n, art]) => `<button type="button" class="starter" data-act="prompt" data-arg="${id}">${img(art, 26)}<span>${n}</span></button>`).join('')}</div></div>`;
  const title = state.messages.find(m => m.role === 'user')?.text;
  return `<header class="bar chat-bar"><button type="button" class="plain mode" data-act="mode">${img(agent ? 'pal-hermes' : 'pal-headset', 52)}<span class="grow"><b class="mode-name">${esc(name)} <i>⌄</i></b><small>${esc(title || (agent ? tr('Obrolan baru', 'New chat') : state.model))}</small></span></button>
    <button type="button" class="icon-btn" data-act="history" aria-label="${tr('Riwayat', 'History')}">${img('pal-history', 36)}</button><button type="button" class="icon-btn" data-act="newchat" aria-label="${tr('Chat baru', 'New chat')}">${img('pal-plus', 36)}</button><button type="button" class="icon-btn dots" data-act="chatmenu" aria-label="${tr('Opsi obrolan', 'Chat options')}">•••</button></header>
  <div class="scroll chat-scroll" data-chat aria-live="polite">${body}</div>
  ${agent ? `<button type="button" class="workdir" data-act="workdir">${img('pal-folder-mini', 30)}<span>${state.workdir ? esc(state.workdir) : tr('Pilih folder kerja', 'Choose working folder')}</span><i>⌄</i></button>` : ''}
  <form class="composer" data-form="chat" autocomplete="off">
    <textarea data-input="chat" rows="1" maxlength="300" placeholder="${agent ? tr('Tulis pesan untuk Hermes Agent…', 'Message Hermes Agent…') : tr(`Tulis pesan untuk ${name}…`, `Message ${name}…`)}" aria-label="${tr('Pesan', 'Message')}">${esc(state.draft)}</textarea>
    <div class="composer-row"><button type="button" class="icon-btn" data-act="attach" aria-label="${tr('Lampiran', 'Attach')}">${img('pal-plus', 32)}</button>
      ${agent ? `<button type="button" class="model-chip" data-act="agentmodel"><span class="cube">⬡</span><span>${esc(state.agentModel)}</span></button>` : `<button type="button" class="model-chip" data-act="picker">${img(p.logo, 24)}<span>${esc(state.model)}</span></button>`}
      <button type="button" class="effort" data-act="${agent ? 'agentmodel' : 'picker'}">${state.effort === 'default' ? 'Default' : state.effort[0].toUpperCase() + state.effort.slice(1)} <i>⌄</i></button>
      <button type="submit" class="send ${state.draft.trim() ? '' : 'idle'}" aria-label="${tr('Kirim', 'Send')}">↑</button></div>
  </form>`;
}
function message(m) {
  if (m.role === 'user') return `<div class="msg-line user"><button type="button" class="reply-c" data-act="reply" data-arg="${esc(m.text)}" aria-label="${tr('Balas', 'Reply')}">↩</button><div class="msg user"><p>${esc(m.text)}</p></div></div>`;
  if (m.role === 'typing') return `<div class="msg bot typing" aria-label="${tr('Mengetik', 'Typing')}"><span></span><span></span><span></span></div>`;
  const q = m.question;
  return `<div class="msg-block"><div class="msg bot"><p>${esc(m.text)}</p>
    ${m.code ? `<div class="code"><small>bash</small><code>${esc(m.code)}</code><button type="button" class="tonal" data-act="runcode" data-arg="${esc(m.code)}">${img('pal-terminal', 20)} ${tr('Jalankan di Terminal', 'Run in Terminal')}</button></div>` : ''}
    ${q && !q.done ? `<div class="question">${img('pal-check-tool', 26)}<b>${esc(q.title)}</b>${q.options.map((o, i) => `<button type="button" class="outline" data-act="answer" data-arg="${i}">${esc(o.label)}</button>`).join('')}
      <form data-form="answer" class="answer"><input data-input="answer" maxlength="80" placeholder="${tr('Jawaban lain…', 'Other answer…')}" aria-label="${tr('Jawaban lain', 'Other answer')}"><button type="submit" class="primary">${tr('Kirim', 'Send')}</button></form></div>` : ''}
    ${m.action ? `<button type="button" class="primary" data-act="${m.action[0]}">${img('logo-openai', 20)} ${esc(m.action[1])}</button>` : ''}
    ${q?.done ? `<small class="picked">${img('pal-tick', 18)} ${esc(q.done)}</small>` : ''}</div>
    <div class="msg-actions"><button type="button" class="icon-btn" data-act="copymsg" aria-label="${tr('Salin jawaban', 'Copy reply')}">${img('pal-copy', 26)}</button><button type="button" class="icon-btn share" data-act="sharemsg" aria-label="${tr('Bagikan', 'Share')}">${shareIcon}</button><button type="button" class="icon-btn reply" data-act="reply" data-arg="${esc(m.text)}" aria-label="${tr('Balas', 'Reply')}">↩</button></div></div>`;
}
const shareIcon = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18 16.1c-.8 0-1.4.3-2 .8l-7.1-4.2c.1-.2.1-.5.1-.7s0-.5-.1-.7L16 7.2c.5.5 1.2.8 2 .8 1.7 0 3-1.3 3-3s-1.3-3-3-3-3 1.3-3 3c0 .2 0 .5.1.7L8 9.8C7.5 9.3 6.8 9 6 9c-1.7 0-3 1.3-3 3s1.3 3 3 3c.8 0 1.5-.3 2-.8l7.1 4.2c-.1.2-.1.4-.1.6 0 1.6 1.3 2.9 2.9 2.9s2.9-1.3 2.9-2.9-1.2-2.9-2.8-2.9z"/></svg>';
const replies = {
  disk: () => ({ text: tr('Cek sisa ruang di partisi utama. Lihat kolom Avail.', 'Check the free space on the root partition. Look at the Avail column.'), code: 'df -h /' }),
  stopped: () => {
    const down = state.containers.filter(c => !c.up).map(c => c.name);
    return { text: down.length ? tr(`Yang berhenti: ${down.join(', ')}. Cek dulu statusnya:`, `Stopped: ${down.join(', ')}. Check their status first:`) : tr('Semua container menyala.', 'All containers are running.'), code: 'docker ps -a' };
  },
  clean: () => ({ text: tr('Bisa. Sebelum mulai, satu pertanyaan:', 'Sure. One question before we start:'), question: { title: tr('Mau bersihin yang mana?', 'What should I clean up?'), options: [
    { label: tr('Image yang tidak dipakai', 'Unused images'), code: 'docker image prune -a' },
    { label: tr('Container yang berhenti', 'Stopped containers'), code: 'docker container prune' },
    { label: tr('Cek ukuran dulu', 'Check sizes first'), code: 'docker system df' },
  ] } }),
};
function guess(text) {
  const t = text.toLowerCase();
  if (/disk|ruang|storage|penyimpanan/.test(t)) return replies.disk();
  if (/mati|stop|berhenti|exited|container/.test(t)) return replies.stopped();
  if (/bersih|clean|prune/.test(t)) return replies.clean();
  if (/ram|memori|memory/.test(t)) return { text: tr('Cek pemakaian RAM dan swap:', 'Check RAM and swap usage:'), code: 'free -h' };
  if (/uptime|nyala|menyala/.test(t)) return { text: tr('Lihat sudah berapa lama server menyala:', 'See how long the server has been up:'), code: 'uptime' };
  return { text: tr('Ini simulasi, jadi jawabanku terbatas. Coba tanya soal disk, RAM, uptime, atau container.', 'This is a simulation, so my answers are limited. Try asking about disk, RAM, uptime or containers.') };
}
async function send(text, reply) {
  if (!text.trim()) return;
  if (state.mode === 'provider' && state.provider === 'chatgpt' && !state.chatgpt) {
    state.messages.push({ role: 'user', text }, { role: 'bot', by: 'Hermes Home', text: tr('Model ChatGPT butuh login akun dulu. Login sekali lewat browser, tanpa API key.', 'ChatGPT models need you to sign in first. Sign in once through the browser, no API key.'), action: ['tochatgpt', tr('Login ChatGPT', 'Sign in to ChatGPT')] });
    state.draft = '';
    render();
    return;
  }
  state.messages.push({ role: 'user', text }, { role: 'typing' });
  state.draft = '';
  render();
  await wait(state.model.includes('sol') || state.model.includes('opus') ? 1400 : 800);
  state.messages.pop();
  const by = state.mode === 'agent' ? 'Hermes Agent' : state.model;
  state.messages.push({ role: 'bot', by, ...(reply || guess(text)) });
  state.usage[by] = (state.usage[by] || 0) + 1;
  if (state.tab === 'chat') render();
}
function picker() {
  const sel = state.pickerProvider || state.provider;
  const p = provider(sel);
  const locked = sel === 'chatgpt' && !state.chatgpt;
  openSheet(`<div class="picker"><div class="rail">${providers.map(x => `<button type="button" data-act="rail" data-arg="${x.id}" aria-pressed="${x.id === sel}" aria-label="${esc(x.name)}">${img(x.logo, 34)}</button>`).join('')}</div>
    <div class="grow"><h3>${esc(p.name)}</h3>
      ${locked ? `<div class="locked">${img('logo-openai', 44)}<p>${tr('Login dengan akun ChatGPT untuk memakai model Codex.', 'Sign in with your ChatGPT account to use Codex models.')}</p><button type="button" class="primary" data-act="tochatgpt">${tr('Buka Setelan', 'Open Settings')}</button></div>`
        : p.models.map(m => `<button type="button" class="list-row ${m === state.model ? 'current' : ''}" data-act="pickmodel" data-arg="${sel}|${m}"><span class="grow"><b>${m}</b></span>${m === state.model ? img('pal-tick', 22) : ''}</button>`).join('')}
      <h4 class="label">${img('pal-tune', 22)} ${tr('Penalaran', 'Reasoning')}</h4>
      <div class="chips">${['default', 'low', 'medium', 'high'].map(e => `<button type="button" class="chip" data-act="effort" data-arg="${e}" aria-pressed="${state.effort === e}">${e === 'default' ? 'Default' : e[0].toUpperCase() + e.slice(1)}</button>`).join('')}</div>
      <h4 class="label">${img('pal-shield', 22)} ${tr('Izin tindakan', 'Action permission')}</h4>
      <div class="chips">${[['supervised', 'Supervised'], ['auto', 'Auto Read'], ['chat', 'Chat Only']].map(([id, n]) => `<button type="button" class="chip" data-act="perm" data-arg="${id}" aria-pressed="${state.permission === id}">${n}</button>`).join('')}</div>
    </div></div>`, tr('Pilih model', 'Choose model'));
}

// ---------- Settings ----------
function settings() {
  const page = state.page.at(-1);
  if (page) return ({ profile, provider: providerPage, theme: themePage, lang: langPage, terminal: terminalPage, chat: chatPage, usage: usagePage, privacy: privacyPage, updates: updatesPage })[page]();
  const row = (id, art, name, value) => `<button type="button" class="set-row" data-act="page" data-arg="${id}">${img(art, 30)}<span class="grow">${name}</span><small>${value}</small><span class="chev">›</span></button>`;
  return `<div class="scroll"><h2 class="big">${tr('Pengaturan', 'Settings')}</h2>
    <button type="button" class="card row profile" data-act="page" data-arg="profile"><span class="tile-ic">${img('pal-server-mini', 44)}</span><span class="grow"><small>${tr('Profil server', 'Server profile')}</small><b>Home Lab</b><small>${tr('SSH, provider dan model', 'SSH, provider and model')}</small></span><span class="chev">›</span></button>
    <h3 class="label">${tr('Tampilan', 'Appearance')}</h3>
    <div class="group">${row('theme', 'pal-paint', tr('Tema', 'Theme'), ({ system: tr('Ikuti perangkat', 'Follow device'), dark: tr('Gelap', 'Dark'), light: tr('Terang', 'Light') })[state.themeChoice])}${row('lang', 'pal-world', tr('Bahasa', 'Language'), en ? 'English' : 'Indonesia')}</div>
    <h3 class="label">${tr('Preferensi', 'Preferences')}</h3>
    <div class="group">${row('terminal', 'pal-terminal', 'Terminal', 'JetBrains Mono')}${row('chat', 'pal-headset', 'Chat Hermes', 'Server & Web')}${row('usage', 'pal-used', tr('Pemakaian AI', 'AI usage'), '')}${row('privacy', 'pal-shield', tr('Privasi & aplikasi', 'Privacy & app'), '1.5.0-beta.4')}</div>
    <button type="button" class="card row update" data-act="page" data-arg="updates">${img('pal-gift', 58)}<span class="grow"><b>${tr('Pembaruan aplikasi', 'App updates')}</b><small>${tr('Cek versi dan catatan rilis', 'Check versions and release notes')}</small></span><span class="chev">›</span></button></div>`;
}
const pageHead = title => `<header class="bar"><button type="button" class="icon-btn" data-act="back" aria-label="${tr('Kembali', 'Back')}">${img('pal-back', 28)}</button><h2 class="grow">${title}</h2></header>`;
function profile() {
  const p = provider(state.provider);
  return `${pageHead('Home Lab')}<div class="scroll">
    <h3 class="label">SSH</h3><div class="group">
      <div class="set-row">${img('pal-server-mini', 28)}<span class="grow">Host</span><small>${HOST}:22</small></div>
      <div class="set-row">${img('pal-keys', 28)}<span class="grow">${tr('Kunci SSH', 'SSH key')}</span><small>ed25519</small></div>
      <div class="set-row">${img('pal-shield', 28)}<span class="grow">${tr('Sidik jari host', 'Host fingerprint')}</span><small>${tr('Terverifikasi', 'Verified')}</small></div></div>
    <h3 class="label">AI</h3><div class="group"><button type="button" class="set-row" data-act="page" data-arg="provider">${img(p.logo, 30)}<span class="grow">${tr('Provider & model', 'Provider & model')}</span><small>${esc(p.name)}</small><span class="chev">›</span></button></div>
    <p class="note">${tr('Alamat dan kunci di simulasi ini contoh.', 'Addresses and keys in this simulation are samples.')}</p></div>`;
}
function providerPage() {
  const p = provider(state.provider);
  const list = providers.filter(x => x.id !== 'custom').map(x => `<button type="button" class="list-row ${x.id === state.provider ? 'current' : ''}" data-act="provider" data-arg="${x.id}">${img(x.logo, 32)}<span class="grow"><b>${esc(x.name)}</b>${x.id === 'chatgpt' ? `<small>${state.chatgpt ? tr('Tersambung', 'Connected') : tr('Login lewat browser', 'Sign in through the browser')}</small>` : ''}</span>${x.id === state.provider ? img('pal-tick', 22) : ''}</button>`).join('');
  const customs = state.custom.map((c, i) => `<button type="button" class="list-row ${state.provider === 'custom' && state.customIndex === i ? 'current' : ''}" data-act="custom" data-arg="${i}">${img('pal-server-mini', 32)}<span class="grow"><b>${esc(c.name)}</b><small>${esc(c.url)}</small></span></button>`).join('');
  const account = state.provider === 'chatgpt' ? (state.chatgpt
    ? `<div class="card account">${img('logo-openai', 40)}<span class="grow"><b>ChatGPT · Codex</b><small>demo@example.com</small></span><span class="pill ok">${tr('Tersambung', 'Connected')}</span></div>
       <div class="row2"><button type="button" class="outline" data-act="chatgpt-login">${tr('Ganti akun', 'Switch account')}</button><button type="button" class="outline" data-act="chatgpt-out">${tr('Keluar', 'Sign out')}</button></div>`
    : `<div class="card account">${img('logo-openai', 40)}<span class="grow"><b>ChatGPT · Codex</b><small>${tr('Pakai akun ChatGPT, tanpa API key', 'Use your ChatGPT account, no API key')}</small></span><span class="pill">${tr('Belum login', 'Signed out')}</span></div>
       <button type="button" class="primary wide tall" data-act="chatgpt-login">${tr('Login dengan ChatGPT', 'Sign in with ChatGPT')}</button>`)
    : state.provider === '9router' ? `<div class="group"><div class="set-row">${img('pal-route', 28)}<span class="grow">Base URL</span><small>http://${HOST}:20128/v1</small></div></div><p class="note">${tr('Port 9Router terisi otomatis dari host SSH.', '9Router’s port is filled in from the SSH host.')}</p>`
    : state.provider === 'custom' ? '' : `<div class="group"><div class="set-row">${img('pal-keys', 28)}<span class="grow">API key</span><small>••••••••</small></div></div>`;
  return `${pageHead(tr('Provider & model', 'Provider & model'))}<div class="scroll">
    <div class="group list">${list}</div>
    <h3 class="label">${tr('Server kustom', 'Custom servers')}</h3><div class="group list">${customs}<button type="button" class="list-row" data-act="addcustom">${img('pal-plus', 32)}<span class="grow"><b>${tr('Tambah server kustom', 'Add custom server')}</b></span></button></div>
    ${account}
    <h3 class="label">Model</h3>
    <div class="group"><button type="button" class="set-row" data-act="picker">${img(p.logo, 28)}<span class="grow">${esc(state.model)}</span><span class="chev">›</span></button></div>
    <button type="button" class="tonal wide tall" data-act="modeltest">${img('pal-spark', 26)} ${tr('Tes & bandingkan model', 'Test & compare models')}</button>
  </div>`;
}
function chatgptLogin() {
  let step = 'start';
  const draw = () => {
    const status = { start: tr('Tap Buka login untuk membuka halaman login ChatGPT di browser.', 'Tap Open sign-in to open the ChatGPT sign-in page in the browser.'), browser: tr('Menunggu login di browser…', 'Waiting for sign-in in the browser…'), connecting: tr('Menyambungkan akun…', 'Connecting your account…') }[step];
    openDialog(`<div class="dlg-art">${img('logo-openai', 48)}</div><h3>${tr('Login ChatGPT', 'ChatGPT sign-in')}</h3><p>${status}</p>
      ${step === 'browser' ? `<div class="browser" role="group" aria-label="${tr('Browser (simulasi)', 'Browser (simulation)')}"><small>${tr('Browser · simulasi', 'Browser · simulation')}</small><p>${tr('Di HP asli, kamu login di halaman resmi lalu browser kembali ke app.', 'On a real phone, you sign in on the official page and the browser returns to the app.')}</p><button type="button" class="primary" data-act="cg-done">${tr('Selesaikan login (simulasi)', 'Finish sign-in (simulation)')}</button></div>` : ''}
      ${step === 'start' ? `<div class="row2"><button type="button" class="primary" data-act="cg-open">${tr('Buka login', 'Open sign-in')}</button><button type="button" class="outline" data-act="cg-copy">${tr('Salin link', 'Copy link')}</button></div>` : ''}
      <span class="label coral">${tr('ATAU TEMPEL URL CALLBACK', 'OR PASTE THE CALLBACK URL')}</span>
      <form data-form="callback" class="answer"><input data-input="callback" placeholder="http://localhost:1455/auth/callback?…" aria-label="${tr('URL callback', 'Callback URL')}"><button type="submit" class="primary">${tr('Hubungkan', 'Connect')}</button></form>
      <div class="dlg-actions"><button type="button" class="text" data-act="close">${tr('Batal', 'Cancel')}</button></div>`, tr('Login ChatGPT', 'ChatGPT sign-in'));
    layer.querySelector('[data-act="cg-open"]')?.addEventListener('click', () => { step = 'browser'; draw(); });
    layer.querySelector('[data-act="cg-copy"]')?.addEventListener('click', () => toast(tr('Link login disalin (simulasi)', 'Sign-in link copied (simulation)')));
    layer.querySelector('[data-act="cg-done"]')?.addEventListener('click', finish);
    layer.querySelector('form').addEventListener('submit', e => {
      e.preventDefault();
      const url = layer.querySelector('input').value.trim();
      if (!/^http:\/\/localhost:1455\/auth\/callback\?.*code=/.test(url)) { toast(tr('Tempel URL callback lengkap dari browser.', 'Paste the full callback URL from the browser.')); return; }
      finish();
    });
  };
  const finish = async () => {
    step = 'connecting';
    draw();
    await wait(900);
    state.chatgpt = true;
    closeLayer();
    render();
    toast(tr('Login ChatGPT diterima', 'ChatGPT sign-in received'));
  };
  draw();
}
function modelTest() {
  const p = state.provider === 'custom' ? provider('custom') : provider(state.provider);
  const rows = p.models;
  const fresh = rows.map(m => state.results[m]).filter(Boolean);
  const pass = fresh.filter(r => r.ok);
  const fastest = pass.slice().sort((a, b) => a.ms - b.ms)[0];
  const board = state.board.slice().sort((a, b) => (b.ok - a.ok) || a.ms - b.ms);
  const slowest = Math.max(1, ...board.filter(r => r.ok).map(r => r.ms));
  openSheet(`<div class="sheet-head">${img('pal-spark', 44)}<div><h3>${tr('Tes model', 'Model test')}</h3><small>${esc(p.name)}</small></div></div>
    <div class="stats"><span><b class="ok">${pass.length}</b>${tr('Lolos', 'Passed')}</span><span><b class="${fresh.length - pass.length ? 'bad' : ''}">${fresh.length - pass.length}</b>${tr('Gagal', 'Failed')}</span><span><b class="lilac">${fastest ? fmtMs(fastest.ms) : '—'}</b>${tr('Tercepat', 'Fastest')}</span></div>
    <p class="note">${img('pal-bell', 20)} ${tr('Satu ketukan Tes = satu pesan pendek. Di app, memakai kuota provider.', 'One tap on Test = one short message. In the app, it uses provider quota.')}</p>
    ${rows.map(m => { const r = state.results[m]; const busy = testing.has(m); return `<div class="trow"><span class="grow"><b>${m}</b>${m === state.model ? `<span class="pill lilac">${tr('dipakai', 'in use')}</span>` : ''}
      <small class="${r ? (r.ok ? 'ok' : 'bad') : ''}">${busy ? tr('Mengirim pesan tes…', 'Sending test message…') : r ? (r.ok ? `✓ ${fmtMs(r.ms)} · ${esc(r.detail)}` : `! ${tr('Gagal', 'Failed')} · ${esc(r.detail)}`) : tr('Belum dites', 'Not tested')}</small>
      ${r?.ok && m !== state.model ? `<button type="button" class="text mint" data-act="usemodel" data-arg="${m}">${tr('Pakai model ini', 'Use this model')}</button>` : ''}</span>
      <button type="button" class="tonal" data-act="testone" data-arg="${m}" ${testing.size ? 'disabled' : ''}>${r ? tr('Ulang', 'Again') : tr('Tes', 'Test')}</button></div>`; }).join('')}
    ${board.length > 1 ? `<h4 class="label">${img('pal-sort', 22)} ${tr('Perbandingan', 'Comparison')}</h4>${board.slice(0, 8).map(r => `<div class="bar-row"><span><b>${r.model}</b><b class="${r.ok ? '' : 'bad'}">${r.ok ? fmtMs(r.ms) : tr('Gagal', 'Failed')}</b></span><i class="track"><i class="fill" data-w="${r.ok ? Math.max(6, (r.ms / slowest) * 100) : 0}"></i></i><small>${esc(r.provider)}</small></div>`).join('')}` : ''}
    <button type="button" class="primary wide tall" data-act="testall" ${testing.size ? 'disabled' : ''}>${testing.size ? tr(`Menguji · sisa ${testing.size}`, `Testing · ${testing.size} left`) : tr(`Tes semua (${rows.length})`, `Test all (${rows.length})`)}</button>
    ${board.length ? `<div class="row2"><button type="button" class="text" data-act="copysummary">${tr('Salin ringkasan', 'Copy summary')}</button><button type="button" class="text" data-act="clearresults">${tr('Hapus hasil', 'Clear results')}</button></div>` : ''}`, tr('Tes model', 'Model test'));
  layer.querySelectorAll('.fill').forEach(el => { el.style.width = `${el.dataset.w}%`; });
}
const testing = new Set();
async function testModel(m) {
  const p = provider(state.provider);
  testing.add(m);
  if (layer?.querySelector('.stats')) modelTest();
  const ms = Math.round((latency[m] ?? 1200) * (0.85 + Math.random() * 0.3));
  await wait(Math.min(ms, 1600));
  const ok = !(state.provider === 'chatgpt' && !state.chatgpt);
  const r = { provider: p.name, model: m, ok, ms, detail: ok ? 'OK' : tr('Login ChatGPT dulu', 'Sign in to ChatGPT first') };
  state.results[m] = r;
  state.board = [...state.board.filter(x => !(x.model === m && x.provider === p.name)), r];
  testing.delete(m);
  if (layer?.querySelector('.stats')) modelTest();
}
async function testAll() {
  const p = state.provider === 'custom' ? provider('custom') : provider(state.provider);
  confirmDialog({ art: 'pal-spark', title: tr(`Tes ${p.models.length} model?`, `Test ${p.models.length} models?`), text: tr('Setiap model dikirimi satu pesan pendek, satu per satu. Di app, ini memakai kuota provider.', 'Each model gets one short message, one at a time. In the app, this uses provider quota.'), ok: tr('Tes semua', 'Test all'), onOk: async () => {
    modelTest();
    p.models.forEach(m => testing.add(m));
    for (const m of p.models) { testing.delete(m); await testModel(m); }
  } });
}
function themePage() {
  return `${pageHead(tr('Tema', 'Theme'))}<div class="scroll"><div class="group list">${[['system', 'pal-paint', tr('Ikuti perangkat', 'Follow device')], ['dark', 'pal-moon', tr('Gelap', 'Dark')], ['light', 'pal-sun', tr('Terang', 'Light')]].map(([id, art, n]) => `<button type="button" class="list-row ${state.themeChoice === id ? 'current' : ''}" data-act="theme" data-arg="${id}">${img(art, 30)}<span class="grow"><b>${n}</b></span>${state.themeChoice === id ? img('pal-tick', 22) : ''}</button>`).join('')}</div></div>`;
}
function langPage() {
  return `${pageHead(tr('Bahasa', 'Language'))}<div class="scroll"><div class="group list">${[['id', 'Indonesia'], ['en', 'English']].map(([id, n]) => `<button type="button" class="list-row ${(en ? 'en' : 'id') === id ? 'current' : ''}" data-act="lang" data-arg="${id}">${img('pal-world', 30)}<span class="grow"><b>${n}</b></span>${(en ? 'en' : 'id') === id ? img('pal-tick', 22) : ''}</button>`).join('')}</div></div>`;
}
function terminalPage() {
  return `${pageHead('Terminal')}<div class="scroll"><h3 class="label">${tr('Tampilan', 'Appearance')}</h3>
    <div class="card"><pre class="sample" data-sample>user@server:~$ ls\ndocs  scripts  logs</pre>
    <div class="set-row">${img('pal-paper', 26)}<span class="grow">${tr('Ukuran huruf', 'Font size')}</span><span class="stepper"><button type="button" data-act="font" data-arg="-1" aria-label="${tr('Perkecil', 'Smaller')}">−</button><b>${state.fontSize} sp</b><button type="button" data-act="font" data-arg="1" aria-label="${tr('Perbesar', 'Larger')}">+</button></span></div></div>
    <h3 class="label">${tr('Saat memakai terminal', 'While using the terminal')}</h3>
    <div class="group">${toggle('keys', tr('Tombol tambahan', 'Extra keys'), 'Ctrl, Esc, panah, F1–F12', true)}${toggle('awake', tr('Layar tetap menyala', 'Keep screen on'), tr('Selama Terminal terbuka', 'While Terminal is open'), false)}${toggle('paste', tr('Tinjau sebelum menempel', 'Review before pasting'), tr('Periksa teks sebelum dikirim', 'Check text before sending'), true)}${toggle('quick', tr('Putuskan SSH sekali ketuk', 'One-tap SSH disconnect'), tr('Dari notifikasi', 'From the notification'), false)}</div></div>`;
}
const toggles = {};
const toggle = (id, name, sub, def) => { toggles[id] ??= def; return `<button type="button" class="set-row" role="switch" aria-checked="${toggles[id]}" data-act="toggle" data-arg="${id}"><span class="grow">${name}<small>${sub}</small></span><span class="switch" aria-hidden="true"></span></button>`; };
function chatPage() {
  return `${pageHead('Chat Hermes')}<div class="scroll"><h3 class="label">${tr('Topik', 'Topic')}</h3><div class="group">${toggle('server', 'Server & Web', tr('Fokus ke server dan web', 'Focus on server and web'), true)}${toggle('notify', tr('Notifikasi balasan', 'Reply notification'), tr('Saat app di latar belakang', 'When the app is in the background'), true)}</div>
    <h3 class="label">Hermes Agent</h3><div class="group"><div class="set-row">${img('pal-hermes', 30)}<span class="grow">Hermes Agent / OpenClaw<small>${tr('Agent di server sendiri', 'Agent on your own server')}</small></span></div></div></div>`;
}
let usageView = { metric: 'token', range: 30, table: false };
const usageBase = [
  { name: 'Hermes Agent', agent: true, tokens: 70040, sessions: 1, cost: null, days: [29] },
  { name: 'ChatGPT · Codex', tokens: 4150, sessions: 1, cost: null, days: [29] },
  { name: tr('Server kustom', 'Custom server'), tokens: 1390, sessions: 1, cost: null, days: [27] },
  { name: 'OpenRouter', tokens: 833, sessions: 1, cost: 0, days: [22] },
];
const kfmt = (n, digits = 2) => (n >= 1000 ? `${(n / 1000).toLocaleString(en ? 'en-US' : 'id-ID', { maximumFractionDigits: digits })}K` : String(n));
function usagePage() {
  const live = Object.entries(state.usage).map(([m, n]) => ({ name: m === 'Hermes Agent' ? 'Hermes Agent' : provider(state.provider).name, agent: m === 'Hermes Agent', tokens: n * 420, sessions: 1, cost: null, days: [29] }));
  const rows = [...usageBase];
  live.forEach(l => { const r = rows.find(x => x.name === l.name); if (r) rows[rows.indexOf(r)] = { ...r, tokens: r.tokens + l.tokens }; else rows.push(l); });
  const span = usageView.range === 1 ? 1 : usageView.range;
  const inRange = rows.map(r => ({ ...r, tokens: r.days.some(d => d >= 30 - span) ? r.tokens : 0 })).filter(r => r.tokens > 0).sort((x, y) => y.tokens - x.tokens);
  const total = inRange.reduce((t, r) => t + r.tokens, 0);
  const cost = usageView.metric === 'cost';
  const bars = Array.from({ length: Math.min(span, 30) }, (_, i) => {
    const day = 30 - Math.min(span, 30) + i;
    const agent = inRange.filter(r => r.agent && r.days.includes(day)).reduce((t, r) => t + r.tokens, 0);
    const direct = inRange.filter(r => !r.agent && r.days.includes(day)).reduce((t, r) => t + r.tokens, 0);
    return [agent, direct];
  });
  const peak = Math.max(1, ...bars.map(([x, y]) => x + y));
  const date = n => { const d = new Date(2026, 11, 19 - n); return d.toLocaleDateString(en ? 'en-GB' : 'id-ID', { day: 'numeric', month: 'short' }).replace('.', ''); };
  return `<header class="bar"><button type="button" class="icon-btn" data-act="back" aria-label="${tr('Kembali', 'Back')}">${img('pal-back', 40)}</button><h2 class="grow h-lg">${tr('Pemakaian AI', 'AI usage')}</h2><button type="button" class="icon-btn" data-act="ufilter" aria-label="${tr('Filter provider', 'Filter providers')}">${img('pal-filter', 40)}</button></header>
  <div class="scroll">
    <div class="seg two">${[['cost', tr('Biaya', 'Cost')], ['token', 'Token']].map(([id, n]) => `<button type="button" data-act="umetric" data-arg="${id}" aria-pressed="${usageView.metric === id}">${n}</button>`).join('')}</div>
    <div class="seg">${[[1, tr('24 jam', '24 h')], [7, tr('7 hari', '7 days')], [30, tr('30 hari', '30 days')], [90, tr('90 hari', '90 days')]].map(([id, n]) => `<button type="button" data-act="urange" data-arg="${id}" aria-pressed="${usageView.range === id}">${n}</button>`).join('')}</div>
    <div class="card usage-card">
      <b class="u-total">${cost ? '$0.00' : kfmt(total, 1)}</b><small>${tr(`${inRange.length ? inRange.reduce((t, r) => t + r.sessions, 0) : 0} sesi · ${13 + Object.values(state.usage).reduce((t, n) => t + n, 0)} balasan`, `${inRange.reduce((t, r) => t + r.sessions, 0)} sessions · ${13 + Object.values(state.usage).reduce((t, n) => t + n, 0)} replies`)}</small>
      ${usageView.table
        ? `<table class="u-table"><thead><tr><th>${tr('Provider', 'Provider')}</th><th>Token</th></tr></thead><tbody>${inRange.map(r => `<tr><td>${esc(r.name)}</td><td>${r.tokens.toLocaleString()}</td></tr>`).join('')}</tbody></table>`
        : `<div class="u-chart" role="img" aria-label="${tr('Grafik token per hari', 'Tokens per day chart')}">${bars.map(([x, y]) => `<span class="u-col">${y ? `<i class="u-direct" data-h="${Math.max(4, y / peak * 100)}"></i>` : ''}${x ? `<i class="u-agent" data-h="${x / peak * 100}"></i>` : ''}</span>`).join('')}</div>`}
      <div class="u-axis"><small>${date(Math.min(span, 30) - 1)}</small><button type="button" class="text" data-act="utable">${usageView.table ? tr('Lihat grafik', 'Show chart') : tr('Lihat tabel', 'Show table')}</button><small>${date(0)}</small></div>
      <p class="u-note">${tr('Ungu menggabungkan semua provider langsung.', 'Purple combines every direct provider.')}</p>
      ${inRange.map(r => `<div class="u-row"><i class="u-dot ${r.agent ? 'agent' : ''}"></i><span class="grow"><b>${esc(r.name)}</b><small>${(r.tokens / total * 100).toLocaleString(en ? 'en-US' : 'id-ID', { maximumFractionDigits: 1 })}% · ${r.sessions} ${tr('sesi', r.sessions === 1 ? 'session' : 'sessions')}</small></span><span class="u-val"><b>${kfmt(r.tokens)}</b><small>${r.cost == null ? tr('Tanpa harga', 'No price') : '$0.00'}</small></span></div>`).join('') || `<p class="note">${tr('Belum ada pemakaian di rentang ini.', 'No usage in this range.')}</p>`}
    </div>
    <p class="note">${tr('Di app, token dan biaya dibaca dari laporan provider. Di sini angkanya contoh.', 'In the app, tokens and costs come from provider reports. Here they are samples.')}</p>
  </div>`;
}
const docs = () => [
  ['license', 'pal-book', tr('Lisensi aplikasi', 'App license'), tr('Hermes Home dirilis dengan GPL-3.0-only. Kamu boleh memakai, mempelajari, mengubah, dan membagikannya sesuai GPL versi 3.', 'Hermes Home is released under GPL-3.0-only. You may use, study, change and share it under GPL version 3.')],
  ['privacy', 'pal-lock', tr('Kebijakan privasi', 'Privacy policy'), tr('Tidak ada akun Hermes Home, iklan, atau analitik. Data koneksi dan riwayat chat disimpan di HP kamu.', 'There is no Hermes Home account, ads or analytics. Connection data and chat history stay on your phone.')],
  ['security', 'pal-shield', tr('Pelaporan keamanan', 'Security reporting'), tr('Laporkan celah keamanan secara pribadi lewat GitHub Security Advisories di repositori Hermes Home.', 'Report vulnerabilities privately through GitHub Security Advisories on the Hermes Home repository.')],
  ['third', 'pal-braces', tr('Lisensi pihak ketiga', 'Third-party licenses'), tr('Daftar pustaka open source yang dipakai aplikasi, beserta lisensinya.', 'The open-source libraries the app uses, with their licenses.')],
];
function privacyPage() {
  return `${pageHead(tr('Privasi & aplikasi', 'Privacy & app'))}<div class="scroll">
    <h3 class="section sm">Hermes Home · 1.5.0-beta.4</h3>
    <div class="card row keystore">${img('pal-shield', 76)}<p>${tr('Kredensial disimpan terenkripsi menggunakan Android Keystore.', 'Credentials are stored encrypted with Android Keystore.')}</p></div>
    <h3 class="section sm">${tr('Dokumen', 'Documents')}</h3>
    <div class="group">${docs().map(([id, art, n]) => `<button type="button" class="set-row" data-act="doc" data-arg="${id}">${img(art, 34)}<span class="grow">${n}</span><span class="chev">›</span></button>`).join('')}</div>
    <p class="legal">© 2026 knxxy205 ${tr('dan kontributor Hermes Home', 'and Hermes Home contributors')} · GPL-3.0-only<br>${tr('Tanpa jaminan. Boleh dimodifikasi dan didistribusikan sesuai GPL versi 3.', 'No warranty. You may modify and distribute it under GPL version 3.')}</p>
    <button type="button" class="reset" data-act="resetapp">${tr('Pulihkan pengaturan aplikasi', 'Reset app settings')}</button></div>`;
}
function updatesPage() {
  const notes = en
    ? ['Sign in with your ChatGPT account in the browser, no API key.', 'Several named custom servers, and 9Router as its own provider.', 'Model test with Test all and Use this model.', 'Docker control on Home with exact-command confirmation.', 'Real provider logos and more consistent icons.', 'Smaller APK.']
    : ['Masuk dengan akun ChatGPT lewat browser, tanpa API key.', 'Beberapa server kustom bernama, dan 9Router sebagai provider sendiri.', 'Tes model dengan Tes semua dan Pakai model ini.', 'Kontrol Docker di Beranda dengan konfirmasi perintah persis.', 'Logo provider asli dan ikon yang lebih konsisten.', 'APK lebih kecil.'];
  return `${pageHead(tr('Pembaruan aplikasi', 'App updates'))}<div class="scroll"><div class="card update-hero">${img('pal-gift', 72)}<b>1.5.0-beta.4</b><small>${tr('Versi terpasang', 'Installed version')}</small></div>
    <h3 class="label">${tr('Yang baru di versi terpasang', 'New in the installed version')}</h3><ul class="notes">${notes.map(n => `<li>${n}</li>`).join('')}</ul>
    <button type="button" class="primary wide tall" data-act="checkupdate">${tr('Cek pembaruan', 'Check for updates')}</button></div>`;
}

// ---------- Render ----------
const screens = { home, terminal: term, files, chat, settings };
function render() {
  const keep = document.activeElement?.dataset?.input;
  sim.dataset.theme = state.theme;
  sim.innerHTML = `<div class="status" aria-hidden="true"><span>09:41</span><span>●●● 5G ▮</span></div><main class="screen ${state.tab}">${screens[state.tab]()}</main>${nav()}${state.lock ? `<div class="lockscreen">${img('pal-lock', 96)}<h3>Hermes Home ${tr('terkunci', 'is locked')}</h3><button type="button" class="primary" data-act="unlock">${tr('Buka dengan sidik jari', 'Unlock with fingerprint')}</button></div>` : ''}`;
  const out = sim.querySelector('[data-out]');
  if (out) { out.scrollTop = out.scrollHeight; out.style.fontSize = `${state.fontSize}px`; }
  sim.querySelectorAll('[data-h]').forEach(el => { el.style.height = `${el.dataset.h}%`; });
  const sample = sim.querySelector('[data-sample]');
  if (sample) sample.style.fontSize = `${state.fontSize}px`;
  if (layer) sim.append(layer);
  const log = sim.querySelector('[data-chat]');
  if (log) log.scrollTop = log.scrollHeight;
  if (keep) { const el = sim.querySelector(`[data-input="${keep}"]`); el?.focus({ preventScroll: true }); if (el?.setSelectionRange) el.setSelectionRange(el.value.length, el.value.length); }
}

// ---------- Events ----------
const actions = {
  close: closeLayer,
  umetric: m => { usageView.metric = m; render(); },
  urange: r => { usageView.range = Number(r); render(); },
  utable: () => { usageView.table = !usageView.table; render(); },
  ufilter: () => toast(tr('Filter provider: semua (simulasi)', 'Provider filter: all (simulation)')),
  refresh: () => { state.cpu = Math.max(8, Math.min(40, state.cpu + Math.round(Math.random() * 8 - 4))); render(); toast(tr('Data server diperbarui', 'Server data refreshed')); },
  hosts: () => { state.termView = 'hosts'; render(); },
  connect: async arg => {
    const local = arg === 'local';
    const h = local ? null : state.hosts[Number(arg)];
    toast(local ? tr('Membuka shell HP…', 'Opening device shell…') : tr(`Menghubungkan ke ${h.name}…`, `Connecting to ${h.name}…`));
    await wait(500);
    const name = local ? tr('HP', 'Device') : 'bash';
    let i = state.sessions.findIndex(x => x.host === (local ? 'local' : h.name));
    if (i < 0) { state.sessions.push({ name, host: local ? tr('Terminal HP', 'Device terminal') : h.name, lines: local ? [{ t: tr('Shell Android tanpa root. Perintah server tidak tersedia di sini.\n', 'Android shell without root. Server commands are not available here.\n'), k: '' }] : [] }); i = state.sessions.length - 1; }
    state.session = i;
    state.termView = 'session';
    render();
  },
  addhost: () => {
    openDialog(`<div class="dlg-art">${img('pal-plus', 48)}</div><h3>${tr('Tambah host SSH', 'Add SSH host')}</h3><form data-form="host"><input class="field" name="n" maxlength="24" placeholder="${tr('Nama, mis. VPS', 'Name, e.g. VPS')}" aria-label="${tr('Nama', 'Name')}"><input class="field" name="a" maxlength="48" value="demo@vps.example:22" aria-label="user@host:port"><p class="note">${tr('Di app, sidik jari host diverifikasi saat pertama tersambung.', 'In the app, the host fingerprint is verified on first connect.')}</p><div class="dlg-actions"><button type="button" class="text" data-act="close">${tr('Batal', 'Cancel')}</button><button type="submit" class="primary">${tr('Simpan', 'Save')}</button></div></form>`, tr('Tambah host SSH', 'Add SSH host'));
    layer.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const f = e.target; state.hosts.push({ name: f.n.value.trim() || `Host ${state.hosts.length + 1}`, addr: f.a.value.trim() || 'demo@vps.example:22', art: 'pal-server-mini' }); closeLayer(); render(); });
  },
  hostmenu: i => openSheet(`<div class="sheet-head">${img(state.hosts[i].art, 40)}<div><h3>${esc(state.hosts[i].name)}</h3><small>${esc(state.hosts[i].addr)}</small></div></div>${[['connect', 'pal-terminal', tr('Sambungkan', 'Connect')], ['hostfiles', 'pal-folder-mini', tr('Buka di Berkas', 'Open in Files')], ['hostinfo', 'pal-shield', tr('Sidik jari host', 'Host fingerprint')]].map(([a, art, n]) => `<button type="button" class="list-row" data-act="${a}" data-arg="${i}">${img(art, 28)}<span class="grow"><b>${n}</b></span></button>`).join('')}`, state.hosts[i].name),
  hostfiles: () => go('files'),
  hostinfo: () => { closeLayer(); toast(tr('SHA256 terverifikasi (contoh)', 'SHA256 verified (sample)')); },
  hostsort: () => { state.hosts.reverse(); render(); toast(tr('Urutan host dibalik', 'Host order reversed')); },
  termprefs: () => { state.tab = 'settings'; state.page = ['terminal']; render(); },
  transfers: () => openSheet(`<div class="sheet-head">${img('pal-history', 40)}<h3>${tr('Riwayat transfer', 'Transfer history')}</h3></div><div class="list-row">${img('pal-cloud', 28)}<span class="grow"><b>compose.yaml</b><small>${tr('Diunggah · 2 KB', 'Uploaded · 2 KB')}</small></span>${img('pal-tick', 22)}</div><p class="note">${tr('Riwayat ini contoh.', 'This history is a sample.')}</p>`, tr('Riwayat transfer', 'Transfer history')),
  newfolder: () => {
    openDialog(`<div class="dlg-art">${img('pal-folder', 56)}</div><h3>${tr('Folder baru', 'New folder')}</h3><form data-form="mkdir"><input class="field" maxlength="32" placeholder="${tr('Nama folder', 'Folder name')}" aria-label="${tr('Nama folder', 'Folder name')}"><div class="dlg-actions"><button type="button" class="text" data-act="close">${tr('Batal', 'Cancel')}</button><button type="submit" class="primary">${tr('Buat', 'Create')}</button></div></form>`, tr('Folder baru', 'New folder'));
    layer.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const v = layer.querySelector('input').value.trim().replace(/[/\\]/g, ''); const here = folder(state.cwd); if (v && !here[v]) here[v] = {}; closeLayer(); render(); });
  },
  fsort: () => { fileSort = fileSort === 'name' ? 'desc' : 'name'; render(); toast(fileSort === 'name' ? tr('Urut nama A–Z', 'Sorted A–Z') : tr('Urut nama Z–A', 'Sorted Z–A')); },
  editpath: () => {
    openDialog(`<div class="dlg-art">${img('pal-pencil', 48)}</div><h3>${tr('Buka lokasi', 'Go to path')}</h3><form data-form="path"><input class="field" value="${esc(cwdPath())}" maxlength="80" aria-label="${tr('Lokasi', 'Path')}"><div class="dlg-actions"><button type="button" class="text" data-act="close">${tr('Batal', 'Cancel')}</button><button type="submit" class="primary">${tr('Buka', 'Open')}</button></div></form>`, tr('Buka lokasi', 'Go to path'));
    layer.querySelector('form').addEventListener('submit', e => {
      e.preventDefault();
      const parts = layer.querySelector('input').value.trim().replace(/^\/srv\/demo\/?/, '').split('/').filter(Boolean);
      let node = state.files; const ok = parts.every(p => { node = node[p]; return node && !isFile(node); });
      closeLayer();
      if (ok) { state.cwd = parts; state.query = ''; render(); } else toast(tr('Folder tidak ada di demo', 'Folder not found in the demo'));
    });
  },
  chatmenu: () => openSheet(`<div class="sheet-head"><h3>${tr('Opsi obrolan', 'Chat options')}</h3></div>${[['chatset', 'pal-tune', tr('Setelan chat', 'Chat settings')], ['picker', 'pal-container', tr('Pilih model', 'Choose model')], ['clearchat', 'pal-pocket', tr('Bersihkan obrolan', 'Clear chat')]].map(([a, art, n]) => `<button type="button" class="list-row ${a === 'clearchat' ? 'danger-row' : ''}" data-act="${a}">${img(art, 28)}<span class="grow"><b>${n}</b></span></button>`).join('')}`, tr('Opsi obrolan', 'Chat options')),
  chatset: () => { state.tab = 'settings'; state.page = ['chat']; closeLayer(); render(); },
  clearchat: () => { state.messages = []; closeLayer(); render(); },
  workdir: () => openSheet(`<div class="sheet-head">${img('pal-folder-mini', 40)}<h3>${tr('Folder kerja', 'Working folder')}</h3></div>${['', '/srv/demo', '/srv/demo/data', '/srv/demo/logs'].map(d => `<button type="button" class="list-row ${state.workdir === d ? 'current' : ''}" data-act="setworkdir" data-arg="${d}">${img('pal-folder-mini', 28)}<span class="grow"><b>${d || tr('Tanpa folder kerja', 'No working folder')}</b></span></button>`).join('')}`, tr('Folder kerja', 'Working folder')),
  setworkdir: d => { state.workdir = d || ''; closeLayer(); render(); },
  agentmodel: () => openSheet(`<div class="sheet-head">${img('pal-hermes', 40)}<h3>${tr('Model agent', 'Agent model')}</h3></div>${['coding', 'general', 'research'].map(m => `<button type="button" class="list-row ${state.agentModel === m ? 'current' : ''}" data-act="setagentmodel" data-arg="${m}"><span class="grow"><b>${m}</b></span>${state.agentModel === m ? img('pal-tick', 22) : ''}</button>`).join('')}<h4 class="label">${img('pal-tune', 22)} ${tr('Penalaran', 'Reasoning')}</h4><div class="chips">${['default', 'low', 'medium', 'high'].map(e => `<button type="button" class="chip" data-act="agenteffort" data-arg="${e}" aria-pressed="${state.effort === e}">${e === 'default' ? 'Default' : e[0].toUpperCase() + e.slice(1)}</button>`).join('')}</div>`, tr('Model agent', 'Agent model')),
  setagentmodel: m => { state.agentModel = m; actions.agentmodel(); render(); },
  agenteffort: e => { state.effort = e; render(); actions.agentmodel(); },
  reply: text => { state.draft = `> ${text.slice(0, 60)}\n`; render(); sim.querySelector('[data-input="chat"]')?.focus(); },
  copymsg: () => toast(tr('Jawaban disalin', 'Reply copied')),
  sharemsg: () => toast(tr('Membuka menu bagikan (simulasi)', 'Opening the share sheet (simulation)')),
  doc: id => { const d = docs().find(x => x[0] === id); openSheet(`<div class="sheet-head">${img(d[1], 40)}<h3>${d[2]}</h3></div><p class="doc-text">${d[3]}</p>`, d[2]); },
  resetapp: () => confirmDialog({ art: 'pal-refresh', title: tr('Pulihkan pengaturan?', 'Reset settings?'), text: tr('Tema, bahasa, terminal, dan chat kembali ke bawaan. Profil server tidak dihapus.', 'Theme, language, terminal and chat return to defaults. Server profiles stay.'), ok: tr('Pulihkan', 'Reset'), danger: true, onOk: () => { state.themeChoice = 'system'; state.theme = 'dark'; state.fontSize = 13; state.effort = 'default'; render(); toast(tr('Pengaturan dipulihkan', 'Settings reset')); } }),
  tab: go,
  metric, services, docker,
  service: name => toast(tr(`Membuka ${name} di browser (simulasi)`, `Opening ${name} in the browser (simulation)`)),
  dfilter: id => { dockerFilter = id; docker(); },
  container: name => container(name),
  logs: name => container(name, 'logs'),
  dact: arg => dockerAction(...arg.split('|')),
  quick: cmd => runInTerminal(cmd),
  key: k => {
    const input = sim.querySelector('[data-input="term"]');
    if (k === 'clear') { run('clear'); render(); return; }
    if (k === 'Ctrl+C') { print(`demo@home:~$ ${input?.value ?? ''}^C`, 'p'); render(); return; }
    if (k === '↑' && input) { input.value = state.history.at(-1) ?? ''; input.focus(); return; }
    if (k === 'Tab' && input) { const match = Object.keys(folder(state.cwd)).find(n => n.startsWith(input.value.split(' ').pop())); if (match) input.value = input.value.replace(/\S*$/, match); input.focus(); return; }
    input?.focus();
  },
  sessions,
  newsession: () => { state.sessions.push({ name: `bash ${state.sessions.length + 1}`, lines: [] }); state.session = state.sessions.length - 1; closeLayer(); render(); },
  pick: i => { state.session = Number(i); closeLayer(); render(); },
  endsession: i => confirmDialog({ art: 'pal-trash', title: tr('Akhiri sesi?', 'End session?'), text: tr('Koneksi SSH sesi ini ditutup.', 'This session’s SSH connection closes.'), ok: tr('Akhiri', 'End'), danger: true, onOk: () => { state.sessions.splice(Number(i), 1); state.session = 0; render(); } }),
  rename: i => {
    openDialog(`<div class="dlg-art">${img('pal-pencil', 48)}</div><h3>${tr('Ganti nama sesi', 'Rename session')}</h3><form data-form="srename"><input class="field" value="${esc(state.sessions[i].name)}" maxlength="24" aria-label="${tr('Nama sesi', 'Session name')}"><div class="dlg-actions"><button type="button" class="text" data-act="close">${tr('Batal', 'Cancel')}</button><button type="submit" class="primary">${tr('Simpan', 'Save')}</button></div></form>`, tr('Ganti nama sesi', 'Rename session'));
    layer.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const v = layer.querySelector('input').value.trim(); if (v) state.sessions[i].name = v; closeLayer(); render(); });
  },
  tmux: t => { state.sessions.push({ name: `tmux: ${t}`, lines: [{ t: `[${t}] 0:bash* 1:logs\n`, k: '' }] }); state.session = state.sessions.length - 1; closeLayer(); render(); },
  cd: path => { state.query = ''; state.cwd = path.split('/').filter(Boolean); closeLayer(); render(); },
  crumb: n => { state.query = ''; state.cwd = state.cwd.slice(0, Number(n)); render(); },
  open: openFile,
  fmenu: fileMenu,
  'f-open': openFile,
  'f-cd': path => actions.cd(path),
  'f-download': path => { closeLayer(); toast(tr(`${path.split('/').pop()} tersimpan di Download (simulasi)`, `${path.split('/').pop()} saved to Downloads (simulation)`)); },
  'f-info': path => { const [parts, node] = nodeAt(path); openDialog(`<div class="dlg-art">${img('pal-info', 48)}</div><h3>${esc(parts.at(-1))}</h3><dl class="facts"><div><dt>${tr('Lokasi', 'Location')}</dt><dd>/srv/demo/${esc(parts.slice(0, -1).join('/'))}</dd></div><div><dt>${tr('Ukuran', 'Size')}</dt><dd>${isFile(node) ? node.size : '—'}</dd></div><div><dt>${tr('Izin', 'Permissions')}</dt><dd>rw-r--r--</dd></div></dl><div class="dlg-actions"><button type="button" class="primary" data-act="close">OK</button></div>`, parts.at(-1)); },
  'f-workdir': path => { closeLayer(); toast(tr(`Folder kerja Hermes Agent: /srv/demo/${path}`, `Hermes Agent working folder: /srv/demo/${path}`)); },
  'f-ask': path => actions.ask(path),
  'f-rename': renameEntry,
  'f-delete': path => { const [parts] = nodeAt(path); confirmDialog({ art: 'pal-trash', title: tr(`Hapus ${parts.at(-1)}?`, `Delete ${parts.at(-1)}?`), text: tr('Berkas dihapus dari server.', 'The item is deleted from the server.'), ok: tr('Hapus', 'Delete'), danger: true, onOk: () => { delete folder(parts.slice(0, -1))[parts.at(-1)]; render(); toast(tr('Dihapus', 'Deleted')); } }); },
  ask: path => { state.draft = tr(`Jelaskan isi ${path.split('/').pop()}`, `Explain ${path.split('/').pop()}`); go('chat'); },
  upload: () => { const parent = folder(state.cwd); const name = `catatan-${Object.keys(parent).length}.txt`; parent[name] = { size: '1 KB', text: tr('File contoh hasil unggahan.', 'Sample uploaded file.') }; render(); toast(tr(`${name} diunggah (simulasi)`, `${name} uploaded (simulation)`)); },
  prompt: id => send(prompts().find(p => p[0] === id)[1], replies[id]()),
  runcode: cmd => confirmDialog({ art: 'pal-terminal', title: tr('Jalankan di Terminal?', 'Run in Terminal?'), text: tr('Periksa dulu perintahnya. Tidak ada yang jalan sebelum kamu setuju.', 'Check the command first. Nothing runs until you agree.'), command: cmd, ok: tr('Jalankan', 'Run'), onOk: () => runInTerminal(cmd) }),
  answer: i => {
    const m = state.messages.findLast(x => x.question && !x.question.done);
    const o = m.question.options[Number(i)];
    m.question.done = o.label;
    send(o.label, { text: tr('Oke, ini perintahnya. Jalankan setelah kamu cek:', 'Okay, here is the command. Run it after you check it:'), code: o.code });
  },
  mode: () => openSheet(`<div class="sheet-head"><h3>${tr('Tujuan chat', 'Chat destination')}</h3></div>${[['provider', 'pal-headset', 'Provider', tr('Langsung ke provider AI', 'Straight to an AI provider')], ['agent', 'pal-hermes', 'Hermes Agent', tr('Agent di server sendiri', 'Agent on your own server')]].map(([id, art, n, sub]) => `<button type="button" class="list-row ${state.mode === id ? 'current' : ''}" data-act="setmode" data-arg="${id}">${img(art, 36)}<span class="grow"><b>${n}</b><small>${sub}</small></span></button>`).join('')}`, tr('Tujuan chat', 'Chat destination')),
  setmode: id => { state.mode = id; state.messages = []; closeLayer(); render(); },
  history: () => openSheet(`<div class="sheet-head">${img('pal-history', 40)}<h3>${tr('Riwayat chat', 'Chat history')}</h3></div>${state.messages.length ? `<div class="list-row">${img('pal-headset', 28)}<span class="grow"><b>${esc(state.messages[0].text)}</b><small>${tr('Barusan', 'Just now')}</small></span></div>` : `<p class="note">${tr('Belum ada chat tersimpan.', 'No saved chats yet.')}</p>`}<p class="note">${tr('Di app, riwayat dienkripsi di HP.', 'In the app, history is encrypted on the phone.')}</p>`, tr('Riwayat chat', 'Chat history')),
  newchat: () => { state.messages = []; render(); },
  attach: () => openSheet(`<div class="sheet-head"><h3>${tr('Lampiran', 'Attach')}</h3></div>${[['pal-photo', tr('Foto', 'Photo'), tr('Hingga 25 MB, butuh model gambar', 'Up to 25 MB, needs an image model')], ['pal-doc', 'File', tr('Teks UTF-8 hingga 512 KB, atau PDF', 'UTF-8 text up to 512 KB, or PDF')]].map(([art, n, sub]) => `<button type="button" class="list-row" data-act="attachpick">${img(art, 32)}<span class="grow"><b>${n}</b><small>${sub}</small></span></button>`).join('')}`, tr('Lampiran', 'Attach')),
  attachpick: () => { closeLayer(); toast(tr('Lampiran tidak tersedia di simulasi', 'Attachments are not available in the simulation')); },
  picker: () => { state.pickerProvider = null; picker(); },
  rail: id => { state.pickerProvider = id; picker(); },
  pickmodel: arg => { const [p, m] = arg.split('|'); state.provider = p; state.model = m; state.results = {}; closeLayer(); render(); },
  effort: e => { state.effort = e; picker(); },
  perm: p => { state.permission = p; picker(); },
  tochatgpt: () => { state.provider = 'chatgpt'; state.model = provider('chatgpt').models[0]; state.tab = 'settings'; state.page = ['profile', 'provider']; closeLayer(); render(); chatgptLogin(); },
  page: id => { state.page.push(id); render(); },
  back: () => { state.page.pop(); render(); },
  provider: id => { state.provider = id; state.model = provider(id).models[0]; render(); },
  custom: i => { state.provider = 'custom'; state.customIndex = Number(i); state.model = provider('custom').models[0]; render(); },
  addcustom: () => {
    openDialog(`<div class="dlg-art">${img('pal-server-mini', 48)}</div><h3>${tr('Server kustom baru', 'New custom server')}</h3><form data-form="custom"><input class="field" name="n" maxlength="24" placeholder="${tr('Nama, mis. Ollama', 'Name, e.g. Ollama')}" aria-label="${tr('Nama', 'Name')}"><input class="field" name="u" maxlength="60" value="http://${HOST}:11434/v1" aria-label="Base URL"><div class="dlg-actions"><button type="button" class="text" data-act="close">${tr('Batal', 'Cancel')}</button><button type="submit" class="primary">${tr('Tambah', 'Add')}</button></div></form>`, tr('Server kustom baru', 'New custom server'));
    layer.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const f = e.target; state.custom.push({ name: f.n.value.trim() || `Server ${state.custom.length + 1}`, url: f.u.value.trim() }); closeLayer(); render(); });
  },
  'chatgpt-login': chatgptLogin,
  'chatgpt-out': () => { state.chatgpt = false; render(); toast(tr('Keluar dari ChatGPT', 'Signed out of ChatGPT')); },
  modeltest: modelTest,
  testone: m => testModel(m),
  testall: testAll,
  usemodel: m => { state.model = m; render(); modelTest(); toast(tr(`Model diganti ke ${m}. Di app, tap Simpan.`, `Switched to ${m}. In the app, tap Save.`)); },
  copysummary: () => { navigator.clipboard?.writeText(state.board.map(r => `${r.model}  ${r.ok ? fmtMs(r.ms) : 'GAGAL'}  ${r.provider}`).join('\n')).catch(() => {}); toast(tr('Ringkasan disalin', 'Summary copied')); },
  clearresults: () => { state.results = {}; state.board = []; modelTest(); },
  theme: t => { state.themeChoice = t; state.theme = t === 'system' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : t; render(); },
  lang: l => { en = l === 'en'; render(); },
  font: d => { state.fontSize = Math.min(18, Math.max(10, state.fontSize + Number(d))); render(); },
  toggle: id => { toggles[id] = !toggles[id]; render(); },
  lock: () => { state.lock = true; render(); },
  unlock: () => { state.lock = false; render(); },
  checkupdate: () => toast(tr('Sudah versi terbaru (simulasi)', 'You’re up to date (simulation)')),
};
sim.addEventListener('click', event => {
  const el = event.target.closest('[data-act]');
  if (!el || el.disabled || !sim.contains(el)) return;
  const fn = actions[el.dataset.act];
  if (fn) { event.preventDefault(); fn(el.dataset.arg); }
});
sim.addEventListener('input', event => {
  const kind = event.target.dataset.input;
  if (kind === 'files') { state.query = event.target.value; render(); }
  if (kind === 'docker') { dockerQuery = event.target.value; docker(); const el = layer.querySelector('input'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  if (kind === 'chat') { state.draft = event.target.value; sim.querySelector('.send')?.classList.toggle('idle', !state.draft.trim()); }
  if (kind === 'hosts') { state.hostQuery = event.target.value; render(); }
});
sim.addEventListener('submit', event => {
  const form = event.target.dataset.form;
  if (form === 'term') { event.preventDefault(); run(event.target.querySelector('input').value); render(); sim.querySelector('[data-input="term"]').focus({ preventScroll: true }); }
  if (form === 'chat') { event.preventDefault(); send(state.draft); }
  if (form === 'answer') {
    event.preventDefault();
    const text = event.target.querySelector('input').value.trim();
    const m = state.messages.findLast(x => x.question && !x.question.done);
    if (!text || !m) return;
    m.question.done = text;
    send(text, guess(text));
  }
});
sim.addEventListener('keydown', event => {
  if (event.key === 'Escape' && layer) { closeLayer(); event.stopPropagation(); }
  if (event.key === 'Enter' && event.target.dataset.input === 'hosts') event.preventDefault();
  if (event.key === 'Enter' && !event.shiftKey && event.target.dataset.input === 'chat') { event.preventDefault(); send(state.draft); }
});

// Uptime clock ticks like the app.
setInterval(() => {
  upSeconds += 1;
  if (document.hidden) return;
  sim.querySelectorAll('[data-clock]').forEach(el => { el.textContent = clock(); });
  layer?.querySelectorAll('[data-clock]').forEach(el => { el.textContent = clock(); });
}, 1000);

// Live CPU wobble on Home only; paused for reduced motion.
if (!reduced) setInterval(() => {
  if (state.tab !== 'home' || document.hidden) return;
  state.cpu = Math.max(12, Math.min(48, state.cpu + Math.round(Math.random() * 10 - 5)));
  const el = sim.querySelector('[data-cpu]');
  if (el) el.textContent = `${state.cpu}%`;
}, 3000);

// Tour buttons beside the phone.
demo.querySelectorAll('[data-tour]').forEach(button => button.addEventListener('click', () => {
  const id = button.dataset.tour;
  closeLayer();
  if (id === 'chatgpt' || id === 'test') { state.tab = 'settings'; state.page = ['profile', 'provider']; render(); if (id === 'test') modelTest(); else if (!state.chatgpt) chatgptLogin(); }
  else { if (id === 'terminal') state.termView = 'hosts'; go(id); if (id === 'home') docker(); }
  if (matchMedia('(max-width: 900px)').matches) sim.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
}));

run('docker ps');
render();

demo.hidden = false;
document.querySelector('[data-demo-link]').hidden = false;
const shortcut = document.querySelector('.pitch .secondary');
shortcut.hash = 'demo';
shortcut.querySelector('span').textContent = en ? 'Try demo' : 'Coba demo';
