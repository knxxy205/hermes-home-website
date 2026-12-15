import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

const root = document.documentElement;
const en = root.lang === 'en';
const theme = document.querySelector('.theme');
const darkMode = matchMedia('(prefers-color-scheme: dark)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let useSystem = true;

function setControl(button, label, icon) {
  button.setAttribute('aria-label', label);
  button.title = label;
  button.querySelector('use').setAttribute('href', `#${icon}`);
  button.hidden = false;
}

function setTheme(dark) {
  root.dataset.theme = dark ? 'dark' : 'light';
  setControl(theme, dark ? (en ? 'Use light theme' : 'Pakai tema terang') : (en ? 'Use dark theme' : 'Pakai tema gelap'), dark ? 'sun' : 'moon');
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--sky').trim();
}
let savedTheme;
try { savedTheme = sessionStorage.getItem('theme'); } catch {}
useSystem = !savedTheme;
setTheme(useSystem ? darkMode.matches : savedTheme === 'dark');
darkMode.addEventListener('change', () => { if (useSystem) setTheme(darkMode.matches); });
theme.addEventListener('click', () => {
  useSystem = false;
  setTheme(root.dataset.theme !== 'dark');
  try { sessionStorage.setItem('theme', root.dataset.theme); } catch {}
});

const menu = document.querySelector('.menu');
const navigation = document.querySelector('.navigation');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? (en ? 'Close menu' : 'Tutup menu') : (en ? 'Open menu' : 'Buka menu'));
}

menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
menu.hidden = false;

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

document.addEventListener('click', (event) => {
  if (!navigation.contains(event.target) || event.target.closest('a')) setMenu(false);
});

navigation.addEventListener('focusout', (event) => {
  if (event.relatedTarget && !navigation.contains(event.relatedTarget)) setMenu(false);
});

// Preserve the active section when switching languages.
for (const link of document.querySelectorAll('.languages a')) {
  link.addEventListener('click', event => {
    if (link.lang === root.lang) {
      event.preventDefault();
      return;
    }
    const sections = document.querySelectorAll('main section[id]');
    const visible = [...sections].find(section => {
      const box = section.getBoundingClientRect();
      return box.top <= innerHeight / 2 && box.bottom > innerHeight / 2;
    });
    const keepFeature = visible?.id === 'fitur' || (!visible && linkedFeature() >= 0);
    link.hash = keepFeature ? tabs[current].id : (visible?.id ?? '');
  });
}
const narrow = matchMedia('(max-width: 1100px)');
narrow.addEventListener('change', () => setMenu(false));

// Without JavaScript the five articles remain readable in document order.
const choices = document.querySelector('.choices');
const tabs = [...choices.querySelectorAll('button')];
const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
const controls = document.querySelector('.controls');
const position = controls.querySelector('[role="status"]');
let current = 0;

function selectFeature(index, focus = false) {
  current = (index + tabs.length) % tabs.length;
  tabs.forEach((tab, i) => {
    const active = i === current;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    panels[i].hidden = !active;
  });
  const selected = tabs[current];
  position.textContent = `${current + 1} / ${tabs.length}`;
  position.setAttribute('aria-label', `${selected.textContent}, ${current + 1} ${en ? 'of' : 'dari'} ${tabs.length}`);
  if (focus) selected.focus({ preventScroll: true });
}

tabs.forEach((tab, index) => {
  panels[index].setAttribute('role', 'tabpanel');
  panels[index].setAttribute('aria-labelledby', tab.id);
  tab.addEventListener('click', () => selectFeature(index));
});
choices.addEventListener('keydown', (event) => {
  const keys = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: tabs.length - 1 };
  if (!Object.hasOwn(keys, event.key)) return;
  event.preventDefault();
  selectFeature(keys[event.key], true);
});
controls.querySelectorAll('button').forEach((button, index) => {
  button.addEventListener('click', () => selectFeature(current + (index ? 1 : -1)));
});
const chatLink = document.querySelector('[data-select]');
chatLink.addEventListener('click', (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  // Only one scroll should run. Native hash navigation and Lenis otherwise compete.
  event.preventDefault();
  event.stopPropagation();
  selectFeature(panels.findIndex(panel => panel.id === chatLink.dataset.select), true);
  if (location.hash !== chatLink.hash) history.pushState(null, '', chatLink.hash);
  const section = document.getElementById('fitur');
  if (lenis) {
    // Focusing the link can scroll the page before Lenis sees the next frame.
    const padding = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
    lenis.scrollTo(window.scrollY + section.getBoundingClientRect().top - padding);
  } else section.scrollIntoView();
});
// Link to the actual tab when enhanced, including when opened in a new window.
chatLink.hash = `tab-${chatLink.dataset.select}`;
function linkedFeature() {
  const target = location.hash.slice(1);
  return panels.findIndex((panel, i) => panel.id === target || tabs[i].id === target);
}
window.addEventListener('hashchange', () => {
  const index = linkedFeature();
  if (index < 0) return;
  selectFeature(index, true);
  document.getElementById('feature-title').scrollIntoView();
});
const initial = linkedFeature();
selectFeature(initial < 0 ? 0 : initial);
choices.hidden = controls.hidden = false;

