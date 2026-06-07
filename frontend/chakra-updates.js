// Chakra Platform - Universal Updates

// Issue #7: Show name instead of phone in navbar
function updateNavbarDisplay() {
    const userPhone = localStorage.getItem('userPhone');
    const phoneEl = document.getElementById('schedule-phone') || document.getElementById('track-phone') || document.getElementById('user-name');
    
    if (phoneEl) {
        let displayName = userPhone || 'User';
        try {
            // Try getting from the unified auth user first
            const authUser = JSON.parse(localStorage.getItem('eco_user'));
            if (authUser && authUser.full_name) {
                displayName = authUser.full_name;
            } else if (userPhone) {
                // Fallback to legacy local profile
                const profile = JSON.parse(localStorage.getItem('profile_' + userPhone));
                if (profile && profile.name) {
                    displayName = profile.name;
                }
            }
        } catch (e) {}
        phoneEl.textContent = displayName;
    }
}

// Issue #6: Profile modal handling across pages
function handleProfileNavigation() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('openProfile') === 'true') {
        setTimeout(() => {
            const modal = document.getElementById('profile-modal');
            if (modal) {
                modal.classList.add('active');
                modal.querySelector('.modal-close')?.focus();
            }
            // Clean URL
            window.history.replaceState({}, document.title, window.location.pathname);
        }, 500);
    }
}

// Issue #8: Fix points display calculation
function calculateTotalPoints() {
    const allPickups = localStorage.getItem('allPickups');
    if (allPickups) {
        try {
            const pickups = JSON.parse(allPickups);
            return pickups
                .filter(p => p.status === 'Completed')
                .reduce((sum, p) => sum + (p.points || 0), 0);
        } catch (e) {
            return 0;
        }
    }
    return 0;
}

// Issue #4: Device-specific points system
const CHAKRA_POINTS = {
    'Mobile': { base: 200, recyclable: ['battery', 'screen', 'metal'] },
    'Laptop': { base: 500, recyclable: ['battery', 'screen', 'motherboard', 'harddrive'] },
    'Accessories': { base: 50, recyclable: ['connector', 'charger', 'cable'] },
    'Large Appliances': { 
        base: 1000, 
        recyclable: ['compressor', 'motor', 'wiring'],
        special: { 'Refrigerator': 1200, 'AC': 1100, 'Washing Machine': 1050 }
    }
};

function calculatePointsByDevice(category, subtype = null) {
    const device = CHAKRA_POINTS[category];
    if (!device) return 0;
    
    if (subtype && device.special && device.special[subtype]) {
        return device.special[subtype];
    }
    return device.base;
}

async function fetchAndDisplayPoints() {
    const pointsDisplays = document.querySelectorAll('#points-display, #total-points, #nav-points, .total-points');
    if (pointsDisplays.length === 0) return;

    let points = 0;
    
    // First try getting real points from the backend
    try {
        const storedUser = JSON.parse(localStorage.getItem('eco_user')) || {};
        const token = storedUser.token; // read auth token from eco_user
        if (token) {
            const apiBase = (typeof API_BASE !== 'undefined') ? API_BASE : '';
            const res = await fetch(`${apiBase}/api/auth/me`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const user = await res.json();
                points = user.total_points || 0; // Use total_points instead of reward_points
                storedUser.total_points = points;
                localStorage.setItem('eco_user', JSON.stringify(storedUser));
            } else {
                points = storedUser.total_points || calculateTotalPoints();
            }
        } else {
            points = calculateTotalPoints();
        }
    } catch (e) {
        points = calculateTotalPoints();
    }
    
    pointsDisplays.forEach(el => {
        if (!el.classList.contains('static-value')) { // Allow admin dashboard total to be static or handle differently
            el.textContent = points;
        }
    });

    updatePendingNavbarPoints();
}

