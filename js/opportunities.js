/* ===================================================================
   CLAIR DE LOI — Opportunities portal
   Short-term placements for students (age range set in Admin → Site content).

   Student:  #/opportunities          browse, search and filter
             #/opportunities/match    interested / not for you
             #/opportunities/saved    saved listings
   Org:      #/opportunities/submit   submit a listing for review
   Admin:    #/admin/opportunities    approval queue

   Data comes from /api/opportunities (see opportunities.py).
   Relies only on window.__cdl_utils.showToast (set in app.js).
   =================================================================== */

import { C, ages, ageList, guidelines, imgUrl, GUIDELINE_DEFAULTS } from './content.js';

export const OPP_TYPES = ['Internship', 'Work attachment', 'Job shadowing', 'Fellowship', 'Volunteering', 'Mentorship'];
export const OPP_INTERESTS = ['Law & Justice', 'Policy & Government', 'Social Impact', 'Media & Writing', 'Business & Finance', 'Technology', 'Science & Health', 'Education & Arts'];
const MODES = ['On-site', 'Hybrid', 'Remote'];
const ORG_TYPES = ['Law firm', 'Company', 'Government agency', 'Statutory board', 'Non-profit or charity', 'Social enterprise', 'School or university', 'Other'];
const ADMIN_EMAIL = 'clairdeloisingapore@gmail.com';
const WEEKS_PER_MONTH = 4.345;
const LS = 'cdl_opp_';

const DURATIONS = [
  ['any', 'Any duration'],
  ['w1', 'Up to 1 week'],
  ['w4', '1 to 4 weeks'],
  ['m3', '1 to 3 months'],
  ['gt3', 'More than 3 months'],
  ['ongoing', 'Indefinite / ongoing'],
  ['custom', 'Custom range']
];

// Intern guidelines are edited in Admin → Site content (defaults in content.js)
export const GUIDELINES = GUIDELINE_DEFAULTS;

// What a good "ideal intern" description covers. Ticks as the organisation types.
const COVERAGE = [
  ['Age range', /\baged?\b|\b1[3-9]\b|years? old|\bages?\b/i],
  ['Experience or skills', /experience|skill|able to|proficien|comfortable|knowledge|familiar/i],
  ['Suitable interests', /interest|enjoy|passion|curious|keen|like to/i],
  ['Workplace location', /locat|office|based|remote|hybrid|road|street|avenue|building|place\b|on-site|onsite/i],
  ['Hours and arrangement', /hour|\bam\b|\bpm\b|weekday|days a week|schedule|part-time|full-time|dress|attire/i],
  ['Qualities you look for', /look for|qualit|attitude|initiative|punctual|reliable|ownership|responsib|independen/i]
];

// Plain-language search: words students type → area of interest
const SYN = {
  law: 'Law & Justice', legal: 'Law & Justice', court: 'Law & Justice', lawyer: 'Law & Justice', hearing: 'Law & Justice', justice: 'Law & Justice', moot: 'Law & Justice', judge: 'Law & Justice', case: 'Law & Justice',
  policy: 'Policy & Government', government: 'Policy & Government', ministry: 'Policy & Government', civil: 'Policy & Government', politic: 'Policy & Government', public: 'Policy & Government',
  volunteer: 'Social Impact', community: 'Social Impact', charity: 'Social Impact', help: 'Social Impact', ngo: 'Social Impact', elderly: 'Social Impact',
  writ: 'Media & Writing', media: 'Media & Writing', journal: 'Media & Writing', edit: 'Media & Writing', social: 'Media & Writing', design: 'Media & Writing', film: 'Media & Writing',
  business: 'Business & Finance', finance: 'Business & Finance', bank: 'Business & Finance', account: 'Business & Finance', startup: 'Business & Finance', money: 'Business & Finance', econ: 'Business & Finance',
  tech: 'Technology', code: 'Technology', coding: 'Technology', software: 'Technology', ai: 'Technology', data: 'Technology', computer: 'Technology', app: 'Technology',
  science: 'Science & Health', lab: 'Science & Health', medic: 'Science & Health', health: 'Science & Health', hospital: 'Science & Health', bio: 'Science & Health', research: 'Science & Health',
  teach: 'Education & Arts', tutor: 'Education & Arts', school: 'Education & Arts', art: 'Education & Arts', museum: 'Education & Arts', music: 'Education & Arts'
};
const STOP = new Set('a an and or the in on at to for of with from by about my me i im like love want some any into is are be can do it this that who what where when how opportunity opportunities internship internships work job'.split(' '));

