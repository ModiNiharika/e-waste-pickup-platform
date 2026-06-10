// ═════════════════════════════════════════════════════════════
// CHAKRA CORE.JS - Universal Platform Utilities
// Consolidates auth, UI helpers, state, and rewards logic.
// ═════════════════════════════════════════════════════════════

const AUTH_STORAGE_KEY = 'eco_user';
const ADMIN_STORAGE_KEY = 'eco_admin';

// ─── 1. API Configuration ─────────────────────────────────────
// Default to the production Render backend URL.
// Only override to localhost if explicitly running on local development ports (like Live Server 5500).
// This prevents mobile apps (using file:// or capacitor://localhost) from incorrectly pointing to localhost.
let API_BASE = 'https://e-waste-pickup-platform-j428.onrender.com';

if ((window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && 
    ['5500', '5501', '8080', '3000', '8000'].includes(window.location.port)) {
    API_BASE = 'http://127.0.0.1:8000';
}

async function fetchJSON(url, options = {}) {
    let targetUrl = url;
    if (!url.startsWith('http')) {
        targetUrl = `${API_BASE}${url}`;
    }
    try {
        const response = await fetch(targetUrl, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...options.headers,
            },
        });
        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.detail || `HTTP ${response.status}: ${response.statusText}`);
        }
        return await response.json();
    } catch (error) {
        showNotification(`Error: ${error.message}`, 'error');
        throw error;
    }
}

// ─── 2. State & Auth Management ───────────────────────────────
function getUser() {
    try { return JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY)); }
    catch (_) { return null; }
}

function setUser(user) {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    // Publish an event so UI can react (e.g. navbar updates)
    window.dispatchEvent(new CustomEvent('userUpdated', { detail: user }));
}

function clearUser() {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    // Clear any cached profile and settings data for isolation
    for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('profile_') || key.startsWith('settings_'))) {
            localStorage.removeItem(key);
        }
    }
    window.location.href = 'index.html';
}

function requireAuth() {
    if (getUser()) return true;
    const currentFile = location.pathname.split('/').pop() || 'index.html';
    location.replace(`login.html?returnTo=${encodeURIComponent(currentFile)}`);
    return false;
}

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

function getAdminToken() {
    const admin = getAdminUser();
    return (admin && admin.token) ? admin.token : '';
}

function clearAdminUser() {
    localStorage.removeItem(ADMIN_STORAGE_KEY);
}

function requireAdminAuth() {
    if (getAdminUser()) return true;
    location.replace('admin-login.html');
    return false;
}

function navEsc(str) {
    if (!str) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const escHtml = navEsc;

// ─── 3. UI Helpers & Modals ───────────────────────────────────
function showNotification(message, type = 'info', duration = 3000) {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    requestAnimationFrame(() => {
        requestAnimationFrame(() => toast.classList.add('toast-in'));
    });

    setTimeout(() => {
        toast.classList.remove('toast-in');
        setTimeout(() => toast.remove(), 350);
    }, duration);
}

function showToast(msg, type = 'success') {
    showNotification(msg, type, 4000);
}

function showError(msg) {
    showNotification(msg, 'error', 5000);
}

window.openModal = function(modalId) {
    const overlay = document.getElementById(modalId);
    if (overlay && overlay.classList.contains('modal-overlay')) {
        overlay.classList.remove('hidden');
        overlay.classList.add('active');
        const closeBtn = overlay.querySelector('.modal-close');
        if (closeBtn) closeBtn.focus();
        
        // Modal-specific hooks
        if (modalId === 'rewards-modal') {
            const ptsEl = document.getElementById('rewards-modal-points');
            if (ptsEl) {
                const user = getUser();
                ptsEl.textContent = user ? (user.total_points || 0) : 0;
            }
            fetchRedemptionHistory();
        }
    } else {
        console.warn(`Modal overlay with ID '${modalId}' not found or invalid.`);
    }
};

window.closeModal = function(modalId) {
    const overlay = document.getElementById(modalId);
    if (overlay) {
        overlay.classList.remove('active');
        // Wait for transition before hiding
        setTimeout(() => {
            if (!overlay.classList.contains('active')) overlay.classList.add('hidden');
        }, 300);
    }
};

function showUIConfirm(title, message, confirmLabel = 'Confirm', isDanger = false) {
    return new Promise((resolve) => {
        const existing = document.getElementById('ui-confirm-dialog');
        if (existing) existing.remove();
        const btnColor = isDanger ? 'var(--color-error,#ef4444)' : 'var(--color-primary,#22c55e)';
        const overlay = document.createElement('div');
        overlay.id = 'ui-confirm-dialog';
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.45);z-index:9999;display:flex;align-items:center;justify-content:center;';
        overlay.innerHTML = `<div style="background:var(--color-bg-primary,#fff);border-radius:16px;padding:28px 32px;max-width:400px;width:90%;box-shadow:0 20px 60px rgba(0,0,0,0.2);animation:slideUp 0.18s ease;"><h3 style="margin:0 0 8px;font-size:1.1rem;font-weight:700;color:var(--color-text-primary,#111);">${title}</h3><p style="margin:0 0 24px;color:var(--color-text-secondary,#666);line-height:1.5;">${message}</p><div style="display:flex;gap:12px;justify-content:flex-end;"><button id="uic-cancel" style="padding:10px 20px;border:1px solid var(--color-border-default,#ddd);background:none;border-radius:10px;cursor:pointer;font-weight:600;font-family:inherit;font-size:0.9rem;color:var(--color-text-secondary,#666);">Cancel</button><button id="uic-ok" style="padding:10px 20px;background:${btnColor};color:#fff;border:none;border-radius:10px;cursor:pointer;font-weight:600;font-family:inherit;font-size:0.9rem;">${confirmLabel}</button></div></div>`;
        document.body.appendChild(overlay);
        const cleanup = (result) => { overlay.remove(); resolve(result); };
        overlay.querySelector('#uic-cancel').onclick = () => cleanup(false);
        overlay.querySelector('#uic-ok').onclick = () => cleanup(true);
        overlay.addEventListener('click', e => { if (e.target === overlay) cleanup(false); });
    });
}

