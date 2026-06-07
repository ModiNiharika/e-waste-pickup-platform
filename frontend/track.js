// ─── Config ───────────────────────────────────────────────────────────────────
// API_BASE is defined globally in auth.js (loaded before this script).

const CATEGORY_ICONS = {
    'Mobile':           '📱',
    'Laptop':           '💻',
    'Accessories':      '🎧',
    'Large Appliances': '🏠',
};

// Status flow: Pending → Accepted → Pickup Scheduled → Completed
const STATUS_STEPS    = ['Pending', 'Accepted', 'Pickup Scheduled', 'Completed'];
const STATUS_POSITION = { 'Pending': 0, 'Accepted': 1, 'Pickup Scheduled': 2, 'Completed': 3 };

// Customer-facing labels — keep internal statuses unchanged for admin/API
const FRIENDLY_STATUS = {
    'Pending':          'Request Received',
    'Accepted':         'Pickup Confirmed',
    'Pickup Scheduled': 'Pickup Confirmed',
    'Completed':        'Recycled Successfully',
    'Cancelled':        'Cancelled',
};

// Short labels for the 4-step timeline (one per step, must stay distinct)
const FRIENDLY_STEPS = ['Received', 'Confirmed', 'Scheduled', 'Recycled ✓'];

// Per-status contextual messaging shown on every card —
// tells the customer what happened, what comes next, and roughly when.
const STATUS_CONTEXT = {
    'Pending': {
        icon:     '📋',
        done:     'Your request has been received.',
        next:     'Our team will review and confirm it shortly.',
        eta:      'Usually within 1 business day.',
        ctxClass: 'ctx-pending',
    },
    'Accepted': {
        icon:     '✅',
        done:     "Great news — we've accepted your pickup request!",
        next:     "We're arranging your pickup. Expect a call to confirm the time.",
        eta:      'Pickup typically scheduled within 2–3 days.',
        ctxClass: 'ctx-accepted',
    },
    'Pickup Scheduled': {
        icon:     '📅',
        done:     'Your pickup date and time are confirmed.',
        next:     'Our team will arrive at your address at the agreed slot.',
        eta:      'Be ready — keep the items accessible at your door.',
        ctxClass: 'ctx-scheduled',
    },
    'Completed': {
        icon:     '🎉',
        done:     'Your e-waste has been collected and responsibly recycled.',
        next:     'Reward points have been credited to your account.',
        eta:      null,
        ctxClass: 'ctx-completed',
    },
    'Cancelled': {
        icon:     '❌',
        done:     'This pickup request was cancelled.',
        next:     "You can schedule a new pickup anytime — we’re here when you’re ready.",
        eta:      null,
        ctxClass: 'ctx-cancelled',
    },
};

