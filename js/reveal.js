// Site-wide scroll reveal: content rises into place as it enters the viewport.
// Elements are tagged automatically (including content that loads after the page renders),
// so pages don't need to opt in. Uses the independent `translate` property so it never
// overrides an element's own rotate/transform, and is skipped for reduced-motion users.
const SEL = [
  // shared
  '.cd-tab-top', '.cd-tabhead', '.cd-footer-grid > *',
  // home
  '.cd-desk', '.cd-desk-tile', '.cd-index-head', '.cd-discs-row', '.cd-index-info', '.cd-tabs-head', '.cd-tabstickers > *',
  // glossary
  '.cd-gl-tools', '.cd-gl-group',
  // articles, quiz, mission, contact, link hub (existing pages)
  '.section-header', '.article-card', '.values-card', '.quiz-diff-card', '.quiz-welcome-card', '.mission-statement',
  '.contact-info-card', '.comment-card', '.ig-tile', '.linktree-link', '.empty-state',
  // opportunities portal
  '.op-results-head', '.op-filters .op-fs', '.op-row', '.op-card', '.op-featured', '.op-cta',
  '.op-crumbs', '.op-detail-main > *', '.op-apply-card', '.op-memo', '.op-sim h2', '.op-sim-card',
  '.op-track tbody tr', '.op-match-right > *', '.op-deck',
  '#sf > .op-sec', '#sf > .op-field', '#sf > .op-grid2', '#sf > .op-notice', '#sf > .op-review', '.op-next-box', '.op-next-q',
  '.op-thanks > *'
].join(',');
const SKIP = '.apple-reveal, .apple-scale, [data-enter], .op-hero, .cd-hero, .op-ov, #chatbot-widget';

let io = null, mo = null, queued = false;
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function scan(root) {
  const batch = [...root.querySelectorAll(SEL)].filter(el => !el.dataset.rv && !el.closest(SKIP) && !el.closest('.cd-rv:not(.is-in)'));
  const inBatch = new Set(batch);
  const top = batch.filter(el => { for (let p = el.parentElement; p; p = p.parentElement) if (inBatch.has(p)) return false; return true; });
  if (!top.length) return;
  const perParent = new Map();
  top.forEach(el => {
    el.dataset.rv = '1';
    const n = perParent.get(el.parentNode) || 0; perParent.set(el.parentNode, n + 1);
    el.style.setProperty('--rv-d', `${Math.min(n, 6) * 70}ms`);
    el.classList.add('cd-rv');
    io.observe(el);
  });
}

export function initReveal() {
  const app = document.getElementById('app');
  if (!app || reduced() || !('IntersectionObserver' in window)) return;
  if (!io) {
    io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in'); io.unobserve(e.target);
      e.target.addEventListener('animationend', () => { e.target.classList.remove('cd-rv', 'is-in'); e.target.style.removeProperty('--rv-d'); }, { once: true });
    }), { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    // content that arrives later (listings, glossary, filters) gets tagged too
    mo = new MutationObserver(() => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; scan(app); const f = document.querySelector('footer'); if (f) scan(f); }); });
    mo.observe(app, { childList: true, subtree: true });
  }
  scan(app);
  const footer = document.querySelector('footer'); if (footer) scan(footer);
}