// ─── helpers ─────────────────────────────────────────────────────
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toast = (m, type) => { const u = window.__cdl_utils; if (u && u.showToast) u.showToast(esc(m), type); };
const store = {
  get(k, d) { try { const v = localStorage.getItem(LS + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
};
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const parseDate = s => { if (!s) return null; const d = new Date(String(s).slice(0, 10) + 'T00:00:00'); return isNaN(d) ? null : d; };
const fmtDate = d => d ? d.toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const fmtLong = d => d ? d.toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
const safeUrl = u => /^https?:\/\//i.test(String(u || '')) ? String(u) : '';
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
const uenValid = u => /^(\d{8}[A-Z]|(18|19|20)\d{2}\d{5}[A-Z]|[TSR]\d{2}[A-Z]{2}\d{4}[A-Z])$/.test(String(u || '').trim().toUpperCase());
const words = s => (String(s || '').trim().match(/\S+/g) || []).length;

const SVG = {
  search: '<circle cx="11" cy="11" r="7.5"/><path d="m20.5 20.5-4.2-4.2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  bookmark: '<path d="M6 3h12v18l-6-4.5L6 21z"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  out: '<path d="M7 17 17 7M8 7h9v9"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="1"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  shield: '<path d="M12 3 4.5 6v6c0 4.4 3.2 7.9 7.5 9 4.3-1.1 7.5-4.6 7.5-9V6z"/><path d="m9 12 2 2 4-4"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  grid: '<rect x="3" y="3" width="7.5" height="7.5"/><rect x="13.5" y="3" width="7.5" height="7.5"/><rect x="3" y="13.5" width="7.5" height="7.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5"/>',
  bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>'
};
const ico = (n, size = 16) => `<svg class="op-i" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SVG[n]}</svg>`;

// ─── data ────────────────────────────────────────────────────────
function durationLabel(o) {
  if (o.duration_text) return o.duration_text;
  if (o.duration_kind === 'ongoing') return 'Ongoing';
  const w = Number(o.duration_min_weeks), W = Number(o.duration_max_weeks);
  const f = x => x >= 8 ? `${Math.round(x / WEEKS_PER_MONTH)} months` : x < 1 ? `${Math.max(1, Math.round(x * 5))} days` : `${Math.round(x)} week${Math.round(x) === 1 ? '' : 's'}`;
  if (o.duration_kind === 'range' && W && W !== w) return `${f(w)} – ${f(W)}`;
  return w ? f(w) : 'Short-term';
}
function normalise(r) {
  const lo = r.duration_kind === 'ongoing' ? null : Number(r.duration_min_weeks) || null;
  const hi = r.duration_kind === 'ongoing' ? null : Number(r.duration_max_weeks) || lo;
  return {
    ...r, id: String(r.id), _deadline: parseDate(r.deadline), _added: new Date(r.created_at || 0),
    _lo: lo, _hi: hi, _ongoing: r.duration_kind === 'ongoing', _dur: durationLabel(r),
    _ages: `Ages ${r.age_min || ages().min}–${r.age_max || ages().max}`,
    _type: r.opp_type === 'Other' && r.type_other ? r.type_other : r.opp_type,
    _photos: (Array.isArray(r.photo_urls) ? r.photo_urls : String(r.photo_urls || '').split('\n')).filter(u => /^https:\/\//.test(u)).slice(0, 2)
  };
}
const daysLeft = o => o._deadline ? Math.round((o._deadline - today()) / 864e5) : null;
const isClosed = o => o._deadline && daysLeft(o) < 0;

let CACHE = null;
export async function loadOpportunities(force = false) {
  if (CACHE && !force) return CACHE;
  try {
    const r = await fetch('/api/opportunities', { headers: { Accept: 'application/json' } });
    CACHE = r.ok ? (await r.json()).map(normalise) : [];
  } catch (e) { CACHE = []; }
  window.__cdl_opportunities = CACHE;
  return CACHE;
}

// Duration filter: does the listing's length fall in the chosen band?
function durationMatch(o, D) {
  if (D.key === 'any') return true;
  if (o._ongoing) return D.key === 'ongoing' || ((D.key === 'gt3' || D.key === 'custom') && D.indef);
  if (D.key === 'ongoing') return false;
  const lo = o._lo || 0, hi = o._hi || lo;
  const band = { w1: [0, 1], w4: [1, 4.35], m3: [4.35, 13], gt3: [13.01, Infinity] }[D.key];
  if (D.key === 'gt3') return hi > 13;
  if (band) return lo <= band[1] && hi >= band[0];
  if (D.key === 'custom') {
    const a = D.min !== '' && !isNaN(+D.min) ? +D.min * WEEKS_PER_MONTH : 0;
    const b = D.max !== '' && !isNaN(+D.max) ? +D.max * WEEKS_PER_MONTH : Infinity;
    return hi >= a && lo <= b;
  }
  return true;
}

function score(o, q) {
  const ws = q.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 1 && !STOP.has(w));
  if (!ws.length) return 1;
  const t = o.title.toLowerCase(), d = `${o.summary} ${o.description}`.toLowerCase(), g = `${o.org_name} ${o.location}`.toLowerCase(), c = `${o.interest} ${o.opp_type}`.toLowerCase();
  let s = 0;
  for (const w of ws) {
    if (t.includes(w)) s += 3; if (c.includes(w)) s += 3; if (d.includes(w)) s += 1; if (g.includes(w)) s += 1;
    const k = Object.keys(SYN).find(k => w.startsWith(k)); if (k && SYN[k] === o.interest) s += 3;
  }
  return s;
}

// ─── shared pieces ───────────────────────────────────────────────
const deadlineText = o => o._deadline ? `Applications close ${fmtDate(o._deadline)}` : 'Rolling applications';
const urgentHTML = o => { const n = daysLeft(o); if (n === null || n < 0 || n > 14) return ''; return `<span class="op-urgent">${n === 0 ? 'Closes today' : n === 1 ? '1 day left' : n + ' days left'}</span>`; };
const metaHTML = o => `<ul class="op-meta">
  <li>${ico('clock', 14)}${esc(o._dur)}</li><li>${ico('user', 14)}${esc(o._ages)}</li>
  <li>${ico('pin', 14)}${esc(o.work_mode === 'Remote' ? 'Remote' : (o.work_mode === 'Hybrid' ? 'Hybrid · ' : '') + (o.location || 'Singapore'))}</li></ul>`;
const viewHref = o => `#/opportunities/view/${encodeURIComponent(o.id)}`;

function rowHTML(o, saved) {
  return `<article class="op-row" data-go="${esc(o.id)}" tabindex="0" aria-label="${esc(o.title)}, open listing">
    <div class="op-row-main">
      <span class="op-kicker">${esc(o._type)} · ${esc(o.interest)}</span>
      <a class="op-row-title" href="${viewHref(o)}">${esc(o.title)}</a>
      <span class="op-org">${esc(o.org_name)}</span>
      <p class="op-desc">${esc(o.summary)}</p>
      ${metaHTML(o)}
    </div>
    <div class="op-row-side">
      <span class="op-close">${esc(deadlineText(o))}</span>
      ${urgentHTML(o)}
      <button type="button" class="op-save" data-save="${esc(o.id)}" aria-pressed="${saved}">${ico('bookmark', 13)}<span>${saved ? 'Saved' : 'Save'}</span></button>
    </div>
  </article>`;
}
function cardHTML(o, saved) {
  const n = daysLeft(o);
  return `<article class="op-card" data-go="${esc(o.id)}" tabindex="0" aria-label="${esc(o.title)}, open listing">
    <span class="op-card-tab">${esc(o._type)}</span>
    ${n !== null && n >= 0 && n <= 7 ? '<span class="op-closing">Closing soon</span>' : ''}
    <div class="op-card-head"><a class="op-card-title" href="${viewHref(o)}">${esc(o.title)}</a>
      <button type="button" class="op-mark" data-save="${esc(o.id)}" aria-pressed="${saved}" aria-label="${saved ? 'Remove from saved' : 'Save'}">${ico('bookmark', 18)}</button></div>
    <span class="op-org">${esc(o.org_name)}</span>
    <p class="op-desc">${esc(o.summary)}</p>
    <dl class="op-card-foot"><div><dd>${esc(o._dur)}</dd><dd>${esc(o.work_mode === 'Remote' ? 'Remote' : (o.work_mode === 'Hybrid' ? 'Hybrid · ' : '') + (o.location || ''))}</dd></div>
      <div><dd>${esc(o._ages)}</dd><dd class="op-red">${o._deadline ? 'Closes ' + esc(fmtDate(o._deadline)) : 'Rolling'}</dd></div></dl>
  </article>`;
}

// Per-browser state shared by every portal page
const PSTATE = {
  get saved() { return new Set(store.get('saved', [])); },
  setSaved(set) { store.set('saved', [...set]); },
  get votes() { return store.get('votes', {}); },
  get applied() { return store.get('applied', {}); },          // id -> ISO date the student said they applied
  get acked() { return new Set(store.get('acked', [])); },     // guideline checklist done, once per listing
  filters() { try { return JSON.parse(sessionStorage.getItem(LS + 'filters') || 'null'); } catch (e) { return null; } },
  setFilters(f) { try { sessionStorage.setItem(LS + 'filters', JSON.stringify(f)); } catch (e) { /* private mode */ } }
};
function calendarLink(o, kind = 'deadline') {
  if (!o._deadline) return '';
  const g = d => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const day = new Date(o._deadline); if (kind === 'reminder') day.setDate(day.getDate() - 7); if (day < today()) day.setTime(today().getTime());
  const end = new Date(day); end.setDate(end.getDate() + 1);
  const title = kind === 'reminder' ? `Reminder: apply for ${o.title} (closes ${fmtDate(o._deadline)})` : `Apply: ${o.title}`;
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${g(day)}/${g(end)}&details=${encodeURIComponent(o.org_name + '\n' + location.origin + '/' + viewHref(o))}`;
}
const reminderDate = o => { if (!o._deadline) return null; const d = new Date(o._deadline); d.setDate(d.getDate() - 7); return d < today() ? today() : d; };

// ─── apply flow: checklist → leaving the site → "did you apply?" ──
function applyFlow(o, onDone) {
  const url = safeUrl(o.apply_url); if (!url) return;
  const ov = document.createElement('div'); ov.className = 'op-ov'; ov.innerHTML = `<div class="op-dlg op-dlg-sm" role="dialog" aria-modal="true" aria-labelledby="op-af-h"></div>`;
  document.body.appendChild(ov); document.body.style.overflow = 'hidden';
  const box = ov.firstElementChild; const last = document.activeElement;
  const close = () => { ov.remove(); document.body.style.overflow = ''; last && last.focus && last.focus(); };
  ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-af-close]')) close(); });
  ov.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  const leave = () => {
    // open the tab now, inside the click, so pop-up blockers allow it; point it at the organisation after the notice
    const tab = window.open('about:blank', '_blank');
    if (tab) { try { tab.opener = null; } catch (e) { /* ignore */ } }
    let n = 3;
    box.className = 'op-dlg op-dlg-sm op-leaving';
    box.innerHTML = `<h2 id="op-af-h">You are now leaving Clair De Loi.</h2><p>Continuing to ${esc(hostOf(url) + new URL(url).pathname.replace(/\/$/, ''))} in a new tab.</p><p class="op-leave-n" aria-live="polite">Redirecting in <b>3</b>s…</p><p><a href="${esc(url)}" target="_blank" rel="noopener noreferrer" id="op-leave-now">Open it now ↗</a> · <button type="button" class="op-linkbtn" data-af-close>Stay here</button></p>`;
    const go = () => { if (tab && !tab.closed) tab.location.href = url; else window.open(url, '_blank', 'noopener'); askApplied(); };
    box.querySelector('#op-leave-now').addEventListener('click', e => { e.preventDefault(); clearInterval(timer); go(); });
    const timer = setInterval(() => { n--; const b = box.querySelector('.op-leave-n b'); if (b) b.textContent = Math.max(n, 0); if (n <= 0) { clearInterval(timer); go(); } }, 1000);
    box.querySelector('[data-af-close]').addEventListener('click', () => { clearInterval(timer); if (tab && !tab.closed) tab.close(); });
  };
  const askApplied = () => {
    box.className = 'op-dlg op-dlg-sm';
    box.innerHTML = `<span class="op-kicker">Track your application</span><h2 id="op-af-h" class="op-af-h">Did you submit an application to ${esc(o.org_name)}?</h2>
      <p class="op-muted">We'll keep a note in this browser so you can keep track. No account needed.</p>
      <div class="op-af-acts"><button type="button" class="op-btn" data-yes>Yes, I applied</button><button type="button" class="op-btn op-btn-ghost" data-af-close>Not yet</button></div>`;
    box.querySelector('[data-yes]').addEventListener('click', () => { const a = PSTATE.applied; a[o.id] = new Date().toISOString().slice(0, 10); store.set('applied', a); toast('Marked as applied. Good luck!'); close(); onDone && onDone(); });
    box.querySelector('[data-yes]').focus();
  };
  const checklist = () => {
    box.innerHTML = `<span class="op-kicker">Before you leave Clair De Loi</span>
      <h2 id="op-af-h" class="op-af-h">You are about to apply to ${esc(o.org_name)}.</h2>
      <p class="op-muted">Please confirm each point below. Organisations rely on students to honour these commitments.</p>
      <ul class="op-af-list">${guidelines().map(([h, p], i) => `<li><label><input type="checkbox" data-g="${i}"><span><b>${esc(h)}</b>${esc(p)}</span></label></li>`).join('')}</ul>
      <div class="op-af-foot"><span id="op-af-n">0 of 5 confirmed</span><div class="op-af-acts"><button type="button" class="op-btn op-btn-ghost" data-af-close>Cancel</button>
      <button type="button" class="op-btn" id="op-af-go" disabled>Continue to application ${ico('out', 14)}</button></div></div>`;
    const boxes = [...box.querySelectorAll('[data-g]')], go = box.querySelector('#op-af-go');
    box.addEventListener('change', () => { const n = boxes.filter(b => b.checked).length; box.querySelector('#op-af-n').textContent = `${n} of 5 confirmed`; go.disabled = n < 5; });
    go.addEventListener('click', () => { const a = PSTATE.acked; a.add(o.id); store.set('acked', [...a]); leave(); });
    boxes[0].focus();
  };
  if (PSTATE.acked.has(o.id)) leave(); else checklist();
}

// ─── hero particles: the homepage's stippled gavel, redrawn as drifting red dust on the dark hero ──
function heroParticles(section) {
  if (!section || section.querySelector('.op-hero-canvas') || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = document.createElement('canvas'); cv.className = 'op-hero-canvas'; cv.setAttribute('aria-hidden', 'true');
  section.prepend(cv);
  const W = 1479, H = 672, mouse = { x: -9999, y: -9999, on: false };
  const toCanvas = (cx, cy) => { const r = cv.getBoundingClientRect(); mouse.x = (cx - r.left) / r.width * W; mouse.y = (cy - r.top) / r.height * H; mouse.on = true; };
  section.addEventListener('mousemove', e => toCanvas(e.clientX, e.clientY));
  section.addEventListener('mouseleave', () => { mouse.on = false; });
  section.addEventListener('touchmove', e => { const t = e.touches[0]; if (t) toCanvas(t.clientX, t.clientY); }, { passive: true });
  section.addEventListener('touchend', () => { mouse.on = false; });
  const img = new Image();
  img.onload = () => {
    if (!document.body.contains(section)) return;
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H);
    let d; try { d = g.getImageData(0, 0, W, H).data; } catch (e) { return; }
    const lum = i => d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
    let bgL = 0, n = 0; for (let y = 4; y < 60; y += 3) for (let x = 4; x < 120; x += 3) { bgL += lum((y * W + x) * 4); n++; } bgL /= n;
    const hx = [], hy = [], col = [], amp = [], ph = [];
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
      const dd = bgL - lum((y * W + x) * 4); if (dd <= 9) continue;
      const k = Math.min(1, dd / 120);
      // darker stipple → brighter, more opaque red; light stipple → faint warm dust
      const r = Math.round(150 + 90 * k), gg = Math.round(40 + 40 * (1 - k)), b = Math.round(48 + 30 * (1 - k)), a = Math.round(40 + 130 * k);
      hx.push(x); hy.push(y); col.push(((a << 24) | (b << 16) | (gg << 8) | r) >>> 0); amp.push(0.4 + (1 - k) * 2.6); ph.push(Math.random() * 6.283);
    }
    const N = hx.length;
    const P = { hx: Float32Array.from(hx), hy: Float32Array.from(hy), x: Float32Array.from(hx), y: Float32Array.from(hy), vx: new Float32Array(N), vy: new Float32Array(N), col: Uint32Array.from(col), amp: Float32Array.from(amp), ph: Float32Array.from(ph) };
    const out = g.createImageData(W, H), o32 = new Uint32Array(out.data.buffer);
    let visible = true; const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; }); io.observe(cv);
    cv.classList.add('is-live');
    const t0 = performance.now(), R = 80, R2 = R * R;
    const tick = now => {
      if (!document.body.contains(section)) { io.disconnect(); return; }
      requestAnimationFrame(tick); if (!visible || document.hidden) return;
      const t = (now - t0) / 1000, { hx, hy, x, y, vx, vy, col, amp, ph } = P, mx = mouse.x, my = mouse.y, on = mouse.on;
      o32.fill(0);
      for (let i = 0; i < N; i++) {
        const a = amp[i], p = ph[i];
        const tx = hx[i] + Math.sin(t * 1.1 + p) * a + Math.sin(t * .35 + hy[i] * .02) * a * .8, ty = hy[i] + Math.cos(t * .9 + p) * a * .7;
        if (on) { const dx = x[i] - mx, dy = y[i] - my, q = dx * dx + dy * dy; if (q < R2 && q > .01) { const dist = Math.sqrt(q), f = (1 - dist / R) * 4.2; vx[i] += dx / dist * f; vy[i] += dy / dist * f; } }
        vx[i] = (vx[i] + (tx - x[i]) * .045) * .86; vy[i] = (vy[i] + (ty - y[i]) * .045) * .86; x[i] += vx[i]; y[i] += vy[i];
        const px = x[i] | 0, py = y[i] | 0;
        if (px >= 0 && py >= 0 && px < W - 1 && py < H - 1) { const j = py * W + px, c = col[i]; o32[j] = c; o32[j + 1] = c; o32[j + W] = c; o32[j + W + 1] = c; }
      }
      g.putImageData(out, 0, 0);
    };
    requestAnimationFrame(tick);
  };
  img.src = imgUrl('hero');
}

// ─── STUDENT PORTAL ──────────────────────────────────────────────
export function OpportunitiesPage(appStore, params = {}) {
  if (params.view === 'submit') return SubmitOpportunityPage();
  if (params.view === 'view' || params.id) return OpportunityDetailPage(params.id);
  const view = ({ match: 'match', saved: 'saved' })[params.view] || 'browse';
  const layout = store.get('layout', 'list');

  const tabs = `<nav class="op-tabs" aria-label="Opportunities sections"><div class="op-wrap">
    <a href="#/opportunities" ${view === 'browse' ? 'aria-current="page"' : ''}>All opportunities</a>
    <a href="#/opportunities/match" ${view === 'match' ? 'aria-current="page"' : ''}>Match</a>
    <a href="#/opportunities/saved" ${view === 'saved' ? 'aria-current="page"' : ''}>Saved <b class="op-count-badge" id="op-saved-n" hidden>0</b></a>
  </div></nav>`;

  const hero = view === 'browse' ? `
    <section class="op-hero" data-enter>
      <div class="op-wrap">
        <a class="op-pill" href="#/opportunities/submit"><span class="op-pill-new">New</span><span class="op-pill-text">${esc(C('opp.pill'))}</span>${ico('arrow', 14)}</a>
        <h1 class="op-h1"><span class="op-line">${esc(C('opp.hero_line1'))}</span><span class="op-line"><em>${esc(C('opp.hero_line2'))}</em></span></h1>
        <p class="op-lead">${esc(C('opp.intro'))}</p>
        <form class="op-search" id="op-search" role="search">
          ${ico('search', 20)}
          <label class="op-sr" for="op-q">Describe what interests you</label>
          <input id="op-q" autocomplete="off" placeholder="${esc(C('opp.search_placeholder'))}">
          <button type="submit" class="op-btn">Search</button>
        </form>
      </div>
    </section>` : `
    <section class="op-hero op-hero-sm" data-enter><div class="op-wrap">
      <h1 class="op-h1 sm">${view === 'match' ? 'Interested, or <em>not for you?</em>' : 'Your <em>shortlist</em>'}</h1>
      <p class="op-lead">${view === 'match' ? 'Your choices are kept in this browser and used to rank the opportunities shown to you.' : 'Saved listings, sorted by the deadline that comes first, with what you have applied for.'}</p>
    </div></section>`;

  const typeFilter = `<fieldset class="op-fs"><legend>Type of opportunity</legend><div id="op-types"></div></fieldset>`;
  const durFilter = `<fieldset class="op-fs"><legend>Duration</legend>
      ${DURATIONS.map(([k, l]) => `<label class="op-radio"><input type="radio" name="op-dur" value="${k}"><span>${l}</span></label>`).join('')}
      <div class="op-custom" id="op-custom" hidden>
        <label>Minimum <input id="op-min" inputmode="decimal" placeholder="3"> months</label>
        <label>Maximum <input id="op-max" inputmode="decimal" placeholder="none"> months</label>
      </div>
      <label class="op-check" id="op-indef-row" hidden><input type="checkbox" id="op-indef"><span>Include ongoing / indefinite</span></label>
    </fieldset>`;

  const browse = `
    <div class="op-body op-wrap">
      <div class="op-featured-slot" id="op-featured"></div>
      <div class="op-browse" data-layout="${layout}" id="op-browse">
        <aside class="op-filters" aria-label="Filters">
          <button type="button" class="op-btn op-btn-ghost op-ftoggle" id="op-ftoggle" aria-expanded="false" aria-controls="op-filter-body">Filters</button>
          <div class="op-filter-body" id="op-filter-body">
            ${typeFilter}${durFilter}
            <fieldset class="op-fs"><legend>Area of interest</legend><div class="op-chips" id="op-chips"></div></fieldset>
            <fieldset class="op-fs"><legend>My age</legend>
              <select id="op-age" class="op-select"><option value="">Any age</option>${ageList().map(a => `<option value="${a}">${a}</option>`).join('')}</select>
            </fieldset>
            <button type="button" class="op-link" id="op-clear">Clear all filters</button>
          </div>
        </aside>
        <section class="op-results">
          <div class="op-topbar" id="op-topbar">
            <span class="op-topbar-l">Type</span><div class="op-pills" id="op-type-pills"></div>
            <div class="op-durpop"><button type="button" class="op-durbtn" id="op-durbtn" aria-expanded="false">Duration: <b id="op-durlabel">Any duration</b> ▾</button>
              <div class="op-durpanel" id="op-durpanel" hidden>
                <h3>How long can you commit?</h3>
                <div class="op-durchips">${DURATIONS.map(([k, l]) => `<button type="button" data-dur="${k}">${l}</button>`).join('')}</div>
                <div class="op-durrange"><label>Minimum (months)<input id="op-min2" inputmode="decimal" placeholder="e.g. 3"></label><label>Maximum (months)<input id="op-max2" inputmode="decimal" placeholder="No maximum"></label></div>
                <label class="op-check"><input type="checkbox" id="op-indef2"><span>Also show ongoing / indefinite opportunities</span></label>
              </div></div>
          </div>
          <div class="op-results-head">
            <span id="op-count" aria-live="polite">Loading opportunities…</span>
            <div class="op-results-r">
              <div class="op-viewtog" role="group" aria-label="Layout"><button type="button" data-layout="list" aria-pressed="${layout === 'list'}">${ico('list', 15)}List</button><button type="button" data-layout="cards" aria-pressed="${layout === 'cards'}">${ico('grid', 15)}Cards</button></div>
              <label class="op-sort">Sort by <select id="op-sort" class="op-select"><option value="deadline">Deadline (earliest)</option><option value="newest">Newest added</option></select></label>
            </div>
          </div>
          <div id="op-list"></div>
          <aside class="op-cta">
            <div><h2>${esc(C('opp.cta_title'))}</h2><p>${esc(C('opp.cta_text'))}</p></div>
            <a class="op-btn" href="#/opportunities/submit">${esc(C('opp.cta_button'))} ${ico('arrow', 14)}</a>
          </aside>
        </section>
      </div>
    </div>`;

  const match = `
    <div class="op-body op-wrap op-match">
      <div class="op-match-left">
        <div class="op-deck" id="op-deck"></div>
        <div class="op-vote">
          <button type="button" class="op-btn op-btn-ghost" id="op-no">${ico('x', 16)}Not for me</button>
          <button type="button" class="op-btn" id="op-yes">${ico('check', 16)}Interested</button>
        </div>
        <p class="op-hint">Use the buttons, drag the card, or press ← and →. <button type="button" class="op-link" id="op-undo">${ico('undo', 13)} Undo</button></p>
      </div>
      <aside class="op-match-right">
        <h2 class="op-side-h">Your interests so far</h2><div id="op-taste"></div>
        <h2 class="op-side-h">Shortlist · <span id="op-short-n">0</span></h2><div id="op-short"></div>
        <p class="op-note" id="op-match-note"></p>
        <p class="op-note-s"><button type="button" class="op-link" id="op-reset-votes">Start over</button></p>
      </aside>
    </div>`;

  const saved = `<div class="op-body op-wrap op-saved"><div id="op-saved-list"></div></div>`;

  const html = `<div class="op" id="op-root" data-view="${view}">${hero}${tabs}${view === 'browse' ? browse : view === 'match' ? match : saved}</div>`;

  function init() {
    heroParticles(document.querySelector('.op-hero'));
    const root = document.getElementById('op-root'); if (!root) return;
    const $ = s => root.querySelector(s);
    const ac = new AbortController();
    const on = (t, ev, fn, o = {}) => t && t.addEventListener(ev, fn, { ...o, signal: ac.signal });
    let O = [], byId = {};
    const saved0 = PSTATE.filters();
    const S = Object.assign({ q: '', types: [], ints: [], dur: { key: 'any', min: '', max: '', indef: false }, age: '', sort: 'deadline' }, saved0 || {});
    S.types = new Set(S.types); S.ints = new Set(S.ints);
    let savedSet = PSTATE.saved, votes = PSTATE.votes, hist = [];
    const persist = () => PSTATE.setFilters({ ...S, types: [...S.types], ints: [...S.ints] });

    const savedCount = () => { const n = [...savedSet].filter(id => byId[id]).length; const b = $('#op-saved-n'); if (b) { b.textContent = n; b.hidden = !n; } };
    function toggleSave(id, force) {
      const want = force ?? !savedSet.has(id);
      want ? savedSet.add(id) : savedSet.delete(id); PSTATE.setSaved(savedSet);
      root.querySelectorAll(`[data-save="${CSS.escape(id)}"]`).forEach(b => { b.setAttribute('aria-pressed', want); const t = b.querySelector('span'); if (t) t.textContent = want ? 'Saved' : 'Save'; });
      savedCount();
      const o = byId[id];
      if (force === undefined) toast(want ? (o && o._deadline ? `Saved · reminder set for ${fmtDate(reminderDate(o))} in your shortlist` : 'Saved to your shortlist') : 'Removed from your shortlist');
      if (view === 'saved') renderSaved();
    }

    // ── browse ──
    function filtered(ignore) {
      const age = +S.age;
      let l = O.filter(o => !isClosed(o)).map(o => ({ o, s: score(o, S.q) })).filter(({ o, s }) => s > 0
        && (ignore === 'type' || !S.types.size || S.types.has(o.opp_type))
        && (!S.ints.size || S.ints.has(o.interest))
        && durationMatch(o, S.dur)
        && (!age || ((o.age_min || ages().min) <= age && (o.age_max || ages().max) >= age)));
      const by = S.sort === 'newest' ? (a, b) => b.o._added - a.o._added : (a, b) => (a.o._deadline ? a.o._deadline : Infinity) - (b.o._deadline ? b.o._deadline : Infinity);
      l.sort((a, b) => S.q ? (b.s - a.s) || by(a, b) : by(a, b));
      return l.map(x => x.o);
    }
    const durLabel = () => S.dur.key === 'custom' ? `${S.dur.min || 0}–${S.dur.max || '∞'} months` : DURATIONS.find(d => d[0] === S.dur.key)[1];
    function syncControls() {
      root.querySelectorAll('input[name=op-dur]').forEach(r => { r.checked = r.value === S.dur.key; });
      ['#op-min', '#op-min2'].forEach(s => { if ($(s) && document.activeElement !== $(s)) $(s).value = S.dur.min; });
      ['#op-max', '#op-max2'].forEach(s => { if ($(s) && document.activeElement !== $(s)) $(s).value = S.dur.max; });
      ['#op-indef', '#op-indef2'].forEach(s => { if ($(s)) $(s).checked = S.dur.indef; });
      if ($('#op-q') && document.activeElement !== $('#op-q')) $('#op-q').value = S.q;
      if ($('#op-age')) $('#op-age').value = S.age; if ($('#op-sort')) $('#op-sort').value = S.sort;
      root.querySelectorAll('[data-dur]').forEach(b => b.setAttribute('aria-pressed', b.dataset.dur === S.dur.key));
      if ($('#op-durlabel')) $('#op-durlabel').textContent = durLabel();
    }
    function renderBrowse() {
      const l = filtered(); const layout = $('#op-browse').dataset.layout;
      $('#op-list').className = layout === 'cards' ? 'op-cards' : 'op-rows';
      $('#op-list').innerHTML = l.length ? l.map(o => (layout === 'cards' ? cardHTML : rowHTML)(o, savedSet.has(o.id))).join('')
        : `<div class="op-empty"><h3>${O.length ? 'No opportunities match these filters' : 'New opportunities are on the way'}</h3>
           <p>${O.length ? 'Try a wider duration or fewer types.' : 'Our team is reviewing the first listings. Check back soon.'}</p>
           ${O.length ? '<button type="button" class="op-btn op-btn-ghost" data-clear>Clear all filters</button>' : ''}</div>`;
      const open = O.filter(o => !isClosed(o)).length;
      $('#op-count').textContent = `Showing ${l.length} of ${open} ${open === 1 ? 'opportunity' : 'opportunities'}`;
      const counts = {}; filtered('type').forEach(o => { counts[o.opp_type] = (counts[o.opp_type] || 0) + 1; });
      $('#op-types').innerHTML = OPP_TYPES.map(t => `<label class="op-check"><input type="checkbox" value="${esc(t)}" data-type ${S.types.has(t) ? 'checked' : ''}><span>${esc(t)}</span><small>${counts[t] || 0}</small></label>`).join('');
      $('#op-type-pills').innerHTML = OPP_TYPES.map(t => `<button type="button" class="op-pillbtn" data-typepill="${esc(t)}" aria-pressed="${S.types.has(t)}">${esc(t)}</button>`).join('');
      root.querySelectorAll('[data-int]').forEach(c => c.setAttribute('aria-pressed', S.ints.has(c.dataset.int)));
      $('#op-custom').hidden = S.dur.key !== 'custom'; $('#op-indef-row').hidden = !(S.dur.key === 'custom' || S.dur.key === 'gt3');
      const nf = S.types.size + S.ints.size + (S.dur.key !== 'any') + (S.age ? 1 : 0); $('#op-ftoggle').textContent = nf ? `Filters · ${nf}` : 'Filters';
      syncControls(); persist();
    }
    function renderFeatured() {
      const f = O.filter(o => o.featured && !isClosed(o))[0]; const slot = $('#op-featured'); if (!slot) return;
      slot.innerHTML = f ? `<section class="op-featured" aria-label="Featured opportunity">
        <div><span class="op-kicker light">Featured · ${esc(f._type)}</span><h2>${esc(f.title)}</h2>
        <p>${esc(f.org_name)} · ${esc(f._dur)} · ${esc(f._ages)} · ${esc(f.location || f.work_mode)}</p>
        <a class="op-btn op-btn-paper" href="${viewHref(f)}">View opportunity ${ico('arrow', 14)}</a></div>
        <span class="op-feat-stripes" aria-hidden="true"></span></section>` : '';
    }

    // ── saved / shortlist ──
    function renderSaved() {
      const applied = PSTATE.applied;
      const ids = new Set([...savedSet, ...Object.keys(applied)]);
      const l = [...ids].map(id => byId[id]).filter(Boolean).sort((a, b) => (isClosed(a) - isClosed(b)) || ((a._deadline || Infinity) - (b._deadline || Infinity)));
      $('#op-saved-list').innerHTML = l.length ? `
        <table class="op-track"><thead><tr><th>Opportunity</th><th>Deadline</th><th>Reminder</th><th>Status</th><th><span class="op-sr">Actions</span></th></tr></thead><tbody>
        ${l.map(o => { const st = applied[o.id] ? `<span class="op-st ok">Applied ${esc(fmtDate(parseDate(applied[o.id])).replace(/ \d{4}$/, ''))}</span>` : isClosed(o) ? '<span class="op-st off">Closed</span>' : '<span class="op-st">Saved</span>';
          const rem = reminderDate(o);
          return `<tr><td><a href="${viewHref(o)}" class="op-track-t">${esc(o.title)}</a><small>${esc(o.org_name)} · ${esc(o._dur)}</small></td>
            <td>${o._deadline ? esc(fmtDate(o._deadline)) : 'Rolling'}</td>
            <td>${rem && !isClosed(o) && !applied[o.id] ? `<a class="op-link" href="${calendarLink(o, 'reminder')}" target="_blank" rel="noopener noreferrer">${ico('bell', 13)}${esc(fmtDate(rem).replace(/ \d{4}$/, ''))}</a>` : '—'}</td>
            <td>${st}</td>
            <td class="op-track-a">${!applied[o.id] && !isClosed(o) && safeUrl(o.apply_url) ? `<button type="button" class="op-linkbtn" data-apply="${esc(o.id)}">Apply</button>` : ''}${applied[o.id] ? `<button type="button" class="op-linkbtn" data-unapply="${esc(o.id)}">Undo</button>` : ''}<button type="button" class="op-linkbtn" data-save="${esc(o.id)}" aria-pressed="true"><span>Remove</span></button></td></tr>`; }).join('')}
        </tbody></table>`
        : `<div class="op-empty"><h3>Your shortlist is empty</h3><p>Tap Save on any listing, or mark listings as Interested in Match.</p><a class="op-btn" href="#/opportunities">Browse opportunities</a></div>`;
    }

    // ── match ──
    function prefs() { const w = {}; for (const [id, v] of Object.entries(votes)) { const o = byId[id]; if (!o) continue; w[o.interest] = (w[o.interest] || 0) + (v > 0 ? 2 : -1); w[o.opp_type] = (w[o.opp_type] || 0) + (v > 0 ? 1 : -0.5); } return w; }
    const rank = (o, w) => (w[o.interest] || 0) + (w[o.opp_type] || 0) - (daysLeft(o) ?? 200) / 200;
    function renderMatch() {
      const w = prefs();
      const pool = filtered().filter(o => !(o.id in votes)).sort((a, b) => rank(b, w) - rank(a, w));
      const deck = $('#op-deck');
      if (!pool.length) {
        deck.innerHTML = `<div class="op-empty"><h3>${O.length ? "You've seen every listing that fits your filters" : 'New opportunities are on the way'}</h3><p>${O.length ? 'Your shortlist is on the right, and in Saved.' : 'Check back soon.'}</p></div>`;
      } else {
        const o = pool[0];
        deck.innerHTML = (pool[1] ? '<div class="op-card-back" aria-hidden="true"></div>' : '') + `
          <article class="op-mcard${o._photos.length ? '' : ' no-photo'}" data-id="${esc(o.id)}" tabindex="0">
            <span class="op-stamp yes" aria-hidden="true">Interested</span><span class="op-stamp no" aria-hidden="true">Not for me</span>
            <div class="op-mcard-main">
              <span class="op-kicker">${esc(o._type)} · ${esc(o.interest)}</span>
              <h2 class="op-mcard-title">${esc(o.title)}</h2>
              <span class="op-org">${esc(o.org_name)}</span>
              <p class="op-desc">${esc(o.summary)}</p>
              <div class="op-tags"><span>${esc(o._dur)}</span><span>${esc(o._ages.replace('Ages ', 'Ages '))}</span><span>${esc(o.location || o.work_mode)}</span></div>
              <a class="op-link" href="${viewHref(o)}">Read the full listing</a>
            </div>
            ${o._photos.length ? `<div class="op-mcard-photo" aria-hidden="true"><img src="${esc(o._photos[0])}" alt=""></div>` : ''}
          </article>`;
        drag(deck.querySelector('.op-mcard'));
      }
      $('#op-yes').disabled = $('#op-no').disabled = !pool.length; $('#op-undo').disabled = !hist.length;
      const likes = {}; Object.entries(votes).forEach(([id, v]) => { if (v > 0 && byId[id]) likes[byId[id].interest] = (likes[byId[id].interest] || 0) + 1; });
      const cats = Object.entries(likes).sort((a, b) => b[1] - a[1]); const mx = cats[0]?.[1] || 1;
      $('#op-taste').innerHTML = cats.length ? cats.slice(0, 5).map(([k, v]) => `<div class="op-bar"><span>${esc(k)}</span><i><b style="width:${v / mx * 100}%"></b></i><em>${v}</em></div>`).join('') : '<p class="op-muted">Mark a few as interested to see your pattern.</p>';
      const short = Object.entries(votes).filter(([id, v]) => v > 0 && byId[id]).map(([id]) => byId[id]);
      $('#op-short-n').textContent = short.length;
      $('#op-short').innerHTML = short.length ? short.map(o => `<a class="op-short" href="${viewHref(o)}"><span><b>${esc(o.title)}</b><small>${esc(o.org_name)} · ${esc(o._dur)}</small></span><em>${o._deadline ? 'Closes ' + esc(fmtDate(o._deadline)) : 'Rolling'}</em></a>`).join('') : '<p class="op-muted">Nothing yet.</p>';
      const fl = []; fl.push(`<b>${esc(durLabel())}</b>`); fl.push(S.types.size ? esc([...S.types].join(', ')) : 'all types'); if (S.ints.size) fl.push(esc([...S.ints].join(', '))); if (S.age) fl.push(`age ${esc(S.age)}`);
      $('#op-match-note').innerHTML = `Match uses the same filters as the main list. Current filters: ${fl.join(', ')}. <a href="#/opportunities">Change filters</a>`;
    }
    function vote(v) {
      const card = $('#op-deck .op-mcard'); if (!card) return; const id = card.dataset.id;
      card.style.transition = 'transform .28s cubic-bezier(.2,.8,.2,1), opacity .28s'; card.style.transform = `translateX(${v * 110}%) rotate(${v * 6}deg)`; card.style.opacity = 0;
      votes[id] = v; hist.push(id); store.set('votes', votes); if (v > 0) toggleSave(id, true);
      setTimeout(renderMatch, 240);
    }
    function drag(el) {
      if (!el) return;
      let x0 = null, dx = 0; const y = el.querySelector('.op-stamp.yes'), n = el.querySelector('.op-stamp.no');
      el.addEventListener('pointerdown', e => { if (e.target.closest('a,button')) return; x0 = e.clientX; dx = 0; el.setPointerCapture(e.pointerId); el.style.transition = 'none'; });
      el.addEventListener('pointermove', e => { if (x0 === null) return; dx = e.clientX - x0; el.style.transform = `translateX(${dx}px) rotate(${dx / 40}deg)`; y.style.opacity = Math.max(0, dx / 120); n.style.opacity = Math.max(0, -dx / 120); });
      el.addEventListener('pointerup', () => { if (x0 === null) return; x0 = null; if (Math.abs(dx) > 110) vote(Math.sign(dx)); else { el.style.transition = 'transform .2s'; el.style.transform = ''; y.style.opacity = n.style.opacity = 0; } });
    }

    // ── events ──
    let qt;
    on($('#op-q'), 'input', e => { clearTimeout(qt); qt = setTimeout(() => { S.q = e.target.value.trim(); renderBrowse(); }, 160); });
    on($('#op-search'), 'submit', e => { e.preventDefault(); S.q = $('#op-q').value.trim(); renderBrowse(); $('#op-browse').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    on($('#op-sort'), 'change', e => { S.sort = e.target.value; renderBrowse(); });
    on($('#op-age'), 'change', e => { S.age = e.target.value; renderBrowse(); });
    ['#op-min', '#op-min2'].forEach(s => on($(s), 'input', e => { S.dur.min = e.target.value.trim(); if (S.dur.key !== 'custom') S.dur.key = 'custom'; renderBrowse(); }));
    ['#op-max', '#op-max2'].forEach(s => on($(s), 'input', e => { S.dur.max = e.target.value.trim(); if (S.dur.key !== 'custom') S.dur.key = 'custom'; renderBrowse(); }));
    ['#op-indef', '#op-indef2'].forEach(s => on($(s), 'change', e => { S.dur.indef = e.target.checked; renderBrowse(); }));
    const clearAll = () => { S.q = ''; S.types.clear(); S.ints.clear(); S.dur = { key: 'any', min: '', max: '', indef: false }; S.age = ''; renderBrowse(); };
    on($('#op-clear'), 'click', clearAll);
    on($('#op-ftoggle'), 'click', e => { const open = $('.op-filters').classList.toggle('is-open'); e.currentTarget.setAttribute('aria-expanded', open); });
    on($('#op-durbtn'), 'click', e => { e.stopPropagation(); const p = $('#op-durpanel'); p.hidden = !p.hidden; e.currentTarget.setAttribute('aria-expanded', String(!p.hidden)); });
    on(document, 'click', e => { const p = $('#op-durpanel'); if (p && !p.hidden && !e.target.closest('.op-durpop')) { p.hidden = true; $('#op-durbtn').setAttribute('aria-expanded', 'false'); } });
    on($('#op-yes'), 'click', () => vote(1)); on($('#op-no'), 'click', () => vote(-1));
    on($('#op-undo'), 'click', () => { const id = hist.pop(); if (id) { delete votes[id]; store.set('votes', votes); renderMatch(); } });
    on($('#op-reset-votes'), 'click', () => { votes = {}; hist = []; store.set('votes', {}); renderMatch(); });
    on(root, 'change', e => {
      const t = e.target;
      if (t.matches('[data-type]')) { t.checked ? S.types.add(t.value) : S.types.delete(t.value); renderBrowse(); }
      if (t.name === 'op-dur') { S.dur.key = t.value; renderBrowse(); if (t.value === 'custom') $('#op-min').focus(); }
    });
    on(root, 'click', e => {
      const t = e.target; let b;
      if ((b = t.closest('[data-save]'))) { e.preventDefault(); e.stopPropagation(); toggleSave(b.dataset.save); return; }
      if ((b = t.closest('[data-apply]'))) { applyFlow(byId[b.dataset.apply], renderSaved); return; }
      if ((b = t.closest('[data-unapply]'))) { const a = PSTATE.applied; delete a[b.dataset.unapply]; store.set('applied', a); renderSaved(); return; }
      if (t.closest('[data-clear]')) { clearAll(); return; }
      if ((b = t.closest('[data-int]'))) { const c = b.dataset.int; S.ints.has(c) ? S.ints.delete(c) : S.ints.add(c); renderBrowse(); return; }
      if ((b = t.closest('[data-typepill]'))) { const c = b.dataset.typepill; S.types.has(c) ? S.types.delete(c) : S.types.add(c); renderBrowse(); return; }
      if ((b = t.closest('[data-dur]'))) { S.dur.key = b.dataset.dur; renderBrowse(); return; }
      if ((b = t.closest('[data-layout]')) && b.tagName === 'BUTTON') { $('#op-browse').dataset.layout = b.dataset.layout; store.set('layout', b.dataset.layout); root.querySelectorAll('.op-viewtog button').forEach(x => x.setAttribute('aria-pressed', x === b)); renderBrowse(); return; }
      if (t.closest('a,button,input,select,label')) return;
      if ((b = t.closest('[data-go]'))) location.hash = viewHref(byId[b.dataset.go]);
    });
    on(document, 'keydown', e => {
      if (!document.body.contains(root)) { ac.abort(); return; }
      if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-go]')) { location.hash = viewHref(byId[e.target.dataset.go]); return; }
      if (view === 'match' && !document.querySelector('.op-ov') && !e.target.matches('input,select,textarea')) { if (e.key === 'ArrowRight') vote(1); if (e.key === 'ArrowLeft') vote(-1); }
    });
    on(window, 'hashchange', () => { if (!document.body.contains(root)) ac.abort(); });

    loadOpportunities().then(list => {
      O = list; byId = Object.fromEntries(O.map(o => [o.id, o])); savedCount();
      if (view === 'browse') {
        $('#op-chips').innerHTML = OPP_INTERESTS.map(c => `<button type="button" class="op-chip" data-int="${esc(c)}" aria-pressed="false">${esc(c)}</button>`).join('');
        renderFeatured(); renderBrowse();
      }
      if (view === 'match') renderMatch();
      if (view === 'saved') renderSaved();
    });
  }
  return { html, init };
}

// ─── FULL LISTING PAGE ───────────────────────────────────────────
export function OpportunityDetailPage(id) {
  const html = `<div class="op op-detail" id="op-detail"><div class="op-body op-wrap"><p class="op-muted">Loading listing…</p></div></div>`;
  function init() {
    const root = document.getElementById('op-detail'); if (!root) return;
    loadOpportunities().then(list => {
      const O = list; const o = O.find(x => x.id === String(id));
      const body = root.querySelector('.op-body');
      if (!o) { body.innerHTML = `<div class="op-empty"><h3>This listing is no longer available</h3><p>It may have closed or been removed.</p><a class="op-btn" href="#/opportunities">See current opportunities</a></div>`; return; }
      document.title = `${o.title} — Opportunities — Clair De Loi`;
      const url = safeUrl(o.apply_url), closed = isClosed(o), n = daysLeft(o);
      let saved = PSTATE.saved.has(o.id); const applied = PSTATE.applied[o.id];
      const sim = O.filter(x => x.id !== o.id && !isClosed(x)).map(x => ({ x, s: (x.interest === o.interest ? 2 : 0) + (x.opp_type === o.opp_type ? 1 : 0) })).filter(z => z.s).sort((a, b) => b.s - a.s).slice(0, 3).map(z => z.x);
      const tasks = String(o.tasks || '').split('\n').map(t => t.replace(/^[-•*\s]+/, '').trim()).filter(Boolean);
      const fact = (k, v) => v ? `<dt>${k}</dt><dd>${esc(v)}</dd>` : '';
      const note = o.places ? `${o.places} place${o.places === 1 ? '' : 's'}${o.hours && /part/i.test(o.hours + o._dur) ? ', part-time' : ''}` : (o.allowance ? o.allowance : '');
      const mail = `mailto:${ADMIN_EMAIL}?subject=${encodeURIComponent('Listing report: ' + o.title)}&body=${encodeURIComponent('Reference: ' + (o.ref || o.id) + '\nWhat looks wrong:\n')}`;
      body.innerHTML = `
        <nav class="op-crumbs" aria-label="Breadcrumb"><a href="#/opportunities">Opportunities</a> / <a href="#/opportunities" data-type-link="${esc(o.opp_type)}">${esc(o._type)}</a> / <span aria-current="page">${esc(o.title)}</span></nav>
        <div class="op-detail-grid">
          <article class="op-detail-main">
            <span class="op-kicker">${esc(o._type)} · ${esc(o.interest)}</span>
            <h1 class="op-detail-title">${esc(o.title)}</h1>
            <p class="op-org">${esc(o.org_name)}${o.uen ? ` · UEN ${esc(o.uen)}` : ''}${o.uen_verified ? ' · <span class="op-ok">Verified</span>' : ''}${safeUrl(o.website) ? ` · <a href="${esc(o.website)}" target="_blank" rel="noopener noreferrer">${esc(hostOf(o.website))}</a>` : ''}</p>
            ${o._photos.length ? `<figure class="op-detail-photo"><img src="${esc(o._photos[0])}" alt="${esc(o.org_name)} workplace" loading="lazy"></figure>` : ''}
            <h2>About the ${esc(o._type.toLowerCase())}</h2><p>${esc(o.summary)}</p>
            ${tasks.length ? `<h2>What you will do</h2><ul class="op-bullets">${tasks.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
            ${o.description ? `<h2>Who should apply</h2>${esc(o.description).split(/\n+/).map(p => `<p>${p}</p>`).join('')}` : ''}
            ${safeUrl(o.posting_url) ? `<p class="op-muted">The organisation's own posting: <a href="${esc(o.posting_url)}" target="_blank" rel="noopener noreferrer">${esc(hostOf(o.posting_url))} ↗</a></p>` : ''}
          </article>
          <aside class="op-detail-side">
            <div class="op-apply-card">
              <div class="op-close-box"><small>Applications close</small><b>${o._deadline ? esc(fmtLong(o._deadline)) : 'Rolling applications'}</b>${o._deadline ? `<span>${closed ? 'Closed' : n === 0 ? 'Closes today' : n + ' days left'}</span>` : ''}</div>
              <dl class="op-facts">${fact('Duration', o._dur + (o.start_text ? ', ' + o.start_text : ''))}${fact('Ages', `${o.age_min || ages().min}–${o.age_max || ages().max}`)}${fact('Location', `${o.work_mode === 'Hybrid' ? 'Hybrid · ' : o.work_mode === 'Remote' ? 'Remote' : ''}${o.work_mode !== 'Remote' ? (o.location || '') : ''}`)}${fact('Places', o.places ? String(o.places) : '')}${fact('Hours', o.hours)}${fact('Allowance', o.allowance || 'Not stated')}</dl>
              ${applied ? `<p class="op-applied">${ico('check', 14)}You marked this as applied on ${esc(fmtDate(parseDate(applied)))}.</p>` : ''}
              ${url && !closed ? `<button type="button" class="op-btn op-btn-block" id="op-apply">Apply on ${esc(o.org_name.split(/\s+/).slice(0, 2).join(' '))}'s site ${ico('out', 14)}</button>` : `<span class="op-btn op-btn-block is-off">${closed ? 'Applications closed' : 'Application link coming soon'}</span>`}
              <button type="button" class="op-btn op-btn-ghost op-btn-block" id="op-save1" aria-pressed="${saved}">${saved ? 'Saved to shortlist' : 'Save to shortlist'}</button>
              <p class="op-reminder" id="op-reminder" ${saved && o._deadline && !closed ? '' : 'hidden'}>${ico('bell', 13)}Reminder ${o._deadline ? esc(fmtDate(reminderDate(o))) : ''} · <a href="${calendarLink(o, 'reminder')}" target="_blank" rel="noopener noreferrer">add to calendar</a></p>
              <div class="op-d-links">${o._deadline && !closed ? `<a class="op-linkbtn" href="${calendarLink(o)}" target="_blank" rel="noopener noreferrer">${ico('bell', 13)}Add deadline to calendar</a>` : ''}<button type="button" class="op-linkbtn" id="op-share">${ico('share', 13)}Share</button><a class="op-linkbtn" href="${mail}">Report this listing</a></div>
            </div>
            <div class="op-memo">
              <span class="op-tape-s t-m" aria-hidden="true"></span>
              <span class="op-kicker">${esc(C('opp.memo_kicker'))}</span>
              <h2>${esc(C('opp.memo_title'))}</h2>
              <ol>${guidelines().map(([h, p]) => `<li><b>${esc(h.replace(/\.$/, ''))}.</b> ${esc(p)}</li>`).join('')}</ol>
              <p class="op-memo-foot">${esc(C('opp.disclaimer'))}</p>
            </div>
          </aside>
        </div>
        ${sim.length ? `<section class="op-sim"><h2>Similar opportunities</h2><div class="op-sim-grid">${sim.map(x => `<a class="op-sim-card" href="${viewHref(x)}"><span class="op-kicker">${esc(x._type)}</span><b>${esc(x.title)}</b><small>${esc(x._dur)} · ${esc(x.location || x.work_mode)}</small></a>`).join('')}</div></section>` : ''}`;
      const btnSave = root.querySelector('#op-save1');
      btnSave.addEventListener('click', () => {
        const set = PSTATE.saved; saved = !set.has(o.id); saved ? set.add(o.id) : set.delete(o.id); PSTATE.setSaved(set);
        btnSave.setAttribute('aria-pressed', saved); btnSave.textContent = saved ? 'Saved to shortlist' : 'Save to shortlist';
        root.querySelector('#op-reminder').hidden = !(saved && o._deadline && !closed);
        toast(saved ? (o._deadline ? `Saved · reminder set for ${fmtDate(reminderDate(o))}` : 'Saved to your shortlist') : 'Removed from your shortlist');
      });
      root.querySelector('#op-apply')?.addEventListener('click', () => applyFlow(o, () => { location.hash = '#/opportunities/saved'; }));
      root.querySelector('#op-share').addEventListener('click', () => { const text = `${o.title} (${o.org_name}) on Clair De Loi: ${location.origin}/${viewHref(o)}`; (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast('Link copied'), () => toast(text)); });
      root.querySelector('[data-type-link]')?.addEventListener('click', () => { PSTATE.setFilters({ q: '', types: [o.opp_type], ints: [], dur: { key: 'any', min: '', max: '', indef: false }, age: '', sort: 'deadline' }); });
    });
  }
  return { html, init };
}

// ─── ORGANISATION: SUBMIT ────────────────────────────────────────
export function SubmitOpportunityPage() {
  const field = (id, label, input, hint = '') => `<div class="op-field" data-f="${id}"><label for="sf-${id}">${label}</label>${input}${hint ? `<small class="op-hint-s">${hint}</small>` : ''}<small class="op-err" id="err-${id}"></small></div>`;
  const inp = (id, ph = '', type = 'text', extra = '') => `<input id="sf-${id}" name="${id}" type="${type}" placeholder="${esc(ph)}" ${extra}>`;
  const sel = (id, opts, first = '') => `<select id="sf-${id}" name="${id}">${first ? `<option value="">${first}</option>` : ''}${opts.map(o => `<option>${esc(o)}</option>`).join('')}</select>`;

  const html = `<div class="op" id="op-submit">
    <section class="op-hero op-hero-sm" data-enter><div class="op-wrap">
      <span class="op-kicker light">For organisations</span>
      <h1 class="op-h1 sm">${esc(C('opp.submit_title'))} <em>${esc(C('opp.submit_title_em'))}</em></h1>
      <p class="op-lead">${esc(C('opp.submit_intro'))}</p>
    </div></section>
    <div class="op-body op-wrap op-submit-grid" id="sf-wrap">
      <form id="sf" novalidate>
        <input type="text" name="company_fax" tabindex="-1" autocomplete="off" class="op-hp" aria-hidden="true">
        <h2 class="op-sec" id="sec-org">1. Organisation</h2>
        <div class="op-grid2">
          ${field('org_name', 'Registered name', inp('org_name', 'e.g. Harbourfront Law Chambers LLC', 'text', 'autocomplete="organization" required'))}
          ${field('uen', 'Unique Entity Number (UEN)', `<div class="op-uen">${inp('uen', 'e.g. 201912345K', 'text', 'maxlength="12" autocapitalize="characters" required')}<span id="sf-uen-ok" class="op-ok" hidden>${ico('check', 13)} Valid format</span></div>`, '9 or 10 characters, as shown on your ACRA BizFile record.')}
          ${field('org_type', 'Organisation type', sel('org_type', ORG_TYPES, 'Choose one'))}
          ${field('website', 'Website', inp('website', 'e.g. harbourfront-law.sg', 'text', 'autocomplete="url"'))}
          ${field('contact_name', 'Contact person and designation', inp('contact_name', 'e.g. Ms Tan Li Wen, HR Manager', 'text', 'autocomplete="name" required'))}
          ${field('contact_email', 'Work email', inp('contact_email', 'name@organisation.sg', 'email', 'autocomplete="email" required'))}
        </div>

        <h2 class="op-sec" id="sec-opp">2. The opportunity</h2>
        ${field('title', 'Title', inp('title', 'e.g. Legal Research Work Attachment', 'text', 'maxlength="140" required'))}
        <div class="op-field" data-f="opp_type"><span class="op-label">Type of opportunity</span>
          <div class="op-seg-chips" role="radiogroup" aria-label="Type of opportunity">${OPP_TYPES.map(t => `<label><input type="radio" name="opp_type" value="${esc(t)}"><span>${esc(t)}</span></label>`).join('')}
            <label class="op-other"><input type="radio" name="opp_type" value="Other"><span>Other…</span></label></div>
          <input id="sf-type_other" name="type_other" class="op-other-in" placeholder="What kind of opportunity is it?" maxlength="60" hidden>
          <small class="op-err" id="err-opp_type"></small></div>
        <div class="op-field" data-f="duration_min_weeks"><span class="op-label">Duration</span>
          <div class="op-seg" role="radiogroup" aria-label="Duration type">
            <label><input type="radio" name="duration_kind" value="fixed" checked><span>Fixed length</span></label>
            <label><input type="radio" name="duration_kind" value="range"><span>Range</span></label>
            <label><input type="radio" name="duration_kind" value="ongoing"><span>Ongoing / indefinite</span></label>
          </div>
          <div class="op-dur-row" id="sf-dur-row">
            <input id="sf-dmin" type="number" min="0.2" step="any" placeholder="2" aria-label="Length">
            <span id="sf-dto" hidden>to</span>
            <input id="sf-dmax" type="number" min="0.2" step="any" placeholder="6" aria-label="Maximum length" hidden>
            <select id="sf-dunit" aria-label="Unit"><option value="days">days</option><option value="weeks" selected>weeks</option><option value="months">months</option></select>
            <span>from</span><input id="sf-start_text" name="start_text" placeholder="e.g. 6 Jan 2027 or June holidays" aria-label="Start date">
          </div>
          <small class="op-err" id="err-duration_min_weeks"></small><small class="op-err" id="err-duration_max_weeks"></small></div>
        <div class="op-grid2">
          ${field('deadline', 'Application deadline', inp('deadline', '', 'date'), 'Leave blank for rolling applications.')}
          ${field('apply_url', 'Application link', inp('apply_url', 'e.g. harbourfront-law.sg/careers', 'text', 'required'), 'Where students apply: your own site or form.')}
        </div>
        ${field('posting_url', 'Link to the job posting on your website <span class="op-opt">(optional)</span>', inp('posting_url', 'https://harbourfront-law.sg/careers/legal-research-2027', 'text', 'class="op-dashed"'), 'If this role is also advertised on your own site, students can read the full posting there.')}
        <div class="op-grid2">
          ${field('interest', 'Area of interest', sel('interest', OPP_INTERESTS, 'Choose one'))}
          ${field('work_mode', 'Working arrangement', sel('work_mode', MODES))}
          ${field('location', 'Workplace location', inp('location', 'e.g. 1 Raffles Place', 'text', 'required'))}
          <div class="op-grid2 tight">
            ${field('age_min', 'Youngest age', sel('age_min', ageList().map(String)))}
            ${field('age_max', 'Oldest age', `<select id="sf-age_max" name="age_max">${ageList().map(a => `<option ${a === ages().max ? 'selected' : ''}>${a}</option>`).join('')}</select>`)}
          </div>
          ${field('hours', 'Hours', inp('hours', 'e.g. 9.30am to 5.30pm, weekdays'))}
          ${field('allowance', 'Allowance', inp('allowance', 'e.g. $400 for the attachment, or leave blank'))}
          ${field('places', 'Number of places <span class="op-opt">(optional)</span>', inp('places', 'e.g. 4', 'number', 'min="1" max="500"'))}
        </div>
        ${field('summary', 'One-line summary for the listing', `<textarea id="sf-summary" name="summary" rows="2" maxlength="220" placeholder="e.g. Assist associates with case research, document review and the preparation of hearing bundles."></textarea>`, 'Shown on the listing card. One or two sentences.')}
        ${field('tasks', 'What the student will do <span class="op-opt">(optional, one task per line)</span>', `<textarea id="sf-tasks" name="tasks" rows="3" placeholder="Attend an internal case conference&#10;Research a point of contract law&#10;Present a short memo on the final day"></textarea>`)}
        ${field('photo_urls', 'Photos of your team or workplace <span class="op-opt">(optional, up to 2 image links)</span>', `<textarea id="sf-photo_urls" name="photo_urls" rows="2" placeholder="https://…/team.jpg&#10;https://…/office.jpg"></textarea>`, 'Shown on your listing. Links must start with https://.')}

        <h2 class="op-sec" id="sec-intern">3. The intern you are looking for</h2>
        <div class="op-notice" id="sf-notice">
          <b>Please describe the role in detail. Kindly include:</b>
          <ul>${COVERAGE.map(([l]) => `<li data-cov="${esc(l)}">${ico('check', 13)}<span>${esc({ 'Age range': `Age range accepted (${ages().min} to ${ages().max})`, 'Experience or skills': 'Experience or skills required, if any', 'Suitable interests': 'Interests or subjects that would suit the role', 'Workplace location': 'Workplace address and working arrangement', 'Hours and arrangement': 'Daily hours, dress code and any allowance', 'Qualities you look for': 'Qualities you look for in an intern' }[l])}</span></li>`).join('')}</ul>
          <small id="sf-cov">0 of 6 covered. You can still continue, but complete descriptions are approved faster.</small>
        </div>
        <div class="op-field" data-f="description"><label for="sf-description" class="op-sr">Description of the intern you are looking for</label>
          <textarea id="sf-description" name="description" rows="9" placeholder="e.g. We welcome students aged 16 to 19 who are considering law. No prior experience is required, though applicants should write clearly…"></textarea>
          <div class="op-wc"><small>Minimum 150 words</small><small id="sf-wc">0 / 150</small></div>
          <small class="op-err" id="err-description"></small></div>

        <h2 class="op-sec" id="sec-review">4. Review</h2>
        <dl class="op-review" id="sf-review"></dl>
        <div class="op-declare op-field" data-f="confirm">
          <label class="op-check big"><input type="checkbox" name="confirm" id="sf-confirm"><span>I confirm that the information provided is accurate and that this placement will comply with Singapore's employment regulations for young persons.</span></label>
          <small class="op-err" id="err-confirm"></small>
        </div>
        <div class="op-form-actions">
          <button type="button" class="op-btn op-btn-ghost" id="sf-draft">Save draft</button>
          <button type="submit" class="op-btn" id="sf-submit">Submit for review ${ico('arrow', 14)}</button>
        </div>
        <p class="op-form-foot">Sent to ${ADMIN_EMAIL} on submission.</p>
        <p class="op-form-error" id="sf-error" role="alert" hidden></p>
      </form>
      <aside class="op-next">
        <div class="op-next-box">
          <h2>What's next?</h2>
          <ol><li>Your submission is sent to the Clair De Loi team.</li><li>We verify your UEN and review the description.</li><li>You receive an email once it is approved, or if we need more detail.</li><li>The listing is published until its deadline.</li></ol>
        </div>
        <p class="op-next-q">Questions? Write to <a href="mailto:${ADMIN_EMAIL}">${ADMIN_EMAIL}</a>.</p>
      </aside>
    </div>
  </div>`;

  function init() {
    heroParticles(document.querySelector('.op-hero'));
    const form = document.getElementById('sf'); if (!form) return;
    const $ = s => document.querySelector(s);
    const unitWeeks = { days: 1 / 5, weeks: 1, months: WEEKS_PER_MONTH };
    const ac = new AbortController();

    function durState() {
      const kind = form.querySelector('[name=duration_kind]:checked').value;
      const unit = $('#sf-dunit').value, a = parseFloat($('#sf-dmin').value), b = parseFloat($('#sf-dmax').value);
      const one = (n) => `${n} ${n === 1 ? unit.replace(/s$/, '') : unit}`;
      let text = '', min = null, max = null;
      if (kind === 'ongoing') text = 'Ongoing';
      else if (!isNaN(a)) { min = a * unitWeeks[unit]; max = kind === 'range' && !isNaN(b) ? b * unitWeeks[unit] : min; text = kind === 'range' && !isNaN(b) ? `${a} to ${one(b)}` : one(a); }
      return { kind, text, min, max };
    }
    function syncDur() {
      const k = form.querySelector('[name=duration_kind]:checked').value;
      $('#sf-dur-row').classList.toggle('is-ongoing', k === 'ongoing');
      $('#sf-dmax').hidden = $('#sf-dto').hidden = k !== 'range';
    }
    function syncOther() { const other = form.querySelector('[name=opp_type]:checked')?.value === 'Other'; $('#sf-type_other').hidden = !other; }
    function coverage() {
      const d = $('#sf-description').value; let n = 0;
      COVERAGE.forEach(([l, re]) => { const ok = re.test(d); n += ok; const li = form.querySelector(`[data-cov="${CSS.escape(l)}"]`); li && li.classList.toggle('is-on', ok); });
      $('#sf-cov').textContent = `${n} of 6 covered.${n < 6 ? ' You can still continue, but complete descriptions are approved faster.' : ' Thank you, that is everything we ask for.'}`;
      const w = words(d); $('#sf-wc').textContent = `${w} / 150`; $('#sf-wc').classList.toggle('is-ok', w >= 150);
    }
    function uenCheck() { const v = $('#sf-uen').value.trim().toUpperCase(); $('#sf-uen-ok').hidden = !uenValid(v); $('#sf-uen').classList.toggle('is-valid', uenValid(v)); }
    function payload() {
      const fd = Object.fromEntries(new FormData(form).entries()); const d = durState();
      return { ...fd, uen: (fd.uen || '').toUpperCase(), duration_kind: d.kind, duration_min_weeks: d.min, duration_max_weeks: d.max, duration_text: d.text, confirm: $('#sf-confirm').checked,
        photo_urls: String(fd.photo_urls || '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 2) };
    }
    function review() {
      const p = payload(); const row = (k, v) => `<div><dt>${k}</dt><dd>${v ? esc(v) : '<em>Not filled in</em>'}</dd></div>`;
      $('#sf-review').innerHTML = row('Organisation', p.org_name) + row('UEN', p.uen) + row('Title', p.title) + row('Type', p.opp_type === 'Other' ? p.type_other : p.opp_type)
        + row('Duration', p.duration_text + (p.start_text ? ', from ' + p.start_text : '')) + row('Ages', `${p.age_min}–${p.age_max}`) + row('Location', [p.location, p.work_mode].filter(Boolean).join(' · '))
        + row('Deadline', p.deadline ? fmtDate(parseDate(p.deadline)) : 'Rolling') + row('Description', `${words(p.description)} words`);
    }
    function showErrors(errs) {
      form.querySelectorAll('.op-err').forEach(e => { e.textContent = ''; }); form.querySelectorAll('.has-err').forEach(e => e.classList.remove('has-err'));
      let first = null;
      Object.entries(errs).forEach(([k, m]) => { const el = $('#err-' + k); if (el) { el.textContent = m; el.closest('.op-field')?.classList.add('has-err'); first = first || el.closest('.op-field'); } });
      if (first) { first.scrollIntoView({ behavior: 'smooth', block: 'center' }); const i = first.querySelector('input,select,textarea'); i && i.focus({ preventScroll: true }); }
    }
    function localCheck(p) {
      const e = {};
      if (!p.org_name) e.org_name = 'Registered name is required.';
      if (!uenValid(p.uen)) e.uen = 'Enter a valid UEN, e.g. 201912345K or 53412345X.';
      if (!p.contact_name) e.contact_name = 'Tell us who to contact.';
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.contact_email || '')) e.contact_email = 'Enter a valid work email.';
      if (!p.title) e.title = 'Add a title.';
      if (!p.opp_type) e.opp_type = 'Choose the type of opportunity.';
      if (p.opp_type === 'Other' && !String(p.type_other || '').trim()) e.opp_type = 'Tell us what kind of opportunity it is.';
      if (p.duration_kind !== 'ongoing' && !p.duration_min_weeks) e.duration_min_weeks = 'Give the length of the placement.';
      if (p.duration_kind === 'range' && p.duration_max_weeks && p.duration_max_weeks < p.duration_min_weeks) e.duration_max_weeks = 'The maximum must be longer than the minimum.';
      if (!p.apply_url) e.apply_url = 'Add the link where students apply.';
      if (!p.interest) e.interest = 'Choose an area of interest.';
      if (!p.location) e.location = 'Add the workplace location.';
      if (+p.age_max < +p.age_min) e.age_min = 'The youngest age must not be above the oldest.';
      if (!p.summary) e.summary = 'Add a one-line summary.';
      if (p.photo_urls.some(u => !/^https:\/\/\S+$/.test(u))) e.photo_urls = 'Photo links must start with https://';
      if (words(p.description) < 150) e.description = `Please write at least 150 words (you have ${words(p.description)}).`;
      if (!p.confirm) e.confirm = 'Please confirm the declaration.';
      return e;
    }
    function confirmation(p, res) {
      const when = res.submitted_at ? new Date(res.submitted_at) : new Date();
      document.querySelector('.op-steps-bar')?.remove();
      $('#sf-wrap').outerHTML = `<div class="op-body op-wrap"><section class="op-thanks">
        <span class="op-received" aria-hidden="true">Received</span>
        <span class="op-kicker">Submission received</span>
        <h2 class="op-h1 sm dark">Thank you, <em>${esc(p.org_name)}.</em></h2>
        <p>Your opportunity has been sent to the Clair De Loi team for review. ${res.admin_notified ? `A copy of your submission has been emailed to ${esc(p.contact_email)}.` : `We will write to ${esc(p.contact_email)} once it has been reviewed.`}</p>
        <dl class="op-ref"><div><dt>Reference</dt><dd>${esc(res.ref)}</dd></div><div><dt>Submitted</dt><dd>${esc(when.toLocaleString('en-SG', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }))}</dd></div></dl>
        <ol class="op-steps"><li class="is-done"><b>Received</b><span>Our team has been notified.</span></li><li class="is-next"><b>Under review</b><span>UEN check and description review.</span></li><li><b>Published, or changes requested</b><span>You will be notified by email either way.</span></li></ol>
        <div class="op-form-actions left"><a class="op-btn" href="#/opportunities/submit" id="sf-again">Submit another</a><a class="op-btn op-btn-ghost" href="#/">Return to site</a></div>
      </section></div>`;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      document.getElementById('sf-again')?.addEventListener('click', e => { e.preventDefault(); window.dispatchEvent(new HashChangeEvent('hashchange')); });
    }
    const clearErr = e => { const f = e.target.closest('.op-field'); if (f && f.classList.contains('has-err')) { f.classList.remove('has-err'); f.querySelectorAll('.op-err').forEach(x => { x.textContent = ''; }); } };
    form.addEventListener('change', e => { if (e.target.name === 'duration_kind') syncDur(); if (e.target.name === 'opp_type') { syncOther(); if (e.target.value === 'Other') $('#sf-type_other').focus(); } clearErr(e); review(); });
    form.addEventListener('input', e => { clearErr(e); review(); });
    $('#sf-description').addEventListener('input', coverage);
    $('#sf-uen').addEventListener('input', uenCheck);
    $('#sf-draft').addEventListener('click', () => { store.set('draft', { ...payload(), photo_urls: $('#sf-photo_urls').value, dmin: $('#sf-dmin').value, dmax: $('#sf-dmax').value, dunit: $('#sf-dunit').value }); toast('Draft saved in this browser'); });
    form.addEventListener('submit', async e => {
      e.preventDefault(); $('#sf-error').hidden = true;
      const p = payload(); const errs = localCheck(p);
      if (Object.keys(errs).length) { showErrors(errs); return; }
      showErrors({});
      const btn = $('#sf-submit'); btn.disabled = true; btn.firstChild.textContent = 'Submitting… ';
      try {
        const r = await fetch('/api/opportunities/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p) });
        const res = await r.json().catch(() => ({}));
        if (!r.ok) { if (res.fields) showErrors(res.fields); throw new Error(res.error || 'Something went wrong. Please try again.'); }
        store.set('draft', null); confirmation(p, res);
      } catch (err) { $('#sf-error').textContent = err.message + ` If it keeps happening, email ${ADMIN_EMAIL}.`; $('#sf-error').hidden = false; }
      finally { if (document.body.contains(btn)) { btn.disabled = false; btn.firstChild.textContent = 'Submit for review '; } }
    });

    window.addEventListener('hashchange', () => { if (!document.body.contains(form)) ac.abort(); }, { signal: ac.signal });

    const d = store.get('draft', null);
    if (d) {
      Object.entries(d).forEach(([k, v]) => { const el = form.querySelector(`[name="${k}"]`); if (!el || typeof v === 'boolean' || Array.isArray(v)) return; if (el.type === 'radio') { const r = form.querySelector(`[name="${k}"][value="${CSS.escape(v)}"]`); if (r) r.checked = true; } else el.value = v ?? ''; });
      $('#sf-dmin').value = d.dmin || ''; $('#sf-dmax').value = d.dmax || ''; $('#sf-dunit').value = d.dunit || 'weeks';
      toast('Your saved draft has been restored');
    }
    syncDur(); syncOther(); coverage(); uenCheck(); review();
  }
  return { html, init };
}

// ─── ADMIN: APPROVAL QUEUE ───────────────────────────────────────
export async function updateOpportunityBadge() {
  try {
    const r = await fetch('/api/opportunities/admin/pending-count'); if (!r.ok) return;
    const { pending } = await r.json();
    const link = document.querySelector('.admin-nav-link[href="#/admin/opportunities"]'); if (!link) return;
    let b = link.querySelector('.op-admin-badge');
    if (!b) { b = document.createElement('b'); b.className = 'op-admin-badge'; link.appendChild(b); }
    b.textContent = pending; b.hidden = !pending;
  } catch (e) { /* badge is optional */ }
}

export function AdminOpportunitiesPage(appStore, router) {
  const TABS = [['pending', 'Pending'], ['published', 'Published'], ['changes_requested', 'Changes requested'], ['rejected', 'Rejected']];
  const html = `<div class="opa">
    <div class="opa-head">
      <div><span class="op-kicker">Admin</span><h1>Opportunities</h1></div>
      <div class="opa-head-r"><nav class="opa-tabs" id="opa-tabs" aria-label="Status"></nav><button class="btn btn-primary btn-sm" id="opa-new">+ Add opportunity</button></div>
    </div>
    <div class="opa-grid"><div class="opa-list" id="opa-list"><p class="op-muted" style="padding:1.5rem">Loading…</p></div><div class="opa-detail" id="opa-detail"></div></div>
    <div class="admin-editor-overlay" id="opa-ed" style="display:none;"><div class="admin-editor-panel" style="max-width:780px;">
      <div class="admin-editor-header"><h2 id="opa-ed-title">Add opportunity</h2><div style="display:flex;gap:.5rem;"><button class="btn btn-ghost btn-sm" id="opa-ed-cancel">Cancel</button><button class="btn btn-primary btn-sm" id="opa-ed-save">Save</button></div></div>
      <div style="padding:1.5rem;overflow-y:auto;max-height:calc(100vh - 120px);"><form class="opa-form" id="opa-form"></form></div>
    </div></div>
  </div>`;

  function init() {
    const $ = s => document.querySelector(s);
    let items = [], tab = 'pending', sel = null, editing = null;

    const fetchAll = async () => {
      const r = await fetch('/api/opportunities/admin');
      if (!r.ok) { $('#opa-list').innerHTML = `<p class="op-muted" style="padding:1.5rem">Could not load opportunities (${r.status}). If this is a new install, redeploy so the database table is created.</p>`; return; }
      items = await r.json(); render(); updateOpportunityBadge(); CACHE = null;
    };
    const coverageList = d => COVERAGE.map(([l, re]) => `<span class="${re.test(d || '') ? 'is-on' : ''}">${ico(re.test(d || '') ? 'check' : 'x', 12)}${esc(l.split(' ')[0])}</span>`).join('');

    function render() {
      $('#opa-tabs').innerHTML = TABS.map(([k, l]) => `<button type="button" data-tab="${k}" aria-pressed="${tab === k}">${l} · ${items.filter(i => i.status === k).length}</button>`).join('');
      const l = items.filter(i => i.status === tab);
      if (!l.find(i => i.id === sel)) sel = l[0]?.id ?? null;
      $('#opa-list').innerHTML = l.length ? l.map(i => `<button type="button" class="opa-item" data-sel="${i.id}" aria-pressed="${i.id === sel}">
          <b>${esc(i.title)}</b><span>${esc(i.org_name)}${i.uen ? ' · ' + esc(i.uen) : ''}</span>
          <small>${tab === 'pending' ? 'Received' : 'Updated'} ${esc(new Date(i.updated_at || i.created_at).toLocaleString('en-SG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }))}${i.uen && !i.uen_valid ? ' · <em>UEN format invalid</em>' : ''}</small></button>`).join('')
        : `<p class="op-muted" style="padding:1.5rem">Nothing here.</p>`;
      renderDetail();
    }
    function renderDetail() {
      const i = items.find(x => x.id === sel);
      if (!i) { $('#opa-detail').innerHTML = '<div class="opa-card"><p class="op-muted">Select an opportunity to review it.</p></div>'; return; }
      const o = normalise(i);
      const badge = { pending: 'Pending review', published: 'Published', changes_requested: 'Changes requested', rejected: 'Rejected' }[i.status];
      const acts = {
        pending: `<button class="op-btn" data-act="published">Approve and publish</button><button class="op-btn op-btn-ghost" data-act="changes_requested">Request changes</button><button class="op-link danger" data-act="rejected">Reject</button>`,
        published: `<button class="op-btn op-btn-ghost" data-edit>Edit</button><button class="op-btn op-btn-ghost" data-act="pending" data-silent>Unpublish</button><button class="op-link danger" data-del>Delete</button>`,
        changes_requested: `<button class="op-btn" data-act="published">Approve and publish</button><button class="op-btn op-btn-ghost" data-edit>Edit</button><button class="op-link danger" data-act="rejected">Reject</button>`,
        rejected: `<button class="op-btn op-btn-ghost" data-act="pending" data-silent>Move back to pending</button><button class="op-link danger" data-del>Delete</button>`
      }[i.status];
      $('#opa-detail').innerHTML = `<div class="opa-card">
        <div class="opa-d-head"><div><span class="op-kicker">${esc(i.opp_type === 'Other' && i.type_other ? i.type_other : i.opp_type)} · ${esc(i.ref || '')}</span><h2>${esc(i.title)}</h2>
          <p class="op-org">${esc(i.org_name)}${i.org_type ? ' · ' + esc(i.org_type) : ''}${i.contact_name ? ' · ' + esc(i.contact_name) : ''}${i.contact_email ? ` · <a href="mailto:${esc(i.contact_email)}">${esc(i.contact_email)}</a>` : ''}</p></div>
          <span class="opa-status ${i.status}">${badge}</span></div>
        <div class="opa-facts">
          <div><small>UEN</small><b>${esc(i.uen || '—')}</b><span class="${i.uen_valid ? 'ok' : 'bad'}">${i.uen_valid ? '✓ Format valid' : 'Format invalid'}</span></div>
          <div><small>Duration</small><b>${esc(o._dur)}</b><span>${esc(i.start_text || '')}</span></div>
          <div><small>Ages</small><b>${esc(o._ages.replace('Ages ', ''))}</b><span>${i.age_min >= ages().min && i.age_max <= ages().max ? `Within ${ages().min}–${ages().max}` : `Outside ${ages().min}–${ages().max}`}</span></div>
          <div><small>Location</small><b>${esc(i.location || '—')}</b><span>${esc(i.work_mode)}</span></div>
          <div><small>Deadline</small><b>${i.deadline ? esc(fmtDate(parseDate(i.deadline))) : 'Rolling'}</b><span>${esc(i.interest)}</span></div>
        </div>
        ${i.featured ? '<p class="opa-feat">★ Shown as the featured banner on the portal</p>' : ''}
        <h3>Summary</h3><p>${esc(i.summary)}</p>
        ${i.tasks ? `<h3>What the student will do</h3><ul class="opa-tasks">${String(i.tasks).split('\n').filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        <h3>Description</h3><p class="opa-desc">${esc(i.description || '—')}</p>
        <div class="opa-cov">${coverageList(i.description)}${safeUrl(i.apply_url) ? `<a href="${esc(i.apply_url)}" target="_blank" rel="noopener noreferrer">Open application link ↗</a>` : ''}${i.website ? `<a href="${esc(safeUrl(i.website))}" target="_blank" rel="noopener noreferrer">Website ↗</a>` : ''}${safeUrl(i.posting_url) ? `<a href="${esc(i.posting_url)}" target="_blank" rel="noopener noreferrer">Their posting ↗</a>` : ''}<a href="https://www.bizfile.gov.sg/" target="_blank" rel="noopener noreferrer">Check UEN on BizFile ↗</a></div>
        ${(i.photo_urls || '').trim() ? `<div class="opa-photos">${String(i.photo_urls).split('\n').filter(u => /^https:\/\//.test(u)).map(u => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer"><img src="${esc(u)}" alt="Submitted photo" loading="lazy"></a>`).join('')}</div>` : ''}
        ${i.admin_note ? `<p class="opa-note"><b>Last note to organisation:</b> ${esc(i.admin_note)}</p>` : ''}
        <div class="opa-note-box" id="opa-note-box" hidden><label for="opa-note">Message to the organisation (included in the email)</label><textarea id="opa-note" rows="3"></textarea>
          <div class="op-form-actions left"><button class="op-btn" id="opa-note-send">Send</button><button class="op-link" id="opa-note-cancel">Cancel</button></div></div>
        <div class="opa-acts">${acts}</div></div>`;
    }
    async function setStatus(status, note = '', silent = false) {
      const r = await fetch(`/api/opportunities/admin/${sel}/status`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status, note, notify: !silent }) });
      const res = await r.json().catch(() => ({}));
      if (!r.ok) { toast(res.error || 'Update failed', 'error'); return; }
      toast({ published: 'Published', changes_requested: 'Changes requested', rejected: 'Rejected', pending: 'Moved to pending' }[status] + (silent ? '' : res.org_notified ? ' · organisation emailed' : ' · email not sent (mail not configured)'), 'success');
      await fetchAll();
    }

    // editor
    const F = [['title', 'Title', 'text'], ['org_name', 'Organisation', 'text'], ['uen', 'UEN', 'text'], ['org_type', 'Organisation type', ORG_TYPES], ['website', 'Website', 'text'],
      ['contact_name', 'Contact person', 'text'], ['contact_email', 'Contact email', 'email'], ['opp_type', 'Type', [...OPP_TYPES, 'Other']], ['type_other', 'If Other: what kind', 'text'], ['interest', 'Area of interest', OPP_INTERESTS],
      ['duration_kind', 'Duration type', ['fixed', 'range', 'ongoing']], ['duration_min_weeks', 'Length / minimum (weeks)', 'number'], ['duration_max_weeks', 'Maximum (weeks, range only)', 'number'],
      ['duration_text', 'Duration as shown (e.g. 2 weeks)', 'text'], ['start_text', 'Starts', 'text'], ['deadline', 'Deadline', 'date'], ['apply_url', 'Application link', 'text'],
      ['location', 'Location', 'text'], ['work_mode', 'Working arrangement', MODES], ['age_min', 'Youngest age', 'number'], ['age_max', 'Oldest age', 'number'], ['hours', 'Hours', 'text'],
      ['allowance', 'Allowance', 'text'], ['places', 'Number of places', 'number'], ['featured', 'Featured banner on the portal', ['false', 'true']], ['posting_url', 'Their own job posting (link)', 'text'],
      ['summary', 'One-line summary', 'area2'], ['tasks', 'What the student will do (one per line)', 'area3'], ['description', 'Who they are looking for', 'area8'], ['photo_urls', 'Photo links (one per line, https)', 'area2']];
    function openEditor(i) {
      editing = i ? i.id : null; $('#opa-ed-title').textContent = i ? 'Edit opportunity' : 'Add opportunity';
      const v = { ...(i || { opp_type: 'Internship', interest: 'Law & Justice', duration_kind: 'fixed', work_mode: 'On-site', age_min: ages().min, age_max: ages().max }) };
      v.featured = String(!!v.featured); v.places = v.places ?? '';
      $('#opa-form').innerHTML = F.map(([k, l, t]) => `<label class="${String(t).startsWith('area') ? 'wide' : ''}"><span>${l}</span>${Array.isArray(t)
        ? `<select name="${k}">${t.map(o => `<option ${String(v[k]) === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`
        : String(t).startsWith('area') ? `<textarea name="${k}" rows="${t.slice(4)}">${esc(v[k] ?? '')}</textarea>`
        : `<input name="${k}" type="${t}" ${t === 'number' ? 'step="any"' : ''} value="${esc(k === 'deadline' ? String(v[k] || '').slice(0, 10) : v[k] ?? '')}">`}</label>`).join('');
      $('#opa-ed').style.display = 'flex';
    }
    async function saveEditor() {
      const p = Object.fromEntries(new FormData($('#opa-form')).entries());
      const r = await fetch(editing ? `/api/opportunities/admin/${editing}` : '/api/opportunities/admin', { method: editing ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p) });
      const res = await r.json().catch(() => ({}));
      if (!r.ok) { toast((res.fields ? Object.values(res.fields)[0] : res.error) || 'Save failed', 'error'); return; }
      $('#opa-ed').style.display = 'none'; toast('Saved', 'success'); if (!editing) { tab = res.status || 'published'; sel = res.id; } await fetchAll();
    }

    document.querySelector('.opa').addEventListener('click', async e => {
      const t = e.target; let b;
      if ((b = t.closest('[data-tab]'))) { tab = b.dataset.tab; sel = null; render(); return; }
      if ((b = t.closest('[data-sel]'))) { sel = +b.dataset.sel; render(); return; }
      if ((b = t.closest('[data-act]'))) {
        const st = b.dataset.act;
        if (st === 'changes_requested' || st === 'rejected') { const box = $('#opa-note-box'); box.hidden = false; box.dataset.status = st; $('#opa-note').placeholder = st === 'rejected' ? 'Optional: the reason, in a sentence' : 'What should they change or add?'; $('#opa-note').focus(); return; }
        await setStatus(st, '', b.hasAttribute('data-silent')); return;
      }
      if (t.closest('#opa-note-send')) { const box = $('#opa-note-box'); const note = $('#opa-note').value.trim(); if (box.dataset.status === 'changes_requested' && !note) { toast('Say what should change.', 'error'); return; } await setStatus(box.dataset.status, note); return; }
      if (t.closest('#opa-note-cancel')) { $('#opa-note-box').hidden = true; return; }
      if (t.closest('[data-edit]')) { openEditor(items.find(x => x.id === sel)); return; }
      if (t.closest('[data-del]')) { const i = items.find(x => x.id === sel); if (!window.confirm(`Delete "${i.title}"? This can't be undone.`)) return; const r = await fetch(`/api/opportunities/admin/${sel}`, { method: 'DELETE' }); if (r.ok) { toast('Deleted'); sel = null; await fetchAll(); } else toast('Delete failed', 'error'); return; }
      if (t.closest('#opa-new')) { openEditor(null); return; }
      if (t.closest('#opa-ed-cancel')) { $('#opa-ed').style.display = 'none'; return; }
      if (t.closest('#opa-ed-save')) { await saveEditor(); }
    });
    fetchAll();
  }
  return { html, init };
}
