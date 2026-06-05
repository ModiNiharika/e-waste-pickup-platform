// ─── Reward points table (mirrors backend REWARD_POINTS) ─────────────────────
const REWARD_POINTS_MAP = {
    'Mobile':          200,
    'Laptop':          500,
    'Accessories':     50,
    'Large Appliances': 1000,
};

function updateRewardPreview() {
    const category = document.getElementById('category')?.value || 'Mobile';
    const rawQty   = parseInt(document.getElementById('quantity')?.value) || 1;
    const qty      = Math.max(1, rawQty);

    // Clamp to minimum 1 in the input itself
    const qtyEl = document.getElementById('quantity');
    if (qtyEl && parseInt(qtyEl.value) < 1) qtyEl.value = 1;

    const pts   = (REWARD_POINTS_MAP[category] || 0) * qty;
    const ptsEl = document.getElementById('preview-pts');
    if (!ptsEl) return;

    ptsEl.textContent = pts.toLocaleString();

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
            // Remove active from all
            categoryCards.forEach(c => c.classList.remove('active'));
            // Add active to clicked
            card.classList.add('active');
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
                    const timeSlotInput = document.getElementById('time-slot');
                    if (timeSlotInput) timeSlotInput.value = req.time_slot;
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
                    const timeSlotInput = document.getElementById('time-slot');
                    if (timeSlotInput) timeSlotInput.value = req.time_slot;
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
                        c.click(); // simulate click to set active and update hidden input/points
                    }
                });
                
            } catch(e) {
                console.error('Re-book fetch error:', e);
                showToast('Could not load previous request details.', 'error');
            }
        })();
    }
});

// 1. Get references to our HTML elements so we can control them
const form = document.getElementById('pickup-form');
const formSection = document.getElementById('form-section');
const successSection = document.getElementById('success-section');
const errorMessage = document.getElementById('error-message');
const submitBtn = document.getElementById('submit-btn');
const resetBtn = document.getElementById('reset-btn');

// API_BASE is defined globally in auth.js (loaded before this script).
const API_URL = `${API_BASE}/api/requests`;

