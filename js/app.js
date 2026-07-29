/* ===================================================================
   CLAIR DE LOI — Main Application Entry Point
   SPA Router initialization, page rendering, layout management
   =================================================================== */
import { Router, ArticleStore, initAnimations, showToast } from './utils.js';
import { renderHeader, renderFooter, bindHeaderEvents, bindFooterEvents } from './ui.js';
import { HomePage, MissionPage, ArticlesPage, ArticleViewPage, ContactPage, LinksPage, NotFoundPage, QuizPage, AuthorProfilePage } from './pages.js';
import { AdminDashboardPage, AdminArticlesPage, AdminQuizPage, AdminCommentsPage, AdminGlossaryPage, AdminSubscribersPage, renderAdminLayout } from './admin.js';
import { AuthPage, UserProfilePage } from './auth.js';
import { initChatbot } from './chatbot.js';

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
router.add('/contact', () => ContactPage(), { layout: 'public' });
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
  if (!store.isAuthenticated()) {
    await store.checkAuth();
  }

  // Check admin auth for admin routes
  if (route.meta.layout === 'admin') {
    if (!store.isAuthenticated()) {
      router.navigate('/login');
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
  setTimeout(() => initAnimations(), 100);

  // Update document title
  updateTitle(path);
}

function updateTitle(path) {
  const titles = {
    '/': 'Clair De Loi — Illuminating the Law',
    '/mission': 'Our Mission — Clair De Loi',
    '/articles': 'The Archive — Clair De Loi',
    '/quiz': 'Legal Quiz — Clair De Loi',
    '/contact': 'Contact Us — Clair De Loi',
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
    await store.checkAuth();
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