function buildStatusContext(status) {
    const ctx = STATUS_CONTEXT[status];
    if (!ctx) return '';
    return `
        <div class="status-context ${ctx.ctxClass}">
            <span class="sc-icon">${ctx.icon}</span>
            <div class="sc-body">
                <p class="sc-done">${ctx.done}</p>
                <p class="sc-next">&#8594;&nbsp;${ctx.next}</p>
                ${ctx.eta ? `<p class="sc-eta">&#9201;&nbsp;${ctx.eta}</p>` : ''}
            </div>
        </div>`;
}

// Short labels for filter tab text (data-filter values stay as backend statuses)
const FILTER_TAB_LABELS = {
    'All':             'All',
    'Pending':         'Received',
    'Accepted':        'Confirmed',
    'Pickup Scheduled':'Scheduled',
    'Completed':       'Recycled',
    'Cancelled':       'Cancelled',
};

// ─── State ────────────────────────────────────────────────────────────────────
let allRequests     = [];      // full unfiltered list from last successful fetch
let currentUserName = '';      // user's name

// ─── DOM references ───────────────────────────────────────────────────────────
const stateLoading    = document.getElementById('state-loading');
const stateFirstTime  = document.getElementById('state-first-time');
const stateEmpty      = document.getElementById('state-empty');
const stateError      = document.getElementById('state-error');
const stateResults    = document.getElementById('state-results');
const errorDetail     = document.getElementById('error-detail');

// ─── Filter dropdown refs (must be module-level so applyFilter/updateFilterCounts can use them) ───
const filterDropdown  = document.getElementById('filter-dropdown');
const filterLabel     = document.getElementById('filter-label');

const statTotal      = document.getElementById('stat-total');
const statActive     = document.getElementById('stat-active');
const statPoints     = document.getElementById('stat-points');

// Certificate modal elements
const certOverlay    = document.getElementById('cert-overlay');
const certName       = document.getElementById('cert-name');
const certCategory   = document.getElementById('cert-category');
const certDevices    = document.getElementById('cert-devices');
const certPoints     = document.getElementById('cert-points');
const certReqId      = document.getElementById('cert-req-id');
const certDate       = document.getElementById('cert-date');
const certPaper      = document.getElementById('cert-paper');

// ─── Auth auto-load ───────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    if (typeof injectNavbar === 'function') {
        injectNavbar('track');
    }

    const user = typeof getUser === 'function' ? getUser() : null;
    if (!user || !user.phone_number) {
        window.location.href = 'index.html#login';
        return;
    }
    
    currentUserName = user.full_name || user.phone_number;
    const subtitleEl = document.getElementById('hero-subtitle');
    if (subtitleEl) subtitleEl.textContent = `Loading your pickups…`;
    fetchByPhone(user.phone_number, true);
});

// ─── Event listeners ──────────────────────────────────────────────────────────

// Wrap all event listeners in DOMContentLoaded to ensure DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    // Filter dropdown toggle
    const filterToggleBtn = document.getElementById('filter-toggle-btn');

    if (filterToggleBtn && filterDropdown) {
        filterToggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            filterDropdown.classList.toggle('hidden');
            filterToggleBtn.classList.toggle('active');
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!filterToggleBtn.contains(e.target) && !filterDropdown.contains(e.target)) {
                filterDropdown.classList.add('hidden');
                filterToggleBtn.classList.remove('active');
            }
        });

        // Filter option clicks
        filterDropdown.querySelectorAll('.filter-option').forEach(btn => {
    btn.addEventListener('click', () => {
        const filterValue = btn.dataset.filter;

        // Update active state
        filterDropdown.querySelectorAll('.filter-option').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        // Update label
        const labelMap = {
            'All': 'All Requests',
            'Pending': '📬 Received',
            'Accepted': '✅ Confirmed',
            'Pickup Scheduled': '📅 Scheduled',
            'Completed': '♻️ Recycled',
            'Cancelled': '✕ Cancelled'
        };
        filterLabel.textContent = labelMap[filterValue] || 'All Requests';

        // Close dropdown
        filterDropdown.classList.add('hidden');
        filterToggleBtn.classList.remove('active');

            // Apply filter
            applyFilter(filterValue);
        });
        }); // closes forEach
    }
});

document.addEventListener('DOMContentLoaded', () => {
    const retryBtn = document.getElementById('retry-btn');
    if (retryBtn) retryBtn.addEventListener('click', () => window.location.reload());

    const certCloseBtn = document.getElementById('cert-close-btn');
    const certDownloadBtn = document.getElementById('cert-download-btn');
    const certShareBtn = document.getElementById('cert-share-btn');

    if (certCloseBtn) certCloseBtn.addEventListener('click', closeCertificate);
    if (certDownloadBtn) certDownloadBtn.addEventListener('click', downloadCertificate);
    if (certShareBtn) certShareBtn.addEventListener('click', shareCertificate);

    const resultsEl = document.getElementById('state-results');
    if (resultsEl) {
        resultsEl.addEventListener('click', e => {
            const card = e.target.closest('.request-card');
            if (card && card.dataset.reqId) {
                selectRequest(parseInt(card.dataset.reqId));
            }

            const certBtn   = e.target.closest('.cert-open-btn');
            const dlBtn     = e.target.closest('.cert-card-download-btn');
            const shareBtn  = e.target.closest('.cert-share-btn');
            const cancelBtn = e.target.closest('.cancel-req-btn');
            const editBtn   = e.target.closest('.edit-req-btn');
            const reschedBtn = e.target.closest('.reschedule-req-btn');
            const reschedActiveBtn = e.target.closest('.reschedule-active-req-btn');
            const rebookBtn  = e.target.closest('.rebook-req-btn');

            if (certBtn) {
                const req = allRequests.find(r => r.id === parseInt(certBtn.dataset.reqId));
                if (req) openCertificate(req);
            } else if (dlBtn) {
                const req = allRequests.find(r => r.id === parseInt(dlBtn.dataset.reqId));
                if (req) {
                    openCertificate(req);
                    setTimeout(downloadCertificate, 150); // allow DOM to update
                }
            } else if (shareBtn) {
                const req = allRequests.find(r => r.id === parseInt(shareBtn.dataset.reqId));
                if (req) {
                    openCertificate(req);
                    setTimeout(shareCertificate, 150); // allow DOM to update
                }
            } else if (cancelBtn) {
                openCancelModal(parseInt(cancelBtn.dataset.reqId));
            } else if (editBtn) {
                window.location.href = 'schedule.html?edit=' + editBtn.dataset.reqId;
            } else if (reschedActiveBtn) {
                openRescheduleModal(parseInt(reschedActiveBtn.dataset.reqId));
            } else if (reschedBtn) {
                window.location.href = 'schedule.html?reschedule=' + reschedBtn.dataset.reqId;
            } else if (rebookBtn) {
                window.location.href = 'schedule.html?rebook=' + rebookBtn.dataset.reqId;
            }
        });
    }

    if (certOverlay) {
        certOverlay.addEventListener('click', e => {
            if (e.target === certOverlay) closeCertificate();
        });
    }
});

// ─── Cancel modal ─────────────────────────────────────────────────────────────

const cancelOverlay   = document.getElementById('cancel-overlay');
const cancelReason    = document.getElementById('cancel-reason');
const cancelKeepBtn   = document.getElementById('cancel-keep-btn');
const cancelConfirmBtn = document.getElementById('cancel-confirm-btn');
let   pendingCancelId  = null;

function openCancelModal(reqId) {
    pendingCancelId       = reqId;
    cancelReason.value    = '';
    cancelOverlay.classList.remove('hidden');
    cancelReason.focus();
}

function closeCancelModal() {
    cancelOverlay.classList.add('hidden');
    pendingCancelId = null;
}

cancelKeepBtn.addEventListener('click', closeCancelModal);
cancelOverlay.addEventListener('click', e => {
    if (e.target === cancelOverlay) closeCancelModal();
});

cancelConfirmBtn.addEventListener('click', async () => {
    if (pendingCancelId === null) return;

    const id     = pendingCancelId;
    const reason = cancelReason.value.trim();

    cancelConfirmBtn.disabled     = true;
    cancelConfirmBtn.textContent  = 'Cancelling…';

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);

    try {
        const callingUser = typeof getUser === 'function' ? getUser() : null;
        const res = await fetch(`${API_BASE}/api/requests/${id}/cancel`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                phone_number: (callingUser?.phone_number || '').replace(/\D/g, ''),
                reason: reason || null,
            }),
            signal: controller.signal
        });
        clearTimeout(timeoutId);
        if (!res.ok) throw new Error(`Server returned ${res.status}`);

        if (reason) localStorage.setItem(`eco_cancel_reason_${id}`, reason);

        allRequests = allRequests.map(r => r.id === id ? { ...r, status: 'Cancelled' } : r);
        closeCancelModal();
        updateFilterCounts(allRequests);
        renderResults(allRequests, sumCompletedPoints(allRequests));
        
        showToast('Request Cancelled Successfully', 'success');
    } catch (err) {
        clearTimeout(timeoutId);
        const errEl = document.createElement('p');
        errEl.style.cssText = 'color:#f87171;font-size:0.9rem;margin-top:10px;text-align:center';
        errEl.textContent = err.name === 'AbortError' 
            ? 'Server took too long. Please try again.' 
            : 'Could not cancel — please try again.';
            
        showToast(errEl.textContent, 'error');
            
        cancelConfirmBtn.parentElement.appendChild(errEl);
        setTimeout(() => errEl.remove(), 3000);
    } finally {
        cancelConfirmBtn.disabled    = false;
        cancelConfirmBtn.textContent = 'Yes, Cancel';
    }
});

document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        if (!certOverlay.classList.contains('hidden'))   closeCertificate();
        if (!cancelOverlay.classList.contains('hidden')) closeCancelModal();
    }
});

// ─── Main Logic ─────────────────────────────────────────────────────────────

// ─── API: fetch by phone ──────────────────────────────────────────────────────

async function fetchByPhone(phone, isAutoLoad = false) {
    startLoading();
    const coldStart = showColdStartHint();
    
    // Set a 15 second timeout — generous enough for a cold-start Render backend
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    try {
        const response = await fetch(
            `${API_BASE}/api/requests/track?phone=${encodeURIComponent(phone)}`,
            { signal: controller.signal }
        );
        clearTimeout(timeoutId);
        clearColdStartHint(coldStart);

        if (response.status === 404) {
            showState(isAutoLoad ? 'first-time' : 'empty');
            return;
        }
        if (!response.ok) throw new Error(`Server returned status ${response.status}.`);

        const data = await response.json();
        let requests, totalPoints;

        if (Array.isArray(data)) {
            requests        = data;
            currentUserName = '';
        } else {
            requests        = data.requests || [];
            currentUserName = data.user ? data.user.full_name : '';
        }

        if (requests.length === 0) {
            showState(isAutoLoad ? 'first-time' : 'empty');
            return;
        }

        allRequests = requests;
        totalPoints = sumCompletedPoints(allRequests);

        updateFilterCounts(allRequests);
        resetActiveFilter();
        // filterTabs no longer exists (replaced with filter-dropdown)
        renderResults(allRequests, totalPoints);
        showState('results');

    } catch (err) {
        clearTimeout(timeoutId);
        clearColdStartHint(coldStart);
        
        // Handle timeout specifically
        let displayErr = err;
        if (err.name === 'AbortError') {
            displayErr = new Error('The server is taking too long to respond. Please try again later.');
        }
        
        showFetchError(displayErr);
    }
}



// ─── Filter ───────────────────────────────────────────────────────────────────

function applyFilter(filter) {
    // Update filter options active state
    filterDropdown.querySelectorAll('.filter-option').forEach(b =>
        b.classList.toggle('active', b.dataset.filter === filter)
    );

    const filtered = filter === 'All'
        ? allRequests
        : allRequests.filter(r => r.status === filter);

    const activeList = document.getElementById('active-list');
    const pastContainer = document.getElementById('past-list-container');
    const pastList = document.getElementById('past-list');

    if (!activeList) return;

    activeList.innerHTML = '';
    pastList.innerHTML = '';

    if (filtered.length === 0) {
        activeList.innerHTML = `
            <div class="state-box" style="padding:30px 20px">
                <div class="empty-illustration" style="margin:0 auto 16px">&#128237;</div>
                <p class="state-title">No ${escHtml(filter)} Requests</p>
                <p>Switch to another filter to see more.</p>
            </div>`;
        pastContainer.classList.add('hidden');
        return;
    }

    const activeFiltered = filtered.filter(r => r.status === 'Pending' || r.status === 'Accepted' || r.status === 'Pickup Scheduled');
    const pastFiltered = filtered.filter(r => r.status === 'Completed' || r.status === 'Cancelled');

    activeFiltered.forEach((req, i) => activeList.appendChild(buildCard(req, i)));
    
    if (pastFiltered.length > 0) {
        pastContainer.classList.remove('hidden');
        pastFiltered.forEach((req, i) => pastList.appendChild(buildCard(req, i)));
    } else {
        pastContainer.classList.add('hidden');
    }

    // Auto-select first request in the filtered list
    if (activeFiltered.length > 0) {
        selectRequest(activeFiltered[0].id);
    } else if (pastFiltered.length > 0) {
        selectRequest(pastFiltered[0].id);
    } else {
        const defaultState = document.getElementById('tracker-default-state');
        const activeState = document.getElementById('tracker-active-state');
        if (defaultState) defaultState.classList.remove('hidden');
        if (activeState) activeState.classList.add('hidden');
    }
}

function updateFilterCounts(requests) {
    const counts = {
        All: requests.length,
        Pending: 0,
        Accepted: 0,
        'Pickup Scheduled': 0,
        Completed: 0,
        Cancelled: 0,
    };
    requests.forEach(r => { if (r.status in counts) counts[r.status]++; });

    // Update filter option counts
    filterDropdown.querySelectorAll('.filter-option').forEach(btn => {
        const f     = btn.dataset.filter;
        const label = FILTER_TAB_LABELS[f] || f;
        const count = f in counts ? counts[f] : 0;
        btn.textContent = `${f === 'All' ? '✓ All Requests' : (f === 'Pending' ? '📬 Received' : f === 'Accepted' ? '✅ Confirmed' : f === 'Pickup Scheduled' ? '📅 Scheduled' : f === 'Completed' ? '♻️ Recycled' : f === 'Cancelled' ? '✕ Cancelled' : label)}`;
    });
}

function resetActiveFilter() {
    filterDropdown.querySelectorAll('.filter-option').forEach(b =>
        b.classList.toggle('active', b.dataset.filter === 'All')
    );
    filterLabel.textContent = 'All Requests';
}

// ─── Render helpers ───────────────────────────────────────────────────────────

function renderResults(requests, totalPoints) {
    statTotal.textContent = requests.length;

    // "Active" = any in-progress status (not yet completed or cancelled)
    const activeRequests = requests.filter(r =>
        r.status === 'Pending' || r.status === 'Accepted' || r.status === 'Pickup Scheduled'
    );
    const pastRequests = requests.filter(r =>
        r.status === 'Completed' || r.status === 'Cancelled'
    );
    
    if (statActive) statActive.textContent = activeRequests.length;
    
    const storedUser = JSON.parse(localStorage.getItem('eco_user')) || {};
    const realPoints = storedUser.total_points || 0;
    const pendingPoints = activeRequests.reduce((sum, r) => sum + (r.estimated_points || 0), 0);
    
    statPoints.innerHTML = `${realPoints.toLocaleString()} <span style="font-size: 0.75rem; color: var(--color-text-secondary); display: block; margin-top: 4px;">+${pendingPoints} pts pending</span>`;

    const activeList = document.getElementById('active-list');
    const pastContainer = document.getElementById('past-list-container');
    const pastList = document.getElementById('past-list');

    if (!activeList) return;

    activeList.innerHTML = '';
    pastList.innerHTML = '';

    activeRequests.forEach((req, i) => activeList.appendChild(buildCard(req, i)));

    if (pastRequests.length > 0) {
        pastContainer.classList.remove('hidden');
        pastRequests.forEach((req, i) => pastList.appendChild(buildCard(req, i)));
    } else {
        pastContainer.classList.add('hidden');
    }

    // Auto-select first request
    if (activeRequests.length > 0) {
        selectRequest(activeRequests[0].id);
    } else if (pastRequests.length > 0) {
        selectRequest(pastRequests[0].id);
    } else {
        const defaultState = document.getElementById('tracker-default-state');
        const activeState = document.getElementById('tracker-active-state');
        if (defaultState) defaultState.classList.remove('hidden');
        if (activeState) activeState.classList.add('hidden');
    }
}

function buildCard(req, index) {
    const card = document.createElement('div');
    card.className = 'request-card';
    card.dataset.reqId = req.id;
    card.style.animationDelay = `${index * 0.07}s`;

    const icon       = CATEGORY_ICONS[req.category] || '♻️';
    const quantity   = req.estimated_quantity ? `× ${req.estimated_quantity}` : '';
    const recurringBadge = (req.recurring_plan && req.recurring_plan !== 'One Time') 
        ? `<span style="font-size: 0.75rem; background: rgba(16,185,129,0.15); color: #34d399; padding: 2px 6px; border-radius: 4px; border: 1px solid rgba(16,185,129,0.3); margin-left: 6px;">&#128257; ${escHtml(req.recurring_plan)}</span>` 
        : '';
    const badgeClass = getBadgeClass(req.status);
    const { ptsText, ptsCls } = buildPointsDisplay(req);

    const booking  = getLocalBooking(req.id);
    const prefDate = req.preferred_date || booking?.preferred_date || null;
    const timeSlot = req.time_slot      || booking?.time_slot      || null;
    const slotLine = (prefDate || timeSlot)
        ? `<div class="card-detail">
               <span class="detail-icon">&#128197;</span>
               <span>${prefDate ? escHtml(prefDate) : ''}${prefDate && timeSlot ? ' &bull; ' : ''}${timeSlot ? escHtml(timeSlot) : ''}</span>
           </div>`
        : '';

    const rescheduledBadge = req.is_rescheduled && req.status !== 'Cancelled' ? `<div style="display:inline-flex; align-items:center; margin-left: 8px; font-size: 0.75rem; padding: 2px 8px; background: rgba(16,185,129,0.1); color: var(--color-primary); border-radius: 12px; border: 1px solid rgba(16,185,129,0.2);">&#128260; Rescheduled</div>` : '';

    if (req.status === 'Completed') {
        card.classList.add('completed-celebration-card');
    }

    card.innerHTML = `
        <div class="card-header">
            <div class="card-category">
                <span class="category-icon">${icon}</span>
                <span>${escHtml(req.category)} ${quantity}${recurringBadge}</span>
            </div>
            <div style="display:flex; align-items:center;">
                <span class="status-badge ${badgeClass}">${escHtml(FRIENDLY_STATUS[req.status] || req.status)}</span>
                ${rescheduledBadge}
            </div>
        </div>

        <div class="card-detail">
            <span class="detail-icon">📍</span>
            <span>${escHtml(req.address)}</span>
        </div>

        ${slotLine}

        <div class="card-footer" style="display:flex; justify-content:space-between; align-items:center;">
            <span class="request-id">Request #${req.id}</span>
            <span class="pts-display ${ptsCls}">${ptsText}</span>
        </div>
    `;

    return card;
}

