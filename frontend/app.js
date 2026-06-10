// ─── Reward points table (mirrors backend REWARD_POINTS) ─────────────────────
// NOTE: schedule.html defines its own updateRewardPreview() inline.
// This version in app.js is a safe fallback used on pages that don't override it.
const REWARD_POINTS_MAP = {
    'Mobile':          200,
    'Laptop':          500,
    'Accessories':     50,
    'Large Appliances': 1000,
};

function updateRewardPreview() {
    const category = document.getElementById('category')?.value || 'Mobile';
    const sub = document.getElementById('subcategory')?.value;
    const rawQty   = parseInt(document.getElementById('quantity')?.value) || 1;
    const qty      = Math.max(1, rawQty);

    // Clamp to minimum 1 in the input itself
    const qtyEl = document.getElementById('quantity');
    if (qtyEl && parseInt(qtyEl.value) < 1) qtyEl.value = 1;

    let pts = 200;
    if (typeof calculatePointsByDevice === 'function') {
        pts = calculatePointsByDevice(category, category === 'Large Appliances' ? sub : null);
    } else {
        pts = REWARD_POINTS_MAP[category] || 0;
    }

    const totalPts = pts * qty;
    const ptsEl = document.getElementById('preview-pts');
    if (!ptsEl) return;

    ptsEl.textContent = totalPts.toLocaleString();

    // Brief scale-up animation on change
    ptsEl.classList.remove('pts-bump');
    void ptsEl.offsetWidth; // force reflow so animation replays
    ptsEl.classList.add('pts-bump');
}