function showConfirmation(title, message, onConfirm, onCancel = null) {
    showUIConfirm(title, message).then(result => {
        if (result) { onConfirm && onConfirm(); }
        else { onCancel && onCancel(); }
    });
}

function setButtonLoading(button, isLoading = true) {
    if (isLoading) {
        button.disabled = true;
        button.dataset.originalText = button.textContent;
        button.textContent = '⏳ Loading...';
        button.style.opacity = '0.6';
    } else {
        button.disabled = false;
        button.textContent = button.dataset.originalText || 'Submit';
        button.style.opacity = '1';
    }
}

function setFormLoading(form, isLoading = true) {
    const button = form.querySelector('button[type="submit"]');
    if (button) setButtonLoading(button, isLoading);
    const inputs = form.querySelectorAll('input, select, textarea');
    inputs.forEach(input => input.disabled = isLoading);
}

function showEmptyState(container, icon = '📭', title = 'No data', message = 'Get started by creating your first item', actionText = null, actionCallback = null) {
    const html = `
      <div class="empty-state">
        <div class="empty-state-icon" style="font-size: 3rem; margin-bottom: var(--space-4);">${icon}</div>
        <h3 style="color: var(--color-text-primary); margin: 0 0 var(--space-2) 0;">${title}</h3>
        <p style="color: var(--color-text-secondary); margin: 0 0 var(--space-4) 0;">${message}</p>
        ${actionText ? `<button class="btn-primary" style="margin-top: var(--space-4); padding: var(--space-2) var(--space-6); min-height: 44px;">${actionText}</button>` : ''}
      </div>
    `;
    container.innerHTML = html;
    if (actionText && actionCallback) {
        container.querySelector('button').addEventListener('click', actionCallback);
    }
}

// ─── 4. Validation & Formatting ───────────────────────────────
const ValidationRules = {
    phone: (value) => /^[0-9]{10}$/.test(value.replace(/\D/g, '')),
    email: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
    required: (value) => value && value.trim() !== ''
};

function formatPhoneNumber(value) {
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.length > 10) return cleaned.slice(0, 10);
    return cleaned;
}