function buildTimeline(status) {
    if (status === 'Cancelled') {
        return `<div class="tl-cancelled">&#10005; Request Cancelled</div>`;
    }

    const pos = STATUS_POSITION[status] ?? 0;
    let html  = '<div class="timeline">';

    STATUS_STEPS.forEach((step, i) => {
        const isDone    = i < pos;
        const isCurrent = i === pos;
        const cls       = isDone ? 'done' : isCurrent ? 'current' : '';

        html += `<div class="tl-step ${cls}">
            <div class="tl-dot"></div>
            <div class="tl-label">${FRIENDLY_STEPS[i]}</div>
        </div>`;

        if (i < STATUS_STEPS.length - 1) {
            html += `<div class="tl-line ${isDone ? 'done' : ''}"></div>`;
        }
    });

    return html + '</div>';
}

function buildPointsDisplay(req) {
    const pts = (req.estimated_points || 0).toLocaleString();
    switch (req.status) {
        case 'Completed':        return { ptsText: `✓ ${pts} pts earned`,       ptsCls: 'pts-earned'   };
        case 'Cancelled':        return { ptsText: 'Request cancelled',          ptsCls: 'pts-none'     };
        case 'Pickup Scheduled': return { ptsText: `~${pts} pts — pickup soon`,  ptsCls: 'pts-estimate' };
        case 'Accepted':         return { ptsText: `~${pts} pts — accepted`,     ptsCls: 'pts-estimate' };
        default:                 return { ptsText: `~${pts} pts estimated`,      ptsCls: 'pts-estimate' };
    }
}

