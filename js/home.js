/* ===================================================================
   CLAIR DE LOI — Homepage redesign, sticker tab headers, glossary page
   From the Claude Design project "Homepage Redesign":
   stippled-gavel hero with particles, a desk of stickers that link to
   each tab, "The Index" disc carousel, and a sticker header per page.
   =================================================================== */

import { C, imgUrl, stickerUrl } from './content.js';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduceMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// The five tabs of the site, shared by the desk, the index and the page headers
export const TABS = {
  articles: { no: '01', title: 'Articles', path: '#/articles', blurb: 'Commentary and explainers on Singapore law.', contains: 'Commentary and explainers', audience: 'Students, general readers',
    stickers: [['scroll', 'right:22%;top:14px;width:130px;--r:-16deg'], ['pen', 'right:13%;top:40px;width:96px;--r:18deg'], ['ink', 'right:3%;top:58px;width:92px;--r:-5deg']], disc: { z: 1.5, cx: 470, cy: 790 } },
  glossary: { no: '02', title: 'Glossary', path: '#/glossary', blurb: 'Legal terms with plain definitions.', contains: 'Legal terms, plain definitions', audience: 'Anyone new to law',
    stickers: [['books', 'right:14%;top:20px;width:200px;--r:4deg'], ['stamp', 'right:4%;top:96px;width:96px;--r:-10deg']], disc: { z: 1.5, cx: 195, cy: 728 } },
  quiz: { no: '03', title: 'Legal Quiz', path: '#/quiz', blurb: 'Short quizzes to test what you know.', contains: 'Short quizzes', audience: 'Students',
    stickers: [['gavel', 'right:18%;top:26px;width:210px;--r:-6deg'], ['watch', 'right:4%;top:22px;width:140px;--r:9deg']], disc: { z: 1.5, cx: 712, cy: 600 } },
  opportunities: { no: '04', title: 'Opportunities', path: '#/opportunities', blurb: 'Short-term internships for students aged 15–19.', contains: 'Internships and attachments', audience: 'Ages 15–19',
    stickers: [['briefcase', 'right:16%;top:18px;width:190px;--r:-4deg'], ['solicitor', 'right:3%;top:110px;width:180px;--r:7deg']], disc: { z: 1.5, cx: 190, cy: 1018 } },
  about: { no: '05', title: 'About', path: '#/mission', blurb: 'The team behind Clair De Loi.', contains: 'Team and mission', audience: 'Everyone',
    stickers: [['wig', 'right:20%;top:24px;width:160px;--r:-5deg'], ['robe', 'right:2%;top:12px;width:220px;--r:6deg'], ['tape', 'right:33%;top:120px;width:100px;--r:-12deg']], disc: { z: 1.15, cx: 640, cy: 230 } }
};
const ORDER = ['articles', 'glossary', 'quiz', 'opportunities', 'about'];
// Text for each tab comes from Admin → Site content (defaults in content.js)
export const tab = k => ({ ...TABS[k], title: C(`tab.${k}.title`), blurb: C(`tab.${k}.blurb`), contains: C(`tab.${k}.contains`), audience: C(`tab.${k}.audience`) });

const sticker = (name, style, extra = '') => `<img class="cd-sticker ${extra}" src="${esc(stickerUrl(name))}" alt="" loading="lazy" style="${style}">`;
export const bracket = (label, href, cls = '') => href
  ? `<a class="cd-bracket ${cls}" href="${href}"><span class="cd-sq"></span>${esc(label)}</a>`
  : `<span class="cd-bracket ${cls}"><span class="cd-sq"></span>${esc(label)}</span>`;

// ─── sticker header for each page ────────────────────────────────
export function tabHeader(key, { title, blurb, asH1 = true, link = false } = {}) {
  if (!TABS[key]) return ''; const t = tab(key);
  const tag = asH1 ? 'h1' : 'h2';
  const inner = `
    <span class="cd-tabno">[ ■ TAB ${t.no} ]</span>
    <${tag} class="cd-tabtitle">${esc(title || t.title)}</${tag}>
    <p class="cd-tabblurb">${esc(blurb || t.blurb)}</p>
    <div class="cd-tabstickers" aria-hidden="true">${t.stickers.map(([n, s]) => sticker(n, s)).join('')}</div>`;
  return link ? `<a class="cd-tabhead is-link" href="${t.path}">${inner}</a>` : `<header class="cd-tabhead">${inner}</header>`;
}