// Keep real PNG links for browsers without dialog support and for opening a new tab.
const viewer = document.querySelector('dialog');
const photo = viewer.querySelector('img');
const error = viewer.querySelector('[role="status"]');
const title = viewer.querySelector('h2');

if (typeof viewer.showModal === 'function') {
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-view]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    title.textContent = link.dataset.view;
    photo.alt = link.querySelector('img')?.alt || link.closest('.slide')?.querySelector('.visual img').alt || link.dataset.view;
    photo.hidden = false;
    error.hidden = true;
    error.querySelector('a').href = link.href;
    photo.src = link.href;
    viewer.showModal();
    syncScroll();
  });

  photo.addEventListener('error', () => {
    photo.hidden = true;
    error.hidden = false;
  });

  viewer.addEventListener('click', (event) => {
    if (event.target !== viewer) return;
    const box = viewer.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) viewer.close();
  });
}

// Tilt just the model. Its link keeps a stable hit area while the screen moves.
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
function enableTilt(device) {
  const model = device.querySelector('.phone');
  let pressX;
  let tilted = false;
  function restPhone() {
    pressX = null;
    device.classList.remove('tracking');
    model.style.removeProperty('--yaw');
    model.style.removeProperty('--pitch');
  }
  device.addEventListener('pointerdown', event => {
    tilted = false;
    pressX = event.clientX;
  });
  device.addEventListener('pointermove', event => {
    if (reducedMotion.matches || root.classList.contains('paused')) return;
    if (pressX != null && Math.abs(event.clientX - pressX) >= 6) tilted = true;
    if (event.pointerType !== 'mouse' && !tilted) return;
    const rect = device.getBoundingClientRect();
    const x = clamp((event.clientX - rect.left) / rect.width, 0, 1);
    const y = clamp((event.clientY - rect.top) / rect.height, 0, 1);
    device.classList.add('tracking');
    model.style.setProperty('--yaw', `${x * 50 - 30}deg`);
    model.style.setProperty('--pitch', `${16 - y * 28}deg`);
  });
  for (const type of ['pointerleave', 'pointercancel', 'pointerup']) device.addEventListener(type, restPhone);
  device.addEventListener('click', event => {
    if (tilted && event.detail) event.preventDefault();
    tilted = false;
  });
  reducedMotion.addEventListener('change', restPhone);
}
document.querySelectorAll('.main-device,.visual').forEach(enableTilt);

// Animate the current panel on entry and again whenever the visitor comes back.
const motionSetting = document.querySelector('.motion-setting');
motionSetting.hidden = false;
motionSetting.addEventListener('click', () => {
  const paused = root.classList.toggle('paused');
  motionSetting.textContent = paused ? (en ? 'Play animations' : 'Aktifkan animasi') : (en ? 'Pause animations' : 'Jeda animasi');
});
const scenes = document.querySelectorAll('.stage,.slide,.demo,.start');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.classList.toggle('moving', entry.isIntersecting);
  });
  scenes.forEach(scene => observer.observe(scene));
} else {
  scenes.forEach(scene => scene.classList.add('moving'));
}

// The default artwork is static until the sticker controls are available.
const stage = document.querySelector('.stage');
const bubble = stage.querySelector('.speech');
const tip = document.querySelector('.tip');
let topLayer = 1;
let dismiss;
const steps = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

