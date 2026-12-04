/* Service Buddy AI - UI - FIXED v2 - Profile Photo Support */
const ICONS = {
  home: '<path d="M4 17L12 6L20 17V23H15V16H9V23H4V17Z" fill="currentColor"/>',
  clock: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7V12L15 14"/></g>',
  cal: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M3 9H21M8 2V6M16 2V6"/></g>',
  wrench: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></g>',
  chat: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></g>',
  user: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/></g>',
  close: '<path d="M6 6L18 18M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  star: '<path d="M12 2L15 8.5L22 9.3L17 14.1L18.2 21L12 17.8L5.8 21L7 14.1L2 9.3L8.8 8.5L12 2Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  settings: '<g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 9 15a1.65 1.65 0 0 0-1-1.51V13a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 15 15a1.65 1.65 0 0 0 1-1.51V13a2 2 0 0 1 4 0v.5a1.65 1.65 0 0 0-1 1.5z"/></g>'
};

function icon(name) {
  const svg = ICONS[name];
  if (!svg) return '';
  return `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" xmlns="http://www.w3.org/2000/svg">${svg}</svg>`;
}

function paint() {
  document.querySelectorAll('[data-i]').forEach(el => {
    const name = el.getAttribute('data-i');
    if (!name || !ICONS[name]) return;
    if (el.querySelector('svg')) return;
    el.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${ICONS[name]}</svg>`;
  });
}

function scrollCategories(dir) {
  const el = document.getElementById('cats');
  if (!el) return;
  const amount = el.clientWidth * 0.9;
  el.scrollBy({ left: dir * amount, behavior: 'smooth' });
  playTap();
}

function setupDrawer() {
  const menuBtn = document.getElementById('menuBtn');
  const closeBtn = document.getElementById('closeBtn');
  const drawer = document.getElementById('drawer');
  const scrim = document.getElementById('scrim');
  function open() {
    if (!drawer) return;
    drawer.setAttribute('aria-hidden', 'false');
    drawer.classList.add('open');
    menuBtn?.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    drawer.querySelector('.panel')?.classList.add('open');
  }
  function close() {
    if (!drawer) return;
    drawer.setAttribute('aria-hidden', 'true');
    drawer.classList.remove('open');
    menuBtn?.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    drawer.querySelector('.panel')?.classList.remove('open');
  }
  menuBtn?.addEventListener('click', open);
  closeBtn?.addEventListener('click', close);
  scrim?.addEventListener('click', close);
  drawer?.querySelectorAll('[data-go]').forEach(a => {
    a.addEventListener('click', () => close());
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.getAttribute('aria-hidden') === 'false') close();
  });
}

let audioCtx = null;
let soundEnabled = true;

function playTap() {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.frequency.value = 800;
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.1);
  } catch(e) {}
}

function setupSoundToggle() {
  const btn = document.getElementById('soundToggle');
  if (!btn) return;
  const saved = localStorage.getItem('sb_sound');
  if (saved !== null) soundEnabled = saved === 'true';
  function update() {
    btn.setAttribute('aria-pressed', String(soundEnabled));
    btn.textContent = `Tap sound: ${soundEnabled ? 'On' : 'Off'}`;
    localStorage.setItem('sb_sound', String(soundEnabled));
  }
  btn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    update();
    if (soundEnabled) playTap();
  });
  update();
}

function setupAdSound() {
  const v = document.getElementById('adVideo');
  const btn = document.getElementById('adSound');
  if (!v || !btn) return;
  btn.addEventListener('click', () => {
    v.muted = !v.muted;
    btn.setAttribute('aria-pressed', String(!v.muted));
    btn.setAttribute('aria-label', v.muted ? 'Turn ad sound on' : 'Turn ad sound off');
  });
}

function setupInstall() {
  const btn = document.getElementById('install');
  if (!btn) return;
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    btn.classList.remove('hide');
  });
  btn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    btn.classList.add('hide');
  });
}

function setupTabs() {
  document.querySelectorAll('[data-go]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const tab = el.getAttribute('data-go');
      if (!tab) return;
      document.querySelectorAll('.tabs [data-go]').forEach(b => {
        if (b.getAttribute('data-go') === tab) b.setAttribute('aria-current', 'true');
        else b.removeAttribute('aria-current');
      });
      document.querySelectorAll('main [data-tab]').forEach(s => {
        if (s.getAttribute('data-tab') === tab) s.classList.remove('hide');
        else s.classList.add('hide');
      });
      playTap();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  paint();
  setupDrawer();
  setupSoundToggle();
  setupAdSound();
  setupInstall();
  setupTabs();
  const cats = document.getElementById('cats');
  const dots = document.getElementById('catDots');
  if (cats && dots) {
    cats.addEventListener('scroll', () => {
      const page = Math.round(cats.scrollLeft / cats.clientWidth);
      dots.querySelectorAll('button').forEach((b,i) => {
        b.style.background = i === page ? 'var(--or)' : 'var(--line)';
      });
    }, { passive: true });
  }
});

window.SB_UI = { icon, paint, scrollCategories, playTap };
window.scrollCategories = scrollCategories;
