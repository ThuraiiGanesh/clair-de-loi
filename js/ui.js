/* ===================================================================
   CLAIR DE LOI — UI Components
   Header, Footer, Article Card, Language Switcher, Global Bookmark Handler
   =================================================================== */
import { LOGO_URL, SOCIAL_LINKS, formatDate, formatCategory, t, getLang, setLang, isBookmarked, toggleBookmark, showToast, escapeHtml } from './utils.js';

const LOGO_EXTERNAL = 'https://media.base44.com/images/public/user_69f5970e46da90d039d8c527/808d1a7a2_ClairDeLoiLogo.jpeg';

// ─── HEADER ──────────────────────────────────────────────────────
export function renderHeader(currentPath, store) {
  // Order and labels follow the Homepage Redesign: Articles, Glossary, Legal Quiz, Opportunities, About
  const navItems = [
    { path: '/articles', labels: { en: 'Articles', zh: '文章', ms: 'Artikel', ta: 'கட்டுரைகள்' } },
    { path: '/glossary', labels: { en: 'Glossary', zh: '词汇表', ms: 'Glosari', ta: 'சொற்களஞ்சியம்' } },
    { path: '/quiz', labels: { en: 'Legal Quiz', zh: '法律问答', ms: 'Kuiz Undang2', ta: 'சட்ட வினாடிவினா' } },
    { path: '/opportunities', labels: { en: 'Opportunities', zh: '实习机会', ms: 'Peluang', ta: 'வாய்ப்புகள்' } },
    { path: '/mission', labels: { en: 'About', zh: '关于我们', ms: 'Tentang', ta: 'எங்களைப் பற்றி' } }
  ];
  const label = item => item.labels[getLang()] || item.labels.en;
  const isActive = (path) => currentPath.startsWith(path) || (path === '/opportunities' && currentPath.startsWith('/internships'));
  const currentLang = getLang().toUpperCase();
  const LOGO = '/static/images/cdl/';

  let authLinks = '';
  let mobileAuthLinks = '';
  if (store && store.isAuthenticated()) {
    const isStaff = store.isAdminOrEditorOrWriter();
    const user = store.currentUser || {};
    const displayName = user.display_name || user.username || 'Profile';
    authLinks = `
      <a href="#/profile" class="cd-bracket cd-nav-btn ${isActive('/profile') ? 'is-on' : ''}"><span class="cd-sq"></span>${escapeHtml(displayName)}</a>
      ${isStaff ? `<a href="#/admin" class="cd-bracket cd-nav-btn"><span class="cd-sq"></span>Portal</a>` : ''}
      <button id="nav-btn-logout" class="cd-nav-text" title="Sign out">Sign out</button>`;
    mobileAuthLinks = `
      <a href="#/profile" class="mobile-nav-link ${isActive('/profile') ? 'active' : ''}">My profile (${escapeHtml(displayName)})</a>
      ${isStaff ? `<a href="#/admin" class="mobile-nav-link">Admin portal</a>` : ''}
      <button id="mobile-nav-btn-logout" class="mobile-nav-link cd-mobile-logout">Sign out</button>`;
  } else {
    authLinks = `<a href="#/login" class="cd-bracket cd-nav-btn ${isActive('/login') ? 'is-on' : ''}"><span class="cd-sq"></span>Log in</a>`;
    mobileAuthLinks = `<a href="#/login" class="mobile-nav-link ${isActive('/login') ? 'active' : ''}">Log in</a>`;
  }

  return `
    <header class="site-header cd-nav" id="site-header">
      <nav class="cd-nav-inner" aria-label="Main">
        <a class="cd-brand" href="#/" aria-label="Clair De Loi home">
          <img src="${LOGO}logo-mark.webp" alt="" class="cd-brand-mark">
          <img src="${LOGO}logo-word.webp" alt="Clair De Loi" class="cd-brand-word">
        </a>
        <div class="cd-nav-links">
          ${navItems.map(item => `<a href="#${item.path}" class="cd-nav-link ${isActive(item.path) ? 'is-on' : ''}" ${isActive(item.path) ? 'aria-current="page"' : ''}>${label(item)}</a>`).join('')}
        </div>
        <div class="cd-nav-right">
          ${authLinks}
          <div class="lang-switcher cd-lang">
            <button class="cd-nav-text" id="lang-btn" aria-haspopup="true" aria-expanded="false" aria-label="Select language">${currentLang} ▾</button>
            <div class="lang-dropdown" id="lang-dropdown">
              <button class="lang-opt ${getLang() === 'en' ? 'active' : ''}" data-lang="en">EN (English)</button>
              <button class="lang-opt ${getLang() === 'zh' ? 'active' : ''}" data-lang="zh">中文 (Chinese)</button>
              <button class="lang-opt ${getLang() === 'ms' ? 'active' : ''}" data-lang="ms">Melayu (Malay)</button>
              <button class="lang-opt ${getLang() === 'ta' ? 'active' : ''}" data-lang="ta">தமிழ் (Tamil)</button>
            </div>
          </div>
        </div>
        <button class="hamburger cd-hamburger" id="hamburger" aria-label="Toggle menu" aria-expanded="false"><span></span><span></span><span></span></button>
      </nav>
      <div class="mobile-nav-overlay cd-mobile-nav" id="mobile-nav">
        <a href="#/" class="mobile-nav-link ${currentPath === '/' ? 'active' : ''}">Home</a>
        ${navItems.map(item => `<a href="#${item.path}" class="mobile-nav-link ${isActive(item.path) ? 'active' : ''}">${label(item)}</a>`).join('')}
        <a href="#/contact" class="mobile-nav-link ${isActive('/contact') ? 'active' : ''}">${t('contact')}</a>
        ${mobileAuthLinks}
        <a href="#/links" class="mobile-nav-link">${t('link_hub')}</a>
        <div class="mobile-lang-pills">
          <button class="lang-pill-btn ${getLang() === 'en' ? 'active' : ''}" data-lang="en">EN</button>
          <button class="lang-pill-btn ${getLang() === 'zh' ? 'active' : ''}" data-lang="zh">中文</button>
          <button class="lang-pill-btn ${getLang() === 'ms' ? 'active' : ''}" data-lang="ms">Melayu</button>
          <button class="lang-pill-btn ${getLang() === 'ta' ? 'active' : ''}" data-lang="ta">தமிழ்</button>
        </div>
      </div>
    </header>
  `;
}

