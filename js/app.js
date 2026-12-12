/* ===================================================================
   CLAIR DE LOI — Main Application Entry Point
   SPA Router initialization, page rendering, layout management
   =================================================================== */
import { Router, ArticleStore, initAnimations, showToast } from './utils.js';
import { initReveal } from './reveal.js';
import { loadContent } from './content.js';
import { AdminSiteContentPage } from './admin-content.js';
import { renderHeader, renderFooter, bindHeaderEvents, bindFooterEvents } from './ui.js';
import { MissionPage, ArticlesPage, ArticleViewPage, ContactPage, LinksPage, NotFoundPage, QuizPage, AuthorProfilePage } from './pages.js';
import { AdminDashboardPage, AdminArticlesPage, AdminQuizPage, AdminCommentsPage, AdminGlossaryPage, AdminSubscribersPage, renderAdminLayout } from './admin.js';
import { AuthPage, UserProfilePage } from './auth.js';
import { initChatbot } from './chatbot.js';
import { HomePage, GlossaryPage } from './home.js';
import { OpportunitiesPage, AdminOpportunitiesPage, updateOpportunityBadge } from './opportunities.js';

// ─── INITIALIZATION ──────────────────────────────────────────────
const store = new ArticleStore();
const router = new Router();

// Expose utils globally for cross-module access
window.__cdl_utils = { showToast };

// ─── ROUTE DEFINITIONS ──────────────────────────────────────────
// Public routes
router.add('/', () => HomePage(store), { layout: 'public' });
router.add('/mission', () => MissionPage(), { layout: 'public' });
router.add('/articles', () => ArticlesPage(store), { layout: 'public' });
router.add('/article/:id', (params) => ArticleViewPage(store, params), { layout: 'public' });
router.add('/author/:name', (params) => AuthorProfilePage(store, params), { layout: 'public' });
router.add('/quiz', () => QuizPage(store), { layout: 'public' });
router.add('/glossary', () => GlossaryPage(store), { layout: 'public' });
router.add('/contact', () => ContactPage(), { layout: 'public' });
router.add('/opportunities', () => OpportunitiesPage(store, {}), { layout: 'public' });
router.add('/opportunities/:view', (params) => OpportunitiesPage(store, params), { layout: 'public' });
router.add('/opportunities/view/:id', (params) => OpportunitiesPage(store, { view: 'view', id: params.id }), { layout: 'public' });
router.add('/internships', () => OpportunitiesPage(store, {}), { layout: 'public' });
router.add('/links', () => LinksPage(store), { layout: 'none' });

// Auth and User routes
router.add('/login', () => AuthPage(store, router), { layout: 'public' });
router.add('/profile', () => UserProfilePage(store, router), { layout: 'public' });

// Admin routes
router.add('/admin', () => AdminDashboardPage(store), { layout: 'admin' });
router.add('/admin/articles', () => AdminArticlesPage(store, router), { layout: 'admin' });
router.add('/admin/quiz', () => AdminQuizPage(store, router), { layout: 'admin' });
router.add('/admin/comments', () => AdminCommentsPage(store, router), { layout: 'admin' });
router.add('/admin/glossary', () => AdminGlossaryPage(store, router), { layout: 'admin' });
router.add('/admin/subscribers', () => AdminSubscribersPage(store, router), { layout: 'admin' });
router.add('/admin/opportunities', () => AdminOpportunitiesPage(store, router), { layout: 'admin' });
router.add('/admin/content', () => AdminSiteContentPage(), { layout: 'admin' });

// 404
router.setNotFound(() => NotFoundPage());