// ─── HOMEPAGE ────────────────────────────────────────────────────
export function HomePage(store) {
  const deskStickers = [
    ['gavel', 'left:3%;top:5%;width:17.4%;--r:-8deg', 'quiz'], ['wig', 'left:27%;top:3%;width:12.5%;--r:6deg', 'about'],
    ['scroll', 'left:47%;top:2%;width:10.4%;--r:-14deg', 'articles'], ['advocate', 'left:63%;top:9%;width:15.3%;--r:5deg', 'about'],
    ['tape', 'left:86%;top:5%;width:9%;--r:-10deg', 'about'], ['books', 'left:2%;top:54%;width:16%;--r:5deg', 'glossary'],
    ['pen', 'left:22%;top:52%;width:7.6%;--r:12deg', 'articles'], ['stamp', 'left:31%;top:79%;width:7.3%;--r:-6deg', 'glossary'],
    ['briefcase', 'left:43%;top:64%;width:15.3%;--r:-3deg', 'opportunities'], ['watch', 'left:63%;top:58%;width:11.5%;--r:8deg', 'quiz'],
    ['scales', 'left:79%;top:40%;width:13.9%;--r:-6deg', 'quiz'], ['ink', 'left:88%;top:74%;width:6.9%;--r:7deg', 'articles']
  ];
  const deskLabels = [['quiz', 'left:8%;top:42%'], ['articles', 'left:51%;top:31%'], ['about', 'left:30%;top:30%'], ['glossary', 'left:5%;top:90%'], ['opportunities', 'left:47%;top:58%']];
  const heroWords = C('home.tags').split(',').map(w => w.trim()).filter(Boolean);
  const deskLine = esc(C('home.desk_line')).replace(/\*([^*]+)\*/g, '<span class="cd-hand">$1</span>');
  const heroTags = [['LEX', 'left:32%;top:7%'], ['STATUTE', 'left:80%;top:22%'], ['VERDICT', 'left:58%;top:77%'], ['EQUITY', 'left:13%;top:79%'], ['COUNSEL', 'left:81%;top:87%']];

  const html = `
  <div class="cd-home">
    <section class="cd-hero" id="cd-top" aria-label="Clair De Loi Singapore">
      <div class="cd-hero-stage" id="cd-hero-stage">
        <img class="cd-hero-img" src="${esc(imgUrl('hero'))}" alt="Stippled crimson gavel" fetchpriority="high">
        <canvas class="cd-hero-canvas" id="cd-hero-canvas" aria-hidden="true"></canvas>
        <h1 class="cd-hero-title">${esc(C('home.hero_line1'))}<br>${esc(C('home.hero_line2'))}</h1>
        ${heroTags.map(([w, s], i) => `<span class="cd-bracket cd-hero-tag" style="${s}"><span class="cd-sq"></span>${esc(heroWords[i] ?? w)}</span>`).join('')}
      </div>
      <a class="cd-bracket cd-scroll" href="#/" data-scroll-to="cd-desk"><span class="cd-sq"></span>Scroll</a>
    </section>

    <section class="cd-desk" id="cd-desk" aria-label="Pick something off the desk">
      <div class="cd-desk-stage">
        ${deskStickers.map(([n, s, tk]) => `<a class="cd-desk-item" href="${TABS[tk].path}" style="${s}" aria-label="${esc(tab(tk).title)}" tabindex="-1">${sticker(n, '')}</a>`).join('')}
        ${deskLabels.map(([k, s]) => `<a class="cd-bracket cd-desk-label" style="${s}" href="${TABS[k].path}"><span class="cd-sq"></span>${esc(tab(k).title)}</a>`).join('')}
        <p class="cd-desk-line">${deskLine}</p>
      </div>
      <div class="cd-desk-mobile">
        <p class="cd-desk-line">${deskLine}</p>
        <div class="cd-desk-grid">${ORDER.map(k => `<a href="${TABS[k].path}" class="cd-desk-tile">${sticker(TABS[k].stickers[0][0], '')}<span class="cd-bracket"><span class="cd-sq"></span>${esc(tab(k).title)}</span></a>`).join('')}</div>
      </div>
    </section>

    <section class="cd-index" id="cd-index" aria-label="The Index">
      <div class="cd-index-top">
        <dl class="cd-index-info" aria-live="polite">
          <div><dt>Tab / Track</dt><dd class="big" id="cd-i-title"></dd></div>
          <div><dt>Contains</dt><dd id="cd-i-contains"></dd></div>
          <div><dt>For</dt><dd id="cd-i-for"></dd></div>
          <div><dt>Track</dt><dd id="cd-i-no"></dd></div>
        </dl>
        <div class="cd-index-head">
          <h2 class="cd-index-title">${esc(C('home.index_title'))}</h2>
          <div class="cd-index-arrows"><button type="button" id="cd-prev" aria-label="Previous disc">←</button><button type="button" id="cd-next" aria-label="Next disc">→</button></div>
        </div>
      </div>
      <div class="cd-discs" id="cd-discs" tabindex="0" aria-label="Tabs as discs. Use the arrow keys to browse.">
        <div class="cd-discs-row" id="cd-discs-row">
          ${ORDER.map((k, i) => `<button type="button" class="cd-disc" data-i="${i}" aria-label="Track ${TABS[k].no}: ${esc(tab(k).title)}">
            <span class="cd-disc-face" style="--cx:${TABS[k].disc.cx};--cy:${TABS[k].disc.cy};--z:${TABS[k].disc.z}"><span class="cd-disc-shade"></span>
              <span class="cd-disc-label"><small>TRACK ${TABS[k].no}</small><b>${esc(tab(k).title)}</b></span><span class="cd-disc-brand">CLAIR DE LOI</span></span>
            <span class="cd-disc-hub"></span></button>`).join('')}
        </div>
      </div>
      <div class="cd-index-open"><a class="cd-bracket" id="cd-i-open" href="#/quiz"><span class="cd-sq"></span><span id="cd-i-open-t">Open Legal Quiz</span> ↗</a></div>
    </section>

    <section class="cd-tabs-sec" aria-labelledby="cd-tabs-h">
      <div class="cd-tabs-head"><h2 id="cd-tabs-h">${esc(C('home.tabs_title'))}</h2><span>${esc(C('home.tabs_sub'))}</span></div>
      ${ORDER.map(k => tabHeader(k, { asH1: false, link: true })).join('')}
    </section>
  </div>`;

  function init() {
    const root = document.querySelector('.cd-home'); if (!root) return;
    const ac = new AbortController();
    const cleanupIfGone = () => { if (!document.body.contains(root)) { ac.abort(); cancelAnimationFrame(raf); io && io.disconnect(); return true; } return false; };
    window.addEventListener('hashchange', cleanupIfGone, { signal: ac.signal });

    root.querySelector('[data-scroll-to]')?.addEventListener('click', e => { e.preventDefault(); document.getElementById('cd-desk').scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth' }); });

    // ── hero particles: every dark dot of the stippled gavel drifts and scatters from the pointer
    let raf = 0, io = null;
    const stage = document.getElementById('cd-hero-stage'), cv = document.getElementById('cd-hero-canvas');
    const mouse = { x: -9999, y: -9999, on: false };
    const setMouse = (cx, cy) => { const r = stage.getBoundingClientRect(); mouse.x = (cx - r.left) / r.width * 1479; mouse.y = (cy - r.top) / r.height * 672; mouse.on = true; };
    stage.addEventListener('mousemove', e => setMouse(e.clientX, e.clientY), { signal: ac.signal });
    stage.addEventListener('touchmove', e => { const t = e.touches[0]; if (t) setMouse(t.clientX, t.clientY); }, { signal: ac.signal, passive: true });
    stage.addEventListener('mouseleave', () => { mouse.on = false; }, { signal: ac.signal });
    stage.addEventListener('touchend', () => { mouse.on = false; }, { signal: ac.signal });
    if (cv && cv.getContext && !reduceMotion()) {
      const img = new Image();
      img.onload = () => {
        const W = 1479, H = 672; cv.width = W; cv.height = H;
        const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H);
        let src; try { src = g.getImageData(0, 0, W, H); } catch (e) { return; }
        const s32 = new Uint32Array(src.data.buffer.slice(0)); const d = src.data; const lum = i => d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
        let br = 0, bg = 0, bb = 0, n = 0;
        for (let y = 4; y < 60; y += 3) for (let x = 4; x < 120; x += 3) { const i = (y * W + x) * 4; br += d[i]; bg += d[i + 1]; bb += d[i + 2]; n++; }
        br /= n; bg /= n; bb /= n; const bgL = br * .3 + bg * .59 + bb * .11;
        const bgCol = ((255 << 24) | (Math.round(bb) << 16) | (Math.round(bg) << 8) | Math.round(br)) >>> 0;
        const paper = new Uint32Array(s32); const hx = [], hy = [], col = [], amp = [], ph = [];
        for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
          const i = (y * W + x) * 4; const dd = bgL - lum(i);
          if (dd > 9) { hx.push(x); hy.push(y); col.push(s32[y * W + x]); const k = Math.min(1, dd / 120); amp.push(0.4 + (1 - k) * 2.6); ph.push(Math.random() * 6.283);
            for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) if (y + a < H && x + b < W) paper[(y + a) * W + x + b] = bgCol; }
        }
        const N = hx.length;
        const P = { hx: Float32Array.from(hx), hy: Float32Array.from(hy), x: Float32Array.from(hx), y: Float32Array.from(hy), vx: new Float32Array(N), vy: new Float32Array(N), col: Uint32Array.from(col), amp: Float32Array.from(amp), ph: Float32Array.from(ph) };
        const out = g.createImageData(W, H); const o32 = new Uint32Array(out.data.buffer);
        let visible = true; io = new IntersectionObserver(es => { visible = es[0].isIntersecting; }); io.observe(cv);
        stage.classList.add('is-live');
        const t0 = performance.now(), R = 80, R2 = R * R;
        const tick = now => {
          if (cleanupIfGone()) return;
          raf = requestAnimationFrame(tick); if (!visible || document.hidden) return;
          const t = (now - t0) / 1000; const { hx, hy, x, y, vx, vy, col, amp, ph } = P; const mx = mouse.x, my = mouse.y, on = mouse.on;
          o32.set(paper);
          for (let i = 0; i < N; i++) {
            let tx = hx[i], ty = hy[i]; const a = amp[i], p = ph[i];
            tx += Math.sin(t * 1.1 + p) * a + Math.sin(t * .35 + hy[i] * .02) * a * .8; ty += Math.cos(t * .9 + p) * a * .7;
            if (on) { const dx = x[i] - mx, dy = y[i] - my, q = dx * dx + dy * dy; if (q < R2 && q > .01) { const dist = Math.sqrt(q), f = (1 - dist / R) * 4.2; vx[i] += dx / dist * f; vy[i] += dy / dist * f; } }
            vx[i] = (vx[i] + (tx - x[i]) * .045) * .86; vy[i] = (vy[i] + (ty - y[i]) * .045) * .86; x[i] += vx[i]; y[i] += vy[i];
            const px = x[i] | 0, py = y[i] | 0;
            if (px >= 0 && py >= 0 && px < W - 1 && py < H - 1) { const j = py * W + px, c = col[i]; o32[j] = c; o32[j + 1] = c; o32[j + W] = c; o32[j + W + 1] = c; }
          }
          g.putImageData(out, 0, 0);
        };
        raf = requestAnimationFrame(tick);
      };
      img.src = imgUrl('hero');
    }

    // ── The Index: discs on a tilted carousel
    const sc = document.getElementById('cd-discs'), discs = [...root.querySelectorAll('.cd-disc')];
    let active = 2;
    const size = () => discs[0].offsetWidth, overlap = () => Math.round(size() * 0.283), step = () => size() - overlap();
    function paint() {
      const tilt = 24;
      discs.forEach((el, i) => {
        const off = i - active, s = Math.sign(off), ab = Math.abs(off);
        const scale = ab === 0 ? 1 : ab === 1 ? 0.8 : 0.66;
        el.style.transform = `perspective(1400px) rotateY(${-s * Math.min(ab, 2) * tilt}deg) rotateX(${tilt * 0.35}deg) rotateZ(${-12 + off * 5}deg) scale(${scale})`;
        el.style.zIndex = 10 - ab; el.style.opacity = ab > 2 ? .5 : 1;
        el.style.marginRight = i === discs.length - 1 ? '0' : `-${overlap()}px`;
        el.setAttribute('aria-current', i === active ? 'true' : 'false');
        const face = el.querySelector('.cd-disc-face'); const D = size(); const k = D / 460;
        const z = +face.style.getPropertyValue('--z'), cx = +face.style.getPropertyValue('--cx'), cy = +face.style.getPropertyValue('--cy');
        face.style.backgroundSize = `${896 * z * k}px auto`; face.style.backgroundPosition = `${D / 2 - cx * z * k}px ${D / 2 - cy * z * k}px`;
      });
      const t = tab(ORDER[active]);
      document.getElementById('cd-i-title').textContent = t.title; document.getElementById('cd-i-contains').textContent = t.contains;
      document.getElementById('cd-i-for').textContent = t.audience; document.getElementById('cd-i-no').textContent = `${t.no} / 05`;
      document.getElementById('cd-i-open').href = t.path; document.getElementById('cd-i-open-t').textContent = `Open ${t.title}`;
    }
    function goTo(i, smooth = true) { active = Math.max(0, Math.min(discs.length - 1, i)); sc.scrollTo({ left: active * step(), behavior: smooth && !reduceMotion() ? 'smooth' : 'auto' }); paint(); }
    let st; sc.addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(() => { const i = Math.round(sc.scrollLeft / step()); if (i !== active && i >= 0 && i < discs.length) { active = i; paint(); } }, 60); }, { passive: true, signal: ac.signal });
    discs.forEach((el, i) => el.addEventListener('click', () => { if (i === active) location.hash = TABS[ORDER[i]].path; else goTo(i); }, { signal: ac.signal }));
    document.getElementById('cd-prev').addEventListener('click', () => goTo(active - 1), { signal: ac.signal });
    document.getElementById('cd-next').addEventListener('click', () => goTo(active + 1), { signal: ac.signal });
    sc.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); goTo(active + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(active - 1); } }, { signal: ac.signal });
    window.addEventListener('resize', () => goTo(active, false), { signal: ac.signal });
    paint(); requestAnimationFrame(() => goTo(active, false));
  }

  return { html, init };
}