async function updatePendingNavbarPoints() {
    const storedUser = JSON.parse(localStorage.getItem('eco_user')) || {};
    const token = storedUser.token;
    if (!token) return;

    try {
        const apiBase = (typeof API_BASE !== 'undefined') ? API_BASE : '';
        const res = await fetch(`${apiBase}/api/requests/track?phone=${encodeURIComponent(storedUser.phone_number || '')}`, {
            headers: { 'Authorization': `Bearer ${token}` }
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
    } catch (e) {
        console.error("Failed to update pending points:", e);
    }
}

// ─── Phase 2: Dynamic Modal Injections ──────────────────────────────────────

function ensureRewardsModalInjected() {
    if (document.getElementById('rewards-modal')) return;
    
    const modalHTML = `
    <div id="rewards-modal" class="modal">
        <div class="modal-content">
            <div class="modal-header">
                <h2>Your Rewards</h2>
                <button class="modal-close" onclick="closeModal('rewards-modal')">&times;</button>
            </div>
            <div class="modal-body">
                <div class="rewards-summary">
                    <h3>Current Balance: <span id="rewards-modal-points">0</span> points</h3>
                    <p>100 points = ₹10</p>
                </div>
                <div class="rewards-actions" style="margin-bottom: 1rem;">
                    <button class="btn btn-primary" onclick="showCashbackOptions()">Claim Cashback</button>
                    <button class="btn btn-secondary" onclick="showToast('Coupons coming soon!', 'info')">Get Coupons</button>
                </div>
                <div id="cashback-options" class="hidden" style="margin-top: 1rem; padding: 1rem; border: 1px solid var(--color-border-light); border-radius: 8px;">
                    <h4>Select Amount to Claim:</h4>
                    <div style="display: flex; gap: 8px; margin-top: 8px;">
                        <button class="btn btn-outline" onclick="claimRewards(100)">100 Points (₹10)</button>
                        <button class="btn btn-outline" onclick="claimRewards(500)">500 Points (₹50)</button>
                        <button class="btn btn-outline" onclick="claimRewards(1000)">1000 Points (₹100)</button>
                    </div>
                </div>
                <div id="rewards-history" style="margin-top: 2rem;">
                    <h3>Redemption History</h3>
                    <ul id="rewards-history-list" class="history-list" style="list-style: none; padding: 0;">
                        <li>Loading history...</li>
                    </ul>
                </div>
            </div>
        </div>
    </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

function ensureChatbotInjected() {
    if (document.getElementById('chatbot-widget')) return;

    const chatbotHTML = `
    <div id="chatbot-widget" class="chatbot-widget" style="position: fixed; bottom: 20px; right: 20px; z-index: 10000; display: flex; flex-direction: column; align-items: flex-end;">
        <div id="chatbot-panel" class="hidden" style="width: 320px; height: 400px; background: white; border: 1px solid var(--color-border-light); border-radius: var(--radius-lg); box-shadow: var(--shadow-lg); display: flex; flex-direction: column; margin-bottom: 12px; overflow: hidden;">
            <div style="background: var(--color-primary); color: white; padding: 12px; font-weight: bold; display: flex; justify-content: space-between;">
                <span>Support Chat</span>
                <button onclick="document.getElementById('chatbot-panel').classList.add('hidden')" style="background: none; border: none; color: white; cursor: pointer;">&times;</button>
            </div>
            <div id="chatbot-messages" style="flex: 1; padding: 12px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px;">
                <div style="align-self: flex-start; background: #f0f0f0; padding: 8px 12px; border-radius: 12px; max-width: 80%;">
                    Hi there! How can I help you today?
                </div>
                <div class="chatbot-quick-replies" style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px;">
                    <button class="btn btn-outline" style="font-size: 0.75rem; padding: 4px 8px;" onclick="sendChatbotMessage('Schedule a Pickup')">Schedule a Pickup</button>
                    <button class="btn btn-outline" style="font-size: 0.75rem; padding: 4px 8px;" onclick="sendChatbotMessage('Claim Cashback')">Claim Cashback</button>
                    <button class="btn btn-outline" style="font-size: 0.75rem; padding: 4px 8px;" onclick="sendChatbotMessage('Track my e-waste')">Track my e-waste</button>
                    <button class="btn btn-outline" style="font-size: 0.75rem; padding: 4px 8px;" onclick="sendChatbotMessage('Secure Data Wiping')">Secure Data Wiping</button>
                </div>
            </div>
            <div style="padding: 8px; border-top: 1px solid #ccc; display: flex;">
                <input type="text" id="chatbot-input" placeholder="Type a message..." style="flex: 1; padding: 6px; border: 1px solid #ccc; border-radius: 4px;">
                <button onclick="sendChatbotInput()" class="btn btn-primary" style="margin-left: 6px; padding: 6px 12px;">Send</button>
            </div>
        </div>
        <button id="chatbot-toggle" class="btn btn-primary" style="border-radius: 50%; width: 56px; height: 56px; display: flex; justify-content: center; align-items: center; box-shadow: var(--shadow-lg); font-size: 1.5rem;">
            💬
        </button>
    </div>
    `;
    document.body.insertAdjacentHTML('beforeend', chatbotHTML);

    document.getElementById('chatbot-toggle').addEventListener('click', () => {
        document.getElementById('chatbot-panel').classList.toggle('hidden');
    });

    document.getElementById('chatbot-input').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendChatbotInput();
    });
}

function sendChatbotInput() {
    const input = document.getElementById('chatbot-input');
    const msg = input.value.trim();
    if (msg) {
        sendChatbotMessage(msg);
        input.value = '';
    }
}

async function sendChatbotMessage(msg) {
    const messagesDiv = document.getElementById('chatbot-messages');
    
    // User message
    const userBubble = document.createElement('div');
    userBubble.style.cssText = 'align-self: flex-end; background: var(--color-primary); color: white; padding: 8px 12px; border-radius: 12px; max-width: 80%;';
    userBubble.textContent = msg;
    messagesDiv.appendChild(userBubble);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;

    // Remove quick replies temporarily if they exist
    const quickReplies = messagesDiv.querySelector('.chatbot-quick-replies');
    if (quickReplies) quickReplies.style.display = 'none';

    // Typing indicator
    const typingBubble = document.createElement('div');
    typingBubble.style.cssText = 'align-self: flex-start; background: #f0f0f0; padding: 8px 12px; border-radius: 12px; max-width: 80%; color: #666; font-style: italic;';
    typingBubble.textContent = 'Typing...';
    messagesDiv.appendChild(typingBubble);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;

    // Simulate network delay
    await new Promise(r => setTimeout(r, 1000 + Math.random() * 1000));
    typingBubble.remove();

    // Bot response
    let botMsg = "I'm sorry, I don't understand that right now. Please try one of the quick options.";
    const lowerMsg = msg.toLowerCase();

    if (lowerMsg.includes('schedule')) {
        botMsg = "You can schedule a pickup by going to the 'Schedule Pickup' page. We accept Mobiles, Laptops, Accessories, and Large Appliances.";
    } else if (lowerMsg.includes('cashback') || lowerMsg.includes('points') || lowerMsg.includes('reward')) {
        const storedUser = JSON.parse(localStorage.getItem('eco_user')) || {};
        const pts = storedUser.total_points || 0;
        botMsg = `You currently have ${pts} points available. You can redeem them for cashback by clicking on your points badge in the navbar!`;
    } else if (lowerMsg.includes('track')) {
        botMsg = "Head over to the 'My Pickups' page to track the status of your current requests.";
    } else if (lowerMsg.includes('wipe') || lowerMsg.includes('data')) {
        botMsg = "Yes! For laptops and mobiles, we provide a secure data wipe certificate once the item reaches our facility.";
    }

    const botBubble = document.createElement('div');
    botBubble.style.cssText = 'align-self: flex-start; background: #f0f0f0; padding: 8px 12px; border-radius: 12px; max-width: 80%;';
    botBubble.textContent = botMsg;
    messagesDiv.appendChild(botBubble);

    if (quickReplies) {
        quickReplies.style.display = 'flex';
        messagesDiv.appendChild(quickReplies); // move to bottom
    }
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

// ─── Global Rewards Functions ───────────────────────────────────────────────

window.showCashbackOptions = function() {
    const opts = document.getElementById('cashback-options');
    if (opts) {
        opts.classList.toggle('hidden');
    }
};

async function fetchRedemptionHistory() {
    const list = document.getElementById('rewards-history-list');
    if (!list) return;

    const storedUser = JSON.parse(localStorage.getItem('eco_user')) || {};
    const token = storedUser.token;
    if (!token) {
        list.innerHTML = '<li>Please log in to view history.</li>';
        return;
    }

    try {
        const apiBase = (typeof API_BASE !== 'undefined') ? API_BASE : '';
        const res = await fetch(`${apiBase}/api/users/me/payments`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
            const payments = await res.json();
            if (payments.length === 0) {
                list.innerHTML = '<li>No redemption history yet.</li>';
            } else {
                list.innerHTML = payments.map(p => {
                    const date = new Date(p.completed_at).toLocaleDateString();
                    return `<li style="padding: 8px 0; border-bottom: 1px solid #eee;">
                        <strong>₹${p.amount_inr} Cashback</strong> - ${p.points_redeemed} pts redeemed on ${date}
                    </li>`;
                }).join('');
            }
        } else {
            list.innerHTML = '<li>Failed to load history.</li>';
        }
    } catch (e) {
        list.innerHTML = '<li>Error loading history.</li>';
    }
}

// claimRewards is defined in core.js (clean version with showToast)

// Intercept openModal to load history when rewards-modal opens
const originalOpenModal = window.openModal;
window.openModal = function(modalId) {
    if (originalOpenModal) {
        originalOpenModal(modalId);
    } else {
        const modal = document.getElementById(modalId);
        if (modal) modal.classList.add('active');
    }
    
    if (modalId === 'rewards-modal') {
        const ptsEl = document.getElementById('rewards-modal-points');
        if (ptsEl) {
            const user = JSON.parse(localStorage.getItem('eco_user')) || {};
            ptsEl.textContent = user.total_points || 0;
        }
        fetchRedemptionHistory();
    }
};

window.closeModal = function(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.remove('active');
};

// Initialize on page load
window.addEventListener('DOMContentLoaded', () => {
    ensureRewardsModalInjected();
    ensureChatbotInjected();
    updateNavbarDisplay();
    handleProfileNavigation();
    fetchAndDisplayPoints();
});
