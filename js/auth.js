/* ===================================================================
   CLAIR DE LOI — Authentication & User Pages
   Unified Login/Register page and User Profile page
   =================================================================== */
import { t } from './utils.js';
import { renderArticleCard } from './ui.js';

// ─── AUTHENTICATION PAGE (LOGIN & REGISTER) ──────────────────────
export function AuthPage(store, router) {
  let activeTab = 'login'; // 'login' or 'register'

  const html = `
    <section class="section container" style="padding-top: calc(var(--nav-height) + 2rem); min-height: 80vh; display: flex; align-items: center; justify-content: center;">
      <div class="admin-login-page" style="width: 100%; max-width: 440px; margin: 0 auto;">
        <div class="admin-login-card" style="box-shadow: var(--shadow-md); border: 1px solid var(--warm-2); border-radius: 12px; background: var(--white); padding: 2.5rem 2rem;">
          
          <div class="auth-tabs" style="display: flex; border-bottom: 2px solid var(--warm-2); margin-bottom: 2rem;">
            <button class="auth-tab-btn active" id="tab-login" style="flex: 1; padding: 0.75rem; border: none; background: none; font-size: 1rem; font-weight: 700; color: var(--crimson); border-bottom: 2px solid var(--crimson); cursor: pointer; transition: all 0.3s;">
              Sign In
            </button>
            <button class="auth-tab-btn" id="tab-register" style="flex: 1; padding: 0.75rem; border: none; background: none; font-size: 1rem; font-weight: 500; color: var(--ink-50); border-bottom: 2px solid transparent; cursor: pointer; transition: all 0.3s;">
              Sign Up
            </button>
          </div>

          <div id="auth-error" class="login-error" style="display: none; margin-bottom: 1.5rem; padding: 0.75rem; background: rgba(196, 64, 64, 0.08); border-left: 3px solid var(--error); border-radius: 4px; color: var(--error); font-size: 0.85rem;"></div>
          <div id="auth-success" class="login-success" style="display: none; margin-bottom: 1.5rem; padding: 0.75rem; background: rgba(45, 138, 78, 0.08); border-left: 3px solid var(--success); border-radius: 4px; color: var(--success); font-size: 0.85rem;"></div>

          <!-- LOGIN FORM -->
          <form id="login-form">
            <div class="form-group" style="margin-bottom: 1.25rem;">
              <label class="form-label" for="login-username" style="display: block; margin-bottom: 0.4rem; font-weight: 600; font-size: 0.85rem; color: var(--ink);">Username or Email</label>
              <input type="text" id="login-username" class="form-input" required placeholder="Enter username or email" style="width: 100%; height: 42px; border-radius: 6px; border: 1px solid var(--warm-3); padding: 0 0.75rem;">
            </div>
            <div class="form-group" style="margin-bottom: 1.75rem;">
              <label class="form-label" for="login-password" style="display: block; margin-bottom: 0.4rem; font-weight: 600; font-size: 0.85rem; color: var(--ink);">Password</label>
              <input type="password" id="login-password" class="form-input" required placeholder="Enter password" autocomplete="current-password" style="width: 100%; height: 42px; border-radius: 6px; border: 1px solid var(--warm-3); padding: 0 0.75rem;">
            </div>
            <button type="submit" class="btn btn-primary" style="width: 100%; height: 44px; display: flex; align-items: center; justify-content: center; border-radius: 6px;">Sign In</button>
          </form>

          <!-- REGISTER FORM (Hidden by default) -->
          <form id="register-form" style="display: none;">
            <div class="form-group" style="margin-bottom: 1.25rem;">
              <label class="form-label" for="reg-username" style="display: block; margin-bottom: 0.4rem; font-weight: 600; font-size: 0.85rem; color: var(--ink);">Username *</label>
              <input type="text" id="reg-username" class="form-input" required placeholder="e.g. janesmith" style="width: 100%; height: 42px; border-radius: 6px; border: 1px solid var(--warm-3); padding: 0 0.75rem;">
            </div>
            <div class="form-group" style="margin-bottom: 1.25rem;">
              <label class="form-label" for="reg-email" style="display: block; margin-bottom: 0.4rem; font-weight: 600; font-size: 0.85rem; color: var(--ink);">Email *</label>
              <input type="email" id="reg-email" class="form-input" required placeholder="your@email.com" style="width: 100%; height: 42px; border-radius: 6px; border: 1px solid var(--warm-3); padding: 0 0.75rem;">
            </div>
            <div class="form-group" style="margin-bottom: 1.25rem;">
              <label class="form-label" for="reg-name" style="display: block; margin-bottom: 0.4rem; font-weight: 600; font-size: 0.85rem; color: var(--ink);">Display Name *</label>
              <input type="text" id="reg-name" class="form-input" required placeholder="e.g. Jane Smith" style="width: 100%; height: 42px; border-radius: 6px; border: 1px solid var(--warm-3); padding: 0 0.75rem;">
            </div>
            <div class="form-group" style="margin-bottom: 1.75rem;">
              <label class="form-label" for="reg-password" style="display: block; margin-bottom: 0.4rem; font-weight: 600; font-size: 0.85rem; color: var(--ink);">Password * (Min 6 chars)</label>
              <input type="password" id="reg-password" class="form-input" required placeholder="Create password" autocomplete="new-password" style="width: 100%; height: 42px; border-radius: 6px; border: 1px solid var(--warm-3); padding: 0 0.75rem;">
            </div>
            <button type="submit" class="btn btn-primary" style="width: 100%; height: 44px; display: flex; align-items: center; justify-content: center; border-radius: 6px;">Sign Up</button>
          </form>

        </div>
      </div>
    </section>
  `;

  function init() {
    const tabLogin = document.getElementById('tab-login');
    const tabRegister = document.getElementById('tab-register');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const errorDiv = document.getElementById('auth-error');
    const successDiv = document.getElementById('auth-success');

    if (!tabLogin || !tabRegister) return;

    const showTab = (tab) => {
      activeTab = tab;
      errorDiv.style.display = 'none';
      successDiv.style.display = 'none';
      if (tab === 'login') {
        tabLogin.classList.add('active');
        tabLogin.style.color = 'var(--crimson)';
        tabLogin.style.borderBottomColor = 'var(--crimson)';
        tabRegister.classList.remove('active');
        tabRegister.style.color = 'var(--ink-50)';
        tabRegister.style.borderBottomColor = 'transparent';
        loginForm.style.display = 'block';
        registerForm.style.display = 'none';
      } else {
        tabRegister.classList.add('active');
        tabRegister.style.color = 'var(--crimson)';
        tabRegister.style.borderBottomColor = 'var(--crimson)';
        tabLogin.classList.remove('active');
        tabLogin.style.color = 'var(--ink-50)';
        tabLogin.style.borderBottomColor = 'transparent';
        loginForm.style.display = 'none';
        registerForm.style.display = 'block';
      }
    };

    tabLogin.addEventListener('click', () => showTab('login'));
    tabRegister.addEventListener('click', () => showTab('register'));

    // Handle Login Submit
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorDiv.style.display = 'none';
      successDiv.style.display = 'none';
      const username = document.getElementById('login-username').value;
      const password = document.getElementById('login-password').value;

      const success = await store.login(username, password);
      if (success) {
        const { showToast } = window.__cdl_utils || {};
        if (showToast) showToast('Welcome back, ' + store.currentUser.display_name + '!');
        
        // Redirect based on role (the default password must be changed first)
        if (store.mustChangePassword) {
          router.navigate('/profile');
        } else if (store.isAdminOrEditorOrWriter()) {
          router.navigate('/admin');
        } else {
          router.navigate('/profile');
        }
      } else {
        errorDiv.textContent = 'Invalid credentials. Please try again.';
        errorDiv.style.display = 'block';
      }
    });

    // Handle Register Submit
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorDiv.style.display = 'none';
      successDiv.style.display = 'none';
      
      const username = document.getElementById('reg-username').value.trim();
      const email = document.getElementById('reg-email').value.trim();
      const displayName = document.getElementById('reg-name').value.trim();
      const password = document.getElementById('reg-password').value;

      const res = await store.register(username, email, displayName, password);
      if (res.success) {
        successDiv.textContent = 'Registration successful! You can now log in.';
        successDiv.style.display = 'block';
        registerForm.reset();
        setTimeout(() => {
          showTab('login');
          document.getElementById('login-username').value = username;
        }, 1200);
      } else {
        errorDiv.textContent = res.error || 'Failed to register account.';
        errorDiv.style.display = 'block';
      }
    });
  }

  return { html, init };
}

