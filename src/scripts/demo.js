const demo = document.querySelector('#demo');
const en = document.documentElement.lang === 'en';
const modes = [...demo.querySelectorAll('[data-mode]')];
function showMode(id) {
  for (const button of modes) {
    const selected = button.dataset.mode === id;
    button.setAttribute('aria-pressed', String(selected));
    document.getElementById(button.getAttribute('aria-controls')).hidden = !selected;
  }
}
for (const button of modes) button.addEventListener('click', () => showMode(button.dataset.mode));

// These fixtures are the only data source. Commands never reach a shell or a server.
const files = {
  logs: { 'web.log': '09:41  GET /     200 OK\n09:42  GET /faq  200 OK' },
  backups: { 'notes.txt': 'Last backup  09:30 UTC\nStatus       OK' },
  'README.md': '# Demo\n\nweb     running\ncache   running',
};
const replies = new Map([
  ['ls', Object.keys(files).join('   ')],
  ['pwd', '/srv/demo'],
  ['whoami', 'demo'],
  ['df -h /', 'Size  Used  Avail  Use%\n50G   7G    43G    14%'],
  ['docker ps', 'NAME    STATUS\nweb     Up 1 day\ncache   Up 1 day'],
  ['uptime', 'up 1 day, 2 min'],
]);
replies.set('help', [...replies.keys(), 'help', 'clear'].join('  ·  '));
const log = demo.querySelector('pre');
const input = demo.querySelector('input');
function simulate(value) {
  const cmd = value.trim().replace(/\s+/g, ' ');
  if (!cmd) return;
  if (cmd === 'clear') {
    log.replaceChildren();
    return;
  }
  const entry = document.createElement('span');
  const result = replies.get(cmd);
  entry.textContent = result ? `demo@home $ ${cmd}\n${result}\n` : (en ? 'Unknown demo command. Try help.\n' : 'Perintah demo belum tersedia. Coba help.\n');
  log.append(entry);
  if (log.childElementCount > 24) log.firstElementChild.remove();
  log.scrollTop = log.scrollHeight;
}
demo.querySelector('form').addEventListener('submit', event => {
  event.preventDefault();
  simulate(input.value);
  input.value = '';
  input.focus({ preventScroll: true });
});
demo.querySelectorAll('.cmds button').forEach(button => button.addEventListener('click', () => simulate(button.textContent)));
simulate('docker ps');

const entries = demo.querySelector('.entries');
const back = demo.querySelector('.path button');
const path = [];
function browse() {
  const item = path.reduce((folder, name) => folder[name], files);
  demo.querySelector('.path code').textContent = ['/srv/demo', ...path].join('/');
  back.disabled = !path.length;
  entries.replaceChildren();
  if (typeof item === 'string') {
    entries.textContent = item;
    return;
  }
  for (const [name, value] of Object.entries(item)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name + (typeof value === 'string' ? '' : '/');
    button.addEventListener('click', () => {
      path.push(name);
      browse();
      back.focus({ preventScroll: true });
    });
    entries.append(button);
  }
}
back.addEventListener('click', () => {
  path.pop();
  browse();
  entries.querySelector('button')?.focus({ preventScroll: true });
});
browse();

const hints = {
  'df -h /': en ? 'Check the Avail column for free space on the root partition.' : 'Lihat kolom Avail untuk sisa ruang di partisi utama.',
  'docker ps': en ? 'This lists the containers that are currently running.' : 'Perintah ini menampilkan container yang sedang aktif.',
  uptime: en ? 'This shows how long the server has been running.' : 'Ini menunjukkan berapa lama server sudah menyala.',
};
const answer = demo.querySelector('.reply p');
const code = demo.querySelector('.reply code');
const open = demo.querySelector('.reply button');
demo.querySelectorAll('[data-command]').forEach(button => button.addEventListener('click', () => {
  const cmd = button.dataset.command;
  answer.textContent = hints[cmd];
  code.textContent = cmd;
  code.hidden = open.hidden = false;
}));
open.addEventListener('click', () => {
  showMode('terminal');
  input.value = code.textContent;
  input.focus({ preventScroll: true });
});
demo.hidden = false;
document.querySelector('[data-demo-link]').hidden = false;
const shortcut = document.querySelector('.pitch .secondary');
shortcut.hash = 'demo';
shortcut.querySelector('span').textContent = en ? 'Try demo' : 'Coba demo';