// ─── 5. Navbar Injection ──────────────────────────────────────
function injectNavbar(activePage) {
    const user = getUser();
    const currentFile = location.pathname.split('/').pop() || 'index.html';
    const loginHref = `login.html?returnTo=${encodeURIComponent(currentFile)}`;

    const nav = document.createElement('nav');
    nav.className = 'eco-navbar';
    nav.innerHTML = `
        <a href="index.html" class="nav-brand">
            <img src="chakra.svg" alt="Chakra" style="height:36px;width:auto;display:block;background:#0B111E;border-radius:7px;padding:3px 7px;">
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
                           👤 <span class="nav-user-name" id="user-name">${navEsc(user.full_name || user.phone_number || 'User')}</span>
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
    adjustBodyPadding();

    if (user) {
        document.getElementById('eco-nav-points')?.addEventListener('click', () => window.openModal('rewards-modal'));
        
        const profileBtn = document.getElementById('eco-nav-profile-btn');
        const dropdown = document.getElementById('eco-profile-dropdown');
        if (profileBtn && dropdown) {
            profileBtn.addEventListener('click', (e) => { e.stopPropagation(); dropdown.classList.toggle('hidden'); });
            document.addEventListener('click', (e) => {
                if (!dropdown.contains(e.target) && e.target !== profileBtn) dropdown.classList.add('hidden');
            });
            
            const profileLink = dropdown.querySelector('a[href="index.html#profile"]');
            const settingsLink = dropdown.querySelector('a[href="index.html#settings"]');
            if (profileLink && currentFile === 'index.html') {
                profileLink.addEventListener('click', () => { dropdown.classList.add('hidden'); window.openModal('profile-modal'); });
            }
            if (settingsLink && currentFile === 'index.html') {
                settingsLink.addEventListener('click', () => { dropdown.classList.add('hidden'); window.openModal('settings-modal'); });
            }
        }

        document.getElementById('eco-nav-logout')?.addEventListener('click', async () => {
            if (await showUIConfirm('Logout', 'Are you sure you want to logout?', 'Logout')) {
                clearUser();
            }
        });
        
        fetchAndDisplayPoints();
    }
}

function injectAdminNavbar() {
    const nav = document.createElement('nav');
    nav.className = 'eco-navbar eco-navbar-admin';
    nav.innerHTML = `
        <a href="admin.html" class="nav-brand">
            <img src="chakra.svg" alt="Chakra" style="height:36px;width:auto;display:block;background:#0B111E;border-radius:7px;padding:3px 7px;">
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
    adjustBodyPadding();
    document.getElementById('eco-admin-logout')?.addEventListener('click', () => {
        clearAdminUser();
        clearUser();
        location.replace('login.html?mode=admin');
    });
}

function adjustBodyPadding() {
    const wrap = document.querySelector('.home-wrap') || document.querySelector('.admin-wrap');
    if (wrap) {
        const cur = parseInt(getComputedStyle(wrap).paddingTop) || 0;
        wrap.style.paddingTop = (cur + 56) + 'px';
    } else {
        const cur = parseInt(getComputedStyle(document.body).paddingTop) || 0;
        document.body.style.paddingTop = Math.max(cur + 56, 76) + 'px';
    }
}