// ─── RENDER ENGINE ───────────────────────────────────────────────
// ─── RENDER ENGINE ───────────────────────────────────────────────
async function renderPage(route, params) {
  const app = document.getElementById('app');
  const path = router.getCurrentPath();

  // Double check session auth asynchronously, but skip if already authenticated
  // (in-memory OR sessionStorage) to avoid a race condition where checkAuth()
  // overwrites freshly-set login state right after a successful login.
  // Admin and profile pages always ask the server who is signed in (the browser's copy can be edited)
  if (route.meta.layout === 'admin' || route.path === '/profile' || !store.isAuthenticated()) {
    await store.checkAuth();
  }

  // Check admin auth for admin routes
  if (route.meta.layout === 'admin') {
    if (!store.isAuthenticated()) {
      router.navigate('/login');
      return;
    }
    if (store.mustChangePassword) {
      const { showToast } = window.__cdl_utils || {};
      if (showToast) showToast('Please change the default password before using the admin pages.', 'error');
      router.navigate('/profile');
      return;
    }
    if (!store.isAdminOrEditorOrWriter()) {
      const { showToast } = window.__cdl_utils || {};
      if (showToast) showToast('Access denied: Unauthorized role.', 'error');
      router.navigate('/profile');
      return;
    }
  }

  // Check auth for profile route
  if (route.path === '/profile' && !store.isAuthenticated()) {
    router.navigate('/login');
    return;
  }

  // Redirect authenticated user away from login page
  if (route.path === '/login' && store.isAuthenticated()) {
    if (store.isAdminOrEditorOrWriter()) {
      router.navigate('/admin');
    } else {
      router.navigate('/profile');
    }
    return;
  }

  // Get page content
  const page = route.handler(params);
  const layout = page.layout || route.meta.layout || 'public';

  // Scroll to top
  window.scrollTo(0, 0);

  // Remove old reading progress bar
  const oldProgress = document.querySelector('.reading-progress');
  if (oldProgress) oldProgress.remove();

  // Render based on layout
  switch (layout) {
    case 'public':
      app.innerHTML = `
        <div class="page-wrapper">
          ${renderHeader(path, store)}
          <main class="page-content" role="main">
            ${page.html}
          </main>
          ${renderFooter()}
        </div>
      `;
      bindHeaderEvents(store, router);
      bindFooterEvents(store);
      break;

    case 'admin':
      app.innerHTML = renderAdminLayout(page.html, path);
      updateOpportunityBadge();
      break;

    case 'none':
      app.innerHTML = page.html;
      break;

    default:
      app.innerHTML = page.html;
  }

  // Initialize page-specific JS
  if (page.init) {
    setTimeout(() => page.init(), 50);
  }

  // Re-initialize animations
  setTimeout(() => { initAnimations(); initReveal(); }, 100);

  // Update document title
  updateTitle(path);
}

function updateTitle(path) {
  const titles = {
    '/': 'Clair De Loi — Illuminating the Law',
    '/mission': 'Our Mission — Clair De Loi',
    '/articles': 'The Archive — Clair De Loi',
    '/quiz': 'Legal Quiz — Clair De Loi',
    '/glossary': 'Glossary — Clair De Loi',
    '/contact': 'Contact Us — Clair De Loi',
    '/opportunities': 'Opportunities for Students — Clair De Loi',
    '/opportunities/match': 'Match — Opportunities — Clair De Loi',
    '/opportunities/saved': 'Saved Opportunities — Clair De Loi',
    '/opportunities/submit': 'Submit an Opportunity — Clair De Loi',
    '/admin/opportunities': 'Opportunities — Clair De Loi Admin',
    '/admin/content': 'Site content — Clair De Loi Admin',
    '/links': 'Links — Clair De Loi',
    '/admin': 'Dashboard — Clair De Loi Admin',
    '/admin/articles': 'Articles — Clair De Loi Admin',
    '/admin/quiz': 'Quiz Manager — Clair De Loi Admin',
    '/admin/comments': 'Comments Moderation — Clair De Loi Admin',
    '/admin/glossary': 'Glossary Manager — Clair De Loi Admin',
    '/admin/subscribers': 'Subscribers — Clair De Loi Admin',
    '/admin/login': 'Admin Login — Clair De Loi'
  };

  if (path.startsWith('/article/')) {
    const id = path.split('/')[2];
    const article = store.getById(id);
    document.title = article ? `${article.title} — Clair De Loi` : 'Article — Clair De Loi';
  } else if (path.startsWith('/author/')) {
    const name = decodeURIComponent(path.split('/')[2]);
    document.title = `${name} — Author Profile — Clair De Loi`;
  } else {
    document.title = titles[path] || 'Clair De Loi';
  }
}


// ─── START APPLICATION ───────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  // Load data and auth state from Flask backend
  try {
    await Promise.all([store.checkAuth(), loadContent()]);
    await store.load();
  } catch (e) {
    console.error("Initialization error:", e);
  }

  // Start router — articles are loaded on-demand inside renderPage, no need
  // to reload on every hash change (avoids race conditions during login redirect).
  router.start(async (route, params) => {
    renderPage(route, params);
  });

  // Initialize chatbot (global widget)
  initChatbot();

  console.log(
    '%c⚖ Clair De Loi %c Illuminating the law, one story at a time.',
    'background: #BC1E22; color: white; padding: 4px 8px; font-weight: bold; font-family: Georgia, serif;',
    'color: #666; font-style: italic;'
  );
});