// 2. Listen for the moment the user clicks "Request Pickup"
form.addEventListener('submit', async function (event) {

    // Prevent page refresh
    event.preventDefault();

    // Hide old errors
    errorMessage.classList.add('hidden');
    const dateErrorEl  = document.getElementById('date-error');
    const phoneErrorEl = document.getElementById('phone-error');
    if (dateErrorEl)  dateErrorEl.classList.add('hidden');
    if (phoneErrorEl) phoneErrorEl.classList.add('hidden');

    // Validate phone: must be exactly 10 digits
    const rawPhone = document.getElementById('phone').value.replace(/\D/g, '');
    if (rawPhone.length < 10) {
        if (phoneErrorEl) {
            phoneErrorEl.textContent = 'Please enter a valid 10-digit phone number.';
            phoneErrorEl.classList.remove('hidden');
        }
        document.getElementById('phone').focus();
        return;
    }

    // Validate preferred date: must be at least tomorrow
    let prefDateVal = document.getElementById('preferred-date')?.value || '';
    const tomorrow   = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = localDateStr(tomorrow);

    const twoDaysOut    = new Date();
    twoDaysOut.setDate(twoDaysOut.getDate() + 2);
    const twoDaysOutStr = localDateStr(twoDaysOut);

    if (!prefDateVal) {
        // Mobile browsers (iOS Safari, older Android) sometimes lose a
        // programmatically-set date value between DOMContentLoaded and submit.
        // Fall back to the same 2-day default used at page load.
        prefDateVal = twoDaysOutStr;
        const dateEl = document.getElementById('preferred-date');
        if (dateEl) dateEl.value = prefDateVal;
    } else if (prefDateVal < tomorrowStr) {
        if (dateErrorEl) {
            dateErrorEl.textContent = 'Pickup must be scheduled at least 1 day in advance.';
            dateErrorEl.classList.remove('hidden');
        }
        return;
    }

    // 3. Collect form data — phone is always sent as clean digits regardless of autofill formatting
    const flat = document.getElementById('addr-flat').value.trim();
    const area = document.getElementById('addr-area').value.trim();
    const landmark = document.getElementById('addr-landmark').value.trim();
    const city = document.getElementById('addr-city').value.trim();
    const pincode = document.getElementById('addr-pincode').value.trim();
    
    let combinedAddress = `Flat: ${flat}, Area: ${area}, City: ${city}, Pincode: ${pincode}`;
    if (landmark) combinedAddress = `Flat: ${flat}, Area: ${area}, Landmark: ${landmark}, City: ${city}, Pincode: ${pincode}`;

    const requestData = {
        full_name: document.getElementById('fullName').value.trim(),
        phone_number: rawPhone,
        address: combinedAddress,
        category: document.getElementById('category').value,
        estimated_quantity: parseInt(document.getElementById('quantity').value),
        preferred_date: prefDateVal,
        time_slot: document.getElementById('time-slot')?.value || 'Morning',
        recurring_plan: document.getElementById('recurring-plan')?.value || 'One Time',
    };

    // Populate Review Modal
    document.getElementById('rv-name').textContent = requestData.full_name;
    document.getElementById('rv-phone').textContent = requestData.phone_number;
    document.getElementById('rv-category').textContent = requestData.category;
    document.getElementById('rv-quantity').textContent = requestData.estimated_quantity;
    document.getElementById('rv-address').textContent = requestData.address;
    
    // Format date nicely
    let formattedDate = requestData.preferred_date;
    try {
        const [y, m, d] = requestData.preferred_date.split('-');
        formattedDate = new Date(Number(y), Number(m) - 1, Number(d))
            .toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) {}
    document.getElementById('rv-datetime').textContent = `${formattedDate} • ${requestData.time_slot}`;
    
    // Calculate and display points
    const pts = (REWARD_POINTS_MAP[requestData.category] || 0) * requestData.estimated_quantity;
    document.getElementById('review-pts').textContent = pts.toLocaleString();

    // Show modal and store data for submission
    document.getElementById('review-overlay').classList.remove('hidden');
    window.__currentRequestData = requestData;
});

// ─── Review Modal Action Handlers ───
document.getElementById('review-edit-btn').addEventListener('click', () => {
    document.getElementById('review-overlay').classList.add('hidden');
});