// ─── USER PROFILE PAGE ────────────────────────────────────────────
export function UserProfilePage(store, router) {
  const user = store.currentUser || {};
  const bookmarks = store.getBookmarked();

  const getRoleLabel = (role) => {
    const roles = {
      admin: 'Administrator',
      editor: 'Editor',
      writer: 'Writer',
      user: 'Member'
    };
    return roles[role] || role || 'Member';
  };

  const bookmarkListHtml = bookmarks.length === 0 
    ? `
      <div style="grid-column: 1 / -1; padding: 3rem 2rem; text-align: center; border: 1px dashed var(--warm-3); border-radius: 8px; color: var(--ink-50);">
        <p style="margin-bottom: 1rem;">You don't have any bookmarked articles yet.</p>
        <a href="#/articles" class="btn btn-outline btn-sm">Browse Articles</a>
      </div>
    `
    : `
      <div class="grid-3 grid-stagger" style="margin-top: 1rem;">
        ${bookmarks.map(a => renderArticleCard(a)).join('')}
      </div>
    `;

  const adminPortalLink = store.isAdminOrEditorOrWriter()
    ? `<a href="#/admin" class="btn btn-outline" style="font-size:0.85rem; border-radius:6px; padding:0.5rem 1rem;">Admin Portal</a>`
    : '';

  const avatarDisplay = user.avatar_url 
    ? `<img id="profile-avatar-img" src="${user.avatar_url}" alt="${user.display_name || user.username}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;">`
    : `<div id="profile-avatar-placeholder" style="width: 100%; height: 100%; border-radius: 50%; background: var(--crimson-10); border: 2px solid var(--crimson); display: flex; align-items: center; justify-content: center; font-size: 2.2rem; font-weight: 700; color: var(--crimson);">${(user.display_name || user.username || 'U').charAt(0).toUpperCase()}</div>`;

  const html = `
    <section class="section container" style="padding-top: calc(var(--nav-height) + 2rem); min-height: 80vh; padding-bottom: 4rem;">
      <!-- Page Header -->
      <div class="apple-reveal" style="display:flex; justify-space-between; align-items:center; border-bottom:1px solid var(--warm-2); padding-bottom:1.5rem; margin-bottom:2.5rem; flex-wrap:wrap; gap:1rem;">
        <div>
          <h1 style="font-size: 2rem;">My Profile</h1>
          <p style="color:var(--ink-50); font-size:0.9rem; margin-top:0.25rem;">Manage your personal account, avatar, details, and bookmarks</p>
        </div>
        <div style="display:flex; gap:0.5rem; align-items:center;">
          ${adminPortalLink}
          <button id="btn-profile-logout" class="btn btn-primary" style="font-size:0.85rem; border-radius:6px; padding:0.5rem 1.25rem; background: var(--error); border-color: var(--error); cursor:pointer;">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right:0.4rem; vertical-align:-2px;"><path d="9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
            Sign Out
          </button>
        </div>
      </div>

      <div class="grid-layout" style="display: grid; grid-template-columns: 320px 1fr; gap: 2.5rem; align-items: start;">
        
        <!-- USER DETAILS CARD -->
        <div class="apple-reveal" style="background: var(--white); border: 1px solid var(--warm-2); border-radius: 12px; padding: 2rem; box-shadow: var(--shadow-sm);">
          <div style="display: flex; flex-direction: column; align-items: center; text-align: center; margin-bottom: 1.5rem;">
            
            <!-- Avatar with Hover Upload Icon -->
            <div style="position: relative; width: 100px; height: 100px; margin-bottom: 1rem;">
              <div id="avatar-container" style="width: 100px; height: 100px; border-radius: 50%; overflow: hidden; border: 3px solid var(--crimson-30); box-shadow: var(--shadow-sm);">
                ${avatarDisplay}
              </div>
              <label for="avatar-file-input" style="position: absolute; bottom: 0; right: 0; background: var(--crimson); color: white; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; border: 2px solid white; box-shadow: var(--shadow-sm);" title="Upload Profile Picture">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
              </label>
              <input type="file" id="avatar-file-input" accept="image/*" style="display: none;">
            </div>

            <h2 id="card-display-name" style="font-size: 1.25rem; font-weight: 700; color: var(--ink);">${user.display_name || user.username}</h2>
            <span class="badge" style="background: var(--crimson); color: var(--white); font-size: 0.75rem; text-transform: uppercase; font-weight:600; padding: 0.25rem 0.6rem; border-radius: 4px; margin-top: 0.5rem; display: inline-block;">
              ${getRoleLabel(user.role)}
            </span>
          </div>

          <div style="border-top: 1px solid var(--warm-2); padding-top: 1.25rem; display: flex; flex-direction: column; gap: 0.85rem;">
            <div>
              <span style="font-size: 0.7rem; font-weight: 700; color: var(--ink-50); text-transform: uppercase; display: block; letter-spacing: 0.05em;">Username</span>
              <span style="font-size: 0.95rem; color: var(--ink); font-weight: 500;">@${user.username}</span>
            </div>
            <div>
              <span style="font-size: 0.7rem; font-weight: 700; color: var(--ink-50); text-transform: uppercase; display: block; letter-spacing: 0.05em;">Email</span>
              <span id="card-email" style="font-size: 0.95rem; color: var(--ink); font-weight: 500;">${user.email || '—'}</span>
            </div>
            <div>
              <span style="font-size: 0.7rem; font-weight: 700; color: var(--ink-50); text-transform: uppercase; display: block; letter-spacing: 0.05em;">Institution / School</span>
              <span id="card-institution" style="font-size: 0.95rem; color: var(--ink); font-weight: 500;">${user.institution || '—'}</span>
            </div>
            <div>
              <span style="font-size: 0.7rem; font-weight: 700; color: var(--ink-50); text-transform: uppercase; display: block; letter-spacing: 0.05em;">Location</span>
              <span id="card-location" style="font-size: 0.95rem; color: var(--ink); font-weight: 500;">${user.location || '—'}</span>
            </div>
          </div>
        </div>

        <!-- TABS AND CONTENT -->
        <div class="apple-reveal" style="transition-delay: 0.1s;">
          <div class="profile-tabs" style="display: flex; border-bottom: 2px solid var(--warm-2); margin-bottom: 1.5rem; gap: 1.25rem; flex-wrap: wrap;">
            <button class="profile-tab-btn active" id="prof-tab-edit" style="padding: 0.75rem 0; border: none; background: none; font-size: 1.05rem; font-family: var(--font-heading); font-weight: 700; color: var(--crimson); border-bottom: 2px solid var(--crimson); cursor: pointer; transition: all 0.3s;">
              Edit Details
            </button>
            <button class="profile-tab-btn" id="prof-tab-bookmarks" style="padding: 0.75rem 0; border: none; background: none; font-size: 1.05rem; font-family: var(--font-heading); font-weight: 500; color: var(--ink-50); border-bottom: 2px solid transparent; cursor: pointer; transition: all 0.3s;">
              Saved Articles
            </button>
            <button class="profile-tab-btn" id="prof-tab-quiz" style="padding: 0.75rem 0; border: none; background: none; font-size: 1.05rem; font-family: var(--font-heading); font-weight: 500; color: var(--ink-50); border-bottom: 2px solid transparent; cursor: pointer; transition: all 0.3s;">
              Quiz Performance
            </button>
            <button class="profile-tab-btn" id="prof-tab-security" style="padding: 0.75rem 0; border: none; background: none; font-size: 1.05rem; font-family: var(--font-heading); font-weight: 500; color: var(--ink-50); border-bottom: 2px solid transparent; cursor: pointer; transition: all 0.3s;">
              Security
            </button>
          </div>

          <!-- TAB 1: EDIT PROFILE FORM -->
          <div id="prof-content-edit" class="profile-tab-content">
            <div style="background: var(--white); border: 1px solid var(--warm-2); border-radius: 12px; padding: 2rem; box-shadow: var(--shadow-sm);">
              <h3 style="font-size: 1.2rem; margin-bottom: 1.25rem; font-family: var(--font-heading); color: var(--ink);">Personal Details</h3>

              <div id="edit-profile-msg" style="display: none; margin-bottom: 1.25rem; padding: 0.75rem 1rem; border-radius: 6px; font-size: 0.85rem;"></div>

              <form id="edit-profile-form">
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem; margin-bottom: 1.25rem;">
                  <div class="form-group">
                    <label class="form-label" for="edit-display-name" style="display: block; margin-bottom: 0.4rem; font-weight: 600; font-size: 0.85rem; color: var(--ink);">Display Name *</label>
                    <input type="text" id="edit-display-name" class="form-input" required value="${user.display_name || ''}" placeholder="e.g. Jane Doe" style="width: 100%; height: 42px; border-radius: 6px; border: 1px solid var(--warm-3); padding: 0 0.75rem;">
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="edit-email" style="display: block; margin-bottom: 0.4rem; font-weight: 600; font-size: 0.85rem; color: var(--ink);">Email Address *</label>
                    <input type="email" id="edit-email" class="form-input" required value="${user.email || ''}" placeholder="your@email.com" style="width: 100%; height: 42px; border-radius: 6px; border: 1px solid var(--warm-3); padding: 0 0.75rem;">
                  </div>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem; margin-bottom: 1.25rem;">
                  <div class="form-group">
                    <label class="form-label" for="edit-phone" style="display: block; margin-bottom: 0.4rem; font-weight: 600; font-size: 0.85rem; color: var(--ink);">Phone Number</label>
                    <input type="text" id="edit-phone" class="form-input" value="${user.phone || ''}" placeholder="+65 9123 4567" style="width: 100%; height: 42px; border-radius: 6px; border: 1px solid var(--warm-3); padding: 0 0.75rem;">
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="edit-institution" style="display: block; margin-bottom: 0.4rem; font-weight: 600; font-size: 0.85rem; color: var(--ink);">School / Institution / Firm</label>
                    <input type="text" id="edit-institution" class="form-input" value="${user.institution || ''}" placeholder="e.g. National University of Singapore" style="width: 100%; height: 42px; border-radius: 6px; border: 1px solid var(--warm-3); padding: 0 0.75rem;">
                  </div>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem; margin-bottom: 1.25rem;">
                  <div class="form-group">
                    <label class="form-label" for="edit-location" style="display: block; margin-bottom: 0.4rem; font-weight: 600; font-size: 0.85rem; color: var(--ink);">Location</label>
                    <input type="text" id="edit-location" class="form-input" value="${user.location || ''}" placeholder="e.g. Singapore" style="width: 100%; height: 42px; border-radius: 6px; border: 1px solid var(--warm-3); padding: 0 0.75rem;">
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="edit-avatar-url" style="display: block; margin-bottom: 0.4rem; font-weight: 600; font-size: 0.85rem; color: var(--ink);">Profile Picture URL</label>
                    <input type="text" id="edit-avatar-url" class="form-input" value="${user.avatar_url || ''}" placeholder="https://example.com/my-photo.jpg" style="width: 100%; height: 42px; border-radius: 6px; border: 1px solid var(--warm-3); padding: 0 0.75rem;">
                  </div>
                </div>

                <div class="form-group" style="margin-bottom: 1.75rem;">
                  <label class="form-label" for="edit-bio" style="display: block; margin-bottom: 0.4rem; font-weight: 600; font-size: 0.85rem; color: var(--ink);">Bio / Short Bio</label>
                  <textarea id="edit-bio" class="form-input" rows="3" placeholder="Tell us about yourself and your interest in law..." style="width: 100%; border-radius: 6px; border: 1px solid var(--warm-3); padding: 0.6rem 0.75rem; font-family: inherit; font-size: 0.9rem;">${user.bio || ''}</textarea>
                </div>

                <button type="submit" class="btn btn-primary" style="height: 44px; padding: 0 2rem; border-radius: 6px; cursor: pointer;">
                  Save Profile Changes
                </button>
              </form>
            </div>
          </div>

          <!-- TAB 2: SAVED ARTICLES -->
          <div id="prof-content-bookmarks" class="profile-tab-content" style="display: none;">
            ${bookmarkListHtml}
          </div>

          <!-- TAB 3: QUIZ PERFORMANCE -->
          <div id="prof-content-quiz" class="profile-tab-content" style="display: none;">
            <div style="display: flex; flex-direction: column; gap: 2rem;">
              <div>
                <h3 style="font-size: 1.2rem; margin-bottom: 1rem; font-family: var(--font-heading);">Achievements & Badges</h3>
                <div class="badges-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 1.5rem;" id="badges-container">
                  <div style="color:var(--ink-50); font-size:0.9rem;">Loading achievements...</div>
                </div>
              </div>
              <div>
                <h3 style="font-size: 1.2rem; margin-bottom: 1rem; font-family: var(--font-heading);">Quiz History</h3>
                <div id="quiz-history-container">
                  <div style="color:var(--ink-50); font-size:0.9rem;">Loading history...</div>
                </div>
              </div>
            </div>
          </div>

          <!-- TAB 4: SECURITY / PASSWORD CHANGE -->
          <div id="prof-content-security" class="profile-tab-content" style="display: none;">
            <div style="background: var(--white); border: 1px solid var(--warm-2); border-radius: 12px; padding: 2rem; box-shadow: var(--shadow-sm); max-width: 500px;">
              <h3 style="font-size: 1.2rem; margin-bottom: 1.25rem; font-family: var(--font-heading); color: var(--ink);">Change Password</h3>

              <div id="sec-msg" style="display: none; margin-bottom: 1.25rem; padding: 0.75rem 1rem; border-radius: 6px; font-size: 0.85rem;"></div>

              <form id="change-password-form">
                <div class="form-group" style="margin-bottom: 1.25rem;">
                  <label class="form-label" for="sec-current-pass" style="display: block; margin-bottom: 0.4rem; font-weight: 600; font-size: 0.85rem; color: var(--ink);">Current Password *</label>
                  <input type="password" id="sec-current-pass" class="form-input" required placeholder="Enter current password" style="width: 100%; height: 42px; border-radius: 6px; border: 1px solid var(--warm-3); padding: 0 0.75rem;">
                </div>
                <div class="form-group" style="margin-bottom: 1.25rem;">
                  <label class="form-label" for="sec-new-pass" style="display: block; margin-bottom: 0.4rem; font-weight: 600; font-size: 0.85rem; color: var(--ink);">New Password * (Min 6 chars)</label>
                  <input type="password" id="sec-new-pass" class="form-input" required placeholder="Enter new password" style="width: 100%; height: 42px; border-radius: 6px; border: 1px solid var(--warm-3); padding: 0 0.75rem;">
                </div>
                <div class="form-group" style="margin-bottom: 1.75rem;">
                  <label class="form-label" for="sec-confirm-pass" style="display: block; margin-bottom: 0.4rem; font-weight: 600; font-size: 0.85rem; color: var(--ink);">Confirm New Password *</label>
                  <input type="password" id="sec-confirm-pass" class="form-input" required placeholder="Re-enter new password" style="width: 100%; height: 42px; border-radius: 6px; border: 1px solid var(--warm-3); padding: 0 0.75rem;">
                </div>

                <button type="submit" class="btn btn-primary" style="height: 44px; padding: 0 2rem; border-radius: 6px; cursor: pointer;">
                  Update Password
                </button>
              </form>
            </div>
          </div>

        </div>

      </div>
    </section>
  `;

  function init() {
    const logoutBtn = document.getElementById('btn-profile-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        const { showToast } = window.__cdl_utils || {};
        await store.logout();
        if (showToast) showToast('Logged out successfully.');
        router.navigate('/');
      });
    }

    // Avatar File Upload Handler
    const avatarInput = document.getElementById('avatar-file-input');
    const editAvatarUrl = document.getElementById('edit-avatar-url');
    if (avatarInput) {
      avatarInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
          if (file.size > 2 * 1024 * 1024) {
            const { showToast } = window.__cdl_utils || {};
            if (showToast) showToast('Please select an image smaller than 2MB', 'error');
            return;
          }
          const reader = new FileReader();
          reader.onload = (event) => {
            const dataUrl = event.target.result;
            if (editAvatarUrl) editAvatarUrl.value = dataUrl;
            
            // Update live preview in card
            const container = document.getElementById('avatar-container');
            if (container) {
              container.innerHTML = `<img src="${dataUrl}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;">`;
            }
          };
          reader.readAsDataURL(file);
        }
      });
    }

    // Tabs switching
    const tabEdit = document.getElementById('prof-tab-edit');
    const tabBookmarks = document.getElementById('prof-tab-bookmarks');
    const tabQuiz = document.getElementById('prof-tab-quiz');
    const tabSecurity = document.getElementById('prof-tab-security');

    const contentEdit = document.getElementById('prof-content-edit');
    const contentBookmarks = document.getElementById('prof-content-bookmarks');
    const contentQuiz = document.getElementById('prof-content-quiz');
    const contentSecurity = document.getElementById('prof-content-security');

    const allTabs = [
      { btn: tabEdit, content: contentEdit },
      { btn: tabBookmarks, content: contentBookmarks },
      { btn: tabQuiz, content: contentQuiz, onShow: loadQuizPerformanceData },
      { btn: tabSecurity, content: contentSecurity }
    ];

    allTabs.forEach(tab => {
      if (tab.btn && tab.content) {
        tab.btn.addEventListener('click', () => {
          allTabs.forEach(t => {
            if (t.btn && t.content) {
              t.btn.classList.remove('active');
              t.btn.style.color = 'var(--ink-50)';
              t.btn.style.borderBottomColor = 'transparent';
              t.content.style.display = 'none';
            }
          });
          tab.btn.classList.add('active');
          tab.btn.style.color = 'var(--crimson)';
          tab.btn.style.borderBottomColor = 'var(--crimson)';
          tab.content.style.display = 'block';
          if (tab.onShow) tab.onShow();
        });
      }
    });

    // The seeded admin password must be replaced before the admin pages open
    if (store.mustChangePassword && tabSecurity && contentSecurity) {
      tabSecurity.click();
      const note = document.createElement('p');
      note.className = 'login-error'; note.id = 'must-change-note';
      note.style.cssText = 'background:rgba(196,64,64,0.08);border-left:3px solid var(--error);color:var(--error);padding:.75rem 1rem;margin-bottom:1rem;';
      note.textContent = 'You are using the default password. Choose a new one (at least 8 characters) to open the admin pages.';
      contentSecurity.prepend(note);
    }

    // Handle Profile Edit Submit
    const editForm = document.getElementById('edit-profile-form');
    const editMsg = document.getElementById('edit-profile-msg');
    if (editForm) {
      editForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (editMsg) editMsg.style.display = 'none';

        const profileData = {
          display_name: document.getElementById('edit-display-name').value.trim(),
          email: document.getElementById('edit-email').value.trim(),
          phone: document.getElementById('edit-phone').value.trim(),
          institution: document.getElementById('edit-institution').value.trim(),
          location: document.getElementById('edit-location').value.trim(),
          avatar_url: document.getElementById('edit-avatar-url').value.trim(),
          bio: document.getElementById('edit-bio').value.trim()
        };

        const res = await store.updateProfile(profileData);
        if (res.success) {
          if (editMsg) {
            editMsg.className = 'login-success';
            editMsg.style.background = 'rgba(45, 138, 78, 0.08)';
            editMsg.style.borderLeft = '3px solid var(--success)';
            editMsg.style.color = 'var(--success)';
            editMsg.textContent = res.message || 'Profile updated successfully!';
            editMsg.style.display = 'block';
          }
          // Update sidebar card elements
          const cardName = document.getElementById('card-display-name');
          const cardEmail = document.getElementById('card-email');
          const cardInst = document.getElementById('card-institution');
          const cardLoc = document.getElementById('card-location');

          if (cardName) cardName.textContent = profileData.display_name;
          if (cardEmail) cardEmail.textContent = profileData.email || '—';
          if (cardInst) cardInst.textContent = profileData.institution || '—';
          if (cardLoc) cardLoc.textContent = profileData.location || '—';

          const { showToast } = window.__cdl_utils || {};
          if (showToast) showToast('Profile saved successfully!');
        } else {
          if (editMsg) {
            editMsg.className = 'login-error';
            editMsg.style.background = 'rgba(196, 64, 64, 0.08)';
            editMsg.style.borderLeft = '3px solid var(--error)';
            editMsg.style.color = 'var(--error)';
            editMsg.textContent = res.error || 'Failed to update profile.';
            editMsg.style.display = 'block';
          }
        }
      });
    }

    // Handle Password Change Submit
    const changePassForm = document.getElementById('change-password-form');
    const secMsg = document.getElementById('sec-msg');
    if (changePassForm) {
      changePassForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (secMsg) secMsg.style.display = 'none';

        const currPass = document.getElementById('sec-current-pass').value;
        const newPass = document.getElementById('sec-new-pass').value;
        const confirmPass = document.getElementById('sec-confirm-pass').value;

        if (newPass !== confirmPass) {
          if (secMsg) {
            secMsg.className = 'login-error';
            secMsg.style.background = 'rgba(196, 64, 64, 0.08)';
            secMsg.style.borderLeft = '3px solid var(--error)';
            secMsg.style.color = 'var(--error)';
            secMsg.textContent = 'New passwords do not match.';
            secMsg.style.display = 'block';
          }
          return;
        }

        const res = await store.changePassword(currPass, newPass);
        if (res.success) {
          if (secMsg) {
            secMsg.className = 'login-success';
            secMsg.style.background = 'rgba(45, 138, 78, 0.08)';
            secMsg.style.borderLeft = '3px solid var(--success)';
            secMsg.style.color = 'var(--success)';
            secMsg.textContent = 'Password updated successfully!';
            secMsg.style.display = 'block';
          }
          changePassForm.reset();
          const wasDefault = store.mustChangePassword;
          store.mustChangePassword = false;
          document.getElementById('must-change-note')?.remove();
          const { showToast } = window.__cdl_utils || {};
          if (showToast) showToast('Password changed!');
          if (wasDefault && store.isAdminOrEditorOrWriter()) setTimeout(() => router.navigate('/admin'), 900);
        } else {
          if (secMsg) {
            secMsg.className = 'login-error';
            secMsg.style.background = 'rgba(196, 64, 64, 0.08)';
            secMsg.style.borderLeft = '3px solid var(--error)';
            secMsg.style.color = 'var(--error)';
            secMsg.textContent = res.error || 'Failed to update password.';
            secMsg.style.display = 'block';
          }
        }
      });
    }

    async function loadQuizPerformanceData() {
      const badgesContainer = document.getElementById('badges-container');
      const historyContainer = document.getElementById('quiz-history-container');
      if (!badgesContainer || !historyContainer) return;

      try {
        const attempts = await store.loadMyQuizAttempts();

        const hasFirstSteps = attempts.some(a => a.difficulty === 'easy');
        const hasLegalAnalyst = attempts.some(a => a.difficulty === 'medium' && a.score === a.total_questions);
        const hasConstitutionalScholar = attempts.some(a => a.difficulty === 'hard' && a.score === a.total_questions);

        const badges = [
          {
            id: 'first_steps',
            title: 'First Steps',
            emoji: '🌱',
            desc: 'Completed any quiz of Easy difficulty.',
            unlocked: hasFirstSteps
          },
          {
            id: 'legal_analyst',
            title: 'Legal Analyst',
            emoji: '⚖️',
            desc: 'Scored perfect 5/5 on Medium difficulty.',
            unlocked: hasLegalAnalyst
          },
          {
            id: 'constitutional_scholar',
            title: 'Constitutional Law Scholar',
            emoji: '🔥',
            desc: 'Scored perfect 5/5 on Hard difficulty.',
            unlocked: hasConstitutionalScholar
          }
        ];

        badgesContainer.innerHTML = badges.map(b => `
          <div class="achievement-card ${b.unlocked ? 'unlocked' : 'locked'}" style="padding:1.25rem; border:1px solid ${b.unlocked ? 'var(--crimson-30)' : 'var(--warm-3)'}; border-radius:8px; background:${b.unlocked ? 'var(--white)' : 'rgba(26,26,26,0.03)'}; opacity:${b.unlocked ? '1' : '0.6'}; display:flex; flex-direction:column; gap:0.5rem; text-align:center; position:relative; overflow:hidden;">
            <div style="font-size: 2.25rem; margin-bottom:0.25rem; filter: ${b.unlocked ? 'none' : 'grayscale(100%)'}">${b.emoji}</div>
            <h4 style="font-size:0.95rem; font-weight:700; color:${b.unlocked ? 'var(--crimson)' : 'var(--ink-50)'}; font-family:var(--font-body);">${b.title}</h4>
            <p style="font-size:0.75rem; color:var(--ink-70); line-height:1.4;">${b.desc}</p>
            <div style="position:absolute; bottom:0.5rem; right:0.5rem; font-size:0.6rem; font-weight:700; letter-spacing:0.05em; text-transform:uppercase; color:${b.unlocked ? 'var(--success)' : 'var(--ink-30)'};">
              ${b.unlocked ? '✓ Unlocked' : '🔒 Locked'}
            </div>
          </div>
        `).join('');

        if (attempts.length === 0) {
          historyContainer.innerHTML = `
            <div style="padding: 2rem; text-align: center; border: 1px dashed var(--warm-3); border-radius: 8px; color: var(--ink-50); font-size:0.9rem;">
              You have not attempted any legal literacy quizzes yet.
              <div style="margin-top:1rem;">
                <a href="#/quiz" class="btn btn-primary btn-sm">Take Legal Quiz</a>
              </div>
            </div>
          `;
        } else {
          historyContainer.innerHTML = `
            <div style="overflow-x:auto;">
              <table style="width:100%; border-collapse:collapse; text-align:left; font-size:0.85rem; background:var(--white); border:1px solid var(--warm-2); border-radius:8px;">
                <thead>
                  <tr style="background:var(--warm-1); border-bottom:1px solid var(--warm-2); color:var(--ink-70); font-weight:600;">
                    <th style="padding:0.75rem 1rem;">Date</th>
                    <th style="padding:0.75rem 1rem;">Difficulty</th>
                    <th style="padding:0.75rem 1rem;">Score</th>
                    <th style="padding:0.75rem 1rem;">Performance</th>
                  </tr>
                </thead>
                <tbody>
                  ${attempts.map(a => {
                    const pct = Math.round((a.score / a.total_questions) * 100);
                    let color = 'var(--ink-50)';
                    if (pct >= 80) color = 'var(--success)';
                    else if (pct >= 50) color = 'var(--warning)';
                    else color = 'var(--error)';
                    
                    const formattedDate = new Date(a.created_at).toLocaleDateString('en-SG', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    });

                    return `
                      <tr style="border-bottom:1px solid var(--warm-1);">
                        <td style="padding:0.75rem 1rem; color:var(--ink-80);">${formattedDate}</td>
                        <td style="padding:0.75rem 1rem; text-transform:capitalize; font-weight:500;">
                          ${a.difficulty === 'easy' ? '🌱 Easy' : a.difficulty === 'medium' ? '⚖️ Medium' : '🔥 Hard'}
                        </td>
                        <td style="padding:0.75rem 1rem; font-weight:700; color:${color};">${a.score} / ${a.total_questions}</td>
                        <td style="padding:0.75rem 1rem;">
                          <div style="display:flex; align-items:center; gap:0.5rem;">
                            <div style="flex:1; width:80px; height:8px; background:var(--warm-1); border-radius:4px; overflow:hidden;">
                              <div style="width:${pct}%; height:100%; background:${color}; border-radius:4px;"></div>
                            </div>
                            <span style="font-weight:600; color:${color};">${pct}%</span>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `;
        }
      } catch (e) {
        console.error("Failed to render quiz performance details:", e);
        badgesContainer.innerHTML = '<div style="color:var(--error);">Failed to load achievements.</div>';
        historyContainer.innerHTML = '<div style="color:var(--error);">Failed to load history.</div>';
      }
    }
  }

  return { html, init };
}