// ─── Pre-fill from saved login ────────────────────────────────────────────────
// Returns a YYYY-MM-DD string in the user's local timezone
function localDateStr(date) {
    const d = date || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

// NOTE: 3-step form navigation is handled in schedule.html inline script
// (currentStep, showStep, updateProgressBar, etc. are defined there)

document.addEventListener('DOMContentLoaded', () => {
    // Minimum = tomorrow; default = 2 days from now (matches realistic confirmation window)
    const dateInput = document.getElementById('preferred-date');
    if (dateInput) {
        const tomorrow    = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);

        const twoDaysOut  = new Date();
        twoDaysOut.setDate(twoDaysOut.getDate() + 2);

        dateInput.min   = localDateStr(tomorrow);   // user can still pick tomorrow if they want
        dateInput.value = localDateStr(twoDaysOut); // but we suggest 2 days as the realistic window
    }

    // Live phone sanitizer — strip any non-digit character as the user types
    const phoneEl = document.getElementById('phone');
    if (phoneEl) {
        phoneEl.addEventListener('input', () => {
            const cleaned = phoneEl.value.replace(/\D/g, '');
            if (phoneEl.value !== cleaned) phoneEl.value = cleaned;
        });
    }

    // Soft Address Validation (Service Area Hint)
    const cityEl = document.getElementById('addr-city');
    const addressHintEl = document.getElementById('address-hint');
    if (cityEl && addressHintEl) {
        const supportedCities = [
            'visakhapatnam', 'vijayawada', 'guntur', 'tirupati', 'kakinada', 
            'rajahmundry', 'hyderabad', 'secunderabad', 'warangal', 'khammam',
            'vizianagaram', 'srikakulam', 'kadapa', 'bangalore', 'chennai'
        ];
        cityEl.addEventListener('blur', () => {
            const cityVal = cityEl.value.toLowerCase().trim();
            if (cityVal.length > 2) {
                const hasCity = supportedCities.some(c => cityVal.includes(c));
                if (!hasCity) {
                    addressHintEl.innerHTML = '&#9432; Pickup service is currently available only in our supported cities. We are expanding soon and hope to serve your area in the future.';
                    addressHintEl.classList.remove('hidden');
                } else {
                    addressHintEl.classList.add('hidden');
                }
            } else {
                addressHintEl.classList.add('hidden');
            }
        });
    }

    // Wire up live reward preview listeners
    const categoryEl = document.getElementById('category');
    const quantityEl = document.getElementById('quantity');
    if (categoryEl) categoryEl.addEventListener('change', updateRewardPreview);
    if (quantityEl) quantityEl.addEventListener('input',  updateRewardPreview);
    
    // Wire up category visual cards
    const categoryCards = document.querySelectorAll('.category-card');
    categoryCards.forEach(card => {
        card.addEventListener('click', () => {
            // Remove selected from all
            categoryCards.forEach(c => c.classList.remove('selected'));
            // Add selected to clicked
            card.classList.add('selected');
            // Update hidden input
            if (categoryEl) {
                categoryEl.value = card.dataset.category;
                updateRewardPreview();
            }
        });
    });
    
    updateRewardPreview(); // initialise with default values

    // Wire up quantity selector buttons
    const qtyMinus = document.getElementById('qty-minus');
    const qtyPlus  = document.getElementById('qty-plus');
    if (qtyMinus && qtyPlus && quantityEl) {
        qtyMinus.addEventListener('click', () => {
            let currentVal = parseInt(quantityEl.value, 10) || 1;
            if (currentVal > 1) {
                quantityEl.value = currentVal - 1;
                updateRewardPreview();
            }
        });
        qtyPlus.addEventListener('click', () => {
            let currentVal = parseInt(quantityEl.value, 10) || 1;
            quantityEl.value = currentVal + 1;
            updateRewardPreview();
        });
    }

    // Wire up time slot chips
    const timeChips = document.querySelectorAll('.time-chip');
    const timeSlotInput = document.getElementById('time-slot');
    timeChips.forEach(chip => {
        chip.addEventListener('click', () => {
            timeChips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            if (timeSlotInput) timeSlotInput.value = chip.dataset.val;
        });
    });

    // Pre-fill and show context when user is logged in
    const user = typeof getUser === 'function' ? getUser() : null;
    if (user) {
        const nameEl2  = document.getElementById('fullName');
        const phoneEl2 = document.getElementById('phone');

        if (nameEl2 && !nameEl2.value) {
            nameEl2.value = user.full_name;
        }
        if (phoneEl2 && !phoneEl2.value) {
            phoneEl2.value    = (user.phone_number || '').replace(/\D/g, '');
            phoneEl2.readOnly = true;   // phone is identity — don't let user change it
        }

        // Show the "scheduling as" context strip
        const strip     = document.getElementById('schedule-as-strip');
        const stripName = document.getElementById('schedule-as-name');
        if (strip && stripName) {
            stripName.textContent = user.full_name || user.phone_number;
            strip.classList.remove('hidden');
        }
    }

    // ─── Helper to parse legacy/structured addresses ───
    function parseAddressString(addrStr) {
        if (!addrStr) return { flat: '', area: '', landmark: '', city: '', pincode: '' };
        if (addrStr.includes('Flat:') && addrStr.includes('Area:') && addrStr.includes('Pincode:')) {
            const result = { flat: '', area: '', landmark: '', city: '', pincode: '' };
            const parts = addrStr.split(', ');
            parts.forEach(p => {
                if (p.startsWith('Flat: ')) result.flat = p.replace('Flat: ', '');
                if (p.startsWith('Area: ')) result.area = p.replace('Area: ', '');
                if (p.startsWith('Landmark: ')) result.landmark = p.replace('Landmark: ', '');
                if (p.startsWith('City: ')) result.city = p.replace('City: ', '');
                if (p.startsWith('Pincode: ')) result.pincode = p.replace('Pincode: ', '');
            });
            return result;
        }
        // Legacy fallback
        return { flat: addrStr, area: '', landmark: '', city: '', pincode: '' };
    }

    // ─── Edit Mode Initialization ───
    const urlParams = new URLSearchParams(window.location.search);
    const editId = urlParams.get('edit');
    if (editId) {
        (async () => {
            try {
                const res = await fetch(`${API_BASE}/api/requests/${editId}`);
                if (!res.ok) throw new Error('Failed to fetch request');
                const req = await res.json();
                
                if (req.status !== 'Pending') {
                    showToast('Only Pending requests can be edited.', 'error');
                    window.location.href = 'track.html';
                    return;
                }
                
                // Change UI
                const formHeading = document.getElementById('form-heading');
                if (formHeading) formHeading.textContent = 'Edit Pickup Request';
                const submitBtn = document.getElementById('submit-btn');
                if (submitBtn) submitBtn.textContent = 'Review Changes';
                const reviewTitle = document.querySelector('.review-header h3');
                if (reviewTitle) reviewTitle.textContent = 'Confirm Changes';
                const reviewConfirmBtn = document.getElementById('review-confirm-btn');
                if (reviewConfirmBtn) reviewConfirmBtn.textContent = 'Save Changes';
                
                // Prefill form
                const parsed = parseAddressString(req.address);
                document.getElementById('addr-flat').value = parsed.flat;
                document.getElementById('addr-area').value = parsed.area;
                document.getElementById('addr-landmark').value = parsed.landmark;
                document.getElementById('addr-city').value = parsed.city;
                document.getElementById('addr-pincode').value = parsed.pincode;
                
                const qtyEl = document.getElementById('quantity');
                if (qtyEl) {
                    qtyEl.value = req.estimated_quantity;
                }
                
                if (req.preferred_date) {
                    const dateEl = document.getElementById('preferred-date');
                    if (dateEl) dateEl.value = req.preferred_date;
                }
                
                if (req.time_slot) {
                    const timeSlotInputEl = document.getElementById('time-slot');
                    if (timeSlotInputEl) timeSlotInputEl.value = req.time_slot;
                    const chips = document.querySelectorAll('.time-chip');
                    chips.forEach(c => {
                        c.classList.remove('active');
                        if (c.dataset.val === req.time_slot) c.classList.add('active');
                    });
                }
                
                const catCards = document.querySelectorAll('.category-card');
                catCards.forEach(c => {
                    if (c.dataset.category === req.category) {
                        c.click(); // simulate click to set active and update hidden input/points
                    }
                });
                
                window.__editRequestId = editId;
            } catch(e) {
                console.error('Edit fetch error:', e);
                showToast('Could not load request for editing.', 'error');
            }
        })();
    }

    // ─── Reschedule Mode Initialization ───
    const rescheduleId = urlParams.get('reschedule');
    if (rescheduleId) {
        (async () => {
            try {
                const res = await fetch(`${API_BASE}/api/requests/${rescheduleId}`);
                if (!res.ok) throw new Error('Failed to fetch request');
                const req = await res.json();
                
                // Change UI to explain reschedule
                const formHeading = document.getElementById('form-heading');
                if (formHeading) formHeading.innerHTML = 'Reschedule Pickup<div style="font-size:0.9rem;font-weight:400;color:var(--text-muted);margin-top:6px;">We\'ve pre-filled the details from your cancelled request. Adjust them if needed.</div>';
                
                // Prefill form
                const parsed = parseAddressString(req.address);
                document.getElementById('addr-flat').value = parsed.flat;
                document.getElementById('addr-area').value = parsed.area;
                document.getElementById('addr-landmark').value = parsed.landmark;
                document.getElementById('addr-city').value = parsed.city;
                document.getElementById('addr-pincode').value = parsed.pincode;
                
                const qtyEl = document.getElementById('quantity');
                if (qtyEl) {
                    qtyEl.value = req.estimated_quantity;
                }
                
                if (req.preferred_date) {
                    const dateEl = document.getElementById('preferred-date');
                    if (dateEl) dateEl.value = req.preferred_date;
                }
                
                if (req.time_slot) {
                    const timeSlotInputEl = document.getElementById('time-slot');
                    if (timeSlotInputEl) timeSlotInputEl.value = req.time_slot;
                    const chips = document.querySelectorAll('.time-chip');
                    chips.forEach(c => {
                        c.classList.remove('active');
                        if (c.dataset.val === req.time_slot) c.classList.add('active');
                    });
                }
                
                const catCards = document.querySelectorAll('.category-card');
                catCards.forEach(c => {
                    if (c.dataset.category === req.category) {
                        c.click();
                    }
                });
                
            } catch(e) {
                console.error('Reschedule fetch error:', e);
                showToast('Could not load previous request details.', 'error');
            }
        })();
    }

    // ─── Re-book Mode Initialization ───
    const rebookId = urlParams.get('rebook');
    if (rebookId) {
        (async () => {
            try {
                const res = await fetch(`${API_BASE}/api/requests/${rebookId}`);
                if (!res.ok) throw new Error('Failed to fetch request');
                const req = await res.json();
                
                // Change UI to explain re-book
                const formHeading = document.getElementById('form-heading');
                if (formHeading) formHeading.innerHTML = 'Re-book Pickup<div style="font-size:0.9rem;font-weight:400;color:var(--text-muted);margin-top:6px;">We\'ve pre-filled the details from your past pickup. Select a new date and time.</div>';
                
                // Prefill form
                const parsed = parseAddressString(req.address);
                document.getElementById('addr-flat').value = parsed.flat;
                document.getElementById('addr-area').value = parsed.area;
                document.getElementById('addr-landmark').value = parsed.landmark;
                document.getElementById('addr-city').value = parsed.city;
                document.getElementById('addr-pincode').value = parsed.pincode;
                
                const qtyEl = document.getElementById('quantity');
                if (qtyEl) qtyEl.value = req.estimated_quantity;
                
                const rpEl = document.getElementById('recurring-plan');
                if (rpEl && req.recurring_plan) rpEl.value = req.recurring_plan;
                
                const catCards = document.querySelectorAll('.category-card');
                catCards.forEach(c => {
                    if (c.dataset.category === req.category) {
                        c.click();
                    }
                });
                
            } catch(e) {
                console.error('Re-book fetch error:', e);
                showToast('Could not load previous request details.', 'error');
            }
        })();
    }
}); // end first DOMContentLoaded (init / prefill)

