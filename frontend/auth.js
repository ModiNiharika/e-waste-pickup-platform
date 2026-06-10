// ─── Chakra Auth & Navbar ────────────────────────────────────────────────
// Provides: getUser, setUser, clearUser, requireAuth, injectNavbar
//           getAdminUser, setAdminUser, clearAdminUser, requireAdminAuth, injectAdminNavbar
// Must be loaded before page-specific scripts.

const AUTH_STORAGE_KEY = 'eco_user';

// ─── Single source of truth for the API base URL ──────────────────────────────
// Default to the production Render backend URL.
// Only override to localhost if explicitly running on local development ports.
let API_BASE = 'https://e-waste-pickup-platform-j428.onrender.com';

if ((window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && 
    ['5500', '5501', '8080', '3000', '8000'].includes(window.location.port)) {
    API_BASE = 'http://127.0.0.1:8000';
}

// ─── Storage helpers ──────────────────────────────────────────────────────────

function getUser() {
    try { return JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY)); }
    catch (_) { return null; }
}

function setUser(user) {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
}

function clearUser() {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('profile_') || key.startsWith('settings_'))) {
            localStorage.removeItem(key);
        }
    }
}

// ─── Route guard ─────────────────────────────────────────────────────────────
// Call at the top of any protected page. Returns false (and redirects) if
// the user is not logged in; returns true if they are.

function requireAuth() {
    if (getUser()) return true;
    const currentFile = location.pathname.split('/').pop() || 'index.html';
    location.replace(`login.html?returnTo=${encodeURIComponent(currentFile)}`);
    return false;
}

// ─── Navbar injection ─────────────────────────────────────────────────────────
// activePage: 'home' | 'schedule' | 'track' | 'admin' | ''