// ─── GLOSSARY PAGE ───────────────────────────────────────────────
export function GlossaryPage(store) {
  const html = `<div class="cd-page">
    <div class="cd-wrap">${tabHeader('glossary')}
      <div class="cd-gl-tools"><label class="cd-sr" for="cd-gl-q">Search the glossary</label><input id="cd-gl-q" class="cd-input" placeholder="Search a term, e.g. tort" autocomplete="off"><span id="cd-gl-n" class="cd-mono-s"></span></div>
      <nav class="cd-gl-az" id="cd-gl-az" aria-label="Jump to letter"></nav>
      <div id="cd-gl-list" class="cd-gl-list"><p class="cd-mono-s">Loading terms…</p></div>
    </div></div>`;
  async function init() {
    const list = document.getElementById('cd-gl-list'); if (!list) return;
    let terms = [];
    try { const r = await fetch('/api/glossary'); terms = r.ok ? await r.json() : []; } catch (e) { terms = []; }
    terms.sort((a, b) => String(a.term).localeCompare(String(b.term)));
    const render = () => {
      const q = document.getElementById('cd-gl-q').value.trim().toLowerCase();
      const l = terms.filter(t => !q || `${t.term} ${t.explanation}`.toLowerCase().includes(q));
      document.getElementById('cd-gl-n').textContent = `${l.length} term${l.length === 1 ? '' : 's'}`;
      const groups = {}; l.forEach(t => { const k = (t.term[0] || '#').toUpperCase(); (groups[k] = groups[k] || []).push(t); });
      list.innerHTML = l.length ? Object.keys(groups).map(k => `<section class="cd-gl-group" id="gl-${k}"><h2>${k}</h2><dl>${groups[k].map(t => `<div><dt>${esc(t.term)}</dt><dd>${esc(t.explanation)}</dd></div>`).join('')}</dl></section>`).join('')
        : `<p class="cd-mono-s">No terms match. Try another word, or ask Clair in the chat.</p>`;
      document.getElementById('cd-gl-az').innerHTML = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(c => groups[c] ? `<a href="#/glossary" data-letter="${c}">${c}</a>` : `<span>${c}</span>`).join('');
    };
    document.getElementById('cd-gl-q').addEventListener('input', render);
    document.getElementById('cd-gl-az').addEventListener('click', e => { const a = e.target.closest('[data-letter]'); if (!a) return; e.preventDefault(); document.getElementById('gl-' + a.dataset.letter)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    render();
  }
  return { html, init };
}