// ═══════════════════════════════════════════════════════════════════════════════
// CONFETTI ANIMATION (global so it's accessible from all DOMContentLoaded blocks)
// ═══════════════════════════════════════════════════════════════════════════════

function triggerConfetti() {
    const duration = 2500;
    const confettiCount = 50;
    for (let i = 0; i < confettiCount; i++) {
        const confetti = document.createElement('div');
        confetti.className = 'confetti';
        confetti.style.left = Math.random() * 100 + '%';
        confetti.style.animationDelay = Math.random() * 0.5 + 's';
        confetti.style.background = ['#10b981', '#34d399', '#6ee7b7', '#a7f3d0'][Math.floor(Math.random() * 4)];
        confetti.style.animation = `confetti-fall ${1.5 + Math.random() * 1}s ease-in forwards`;
        document.body.appendChild(confetti);
    }
    setTimeout(() => {
        document.querySelectorAll('.confetti').forEach(el => el.remove());
    }, duration);
}

// ─── Helper: friendly backend error messages ─────────────────────────────────

function getFriendlyErrorMessage(errorDetail) {
    const fieldName = errorDetail.loc[errorDetail.loc.length - 1];
    if (fieldName === 'phone_number')       return 'Please enter a valid phone number with at least 10 digits.';
    if (fieldName === 'estimated_quantity') return 'The quantity must be at least 1.';
    if (fieldName === 'full_name')          return 'Please make sure you entered your full name.';
    return 'Please check your information and try again.';
}

