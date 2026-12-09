/* ===================================================================
   CLAIR DE LOI — Admin → Site content
   Edit page text, the site-wide age range and pictures without code.
   Saved to /api/admin/site-content and /api/admin/site-images (site_content.py).
   =================================================================== */

import { DEFAULTS, IMAGE_DEFAULTS, STICKER_NAMES, GUIDELINE_DEFAULTS, loadContent, rawOverrides, imgUrl, ages } from './content.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toast = (m, type) => { const u = window.__cdl_utils; if (u && u.showToast) u.showToast(esc(m), type); };

// [key, label, kind ('line' | 'text'), hint]
const SECTIONS = [
  { id: 'opp', title: 'Opportunities page', view: '#/opportunities', fields: [
    ['opp.pill', 'Notice above the heading', 'line'],
    ['opp.hero_line1', 'Heading, first line', 'line'],
    ['opp.hero_line2', 'Heading, second line (red italic)', 'line'],
    ['opp.intro', 'Introduction', 'text', 'Use {ages} for the age range, e.g. "aged {ages}" shows "aged 15 to 19".'],
    ['opp.search_placeholder', 'Search box hint', 'line'],
    ['opp.cta_title', '"Looking for interns?" box: heading', 'line'],
    ['opp.cta_text', '"Looking for interns?" box: text', 'text'],
    ['opp.cta_button', '"Looking for interns?" box: button', 'line'],
    ['opp.submit_title', 'Organisation form: heading', 'line'],
    ['opp.submit_title_em', 'Organisation form: heading, red italic part', 'line'],
    ['opp.submit_intro', 'Organisation form: introduction', 'text', 'Use {ages} for the age range.']
  ] },
  { id: 'conduct', title: 'Intern guidelines and disclaimer', view: '#/opportunities', note: 'Shown on every listing and as the checklist students tick before they leave for the organisation\'s site.', fields: [
    ['opp.memo_kicker', 'Small label', 'line'],
    ['opp.memo_title', 'Heading', 'line'],
    ...GUIDELINE_DEFAULTS.flatMap((_, i) => [[`opp.g${i + 1}_title`, `Guideline ${i + 1}: title`, 'line'], [`opp.g${i + 1}_text`, `Guideline ${i + 1}: explanation`, 'text']]),
    ['opp.disclaimer', 'Disclaimer', 'text']
  ] },
  { id: 'home', title: 'Homepage', view: '#/', fields: [
    ['home.hero_line1', 'Big title, first line', 'line'],
    ['home.hero_line2', 'Big title, second line', 'line'],
    ['home.tags', 'The five bracket words around the gavel', 'line', 'Separate the words with commas.'],
    ['home.desk_line', 'Line under the desk of stickers', 'line', 'Put *stars* around a word to write it in handwriting.'],
    ['home.index_title', 'Disc carousel heading', 'line'],
    ['home.tabs_title', 'Sticker headers section: heading', 'line'],
    ['home.tabs_sub', 'Sticker headers section: small line', 'line']
  ] },
  { id: 'tabs', title: 'Tab names and descriptions', view: '#/', note: 'Used on the desk, the discs, and the sticker header at the top of each page.', fields:
    [['articles', 'Articles'], ['glossary', 'Glossary'], ['quiz', 'Legal Quiz'], ['opportunities', 'Opportunities'], ['about', 'About']].flatMap(([k, n]) => [
      [`tab.${k}.title`, `${n}: name`, 'line'], [`tab.${k}.blurb`, `${n}: one-line description`, 'line', k === 'opportunities' ? 'Use {ages_dash} for "15–19".' : ''],
      [`tab.${k}.contains`, `${n}: "Contains" on the disc`, 'line'], [`tab.${k}.audience`, `${n}: "For" on the disc`, 'line']])
  }
];

const IMAGES = [
  ['hero', 'Homepage gavel', 'Also drawn as the moving particles on the homepage and the Opportunities header. Works best as a dark drawing on a plain light background, about 1480 × 670.'],
  ['desk', 'Desk photograph', 'Cropped into the five discs of "The Index". A new picture shifts the crops, so check the discs after uploading.'],
  ...STICKER_NAMES.map(n => [`sticker-${n}`, `Sticker: ${n}`, 'A cut-out with a transparent background (PNG or WebP) looks best.'])
];

