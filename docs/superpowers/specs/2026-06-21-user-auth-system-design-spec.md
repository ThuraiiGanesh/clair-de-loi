# Design Specification: User Accounts & Authentication System

**Date:** 2026-06-21  
**Topic:** User Accounts & Authentication System for Clair De Loi  
**Status:** Approved  

---

## 1. Goal Description

This specification outlines the architecture, database schema, API endpoints, and frontend integration to transition the Clair De Loi platform from a single hardcoded admin credentials model to a multi-role User Accounts and Authentication System. 

Regular readers will be able to register accounts and log in to view their profile, manage bookmarks, and (in future phases) post comments and track quiz analytics. Administrative users (Admins, Editors, Writers) will be able to authenticate through the same public page and automatically be redirected to the secure admin dashboard.

---

## 2. Proposed Changes

### A. Database Schema Changes
In [init_db.py](file:///c:/Users/ganes/Downloads/Clair%20De%20Loi/init_db.py), the `users` table will be updated to store details for multi-role users:

```sql
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'editor', 'writer', 'user')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

* **Seed User:**
  * Username: `admin`
  * Email: `admin@clairdeloi.com`
  * Password: `clairdeloi2026`
  * Role: `admin`
  * Display Name: `Administrator`

---

### B. Backend API Endpoints ([app.py](file:///c:/Users/ganes/Downloads/Clair%20De%20Loi/app.py))

* **`POST /api/auth/register`**
  * **Payload:** `{ username, email, display_name, password }`
  * **Behavior:** Validates inputs, hashes password using Werkzeug's `generate_password_hash`, saves record with `role = 'user'`.
  * **Response:** `201 Created` with user details (excluding password hash) on success.

* **`POST /api/auth/login`**
  * **Payload:** `{ username, password }`
  * **Behavior:** Checks user record. Verifies hash using `check_password_hash`. Updates Flask session with:
    * `session['authenticated'] = True`
    * `session['user_id'] = user_id`
    * `session['username'] = username`
    * `session['role'] = role`
  * **Response:** `{ success: true, role, display_name }`

* **`GET /api/auth/check`**
  * **Behavior:** Checks Flask session variables.
  * **Response:** `{ authenticated: true, username, display_name, role }` or `{ authenticated: false }`.

* **`POST /api/auth/logout`**
  * **Behavior:** Clears the Flask session.
  * **Response:** `{ success: true }`.

* **Route Guards:**
  * Update the `@login_required` decorator in [app.py](file:///c:/Users/ganes/Downloads/Clair%20De%20Loi/app.py) to check session authentication status.
  * Define administrative endpoints (articles/quiz management) to require an admin/editor/writer role.

---

### C. Frontend Authentication Store ([js/utils.js](file:///c:/Users/ganes/Downloads/Clair%20De%20Loi/js/utils.js))

The `ArticleStore` class will manage user authentication state locally:
* **Properties:**
  * `this.currentUser = null` (stores username, display name, and role).
* **Methods:**
  * `checkAuth()`: Calls `/api/auth/check`, updates `this.currentUser` and `this.authenticated`.
  * `login(username, password)`: Calls `/api/auth/login`. On success, updates `this.currentUser` and redirects accordingly.
  * `register(username, email, display_name, password)`: Calls `/api/auth/register`.
  * `logout()`: Calls `/api/auth/logout`, clears local session state.
  * `hasRole(roles)`: Utility to check if `this.currentUser.role` matches one of the specified roles.

---

### D. Views and Client-side Routing ([js/app.js](file:///c:/Users/ganes/Downloads/Clair%20De%20Loi/js/app.js) & [js/pages.js](file:///c:/Users/ganes/Downloads/Clair%20De%20Loi/js/pages.js))

* **Routing Additions:**
  * `#/login`: Unified `AuthPage()` component with "Sign In" and "Sign Up" tabs.
  * `#/profile`: `UserProfilePage()` component displaying the user's name, role, email, saved articles (bookmarks), and a sign-out button.
* **Layout Navigation Header Update:**
  * Check `store.currentUser`.
  * If guest: Render **"Sign In"** button in navigation bar.
  * If logged in as reader: Render **"My Profile"** and **"Sign Out"** buttons.
  * If logged in as admin/editor/writer: Render **"Admin Panel"**, **"My Profile"**, and **"Sign Out"** buttons.
* **Admin Security Guard:**
  * In the main client routing middleware, if a user navigates to `/admin` routes but does not have `admin`, `editor`, or `writer` roles, navigate to `#/login` and display an "Unauthorized access" toast message.

---

## 3. Verification Plan

### Automated Verification
* Verify database initializes correctly without errors by running `python init_db.py`.
* Run verification queries directly against the SQLite database using Python helper lines to check table structure and default user seeding.
* Run the Flask app local server and verify that endpoints respond with correct status codes (e.g. using cURL or script tests).

### Manual Verification
* Navigate to `#/login`, register a new user, and verify a successful user record is created in the database.
* Log in as the new user and confirm that you are redirected to the homepage or profile page, and that you **cannot** access the `/admin` routes (redirects to login with toast error).
* Log in as the `admin` user and verify that you are redirected directly to the Admin Dashboard (`#/admin`).
