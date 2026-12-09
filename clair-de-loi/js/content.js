/* ===================================================================
   CLAIR DE LOI — editable site content
   Every piece of text, the age range and the pictures listed here can be
   changed in Admin → Site content. What is written below is the default,
   used whenever a field is left empty there.
   Tokens: {ages} → "15 to 19", {ages_dash} → "15–19" (from the age range).
   =================================================================== */

const IMG = '/static/images/cdl/';

export const GUIDELINE_DEFAULTS = [
  ['Commit to the full placement', 'Apply only if you can attend for the entire duration. If you must withdraw, inform the organisation in writing as early as possible.'],
  ['Be punctual', 'Arrive at least ten minutes before your reporting time, and inform your supervisor in advance if you will be late or absent.'],
  ['Observe proper intern etiquette', 'Dress appropriately, address colleagues courteously, and keep any confidential information private.'],
  ['Ask questions', 'Seek clarification whenever instructions are unclear rather than proceeding on assumptions.'],
  ['Complete and account for all tasks', 'Finish assigned work on time, keep a record of what you have done, and report progress to your supervisor.']
];

export const DEFAULTS = {
  'ages.min': 15,
  'ages.max': 19,

  // Opportunities page
  'opp.pill': 'Organisations may now submit opportunities for review',
  'opp.hero_line1': 'Opportunities',
  'opp.hero_line2': 'Available for students',
  'opp.intro': 'Internships, work attachments, job shadowing and fellowships for students aged {ages}, from organisations reviewed by Clair De Loi.',
  'opp.search_placeholder': 'Describe what interests you, e.g. court hearings, policy writing',
  'opp.memo_kicker': 'Note: intern conduct',
  'opp.memo_title': 'Take this application seriously.',
  ...Object.fromEntries(GUIDELINE_DEFAULTS.flatMap(([h, p], i) => [[`opp.g${i + 1}_title`, h], [`opp.g${i + 1}_text`, p]])),
  'opp.disclaimer': 'Clair De Loi lists this opportunity but is not a party to the placement. Real placements never charge a fee to apply. If you are under 18, show the offer to a parent or guardian before you accept.',
  'opp.cta_title': 'Is your organisation looking for interns?',
  'opp.cta_text': 'Submit an opportunity. Our team reviews every listing before it is published.',
  'opp.cta_button': 'Submit an opportunity',
  'opp.submit_title': 'Submit an opportunity',
  'opp.submit_title_em': 'for review.',
  'opp.submit_intro': 'Clair De Loi lists short-term opportunities for students aged {ages}. Every submission is reviewed by our team before publication.',

  // Homepage
  'home.hero_line1': 'CLAIR DE LOI',
  'home.hero_line2': 'SINGAPORE',
  'home.tags': 'LEX, STATUTE, VERDICT, EQUITY, COUNSEL',
  'home.desk_line': 'Singapore law, *explained* for students. Pick something off the desk.',
  'home.index_title': 'THE INDEX',
  'home.tabs_title': 'STICKERS ACROSS THE TABS',
  'home.tabs_sub': 'Every page on the desk',

  // The five tabs (desk labels, Index discs, sticker headers)
  'tab.articles.title': 'Articles', 'tab.articles.blurb': 'Commentary and explainers on Singapore law.', 'tab.articles.contains': 'Commentary and explainers', 'tab.articles.audience': 'Students, general readers',
  'tab.glossary.title': 'Glossary', 'tab.glossary.blurb': 'Legal terms with plain definitions.', 'tab.glossary.contains': 'Legal terms, plain definitions', 'tab.glossary.audience': 'Anyone new to law',
  'tab.quiz.title': 'Legal Quiz', 'tab.quiz.blurb': 'Short quizzes to test what you know.', 'tab.quiz.contains': 'Short quizzes', 'tab.quiz.audience': 'Students',
  'tab.opportunities.title': 'Opportunities', 'tab.opportunities.blurb': 'Short-term internships for students aged {ages_dash}.', 'tab.opportunities.contains': 'Internships and attachments', 'tab.opportunities.audience': 'Ages {ages_dash}',
  'tab.about.title': 'About', 'tab.about.blurb': 'The team behind Clair De Loi.', 'tab.about.contains': 'Team and mission', 'tab.about.audience': 'Everyone'
};

export const STICKER_NAMES = ['advocate', 'books', 'briefcase', 'gavel', 'ink', 'pen', 'robe', 'scales', 'scroll', 'solicitor', 'stamp', 'tape', 'watch', 'wig'];
export const IMAGE_DEFAULTS = {
  hero: IMG + 'hero-bg.webp',
  desk: IMG + 'desk.webp',
  ...Object.fromEntries(STICKER_NAMES.map(n => [`sticker-${n}`, `${IMG}stickers/${n}.webp`]))
};

let overrides = {}, images = {}, loaded = null;

export function loadContent(force = false) {
  if (loaded && !force) return loaded;
  loaded = fetch('/api/site-content', { headers: { Accept: 'application/json' } })
    .then(r => r.ok ? r.json() : {})
    .then(d => { overrides = (d && d.content) || {}; images = (d && d.images) || {}; applyCssImages(); })
    .catch(() => { overrides = {}; images = {}; });
  return loaded;
}

export function ages() {
  const lo = parseInt(overrides['ages.min'] ?? DEFAULTS['ages.min'], 10), hi = parseInt(overrides['ages.max'] ?? DEFAULTS['ages.max'], 10);
  return (lo >= 10 && hi <= 30 && lo <= hi) ? { min: lo, max: hi } : { min: DEFAULTS['ages.min'], max: DEFAULTS['ages.max'] };
}
export const ageList = () => { const { min, max } = ages(); return Array.from({ length: max - min + 1 }, (_, i) => min + i); };

const fill = s => { const a = ages(); return String(s).replace(/\{ages\}/g, `${a.min} to ${a.max}`).replace(/\{ages_dash\}/g, `${a.min}–${a.max}`); };

/** The text for a key: the admin's version if set, otherwise the default. Plain text; escape before use in HTML. */
export function C(key) {
  const v = overrides[key];
  return fill(v !== undefined && v !== null && String(v).trim() !== '' ? v : (DEFAULTS[key] ?? ''));
}
export const isOverridden = key => overrides[key] !== undefined && String(overrides[key]).trim() !== '';
export const rawOverrides = () => ({ ...overrides });
export const imageVersions = () => ({ ...images });

/** Picture address for a key: the uploaded one if any, otherwise the original file. */
export function imgUrl(key) {
  return images[key] ? `/api/site-images/${encodeURIComponent(key)}?v=${images[key]}` : IMAGE_DEFAULTS[key];
}
export const stickerUrl = name => imgUrl(`sticker-${name}`);

export function guidelines() {
  return GUIDELINE_DEFAULTS.map((_, i) => [C(`opp.g${i + 1}_title`), C(`opp.g${i + 1}_text`)]);
}

// CSS uses the desk picture for the Index discs
function applyCssImages() {
  document.documentElement.style.setProperty('--cd-desk-img', `url("${imgUrl('desk')}")`);
}
applyCssImages();