export function bindHeaderEvents(store, router) {
  const header = document.getElementById('site-header');
  document.body.classList.remove('cd-menu-open');
  const hamburger = document.getElementById('hamburger');
  const mobileNav = document.getElementById('mobile-nav');

  if (!header) return;

  // Sign out buttons
  const navLogoutBtn = document.getElementById('nav-btn-logout');
  const mobileNavLogoutBtn = document.getElementById('mobile-nav-btn-logout');
  const handleLogout = async () => {
    if (store) {
      await store.logout();
      const { showToast } = window.__cdl_utils || {};
      if (showToast) showToast('Logged out successfully.');
      if (router) router.navigate('/');
      else window.location.hash = '#/';
    }
  };

  if (navLogoutBtn) navLogoutBtn.addEventListener('click', handleLogout);
  if (mobileNavLogoutBtn) mobileNavLogoutBtn.addEventListener('click', handleLogout);

  // Scroll state
  const handleScroll = () => {
    if (window.scrollY > 40) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  };
  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();

  // Mobile toggle
  if (hamburger && mobileNav) {
    hamburger.addEventListener('click', () => {
      const isOpen = hamburger.classList.toggle('active');
      mobileNav.classList.toggle('active');
      document.body.classList.toggle('cd-menu-open', isOpen);
      hamburger.setAttribute('aria-expanded', isOpen);
      document.body.style.overflow = isOpen ? 'hidden' : '';
    });

    // Close on link click
    mobileNav.querySelectorAll('.mobile-nav-link').forEach(link => {
      link.addEventListener('click', () => {
        hamburger.classList.remove('active');
        mobileNav.classList.remove('active');
        document.body.classList.remove('cd-menu-open');
        hamburger.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });
  }


  // Desktop Language Dropdown toggle
  const langBtn = header.querySelector('#lang-btn');
  const langDropdown = header.querySelector('#lang-dropdown');
  if (langBtn && langDropdown) {
    langBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const expanded = langBtn.getAttribute('aria-expanded') === 'true';
      langBtn.setAttribute('aria-expanded', !expanded);
      langDropdown.classList.toggle('active');
    });

    document.addEventListener('click', () => {
      langBtn.setAttribute('aria-expanded', 'false');
      langDropdown.classList.remove('active');
    });
  }

  // Language buttons click handlers
  header.querySelectorAll('[data-lang]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const lang = btn.dataset.lang;
      setLang(lang);
    });
  });
}