function getBadgeClass(status) {
    switch (status) {
        case 'Completed':        return 'badge-completed';
        case 'Cancelled':        return 'badge-cancelled';
        case 'Accepted':         return 'badge-accepted';
        case 'Pickup Scheduled': return 'badge-scheduled';
        default:                 return 'badge-pending';
    }
}

// ─── Skeleton loading ─────────────────────────────────────────────────────────

function renderSkeletons() {
    const wrap = document.createElement('div');
    wrap.className = 'skeleton-wrap';
    wrap.innerHTML = [1, 2, 3].map(() => `
        <div class="skeleton-card">
            <div class="skel-row">
                <div class="skel-line" style="width:45%"></div>
                <div class="skel-badge"></div>
            </div>
            <div class="skel-line" style="width:78%;margin-bottom:8px"></div>
            <div class="skel-tl">
                <div class="skel-dot"></div><div class="skel-dash"></div>
                <div class="skel-dot"></div><div class="skel-dash"></div>
                <div class="skel-dot"></div><div class="skel-dash"></div>
                <div class="skel-dot"></div>
            </div>
            <div class="skel-row" style="margin:0;padding-top:14px;border-top:1px solid rgba(255,255,255,0.06)">
                <div class="skel-line" style="width:28%"></div>
                <div class="skel-line" style="width:32%"></div>
            </div>
        </div>
    `).join('');

    stateLoading.innerHTML = '';
    stateLoading.appendChild(wrap);
}

