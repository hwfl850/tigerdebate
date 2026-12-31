// Shared site script for Tiger Debate Camp.
//
// Every page is complete HTML on its own. This script then loads
// src/data/content.json (the file the admin page edits) and swaps in anything
// that differs. If the file cannot be loaded, the page still reads correctly.

const SITE_ROOT = new URL('..', document.currentScript.src);

let _serverContent = null;
let _serverTheme   = null;

const CONTENT_DEFAULTS = {
  headline: 'Tiger Debate Camp',
  subheadline: '',
  contactEmail: 'tigerdebatecamp@gmail.com',
  announcement: { badge: '', title: '', body: '', ctaText: '', ctaHref: '' },
  // Details of the next camp. Empty fields show as "Coming soon" on the site.
  camp: {
    season: 'Summer 2027', heading: '', dates: '', time: '', location: '',
    grades: '', cost: '', registerUrl: '',
  },
  coaches: [], // { name, role, bio, photo }
  calendarEmbed: '',
  googleFormEmbed: '',
  events: [],  // { date, title, desc }
  team: [{ role: 'Founder & Director', name: 'Henry White' }],
  about: {},
};

const THEME_DEFAULTS = {
  showEvents: true, showTeam: true, showCta: true, showAnnouncement: true, showCalendar: false,
};

function readLocal(key) {
  try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (_) { return {}; }
}

function mergeContent(defaults, saved) {
  const out = JSON.parse(JSON.stringify(defaults));
  for (const [k, v] of Object.entries(saved || {})) {
    const d = defaults[k];
    if (Array.isArray(d)) { if (Array.isArray(v)) out[k] = v; }
    else if (d && typeof d === 'object') { if (v && typeof v === 'object') out[k] = { ...d, ...v }; }
    else if (typeof v === 'string') out[k] = v;
  }
  return out;
}

function currentContent() { return mergeContent(CONTENT_DEFAULTS, _serverContent || readLocal('tdc_content')); }
function currentTheme()   { return { ...THEME_DEFAULTS, ...(_serverTheme || readLocal('tdc_theme')) }; }

async function initSiteData() {
  try {
    const url = new URL('src/data/content.json', SITE_ROOT);
    url.searchParams.set('_', Date.now());
    const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(4000) });
    if (!res.ok) return;
    const data = await res.json();
    if (data && typeof data.content === 'object') _serverContent = data.content;
    if (data && typeof data.theme   === 'object') _serverTheme   = data.theme;
  } catch (_) { /* the page already holds its own copy of the text */ }
}

function escHtml(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Links typed into the admin page may only be web, mail, phone or on-site links.
function safeUrl(href) {
  const s = String(href || '').trim();
  if (!s) return '';
  try {
    const u = new URL(s, location.href);
    return ['http:', 'https:', 'mailto:', 'tel:', 'sms:'].includes(u.protocol) ? s : '';
  } catch (_) { return ''; }
}

const $all = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const lookup = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);

// Text ---------------------------------------------------------------------------
function applyText(c) {
  // data-text="about.heroBody" takes its text from that field. A field that is
  // missing leaves the page alone; a field cleared in admin hides the element.
  $all('[data-text]').forEach(el => {
    const v = lookup(c, el.dataset.text);
    if (typeof v !== 'string') return;
    if (!v.trim()) { if (el.hasAttribute('data-optional')) el.hidden = true; return; }
    el.hidden = false;
    if (el.textContent !== v) el.textContent = v;
  });
  const handle = String(c.about.instagramHandle || 'tigerdebate').replace(/^@/, '').trim();
  $all('[data-instagram]').forEach(a => {
    a.href = 'https://www.instagram.com/' + encodeURIComponent(handle);
    const label = a.querySelector('[data-handle]');
    if (label) label.textContent = '@' + handle;
  });
  $all('[data-email]').forEach(a => {
    a.href = 'mailto:' + c.contactEmail + (a.dataset.subject ? '?subject=' + encodeURIComponent(a.dataset.subject) : '');
    if (a.dataset.email === 'show') a.textContent = c.contactEmail;
  });
}

// Next camp ----------------------------------------------------------------------
function applyCamp(c) {
  const camp = c.camp;
  $all('[data-camp]').forEach(el => {
    const v = String(camp[el.dataset.camp] || '').trim();
    const row = el.closest('[data-row]');
    if (v) {
      el.textContent = v;
      if (row) { row.hidden = false; row.closest('.facts').hidden = false; }
    }
  });
  $all('[data-until]').forEach(el => { if (String(camp[el.dataset.until] || '').trim()) el.hidden = true; });
  const url = safeUrl(camp.registerUrl);
  if (url) {
    $all('[data-register]').forEach(a => { a.href = url; a.textContent = 'Register now'; });
    $all('[data-when-closed]').forEach(el => { el.hidden = true; });
    $all('[data-when-open]').forEach(el => { el.hidden = false; });
  }
}

function applyCoaches(c) {
  const list = document.getElementById('coach-list');
  const coaches = c.coaches.filter(p => p && p.name);
  if (!list || !coaches.length) return;
  list.innerHTML = coaches.map(p => {
    const photo = safeUrl(p.photo);
    return `<li>
      ${photo ? `<img src="${escHtml(photo)}" alt="" width="400" height="400" loading="lazy" />` : ''}
      <div><h3>${escHtml(p.name)}</h3>${p.role ? `<span>${escHtml(p.role)}</span>` : ''}</div>
      <p>${escHtml(p.bio)}</p></li>`;
  }).join('');
  document.getElementById('coaches').hidden = false;
}

// Announcement, dates, visibility --------------------------------------------------
function applySections(c, t) {
  const a = c.announcement;
  const notice = document.getElementById('announcement');
  if (notice && t.showAnnouncement && a.title.trim()) {
    const href = safeUrl(a.ctaHref);
    notice.querySelector('.wrap').innerHTML =
      `<strong>${escHtml([a.badge, a.title].filter(Boolean).join(': '))}</strong>` +
      (a.body ? `<span>${escHtml(a.body)}</span>` : '') +
      (href && a.ctaText ? `<a href="${escHtml(href)}">${escHtml(a.ctaText)}</a>` : '');
    notice.hidden = false;
  }

  const dates = document.getElementById('dates');
  const events = c.events.filter(e => e && (e.title || e.date));
  if (dates && t.showEvents && events.length) {
    dates.innerHTML = events.map(e =>
      `<li><b>${escHtml(e.date)}</b><div><strong>${escHtml(e.title)}</strong>${e.desc ? `<br>${escHtml(e.desc)}` : ''}</div></li>`).join('');
    dates.hidden = false;
  }

  if (!t.showCta) {
    const section = document.getElementById('register');
    if (section) section.hidden = true;
    $all('[data-register]').forEach(link => {
      if (link.getAttribute('href').includes('#register')) link.href = 'mailto:' + c.contactEmail;
    });
  }
}

// Menu -----------------------------------------------------------------------------
function initMenu() {
  const btn = document.getElementById('menu-btn');
  const nav = document.getElementById('site-nav');
  if (!btn || !nav) return;
  const set = open => { nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); };
  btn.addEventListener('click', () => set(!nav.classList.contains('open')));
  nav.addEventListener('click', () => set(false));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); btn.focus(); }
  });
}

async function bootSite() {
  initMenu();
  await initSiteData();
  const c = currentContent();
  const t = currentTheme();
  applyText(c);
  applyCamp(c);
  applyCoaches(c);
  applySections(c, t);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootSite);
else bootSite();