function injectNavbar(activePage) {
    const user        = getUser();
    const currentFile = location.pathname.split('/').pop() || 'index.html';
    const loginHref   = `login.html?returnTo=${encodeURIComponent(currentFile)}`;

    const nav = document.createElement('nav');
    nav.className = 'eco-navbar';
    nav.innerHTML = `
        <a href="index.html" class="nav-brand">
            <img src="chakra.svg" alt="Chakra" style="height:34px;border-radius:6px;display:block;">
        </a>
        <div class="nav-links">
            <a href="index.html" class="nav-link${activePage === 'home' ? ' active' : ''}">
                ${user ? '<span class="nav-icon">&#128202;</span> <span class="nav-text">Dashboard</span>' : '<span class="nav-icon">&#127968;</span> <span class="nav-text">Home</span>'}
            </a>
            <a href="schedule.html" class="nav-link${activePage === 'schedule' ? ' active' : ''}">
                <span class="nav-icon">&#128666;</span> <span class="nav-text">Schedule Pickup</span>
            </a>
            <a href="track.html" class="nav-link${activePage === 'track' ? ' active' : ''}">
                <span class="nav-icon">&#128230;</span> <span class="nav-text">My Pickups</span>
            </a>
            <a href="disposal.html" class="nav-link${activePage === 'disposal' ? ' active' : ''}">
                <span class="nav-icon">🔄</span> <span class="nav-text">How We Recycle</span>
            </a>
        </div>
        <div class="nav-right" style="display: flex; align-items: center; gap: var(--space-4);">
            ${user
                ? `<button id="eco-nav-points" class="nav-points-btn" style="background: var(--color-primary-lighter); border: 1px solid var(--color-primary); padding: var(--space-2) var(--space-4); border-radius: var(--radius-full); cursor: pointer; font-weight: 600; color: var(--color-primary); display: flex; align-items: center; gap: 4px; min-height: 36px;">
                       🏆 <span id="points-display">${user.total_points || 0}</span>
                   </button>
                   <div style="position: relative;" class="eco-profile-dropdown-wrap">
                       <button id="eco-nav-profile-btn" style="background: none; border: 1px solid var(--color-border-default); padding: var(--space-2) var(--space-4); border-radius: var(--radius-md); cursor: pointer; font-weight: 600; color: var(--color-text-secondary); min-height: 36px; display: flex; align-items: center; gap: 4px;">
                           👤 <span class="nav-user-name">${navEsc(user.full_name || 'User')}</span>
                       </button>
                       <div id="eco-profile-dropdown" class="hidden" style="position: absolute; top: 100%; right: 0; background: var(--color-bg-primary); border: 1px solid var(--color-border-light); border-radius: var(--radius-md); box-shadow: var(--shadow-lg); min-width: 200px; z-index: 1000; margin-top: var(--space-2);">
                           <a href="index.html#profile" style="display: block; padding: var(--space-3) var(--space-4); color: var(--color-text-primary); text-decoration: none; border-bottom: 1px solid var(--color-border-light); transition: all var(--transition-fast);">👤 My Profile</a>
                           <a href="index.html#settings" style="display: block; padding: var(--space-3) var(--space-4); color: var(--color-text-primary); text-decoration: none; border-bottom: 1px solid var(--color-border-light); transition: all var(--transition-fast);">⚙️ Settings</a>
                           <button id="eco-nav-logout" style="width: 100%; padding: var(--space-3) var(--space-4); background: none; border: none; color: var(--color-error); text-align: left; cursor: pointer; font-weight: 600; transition: all var(--transition-fast); display: block; border-top: none;">🚪 Logout</button>
                       </div>
                   </div>`
                : `<a href="${loginHref}" class="nav-btn nav-login" style="padding: var(--space-2) var(--space-4); background: var(--color-primary); color: white; border-radius: var(--radius-md); font-weight: 600; text-decoration: none;">Login</a>`
            }
        </div>
    `;

    document.body.insertBefore(nav, document.body.firstChild);

    // Offset page content below the fixed 56px navbar
    const homeWrap = document.querySelector('.home-wrap');
    if (homeWrap) {
        const cur = parseInt(getComputedStyle(homeWrap).paddingTop) || 0;
        homeWrap.style.paddingTop = (cur + 56) + 'px';
    } else {
        const cur = parseInt(getComputedStyle(document.body).paddingTop) || 0;
        document.body.style.paddingTop = Math.max(cur + 56, 76) + 'px';
    }

    if (user) {
        // Points button click -> open modal
        const pointsBtn = document.getElementById('eco-nav-points');
        if (pointsBtn) {
            pointsBtn.addEventListener('click', () => {
                if (typeof openModal === 'function') openModal('rewards-modal');
            });
        }

        // Profile button dropdown toggle
        const profileBtn = document.getElementById('eco-nav-profile-btn');
        const dropdown = document.getElementById('eco-profile-dropdown');
        if (profileBtn && dropdown) {
            profileBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                dropdown.classList.toggle('hidden');
            });
        }

        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (dropdown && !dropdown.contains(e.target) && e.target !== profileBtn) {
                dropdown.classList.add('hidden');
            }
        });

        // Profile and Settings links in dropdown
        const profileLink = dropdown.querySelector('a[href="index.html#profile"]');
        const settingsLink = dropdown.querySelector('a[href="index.html#settings"]');
        
        if (profileLink && currentFile === 'index.html') {
            profileLink.addEventListener('click', (e) => {
                dropdown.classList.add('hidden');
                if (typeof openModal === 'function') openModal('profile-modal');
            });
        }
        if (settingsLink && currentFile === 'index.html') {
            settingsLink.addEventListener('click', (e) => {
                dropdown.classList.add('hidden');
                if (typeof openModal === 'function') openModal('settings-modal');
            });
        }

        // Logout button handler
        document.getElementById('eco-nav-logout').addEventListener('click', async () => {
            if (await showUIConfirm('Logout', 'Are you sure you want to logout?', 'Logout')) {
                clearUser();
                window.location.href = 'index.html';
            }
        });
    }
}

function navEsc(str) {
    if (!str) return 'User';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ─── Admin auth (completely separate from user auth) ──────────────────────────
// Admin session lives under a different localStorage key so it never mixes with
// the regular user session. requireAdminAuth() redirects to admin-login.html,
// NOT to login.html, keeping the two flows completely isolated.

const ADMIN_STORAGE_KEY = 'eco_admin';

function getAdminUser() {
    try { return JSON.parse(localStorage.getItem(ADMIN_STORAGE_KEY)); }
    catch (_) { return null; }
}

function setAdminUser(token) {
    localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify({
        authenticated: true,
        token: token || '',
        ts: Date.now(),
    }));
}

// Returns the token stored at login so fetch calls can send X-Admin-Token.
function getAdminToken() {
    const admin = getAdminUser();
    return (admin && admin.token) ? admin.token : '';
}

function clearAdminUser() {
    localStorage.removeItem(ADMIN_STORAGE_KEY);
}