export function AdminSiteContentPage() {
  const field = ([key, label, kind, hint]) => {
    const id = 'sc-' + key.replace(/[^a-z0-9]/gi, '-');
    const input = kind === 'text'
      ? `<textarea id="${id}" data-key="${esc(key)}" rows="3"></textarea>`
      : `<input id="${id}" data-key="${esc(key)}" type="text">`;
    return `<div class="sc-field"><div class="sc-label"><label for="${id}">${esc(label)}</label><button type="button" class="sc-reset" data-reset="${esc(key)}" hidden>Reset to original</button></div>${input}${hint ? `<small>${esc(hint)}</small>` : ''}</div>`;
  };

  const html = `<div class="opa sc">
    <div class="opa-head sc-head">
      <div><span class="op-kicker">Admin</span><h1>Site content</h1><p class="op-muted">Change the wording, age range and pictures on the public site. Leave a field as it is to keep the original.</p></div>
      <div class="opa-head-r"><span class="sc-status" id="sc-status" aria-live="polite"></span><button class="btn btn-primary btn-sm" id="sc-save" disabled>Save changes</button></div>
    </div>
    <nav class="sc-nav" aria-label="Sections">
      <a href="#/admin/content" data-jump="sc-ages">Age range</a>${SECTIONS.map(s => `<a href="#/admin/content" data-jump="sc-${s.id}">${esc(s.title)}</a>`).join('')}<a href="#/admin/content" data-jump="sc-images">Pictures</a>
    </nav>

    <section class="sc-sec" id="sc-ages">
      <h2>Age range</h2>
      <p class="op-muted">Used across the site: the "My age" filter, the organisation form, the checks when a listing is submitted, the chatbot, and anywhere the text says {ages}.</p>
      <div class="sc-ages">
        <label>Youngest <input type="number" id="sc-age-min" min="10" max="30" step="1"></label>
        <label>Oldest <input type="number" id="sc-age-max" min="10" max="30" step="1"></label>
        <span class="sc-preview" id="sc-age-preview"></span>
      </div>
      <p class="sc-warn" id="sc-age-warn" hidden></p>
    </section>

    ${SECTIONS.map(s => `<section class="sc-sec" id="sc-${s.id}">
      <div class="sc-sec-h"><h2>${esc(s.title)}</h2><a class="sc-view" href="${s.view}" target="_blank" rel="noopener">View page ↗</a></div>
      ${s.note ? `<p class="op-muted">${esc(s.note)}</p>` : ''}
      <div class="sc-fields">${s.fields.map(field).join('')}</div>
    </section>`).join('')}

    <section class="sc-sec" id="sc-images">
      <h2>Pictures</h2>
      <p class="op-muted">JPEG, PNG or WebP, up to 2 MB each. A new picture appears on the site straight away; "Use original" puts the first one back.</p>
      <div class="sc-imgs">${IMAGES.map(([k, label, hint]) => `
        <figure class="sc-img" data-img="${esc(k)}">
          <div class="sc-img-box ${k.startsWith('sticker') ? 'is-sticker' : ''}"><img alt="" loading="lazy"></div>
          <figcaption><b>${esc(label)}</b><small>${esc(hint)}</small>
            <span class="sc-img-acts"><label class="btn btn-ghost btn-sm sc-upload">Upload<input type="file" accept="image/jpeg,image/png,image/webp" hidden></label>
            <button type="button" class="btn btn-ghost btn-sm" data-img-reset hidden>Use original</button></span>
            <small class="sc-img-state"></small></figcaption>
        </figure>`).join('')}</div>
    </section>
  </div>`;

  function init() {
    const root = document.querySelector('.sc'); if (!root) return;
    const $ = s => root.querySelector(s);
    const inputs = [...root.querySelectorAll('[data-key]')];
    let dirty = false;

    function setDirty(v) { dirty = v; $('#sc-save').disabled = !v; $('#sc-status').textContent = v ? 'Unsaved changes' : ''; }
    function syncReset(el) { const b = root.querySelector(`[data-reset="${CSS.escape(el.dataset.key)}"]`); if (b) b.hidden = el.value.trim() === String(DEFAULTS[el.dataset.key]).trim(); }
    function agePreview() {
      const lo = +$('#sc-age-min').value, hi = +$('#sc-age-max').value, ok = lo >= 10 && hi <= 30 && lo <= hi;
      $('#sc-age-preview').textContent = ok ? `Shown as "${lo} to ${hi}" and "${lo}–${hi}"` : '';
      const w = $('#sc-age-warn'); w.hidden = ok; w.textContent = ok ? '' : 'Choose ages between 10 and 30, with the youngest first.';
      return ok;
    }
    function fill() {
      const o = rawOverrides();
      inputs.forEach(el => { const k = el.dataset.key; el.value = (o[k] !== undefined && String(o[k]).trim() !== '') ? o[k] : DEFAULTS[k]; syncReset(el); });
      const a = ages(); $('#sc-age-min').value = a.min; $('#sc-age-max').value = a.max; agePreview();
      paintImages();
    }
    function paintImages() {
      root.querySelectorAll('[data-img]').forEach(fig => {
        const k = fig.dataset.img, url = imgUrl(k), custom = url !== IMAGE_DEFAULTS[k];
        fig.querySelector('img').src = url;
        fig.querySelector('[data-img-reset]').hidden = !custom;
        fig.querySelector('.sc-img-state').textContent = custom ? 'Using your upload' : 'Original';
      });
    }

    root.addEventListener('input', e => { if (e.target.dataset.key) syncReset(e.target); if (e.target.id === 'sc-age-min' || e.target.id === 'sc-age-max') agePreview(); if (e.target.matches('[data-key], #sc-age-min, #sc-age-max')) setDirty(true); });
    root.addEventListener('click', e => {
      const r = e.target.closest('[data-reset]');
      if (r) { const el = root.querySelector(`[data-key="${CSS.escape(r.dataset.reset)}"]`); el.value = DEFAULTS[r.dataset.reset]; syncReset(el); setDirty(true); el.focus(); }
      const j = e.target.closest('[data-jump]');
      if (j) { e.preventDefault(); document.getElementById(j.dataset.jump)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    });

    $('#sc-save').addEventListener('click', async () => {
      if (!agePreview()) { $('#sc-ages').scrollIntoView({ behavior: 'smooth' }); return; }
      const content = {};
      inputs.forEach(el => { const v = el.value.trim(); if (v && v !== String(DEFAULTS[el.dataset.key]).trim()) content[el.dataset.key] = v; });
      const lo = +$('#sc-age-min').value, hi = +$('#sc-age-max').value;
      if (lo !== DEFAULTS['ages.min']) content['ages.min'] = lo;
      if (hi !== DEFAULTS['ages.max']) content['ages.max'] = hi;
      const btn = $('#sc-save'); btn.disabled = true; $('#sc-status').textContent = 'Saving…';
      try {
        const r = await fetch('/api/admin/site-content', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content }) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || 'Could not save. Please try again.');
        await loadContent(true); setDirty(false); $('#sc-status').textContent = 'Saved'; toast('Site content saved');
      } catch (err) { btn.disabled = false; $('#sc-status').textContent = ''; toast(err.message, 'error'); }
    });

    root.querySelectorAll('[data-img]').forEach(fig => {
      const k = fig.dataset.img, state = fig.querySelector('.sc-img-state');
      fig.querySelector('input[type=file]').addEventListener('change', async e => {
        const file = e.target.files[0]; e.target.value = ''; if (!file) return;
        if (file.size > 2 * 1024 * 1024) { toast('Pictures must be 2 MB or smaller.', 'error'); return; }
        state.textContent = 'Uploading…';
        const fd = new FormData(); fd.append('file', file);
        try {
          const r = await fetch(`/api/admin/site-images/${encodeURIComponent(k)}`, { method: 'POST', body: fd });
          const d = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(d.error || 'Upload failed.');
          await loadContent(true); paintImages(); toast('Picture updated');
        } catch (err) { state.textContent = ''; toast(err.message, 'error'); paintImages(); }
      });
      fig.querySelector('[data-img-reset]').addEventListener('click', async () => {
        state.textContent = 'Restoring…';
        try {
          const r = await fetch(`/api/admin/site-images/${encodeURIComponent(k)}`, { method: 'DELETE' });
          if (!r.ok) { const d = await r.json().catch(() => ({})); throw new Error(d.error || 'Could not restore.'); }
          await loadContent(true); paintImages(); toast('Original picture restored');
        } catch (err) { toast(err.message, 'error'); paintImages(); }
      });
    });

    window.addEventListener('beforeunload', e => { if (dirty && document.body.contains(root)) { e.preventDefault(); e.returnValue = ''; } });
    loadContent(true).then(fill);
  }
  return { html, init };
}