// ─── Form submission + modal wiring ──────────────────────────────────────────
// app.js is loaded in <head> — ALL DOM queries must wait for DOMContentLoaded.
document.addEventListener('DOMContentLoaded', function () {

    const form         = document.getElementById('pickup-form');
    const formSection  = document.getElementById('form-section');
    const errorMessage = document.getElementById('error-message');
    const API_URL      = (typeof API_BASE !== 'undefined' ? API_BASE : 'http://127.0.0.1:8000') + '/api/requests';

    if (!form) return; // not on schedule.html — nothing to wire up

    // ─── Submit: show Review modal ───
    form.addEventListener('submit', async function (event) {
        event.preventDefault();

        errorMessage.classList.add('hidden');
        const dateErrorEl  = document.getElementById('date-error');
        const phoneErrorEl = document.getElementById('phone-error');
        if (dateErrorEl)  dateErrorEl.classList.add('hidden');
        if (phoneErrorEl) phoneErrorEl.classList.add('hidden');

        // Validate phone
        const rawPhone = document.getElementById('phone').value.replace(/\D/g, '');
        if (rawPhone.length < 10) {
            if (phoneErrorEl) {
                phoneErrorEl.textContent = 'Please enter a valid 10-digit phone number.';
                phoneErrorEl.classList.remove('hidden');
            }
            document.getElementById('phone').focus();
            return;
        }

        // Validate date
        let prefDateVal   = document.getElementById('preferred-date')?.value || '';
        const tomorrow    = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = localDateStr(tomorrow);
        const twoDaysOut  = new Date();
        twoDaysOut.setDate(twoDaysOut.getDate() + 2);

        if (!prefDateVal) {
            prefDateVal = localDateStr(twoDaysOut);
            const dateEl = document.getElementById('preferred-date');
            if (dateEl) dateEl.value = prefDateVal;
        } else if (prefDateVal < tomorrowStr) {
            if (dateErrorEl) {
                dateErrorEl.textContent = 'Pickup must be scheduled at least 1 day in advance.';
                dateErrorEl.classList.remove('hidden');
            }
            return;
        }

        // Collect form data
        const flat     = document.getElementById('addr-flat').value.trim();
        const area     = document.getElementById('addr-area').value.trim();
        const landmark = document.getElementById('addr-landmark').value.trim();
        const city     = document.getElementById('addr-city').value.trim();
        const pincode  = document.getElementById('addr-pincode').value.trim();

        let combinedAddress = `Flat: ${flat}, Area: ${area}, City: ${city}, Pincode: ${pincode}`;
        if (landmark) combinedAddress = `Flat: ${flat}, Area: ${area}, Landmark: ${landmark}, City: ${city}, Pincode: ${pincode}`;

        const baseData = {
            full_name:      document.getElementById('fullName').value.trim(),
            phone_number:   rawPhone,
            address:        combinedAddress,
            preferred_date: prefDateVal,
            time_slot:      document.getElementById('time-slot')?.value || 'Morning',
            recurring_plan: document.getElementById('recurring-plan')?.value || 'One Time',
        };

        /* Multi-cart: use window.__cartItems if populated, else fall back to single item */
        const cartItems = (window.__cartItems && window.__cartItems.length > 0)
            ? window.__cartItems
            : [{
                category:     document.getElementById('category').value,
                sub_category: document.getElementById('subcategory')?.value || null,
                quantity:     parseInt(document.getElementById('quantity')?.value) || 1,
                pts_each:     REWARD_POINTS_MAP[document.getElementById('category').value] || 0,
              }];

        // Populate review modal
        document.getElementById('rv-name').textContent    = baseData.full_name;
        document.getElementById('rv-phone').textContent   = baseData.phone_number;
        document.getElementById('rv-address').textContent = baseData.address;

        /* Build items list in review modal */
        const rvItemsList = document.getElementById('rv-items-list');
        if (rvItemsList) {
            const catIcons = { Mobile:'\ud83d\udcf1', Laptop:'\ud83d\udcbb', Accessories:'\ud83c\udfa7', 'Large Appliances':'\ud83d\udcfa', Special:'\u26a1' };
            rvItemsList.innerHTML = cartItems.map(it => {
                const icon = catIcons[it.category] || '\u267b\ufe0f';
                const name = (it.sub_category && it.sub_category !== 'General') ? `${it.category} \u2014 ${it.sub_category}` : it.category;
                return `<div style="display:flex;align-items:center;gap:8px;font-size:var(--font-size-sm);padding:3px 0;">
                    <span>${icon}</span>
                    <span style="flex:1;font-weight:600;">${escHtml ? escHtml(name) : name}</span>
                    <span style="color:var(--color-text-secondary);">\u00d7 ${it.quantity}</span>
                    <span style="color:var(--color-primary);font-weight:700;">+${(it.pts_each * it.quantity).toLocaleString()} pts</span>
                </div>`;
            }).join('');
        }

        let formattedDate = baseData.preferred_date;
        try {
            const [y, m, d] = baseData.preferred_date.split('-');
            formattedDate = new Date(Number(y), Number(m) - 1, Number(d))
                .toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
        } catch (e) {}
        document.getElementById('rv-datetime').textContent = `${formattedDate} \u2022 ${baseData.time_slot}`;

        const totalPts = cartItems.reduce((s, it) => s + it.pts_each * it.quantity, 0);
        document.getElementById('review-pts').textContent = totalPts.toLocaleString();

        if (typeof openModal === 'function') {
            openModal('review-overlay');
        } else {
            document.getElementById('review-overlay')?.classList.remove('hidden');
        }
        window.__currentRequestData = baseData;
        window.__currentCartItems   = cartItems;
    });

    // ─── Review modal: Edit ───
    document.getElementById('review-edit-btn').addEventListener('click', () => {
        if (typeof closeModal === 'function') {
            closeModal('review-overlay');
        } else {
            document.getElementById('review-overlay')?.classList.add('hidden');
            document.getElementById('review-overlay')?.classList.remove('active');
        }
    });

    // ─── Review modal: Confirm ───
    document.getElementById('review-confirm-btn').addEventListener('click', async () => {
        const confirmBtn = document.getElementById('review-confirm-btn');
        const baseData   = window.__currentRequestData;
        const cartItems  = window.__currentCartItems || [];

        confirmBtn.textContent = window.__editRequestId ? 'Saving Changes...' : 'Confirming...';
        confirmBtn.disabled    = true;

        try {
            const urlParams    = new URLSearchParams(window.location.search);
            const rescheduleId = urlParams.get('reschedule') ? parseInt(urlParams.get('reschedule')) : null;
            let responses      = [];

            if (window.__editRequestId) {
                const singleItem = cartItems[0] || {};
                const payload = {
                    ...baseData,
                    category:           singleItem.category || document.getElementById('category')?.value,
                    sub_category:       singleItem.sub_category || null,
                    estimated_quantity: singleItem.quantity || 1,
                };
                const res = await fetch(`${API_URL}/${window.__editRequestId}`, {
                    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
                });
                if (!res.ok) { const e = await res.json(); throw new Error(e.detail || 'Server error'); }
                responses.push(await res.json());
            } else {
                for (const item of cartItems) {
                    const payload = {
                        ...baseData,
                        category:           item.category,
                        sub_category:       item.sub_category || null,
                        estimated_quantity: item.quantity,
                    };
                    if (rescheduleId) payload.rescheduled_from_id = rescheduleId;
                    const res = await fetch(API_URL, {
                        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
                    });
                    if (!res.ok) { const e = await res.json(); throw new Error(e.detail || 'Server error'); }
                    responses.push(await res.json());
                }
            }

            const totalPts    = responses.reduce((s, r) => s + (r.estimated_points || 0), 0);
            const catIcons    = { Mobile:'📱', Laptop:'💻', Accessories:'🎧', 'Large Appliances':'📺', Special:'⚡' };
            const itemSummary = cartItems.length > 1
                ? `${cartItems.length} item types`
                : (cartItems[0] ? `${catIcons[cartItems[0].category] || '♻️'} ${cartItems[0].category}` : '—');

            if (typeof closeModal === 'function') closeModal('review-overlay');
            else document.getElementById('review-overlay')?.classList.add('hidden');

            const mainContainer = document.querySelector('.container') || document.querySelector('.schedule-container');
            if (mainContainer) mainContainer.classList.add('hidden');

            document.getElementById('success-req-id').textContent   = responses.map(r => '#' + r.id).join(', ');
            document.getElementById('success-category').textContent  = itemSummary;

            let formattedDate2 = baseData.preferred_date;
            try {
                const [y, m, d] = baseData.preferred_date.split('-');
                formattedDate2 = new Date(Number(y), Number(m) - 1, Number(d))
                    .toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
            } catch (e) {}
            document.getElementById('success-datetime').textContent = `${formattedDate2} • ${baseData.time_slot}`;
            document.getElementById('success-address').textContent  = baseData.address;
            document.getElementById('success-pts').textContent      = totalPts;

            if (typeof openModal === 'function') {
                openModal('success-overlay');
            } else {
                document.getElementById('success-overlay')?.classList.remove('hidden');
                document.getElementById('success-overlay')?.classList.add('active');
            }
            window.__successOverlayShownTime = Date.now();

            triggerConfetti();

            const successTitle = document.getElementById('success-title');
            if (successTitle && window.__editRequestId) {
                successTitle.textContent = 'Request Updated!';
            }

            showToast(window.__editRequestId ? 'Request Updated Successfully \uD83C\uDF89' : 'Pickup Scheduled Successfully \uD83C\uDF89', 'success');

            // Persist booking details for admin/tracking fallback
            if (responses && responses.length > 0) {
                const responseData = responses[0];
                localStorage.setItem(`eco_booking_${responseData.id}`, JSON.stringify({
                    preferred_date:     baseData.preferred_date     || null,
                    time_slot:          baseData.time_slot          || null,
                    full_name:          baseData.full_name          || null,
                    phone_number:       baseData.phone_number       || null,
                    estimated_quantity: responseData.estimated_quantity || null,
                }));
            }

        } catch (error) {
            console.error('Error:', error);
            if (typeof closeModal === 'function') {
                closeModal('review-overlay');
            } else {
                document.getElementById('review-overlay')?.classList.add('hidden');
                document.getElementById('review-overlay')?.classList.remove('active');
            }

            const msg = error.message === 'Failed to fetch'
                ? 'Cannot connect to server. Please try again later.'
                : error.message;
            errorMessage.textContent = msg;
            errorMessage.classList.remove('hidden');
            showToast(msg, 'error');

        } finally {
            confirmBtn.textContent = 'Confirm Request';
            confirmBtn.disabled    = false;
        }
    });

    // ─── "Schedule Another" / reset button ───
    const resetBtnEl = document.getElementById('success-reset-btn');
    const trackBtnEl = document.querySelector('.success-track-btn');

    function preventGhostClick(e) {
        if (window.__successOverlayShownTime && Date.now() - window.__successOverlayShownTime < 500) {
            e.preventDefault();
            e.stopPropagation();
            return true;
        }
        return false;
    }

    if (trackBtnEl) {
        trackBtnEl.addEventListener('click', function (e) { preventGhostClick(e); });
    }

    if (resetBtnEl) {
        resetBtnEl.addEventListener('click', function (e) {
            if (preventGhostClick(e)) return;

            form.reset();

            if (typeof closeModal === 'function') {
                closeModal('success-overlay');
            } else {
                document.getElementById('success-overlay')?.classList.add('hidden');
                document.getElementById('success-overlay')?.classList.remove('active');
            }

            const mainContainer = document.querySelector('.container') || document.querySelector('.schedule-container');
            if (mainContainer) mainContainer.classList.remove('hidden');
            if (formSection) formSection.classList.remove('hidden');

            const dateInput = document.getElementById('preferred-date');
            if (dateInput) {
                const tmrw = new Date();
                tmrw.setDate(tmrw.getDate() + 1);
                const twoD = new Date();
                twoD.setDate(twoD.getDate() + 2);
                dateInput.min   = localDateStr(tmrw);
                dateInput.value = localDateStr(twoD);
            }

            const user = typeof getUser === 'function' ? getUser() : null;
            if (user) {
                const nameEl  = document.getElementById('fullName');
                const phoneEl = document.getElementById('phone');
                if (nameEl)  nameEl.value  = user.full_name;
                if (phoneEl) {
                    phoneEl.value    = (user.phone_number || '').replace(/\D/g, '');
                    phoneEl.readOnly = true;
                }
            }

            updateRewardPreview();
        });
    }

}); // end DOMContentLoaded (form wiring)