// ─── FOOTER ──────────────────────────────────────────────────────
// ─── FOOTER ──────────────────────────────────────────────────────
export function renderFooter() {
  const year = new Date().getFullYear();
  return `
    <footer class="site-footer cd-footer">
      <div class="cd-footer-top">
        <span class="cd-footer-brand"><img src="/static/images/cdl/logo-mark-light.webp" alt=""><img src="/static/images/cdl/logo-word-light.webp" alt="Clair De Loi" class="cd-footer-word"></span>
        <a class="cd-footer-mail" href="mailto:clairdeloisingapore@gmail.com">clairdeloisingapore@gmail.com</a>
      </div>
      <div class="cd-footer-grid">
        <p class="cd-footer-tag">${t('tagline')}</p>
        <nav class="cd-footer-links" aria-label="Footer">
          <a href="#/articles">Articles</a><a href="#/glossary">Glossary</a><a href="#/quiz">Legal Quiz</a><a href="#/opportunities">Opportunities</a>
          <a href="#/opportunities/submit">Post an opportunity</a><a href="#/mission">About</a><a href="#/contact">${t('contact')}</a><a href="#/links">${t('links')}</a>
        </nav>
        <nav class="cd-footer-links" aria-label="Social">
          <a href="${SOCIAL_LINKS.instagram_sg}" target="_blank" rel="noopener noreferrer">Instagram (Singapore)</a>
          <a href="${SOCIAL_LINKS.instagram_main}" target="_blank" rel="noopener noreferrer">Instagram (Main)</a>
        </nav>
        <form id="footer-newsletter-form" class="cd-footer-news">
          <label for="newsletter-email">New article alerts</label>
          <div><input type="email" id="newsletter-email" required placeholder="your@email.com"><button type="submit">Subscribe</button></div>
        </form>
      </div>
      <div class="cd-footer-bottom">&copy; ${year} Clair De Loi. All rights reserved.</div>
    </footer>
  `;
}

export function bindFooterEvents(store) {
  const form = document.getElementById('footer-newsletter-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const emailInput = document.getElementById('newsletter-email');
      const email = emailInput.value.trim();
      if (!email) return;

      const submitBtn = form.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      const originalText = submitBtn.textContent;
      submitBtn.textContent = 'Subscribing...';

      try {
        const res = await store.subscribeNewsletter(email);
        const { showToast } = window.__cdl_utils || {};
        if (res.success) {
          if (showToast) showToast('Subscribed successfully! Thank you.', 'success');
          emailInput.value = '';
        } else {
          if (showToast) showToast(res.error || 'Subscription failed.', 'error');
        }
      } catch (err) {
        const { showToast } = window.__cdl_utils || {};
        if (showToast) showToast('An error occurred. Please try again.', 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    });
  }
}


// ─── ARTICLE CARD ────────────────────────────────────────────────
export function renderArticleCard(article, options = {}) {
  const { featured = false } = options;
  const imageHtml = article.cover_image_url
    ? `<img src="${article.cover_image_url}" alt="${article.title}" loading="lazy">`
    : `<div class="article-card-placeholder">CDL</div>`;

  const bookmarked = isBookmarked(article.id);
  const bookmarkBtnHtml = `
    <button class="card-bookmark-btn ${bookmarked ? 'active' : ''}" data-bookmark-id="${article.id}" aria-label="${t('bookmark_tooltip')}" title="${t('bookmark_tooltip')}">
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="${bookmarked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
    </button>
  `;

  return `
    <div class="article-card-wrapper">
      <a href="#/article/${article.id}" class="article-card ${featured ? 'featured' : ''} apple-reveal">
        <div class="article-card-image">
          ${imageHtml}
          <span class="article-card-category">${formatCategory(article.category)}</span>
          ${bookmarkBtnHtml}
        </div>
        <div class="article-card-body">
          <div class="article-card-meta">
            <span>${formatDate(article.published_date)}</span>
            <div class="article-card-meta-divider"></div>
            <span>${article.author || 'Clair De Loi'}</span>
          </div>
          <h3 class="article-card-title">${article.title}</h3>
          <p class="article-card-excerpt">${article.excerpt || ''}</p>
          <span class="article-card-read-more">${t('explore_articles').split(' ')[0]} More</span>
        </div>
      </a>
    </div>
  `;
}

// ─── GLOBAL BOOKMARK CLICK HANDLER ──────────────────────────────
document.addEventListener('click', (e) => {
  const btn = e.target.closest('.card-bookmark-btn');
  if (btn) {
    e.preventDefault();
    e.stopPropagation();
    const id = btn.dataset.bookmarkId;
    const added = toggleBookmark(id);
    
    // Toggle active classes on all matching bookmark buttons in DOM
    document.querySelectorAll(`.card-bookmark-btn[data-bookmark-id="${id}"]`).forEach(el => {
      el.classList.toggle('active', added);
      const svg = el.querySelector('svg');
      if (svg) {
        svg.setAttribute('fill', added ? 'currentColor' : 'none');
      }
    });

    showToast(added ? t('saved_badge') + '!' : t('unbookmark') || 'Removed');

    // Automatically trigger reload if we're looking at Bookmarked category
    const activeCategoryPill = document.querySelector('.category-pill.active');
    if (activeCategoryPill && activeCategoryPill.dataset.category === 'saved') {
      activeCategoryPill.click();
    }
  }
});