function requireAdminAuth() {
    if (getAdminUser()) return true;
    location.replace('login.html?mode=admin');
    return false;
}

// ─── Cold-start UX helpers ────────────────────────────────────────────────────
// Show a non-blocking banner if the backend takes > 4 s to respond.
// Call showColdStartHint() before a fetch, clearColdStartHint() in finally.

function showColdStartHint(delayMs) {
    return setTimeout(() => {
        if (document.getElementById('eco-coldstart-msg')) return;
        const msg = document.createElement('div');
        msg.id = 'eco-coldstart-msg';
        msg.style.cssText = [
            'position:fixed', 'bottom:24px', 'left:50%', 'transform:translateX(-50%)',
            'background:rgba(15,23,42,0.96)', 'border:1px solid rgba(255,255,255,0.12)',
            'color:#e2e8f0', 'padding:14px 22px', 'border-radius:12px',
            'font-size:0.9rem', 'z-index:9999', 'text-align:center',
            'max-width:360px', 'line-height:1.6', "font-family:'Outfit',sans-serif",
            'box-shadow:0 8px 32px rgba(0,0,0,0.4)',
        ].join(';');
        msg.innerHTML = '&#9203; Backend is waking up on Render free tier.<br>First request may take 30&ndash;60 seconds.';
        document.body.appendChild(msg);
    }, delayMs || 4000);
}

function clearColdStartHint(timerId) {
    clearTimeout(timerId);
    const msg = document.getElementById('eco-coldstart-msg');
    if (msg) msg.remove();
}

// ─── Admin-only navbar ────────────────────────────────────────────────────────
// Visually distinct from the user navbar — indigo accent, no user nav links.

function injectAdminNavbar() {
    const nav = document.createElement('nav');
    nav.className = 'eco-navbar eco-navbar-admin';
    nav.innerHTML = `
        <a href="admin.html" class="nav-brand">
            <img src="chakra.svg" alt="Chakra" style="height:34px;border-radius:6px;display:block;">
        </a>
        <div class="nav-links">
            <span class="admin-nav-badge">&#128737;&#65039; Admin Dashboard</span>
        </div>
        <div class="nav-right">
            <a href="index.html" class="nav-btn nav-link admin-user-site-link">&#8592; User Site</a>
            <button class="nav-btn nav-logout" id="eco-admin-logout">Logout</button>
        </div>
    `;

    document.body.insertBefore(nav, document.body.firstChild);

    const wrap = document.querySelector('.admin-wrap');
    if (wrap) {
        const cur = parseInt(getComputedStyle(wrap).paddingTop) || 0;
        wrap.style.paddingTop = (cur + 56) + 'px';
    } else {
        const cur = parseInt(getComputedStyle(document.body).paddingTop) || 0;
        document.body.style.paddingTop = Math.max(cur + 56, 76) + 'px';
    }

    document.getElementById('eco-admin-logout').addEventListener('click', () => {
        clearAdminUser();
        location.replace('login.html?mode=admin');
    });
}

// ─── Global Toast Notifications ───────────────────────────────────────────────

// ─── Live Points Refresh ──────────────────────────────────────────────────────
// Fetches fresh points from the API, updates localStorage, and updates the
// navbar badge. Call after any action that awards points.

async function refreshUserPoints() {
    const user = getUser();
    if (!user || !user.token) return;
    try {
        const resp = await fetch(`${API_BASE}/api/auth/me`, {
            headers: { 'Authorization': `Bearer ${user.token}` }
        });
        if (!resp.ok) return;
        const data = await resp.json();
        const newPoints = data.total_points ?? user.total_points ?? 0;
        user.total_points = newPoints;
        setUser(user);
        const el = document.getElementById('points-display');
        if (el) el.textContent = newPoints;
    } catch (_) { /* silent — stale display is acceptable */ }
}

// Auto-refresh points on every page load (non-blocking)
(function autoRefreshPoints() {
    const user = getUser();
    if (user && user.token) {
        // Small delay so injectNavbar() runs first and creates #points-display
        setTimeout(refreshUserPoints, 500);
    }
})();

function showToast(msg, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = msg;
    container.appendChild(toast);

    // Trigger animation
    requestAnimationFrame(() => {
        requestAnimationFrame(() => toast.classList.add('toast-in'));
    });

    // Auto remove
    setTimeout(() => {
        toast.classList.remove('toast-in');
        setTimeout(() => toast.remove(), 350);
    }, 4000);
}