// ─── Certificate ──────────────────────────────────────────────────────────────

function openCertificate(req) {
    const user    = typeof getUser === 'function' ? getUser() : null;
    const name    = currentUserName || (user && user.full_name) || 'Valued Recycler';
    const pts     = (req.estimated_points || 0).toLocaleString();
    const qty     = req.estimated_quantity || 1;
    const dateStr = req.submitted_at
        ? new Date(req.submitted_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
        : new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

    if (certName) certName.textContent = name;
    if (certCategory) certCategory.textContent = req.category;
    if (certDevices) certDevices.textContent = qty;
    if (certPoints) certPoints.textContent = pts;
    if (certReqId) certReqId.textContent = req.id;
    if (certDate) certDate.textContent = dateStr;

    certOverlay.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
}

function closeCertificate() {
    certOverlay.classList.add('hidden');
    document.body.style.overflow = '';
}

async function generateCertificateBlob() {
    if (!window.html2canvas) {
        throw new Error("html2canvas not loaded");
    }
    const canvas = await html2canvas(certPaper, {
        scale: 2, // High resolution
        useCORS: true,
        backgroundColor: '#0a192f'
    });
    return new Promise((resolve) => {
        canvas.toBlob(blob => resolve(blob), 'image/png');
    });
}

async function shareCertificate() {
    try {
        const shareBtn = document.getElementById('cert-share-btn');
        const originalText = shareBtn.innerHTML;
        shareBtn.innerHTML = '&#8987; Preparing...';
        shareBtn.disabled = true;

        const blob = await generateCertificateBlob();
        const file = new File([blob], `eco-collect-certificate-${certReqId.textContent}.png`, { type: 'image/png' });

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
                title: 'Chakra Certificate',
                text: 'I just recycled my e-waste and earned Eco-Points! 🌍♻️',
                files: [file]
            });
        } else {
            // Fallback: download the file and show toast
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = file.name;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            if (typeof showToast === 'function') {
                showToast('Certificate downloaded! Sharing not supported on this device.', 'success');
            } else {
                alert('Certificate downloaded! Sharing not supported on this device.');
            }
        }
        
        shareBtn.innerHTML = originalText;
        shareBtn.disabled = false;
    } catch (err) {
        console.error("Error sharing certificate:", err);
        const shareBtn = document.getElementById('cert-share-btn');
        shareBtn.innerHTML = '&#10150; Share';
        shareBtn.disabled = false;
        
        if (typeof showToast === 'function') {
            showToast('Failed to prepare certificate.', 'error');
        }
    }
}