// ─── 6. Widgets (Rewards & Chatbot) ───────────────────────────
function ensureRewardsModalInjected() {
    if (document.getElementById('rewards-modal')) return;
    const modalHTML = `
    <div id="rewards-modal" class="modal-overlay hidden">
        <div class="modal">
            <div class="modal-header">
                <h2 class="modal-title">Your Rewards</h2>
                <button class="modal-close" onclick="window.closeModal('rewards-modal')">&times;</button>
            </div>
            <div class="modal-body">
                <div class="rewards-summary card" style="background: var(--color-primary-lighter); border-color: var(--color-primary); margin-bottom: var(--space-4); padding: var(--space-4); border-radius: var(--radius-md);">
                    <h3 style="color: var(--color-primary-dark); margin-top: 0;">Current Balance: <span id="rewards-modal-points">0</span> points</h3>
                    <p style="margin-bottom: 0;">100 points = ₹10 Cashback</p>
                </div>
                <div class="rewards-actions" style="margin-bottom: var(--space-4); display: flex; gap: var(--space-3);">
                    <button class="btn btn-primary" onclick="showCashbackOptions()" style="min-height: 44px; padding: 0 16px;">Claim Cashback</button>
                    <button class="btn btn-secondary" onclick="showToast('Coupons coming soon!', 'info')" style="min-height: 44px; padding: 0 16px; border: 1px solid var(--color-border-default);">Get Coupons</button>
                </div>
                <div id="cashback-options" class="hidden" style="margin-bottom: var(--space-4); padding: var(--space-4); border: 1px solid var(--color-border-light); border-radius: var(--radius-md);">
                    <h4 style="margin-top: 0; margin-bottom: var(--space-3);">Select Amount to Claim:</h4>
                    <div style="display: flex; gap: var(--space-2); flex-wrap: wrap;">
                        <button class="btn btn-outline" style="padding: 8px 12px; border: 1px solid var(--color-primary); border-radius: var(--radius-md); background: white; color: var(--color-primary); cursor: pointer;" onclick="claimRewards(100)">100 Pts (₹10)</button>
                        <button class="btn btn-outline" style="padding: 8px 12px; border: 1px solid var(--color-primary); border-radius: var(--radius-md); background: white; color: var(--color-primary); cursor: pointer;" onclick="claimRewards(500)">500 Pts (₹50)</button>
                        <button class="btn btn-outline" style="padding: 8px 12px; border: 1px solid var(--color-primary); border-radius: var(--radius-md); background: white; color: var(--color-primary); cursor: pointer;" onclick="claimRewards(1000)">1000 Pts (₹100)</button>
                    </div>
                </div>
                <div id="rewards-history">
                    <h3 style="margin-bottom: var(--space-3);">Redemption History</h3>
                    <div id="rewards-history-list" class="history-list" style="max-height: 200px; overflow-y: auto;">
                        <div class="skeleton" style="height: 40px; margin-bottom: var(--space-2);"></div>
                        <div class="skeleton" style="height: 40px;"></div>
                    </div>
                </div>
            </div>
        </div>
    </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

// Chatbot logic moved to chat.js

// ─── 4. Total Points Calculation ───────────────────────────────────────
window.CHAKRA_POINTS = {
    'Mobile': { base: 200, recyclable: ['battery', 'screen', 'metal'] },
    'Laptop': { base: 500, recyclable: ['battery', 'screen', 'motherboard', 'harddrive'] },
    'Accessories': { base: 50, recyclable: ['connector', 'charger', 'cable'] },
    'Large Appliances': { 
        base: 1000, 
        recyclable: ['compressor', 'motor', 'wiring'],
        special: { 'Refrigerator': 1200, 'AC': 1100, 'Washing Machine': 1050 }
    }
};

window.calculatePointsByDevice = function(category, subtype = null) {
    const device = window.CHAKRA_POINTS[category];
    if (!device) return 0;
    
    if (subtype && device.special && device.special[subtype]) {
        return device.special[subtype];
    }
    return device.base;
};

window.calculateTotalPoints = function() {
    const opts = document.getElementById('cashback-options');
    if (opts) opts.classList.toggle('hidden');
};

// ─── 7. Points & Rewards Logic ────────────────────────────────
window.showCashbackOptions = function() {
    const opts = document.getElementById('cashback-options');
    if (opts) opts.classList.toggle('hidden');
};

async function fetchRedemptionHistory() {
    const list = document.getElementById('rewards-history-list');
    if (!list) return;

    const user = getUser();
    if (!user || !user.token) {
        list.innerHTML = '<div style="padding: var(--space-4); text-align: center; color: var(--color-text-secondary);">Please log in to view history.</div>';
        return;
    }

    try {
        const res = await fetch(`${API_BASE}/api/users/me/payments`, {
            headers: { 'Authorization': `Bearer ${user.token}` }
        });
        if (res.ok) {
            const payments = await res.json();
            if (payments.length === 0) {
                list.innerHTML = '<div style="padding: var(--space-4); text-align: center; color: var(--color-text-secondary);">No redemption history yet.</div>';
            } else {
                list.innerHTML = payments.map(p => {
                    const date = new Date(p.completed_at).toLocaleDateString();
                    return `<div style="padding: var(--space-3) 0; border-bottom: 1px solid var(--color-border-light); display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <div style="font-weight: 600; color: var(--color-success);">₹${p.amount_inr} Cashback</div>
                            <div style="font-size: var(--font-size-xs); color: var(--color-text-secondary);">${p.points_redeemed} pts redeemed</div>
                        </div>
                        <div style="font-size: var(--font-size-sm); color: var(--color-text-tertiary);">${date}</div>
                    </div>`;
                }).join('');
            }
        } else {
            list.innerHTML = '<div style="padding: var(--space-4); text-align: center; color: var(--color-error);">Failed to load history.</div>';
        }
    } catch (e) {
        list.innerHTML = '<div style="padding: var(--space-4); text-align: center; color: var(--color-error);">Error loading history.</div>';
    }
}

window.claimRewards = async function(pointsToClaim) {
    const user = getUser();
    if (!user || !user.token) {
        showToast("Please log in first.", 'error');
        return;
    }

    const currentPoints = user.total_points || 0;
    if (currentPoints < pointsToClaim) {
        showToast(`Insufficient points! You need ${pointsToClaim} but only have ${currentPoints}.`, 'error');
        return;
    }

    try {
        const res = await fetch(`${API_BASE}/api/payments/create-order?user_id=${user.id}&points=${pointsToClaim}`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${user.token}` }
        });

        if (!res.ok) {
            const err = await res.json();
            showToast(`Error: ${err.detail || 'Could not claim rewards'}`, 'error');
            return;
        }

        const data = await res.json();
        // Simulate Razorpay Success
        showToast(`Cashback order created! Simulating payment verification...`, 'info');
        
        const verifyRes = await fetch(`${API_BASE}/api/payments/verify?order_id=${data.order_id}&user_id=${user.id}`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${user.token}` }
        });
        
        if (verifyRes.ok) {
            showToast("Payment verified and processed successfully!", 'success');
            await fetchAndDisplayPoints();
            fetchRedemptionHistory();
            window.showCashbackOptions();
        }
    } catch (e) {
        showToast("Network error processing claim.", 'error');
    }
};

window.fetchAndDisplayPoints = async function() {
    const user = getUser();
    if (!user || !user.token) return;

    try {
        const res = await fetch(`${API_BASE}/api/auth/me`, {
            headers: { 'Authorization': `Bearer ${user.token}` }
        });
        if (res.ok) {
            const data = await res.json();
            user.total_points = data.total_points || 0;
            setUser(user); // Triggers event, but we'll also update DOM manually
        }
    } catch (e) { }

    const pointsDisplays = document.querySelectorAll('#points-display, #total-points, #nav-points, .total-points');
    pointsDisplays.forEach(el => {
        if (!el.classList.contains('static-value')) {
            el.textContent = user.total_points || 0;
        }
    });

    updatePendingNavbarPoints();
};

async function updatePendingNavbarPoints() {
    const user = getUser();
    if (!user || !user.token) return;

    try {
        const res = await fetch(`${API_BASE}/api/requests/track?phone=${encodeURIComponent(user.phone_number || '')}`, {
            headers: { 'Authorization': `Bearer ${user.token}` }
        });
        if (res.ok) {
            const data = await res.json();
            const inProgress = data.requests.filter(r => ['Pending', 'Accepted', 'Pickup Scheduled'].includes(r.status));
            const pendingPoints = inProgress.reduce((sum, r) => sum + (r.estimated_points || 0), 0);
            
            const navPointsBtn = document.getElementById('eco-nav-points');
            if (navPointsBtn) {
                let badge = document.getElementById('nav-pending-points-badge');
                if (pendingPoints > 0) {
                    if (!badge) {
                        badge = document.createElement('span');
                        badge.id = 'nav-pending-points-badge';
                        badge.style.fontSize = '0.75rem';
                        badge.style.marginLeft = '4px';
                        badge.style.color = 'var(--color-text-secondary)';
                        badge.title = 'Points from in-progress pickups';
                        navPointsBtn.appendChild(badge);
                    }
                    badge.textContent = `(+${pendingPoints} pending)`;
                } else if (badge) {
                    badge.remove();
                }
            }
        }
    } catch (e) {}
}

// ─── 8. Global Initializations ────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    // 1. Setup Modals
    ensureRewardsModalInjected();
    // ensureChatbotInjected(); // handled by chat.js now

    // 2. Setup Modals Background Clicks
    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal-overlay')) {
            window.closeModal(e.target.id);
        }
    });

    // 3. Setup Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal-overlay.active').forEach(modal => {
                window.closeModal(modal.id);
            });
        }
    });

    // 4. Format Phone Inputs
    document.querySelectorAll('input[type="tel"]').forEach(input => {
        input.addEventListener('input', (e) => {
            e.target.value = formatPhoneNumber(e.target.value);
        });
    });
});

window.CHAKRA_POINTS = {
    'Mobile': { base: 200, recyclable: ['battery', 'screen', 'metal'] },
    'Laptop': { base: 500, recyclable: ['battery', 'screen', 'motherboard', 'harddrive'] },
    'Accessories': { base: 50, recyclable: ['connector', 'charger', 'cable'] },
    'Large Appliances': { 
        base: 1000, 
        recyclable: ['compressor', 'motor', 'wiring'],
        special: { 'Refrigerator': 1200, 'AC': 1100, 'Washing Machine': 1050 }
    }
};

window.calculatePointsByDevice = function(category, subtype = null) {
    const device = window.CHAKRA_POINTS[category];
    if (!device) return 0;
    
    if (subtype && device.special && device.special[subtype]) {
        return device.special[subtype];
    }
    return device.base;
};