document.getElementById('review-confirm-btn').addEventListener('click', async () => {
    const confirmBtn = document.getElementById('review-confirm-btn');
    const requestData = window.__currentRequestData;
    
    confirmBtn.textContent = window.__editRequestId ? 'Saving Changes...' : 'Confirming...';
    confirmBtn.disabled = true;

    try {
        let method = 'POST';
        let url = API_URL;
        let payload = { ...requestData };
        
        // Add rescheduled_from_id if this is a reschedule
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('reschedule')) {
            payload.rescheduled_from_id = parseInt(urlParams.get('reschedule'));
        }
        
        if (window.__editRequestId) {
            method = 'PUT';
            url = `${API_URL}/${window.__editRequestId}`;
            delete payload.full_name; // not needed for updates; phone_number kept for ownership check
        }
        
        console.log('Sending payload:', payload);

        // 4. Send request to backend
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        // Handle validation/server errors
        if (!response.ok) {
            const errorData = await response.json();
            console.error('Server rejected request:', errorData);
            if (errorData.detail && Array.isArray(errorData.detail)) {
                throw new Error(getFriendlyErrorMessage(errorData.detail[0]));
            } else if (typeof errorData.detail === 'string') {
                throw new Error(errorData.detail);
            } else {
                throw new Error('Server rejected the request.');
            }
        }

        // 5. Success response
        const responseData = await response.json();

        // Hide overlay and main container
        document.getElementById('review-overlay').classList.add('hidden');
        document.querySelector('.container').classList.add('hidden');

        // Update success details
        document.getElementById('success-req-id').textContent = responseData.id;
        document.getElementById('success-category').textContent = requestData.category;
        
        let formattedDate = requestData.preferred_date;
        try {
            const [y, m, d] = requestData.preferred_date.split('-');
            formattedDate = new Date(Number(y), Number(m) - 1, Number(d))
                .toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
        } catch (e) {}
        document.getElementById('success-datetime').textContent = `${formattedDate} • ${requestData.time_slot}`;
        
        document.getElementById('success-address').textContent = requestData.address;
        document.getElementById('success-pts').textContent = responseData.estimated_points;

        // Show success overlay
        document.getElementById('success-overlay').classList.remove('hidden');
        window.__successOverlayShownTime = Date.now();
        
        const successTitle = document.getElementById('success-title');
        if (successTitle && window.__editRequestId) {
            successTitle.textContent = 'Request Updated!';
        }
        
        showToast(window.__editRequestId ? 'Request Updated Successfully 🎉' : 'Pickup Scheduled Successfully 🎉', 'success');

        // Persist booking details as a fallback for pre-migration requests in admin modal
        localStorage.setItem(`eco_booking_${responseData.id}`, JSON.stringify({
            preferred_date:     requestData.preferred_date      || null,
            time_slot:          requestData.time_slot           || null,
            full_name:          requestData.full_name           || null,
            phone_number:       requestData.phone_number        || null,
            estimated_quantity: requestData.estimated_quantity  || null,
        }));

    } catch (error) {
        console.error('Error:', error);
        document.getElementById('review-overlay').classList.add('hidden');
        
        if (error.message === 'Failed to fetch') {
            const msg = 'Cannot connect to server. Please try again later.';
            errorMessage.textContent = msg;
            showToast(msg, 'error');
        } else {
            errorMessage.textContent = error.message;
            showToast(error.message, 'error');
        }
        errorMessage.classList.remove('hidden');
    } finally {
        confirmBtn.textContent = 'Confirm Request';
        confirmBtn.disabled = false;
    }
});

// 7. Logic for the "Schedule Another" button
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
    trackBtnEl.addEventListener('click', function(e) {
        preventGhostClick(e);
    });
}

resetBtnEl.addEventListener('click', function (e) {

    // Prevent ghost clicks on mobile (synthetic clicks from the Confirm button tap)
    if (preventGhostClick(e)) return;

    // Clear form
    form.reset();

    // Hide success overlay
    document.getElementById('success-overlay').classList.add('hidden');

    // Show main container again
    document.querySelector('.container').classList.remove('hidden');
    formSection.classList.remove('hidden');

    // Re-set date after reset clears it — same defaults as initial load
    const dateInput = document.getElementById('preferred-date');
    if (dateInput) {
        const tomorrow   = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);

        const twoDaysOut = new Date();
        twoDaysOut.setDate(twoDaysOut.getDate() + 2);

        dateInput.min   = localDateStr(tomorrow);
        dateInput.value = localDateStr(twoDaysOut);
    }

    // Re-fill name/phone from session after reset clears them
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

    updateRewardPreview(); // reset preview to default after form.reset()
});

// --- NEW HELPER FUNCTION ---
// This translates technical backend errors into friendly human errors

function getFriendlyErrorMessage(errorDetail) {

    // errorDetail.loc usually looks like ["body", "phone_number"]
    const fieldName = errorDetail.loc[errorDetail.loc.length - 1];

    if (fieldName === 'phone_number') {
        return "Please enter a valid phone number with at least 10 digits.";
    }

    if (fieldName === 'estimated_quantity') {
        return "The quantity must be at least 1.";
    }

    if (fieldName === 'full_name') {
        return "Please make sure you entered your full name.";
    }

    // Fallback message
    return "Please check your information and try again.";
}