async function downloadCertificate() {
    try {
        const dlBtn = document.getElementById('cert-download-btn');
        const originalText = dlBtn.innerHTML;
        dlBtn.innerHTML = '&#8987; Generating...';
        dlBtn.disabled = true;

        const blob = await generateCertificateBlob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `eco-collect-certificate-${certReqId.textContent}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        dlBtn.innerHTML = originalText;
        dlBtn.disabled = false;
    } catch (err) {
        console.error("Error downloading certificate:", err);
        // Fallback to window.print if html2canvas fails
        window.print();
        const dlBtn = document.getElementById('cert-download-btn');
        dlBtn.innerHTML = '&#11015;&#65039; Download';
        dlBtn.disabled = false;
    }
}

// ─── State helpers ─────────────────────────────────────────────────────────────

function startLoading() {
    renderSkeletons();
    showState('loading');
}

function showFetchError(err) {
    console.error('Track fetch error:', err);
    errorDetail.textContent = err.message === 'Failed to fetch'
        ? 'Cannot connect to the server. Make sure the backend is running and try again.'
        : `Error: ${err.message}`;
    showState('error');
}

function showState(state) {
    stateLoading.classList.add('hidden');
    stateFirstTime.classList.add('hidden');
    stateEmpty.classList.add('hidden');
    stateError.classList.add('hidden');
    stateResults.classList.add('hidden');

    switch (state) {
        case 'loading':    stateLoading.classList.remove('hidden');    break;
        case 'first-time': stateFirstTime.classList.remove('hidden');  break;
        case 'empty':      stateEmpty.classList.remove('hidden');      break;
        case 'error':      stateError.classList.remove('hidden');      break;
        case 'results':    stateResults.classList.remove('hidden');    break;
    }
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function sumCompletedPoints(requests) {
    return requests
        .filter(r => r.status === 'Completed')
        .reduce((total, r) => total + (r.estimated_points || 0), 0);
}

function getLocalBooking(reqId) {
    try { return JSON.parse(localStorage.getItem(`eco_booking_${reqId}`)) || null; }
    catch (_) { return null; }
}

function escHtml(str) {
    if (str == null) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function showToast(msg, type = 'success') {
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.classList.add('show'), 10);
    setTimeout(() => {
        t.classList.remove('show');
        setTimeout(() => t.remove(), 300);
    }, 3000);
}

// ─── Reschedule Active Modal ──────────────────────────────────────────────────

const rescheduleOverlay   = document.getElementById('reschedule-overlay');
const rescheduleDate      = document.getElementById('reschedule-date');
const rescheduleTime      = document.getElementById('reschedule-time');
const rescheduleKeepBtn   = document.getElementById('reschedule-cancel-btn');
const rescheduleConfirmBtn = document.getElementById('reschedule-confirm-btn');
const rescheduleError     = document.getElementById('reschedule-error');
let   pendingRescheduleId  = null;

function openRescheduleModal(reqId) {
    pendingRescheduleId       = reqId;
    rescheduleDate.value      = '';
    rescheduleTime.value      = '';
    if (rescheduleError) rescheduleError.style.display = 'none';
    if (rescheduleOverlay) rescheduleOverlay.classList.remove('hidden');
}

function closeRescheduleModal() {
    if (rescheduleOverlay) rescheduleOverlay.classList.add('hidden');
    pendingRescheduleId = null;
}

if (rescheduleKeepBtn) {
    rescheduleKeepBtn.addEventListener('click', closeRescheduleModal);
}
if (rescheduleOverlay) {
    rescheduleOverlay.addEventListener('click', e => {
        if (e.target === rescheduleOverlay) closeRescheduleModal();
    });
}

if (rescheduleConfirmBtn) {
    rescheduleConfirmBtn.addEventListener('click', async () => {
        if (pendingRescheduleId === null) return;

        const id       = pendingRescheduleId;
        const prefDate = rescheduleDate.value;
        const timeSlot = rescheduleTime.value;

        if (!prefDate || !timeSlot) {
            rescheduleError.textContent = 'Please select both date and time.';
            rescheduleError.style.display = 'block';
            return;
        }

        rescheduleConfirmBtn.disabled     = true;
        rescheduleConfirmBtn.textContent  = 'Updating…';
        rescheduleError.style.display     = 'none';

        try {
            const callingUser = typeof getUser === 'function' ? getUser() : null;
            const res = await fetch(`${API_BASE}/api/requests/${id}/reschedule`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    phone_number: (callingUser?.phone_number || '').replace(/\D/g, ''),
                    preferred_date: prefDate,
                    time_slot: timeSlot
                })
            });
            
            if (!res.ok) {
                const errData = await res.json().catch(() => ({}));
                throw new Error(errData.detail || 'Failed to reschedule request.');
            }

            allRequests = allRequests.map(r => r.id === id ? { ...r, preferred_date: prefDate, time_slot: timeSlot, is_rescheduled: true } : r);
            closeRescheduleModal();
            updateFilterCounts(allRequests);
            renderResults(allRequests, sumCompletedPoints(allRequests));
            
            showToast('Request Rescheduled Successfully', 'success');
        } catch (err) {
            rescheduleError.textContent = err.message || 'Something went wrong. Please try again.';
            rescheduleError.style.display = 'block';
        } finally {
            rescheduleConfirmBtn.disabled     = false;
            rescheduleConfirmBtn.textContent  = 'Confirm';
        }
    });
}

function selectRequest(reqId) {
    const req = allRequests.find(r => r.id === reqId);
    if (!req) return;

    // Highlight card in UI
    document.querySelectorAll('.request-card').forEach(c => {
        c.classList.toggle('selected', parseInt(c.dataset.reqId) === reqId);
    });

    // Show sidebar active state
    const defaultState = document.getElementById('tracker-default-state');
    const activeState = document.getElementById('tracker-active-state');
    if (defaultState) defaultState.classList.add('hidden');
    if (activeState) activeState.classList.remove('hidden');

    // Update Category & Request ID
    const catEl = document.getElementById('sidebar-category');
    if (catEl) {
        const icon = CATEGORY_ICONS[req.category] || '♻️';
        const subCatStr = req.sub_category ? ` (${escHtml(req.sub_category)})` : '';
        catEl.innerHTML = `${icon} ${escHtml(req.category)}${subCatStr}`;
    }

    const reqIdEl = document.getElementById('sidebar-req-id');
    if (reqIdEl) reqIdEl.textContent = `Request #${req.id}`;

    const badgeEl = document.getElementById('sidebar-status-badge');
    if (badgeEl) {
        badgeEl.className = `status-badge ${getBadgeClass(req.status)}`;
        badgeEl.textContent = FRIENDLY_STATUS[req.status] || req.status;
    }

    // Timeline Rendering
    const timelineEl = document.getElementById('sidebar-timeline');
    if (timelineEl) {
        if (req.status === 'Cancelled') {
            timelineEl.innerHTML = `<div class="tl-cancelled">&#10005; Request Cancelled</div>`;
        } else {
            const pos = STATUS_POSITION[req.status] ?? 0;
            let tlHtml = '<div class="sidebar-timeline">';
            
            // Detailed vertical milestone steps
            const milestoneTitles = [
                'Request Received',
                'Request Confirmed',
                'Pickup Scheduled',
                'Recycled Successfully'
            ];
            const milestoneDescs = [
                'We have logged your pickup request and it is awaiting review.',
                'Our team has accepted your request and is scheduling a pickup agent.',
                'A pickup agent is assigned and will arrive during your preferred slot.',
                'Your devices have been safely recycled and points credited to your account.'
            ];

            STATUS_STEPS.forEach((step, i) => {
                const isCompleted = i < pos;
                const isCurrent = i === pos;
                const cls = isCompleted ? 'completed' : (isCurrent ? 'current' : 'pending');
                
                tlHtml += `
                    <div class="sidebar-timeline-step ${cls}">
                        <div class="sidebar-timeline-dot"></div>
                        <div class="sidebar-timeline-content">
                            <div class="sidebar-timeline-title">${milestoneTitles[i]}</div>
                            <div class="sidebar-timeline-desc">${milestoneDescs[i]}</div>
                        </div>
                    </div>
                `;
            });
            
            tlHtml += '</div>';
            timelineEl.innerHTML = tlHtml + buildStatusContext(req.status);
        }
    }

    // Meta Block Rendering
    const metaEl = document.getElementById('sidebar-meta');
    if (metaEl) {
        const booking = getLocalBooking(req.id);
        const prefDate = req.preferred_date || booking?.preferred_date || 'N/A';
        const timeSlot = req.time_slot || booking?.time_slot || 'N/A';
        const points = (req.estimated_points || 0).toLocaleString();
        
        // Format date nicely
        let formattedDate = prefDate;
        try {
            if (prefDate !== 'N/A') {
                const [y, m, d] = prefDate.split('-');
                formattedDate = new Date(Number(y), Number(m) - 1, Number(d))
                    .toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
            }
        } catch (e) {}

        metaEl.innerHTML = `
            <div class="sidebar-meta-row">
                <span class="sidebar-meta-label">Quantity</span>
                <span class="sidebar-meta-value">${req.estimated_quantity || 1} units</span>
            </div>
            <div class="sidebar-meta-row">
                <span class="sidebar-meta-label">Schedule Slot</span>
                <span class="sidebar-meta-value">${escHtml(formattedDate)} &bull; ${escHtml(timeSlot)}</span>
            </div>
            <div class="sidebar-meta-row">
                <span class="sidebar-meta-label">Address</span>
                <span class="sidebar-meta-value">${escHtml(req.address)}</span>
            </div>
            <div class="sidebar-meta-row">
                <span class="sidebar-meta-label">Eco-Points</span>
                <span class="sidebar-meta-value" style="color: var(--color-primary); font-weight: 700;">🏆 ${points} pts</span>
            </div>
        `;
    }

    // Actions Block Rendering
    const actionsEl = document.getElementById('sidebar-actions');
    if (actionsEl) {
        let actionButtonsHtml = '';
        
        if (req.status === 'Completed') {
            actionButtonsHtml += `
                <button class="cert-open-btn btn btn-primary btn-full" data-req-id="${req.id}">📜 View Certificate</button>
                <button class="cert-card-download-btn btn btn-secondary btn-full" data-req-id="${req.id}">⬇️ Download PDF</button>
                <button class="rebook-req-btn btn btn-outline btn-full" data-req-id="${req.id}">📋 Re-book Pickup</button>
            `;
        } else if (req.status === 'Cancelled') {
            actionButtonsHtml += `
                <button class="rebook-req-btn btn btn-primary btn-full" data-req-id="${req.id}">📋 Re-book Pickup</button>
            `;
        } else {
            // Active
            if (req.status === 'Pending') {
                actionButtonsHtml += `
                    <button class="edit-req-btn btn btn-primary btn-full" data-req-id="${req.id}">✏️ Edit Details</button>
                    <button class="cancel-req-btn btn btn-destructive btn-full" data-req-id="${req.id}">✕ Cancel Request</button>
                `;
            }
            if (!req.is_rescheduled) {
                actionButtonsHtml += `
                    <button class="reschedule-active-req-btn btn btn-secondary btn-full" data-req-id="${req.id}">📅 Reschedule Slot</button>
                `;
            }
        }
        
        actionsEl.innerHTML = actionButtonsHtml;
    }

    // Scroll to the journey tracker on mobile
    if (window.innerWidth <= 1024) {
        const trackerCard = document.getElementById('journey-tracker-card');
        if (trackerCard) {
            trackerCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }
}