function say(button, text) {
  clearTimeout(dismiss);
  bubble.textContent = text;
  bubble.hidden = false;
  bubble.style.zIndex = ++topLayer;
  const box = button.getBoundingClientRect();
  const area = stage.getBoundingClientRect();
  const x = box.left - area.left + (box.width - bubble.offsetWidth) / 2;
  const y = box.top - area.top - bubble.offsetHeight;
  bubble.style.left = `${clamp(x, 0, area.width - bubble.offsetWidth)}px`;
  bubble.style.top = `${y < 0 ? box.bottom - area.top : y}px`;
  dismiss = setTimeout(() => { bubble.hidden = true; }, 1700);
}

function enableSticker(art) {
  const button = document.createElement('button');
  button.className = art.className;
  button.type = 'button';
  button.setAttribute('aria-label', en ? `${art.dataset.name} sticker` : `Stiker ${art.dataset.name}`);
  button.setAttribute('aria-describedby', 'hint');
  const lines = art.dataset.say.split('|');
  button.append(art.querySelector('img'));
  art.replaceWith(button);
  let line = 0;
  let drag;
  let moved = false;
  let lastTap = -Infinity;

  function move(left, top) {
    const x = clamp(left, 0, stage.clientWidth - button.offsetWidth);
    const y = clamp(top, 0, stage.clientHeight - button.offsetHeight);
    // Relative offsets keep the sticker in bounds after resizing or rotating the phone.
    button.style.setProperty('--x', `${100 * (x - button.offsetLeft) / button.offsetWidth}%`);
    button.style.setProperty('--y', `${100 * (y - button.offsetTop) / button.offsetHeight}%`);
    bubble.hidden = true;
  }
  function restore() {
    drag = null;
    lastTap = -Infinity;
    button.classList.remove('held', 'greet');
    button.style.removeProperty('--x');
    button.style.removeProperty('--y');
    button.style.removeProperty('z-index');
    bubble.hidden = true;
  }
  function greet() {
    button.classList.remove('greet');
    void button.offsetWidth;
    button.classList.add('greet');
  }
  button.addEventListener('animationend', event => {
    if (event.animationName === 'greet') button.classList.remove('greet');
  });
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary || drag) return;
    moved = false;
    bubble.hidden = true;
    const box = button.getBoundingClientRect();
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: box.left, top: box.top };
    button.setPointerCapture(event.pointerId);
    button.style.zIndex = ++topLayer;
    button.classList.remove('greet');
    button.classList.add('held');
  });
  button.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    moved = true;
    const area = stage.getBoundingClientRect();
    move(drag.left + dx - area.left, drag.top + dy - area.top);
  });
  function endDrag(event) {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    button.classList.remove('held');
    if (moved) {
      lastTap = -Infinity;
      greet();
      if (event.type === 'pointerup') say(button, en ? 'Double tap to reset' : 'Ketuk 2× untuk reset');
    }
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(type, endDrag);
  button.addEventListener('click', event => {
    if (moved && event.detail) return;
    if (event.detail && event.timeStamp - lastTap < 420) {
      restore();
      greet();
      return;
    }
    lastTap = event.detail ? event.timeStamp : -Infinity;
    button.style.zIndex = ++topLayer;
    greet();
    say(button, lines[line++ % lines.length]);
  });
  button.addEventListener('keydown', event => {
    if (event.key === 'Home') {
      event.preventDefault();
      restore();
    } else if (Object.hasOwn(steps, event.key)) {
      event.preventDefault();
      const [dx, dy] = steps[event.key];
      const box = button.getBoundingClientRect();
      const area = stage.getBoundingClientRect();
      button.style.zIndex = ++topLayer;
      move(box.left - area.left + dx * 16, box.top - area.top + dy * 16);
    }
  });
}
stage.querySelectorAll('.sticker').forEach(enableSticker);
tip.hidden = false;

// Use native scrolling for touch, the viewer and visitors who prefer less motion.
let lenis;
function syncScroll() {
  lenis?.destroy();
  lenis = undefined;
  if (reducedMotion.matches || root.classList.contains('paused') || viewer.open) return;
  lenis = new Lenis({ autoRaf: true, anchors: true, lerp: 0.115 });
}
syncScroll();
reducedMotion.addEventListener('change', syncScroll);
motionSetting.addEventListener('click', syncScroll);
viewer.addEventListener('close', syncScroll);
