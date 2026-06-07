/**
 * UX Helpers Library
 * Provides utility functions for consistent UX across Chakra platform
 * Fixes: Error handling, loading states, validation, notifications, etc.
 */

// ═════════════════════════════════════════════════════════════
// 1. NOTIFICATION SYSTEM (Issue #15, #14)
// ═════════════════════════════════════════════════════════════

function showNotification(message, type = 'info', duration = 3000) {
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.innerHTML = `
    <div class="notification-content">
      ${type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ'} ${message}
    </div>
  `;

  document.body.appendChild(notification);

  // Add styles if not already present
  if (!document.querySelector('style[data-ux-helpers]')) {
    const style = document.createElement('style');
    style.setAttribute('data-ux-helpers', 'true');
    style.textContent = `
      .notification {
        position: fixed;
        top: 20px;
        right: 20px;
        padding: var(--space-4) var(--space-6);
        border-radius: var(--radius-md);
        box-shadow: var(--shadow-lg);
        z-index: 9999;
        animation: slideIn 300ms ease-out;
        max-width: 400px;
      }

      .notification-success {
        background: #dcfce7;
        color: #166534;
        border-left: 4px solid #16a34a;
      }

      .notification-error {
        background: #fee2e2;
        color: #991b1b;
        border-left: 4px solid #dc2626;
      }

      .notification-info {
        background: #dbeafe;
        color: #1e40af;
        border-left: 4px solid #3b82f6;
      }

      @keyframes slideIn {
        from { transform: translateX(400px); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }

      @media (max-width: 480px) {
        .notification {
          left: 10px;
          right: 10px;
          max-width: unset;
        }
      }
    `;
    document.head.appendChild(style);
  }

  // Auto-remove after duration
  setTimeout(() => notification.remove(), duration);

  return notification;
}

// ═════════════════════════════════════════════════════════════
// 2. LOADING STATES (Issue #13)
// ═════════════════════════════════════════════════════════════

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

// ═════════════════════════════════════════════════════════════
// 3. FORM VALIDATION (Issue #9)
// ═════════════════════════════════════════════════════════════

const ValidationRules = {
  phone: (value) => /^[0-9]{10}$/.test(value.replace(/\D/g, '')),
  email: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
  required: (value) => value && value.trim() !== '',
  minLength: (value, min) => value.length >= min,
  maxLength: (value, max) => value.length <= max,
  number: (value) => !isNaN(value) && value !== '',
  minValue: (value, min) => parseInt(value) >= min,
  maxValue: (value, max) => parseInt(value) <= max,
};

function validateForm(form) {
  const errors = [];

  form.querySelectorAll('[data-validate]').forEach(field => {
    const rules = field.dataset.validate.split('|');
    const value = field.value;

    for (const rule of rules) {
      const [ruleName, param] = rule.split(':');

      if (ruleName === 'required' && !ValidationRules.required(value)) {
        errors.push(`${field.name || field.id} is required`);
      } else if (ruleName === 'phone' && value && !ValidationRules.phone(value)) {
        errors.push('Phone number must be 10 digits');
      } else if (ruleName === 'email' && value && !ValidationRules.email(value)) {
        errors.push('Invalid email format');
      } else if (ruleName === 'minLength' && value && !ValidationRules.minLength(value, parseInt(param))) {
        errors.push(`${field.name || field.id} must be at least ${param} characters`);
      } else if (ruleName === 'maxLength' && value && !ValidationRules.maxLength(value, parseInt(param))) {
        errors.push(`${field.name || field.id} must be at most ${param} characters`);
      } else if (ruleName === 'minValue' && value && !ValidationRules.minValue(value, parseInt(param))) {
        errors.push(`${field.name || field.id} must be at least ${param}`);
      } else if (ruleName === 'maxValue' && value && !ValidationRules.maxValue(value, parseInt(param))) {
        errors.push(`${field.name || field.id} must be at most ${param}`);
      }
    }
  });

  return errors;
}

// ═════════════════════════════════════════════════════════════
// 4. API ERROR HANDLING (Issue #14)
// ═════════════════════════════════════════════════════════════

async function fetchJSON(url, options = {}) {
  let targetUrl = url;
  if (url.startsWith('/api')) {
    const base = typeof API_BASE !== 'undefined' ? API_BASE : 'http://127.0.0.1:8000';
    targetUrl = `${base}${url}`;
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

// ═════════════════════════════════════════════════════════════
// 5. EMPTY STATE HANDLING (Issue #11)
// ═════════════════════════════════════════════════════════════

function showEmptyState(container, icon = '📭', title = 'No data', message = 'Get started by creating your first item', actionText = null, actionCallback = null) {
  const html = `
    <div class="empty-state">
      <div class="empty-state-icon" style="font-size: 3rem; margin-bottom: var(--space-4);">${icon}</div>
      <h3 style="color: var(--color-text-primary); margin: 0 0 var(--space-2) 0;">${title}</h3>
      <p style="color: var(--color-text-secondary); margin: 0 0 var(--space-4) 0;">${message}</p>
      ${actionText ? `<button class="btn-primary" style="background: var(--color-primary); color: white; padding: var(--space-2) var(--space-6); border: none; border-radius: var(--radius-md); cursor: pointer; font-weight: 600; min-height: 44px;">${actionText}</button>` : ''}
    </div>
  `;

  container.innerHTML = html;

  if (actionText && actionCallback) {
    container.querySelector('button').addEventListener('click', actionCallback);
  }
}

// ═════════════════════════════════════════════════════════════
// 6. CONFIRMATION DIALOGS (Issue #18)
// ═════════════════════════════════════════════════════════════

function showConfirmation(title, message, onConfirm, onCancel = null) {
  return new Promise((resolve) => {
    if (window.confirm(`${title}\n\n${message}`)) {
      onConfirm && onConfirm();
      resolve(true);
    } else {
      onCancel && onCancel();
      resolve(false);
    }
  });
}

// ═════════════════════════════════════════════════════════════
// 7. MODAL UTILITIES
// ═════════════════════════════════════════════════════════════

function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('active');
    modal.style.display = 'flex';
    const closeBtn = modal.querySelector('.modal-close');
    if (closeBtn) closeBtn.focus();
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('active');
    modal.style.display = 'none';
  }
}

// Close modal on background click
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[class*="modal"]').forEach(modal => {
    if (modal.style.display === 'flex' || !modal.classList.contains('hidden')) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.classList.add('hidden');
        }
      });

      // Close on Escape key
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
          modal.classList.add('hidden');
        }
      });
    }
  });
});

// ═════════════════════════════════════════════════════════════
// 8. FORMAT UTILITIES
// ═════════════════════════════════════════════════════════════

function formatPhoneNumber(value) {
  const cleaned = value.replace(/\D/g, '');
  if (cleaned.length > 10) return cleaned.slice(0, 10);
  return cleaned;
}

function formatDate(date) {
  if (typeof date === 'string') date = new Date(date);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

function formatDateTime(date) {
  if (typeof date === 'string') date = new Date(date);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

// ═════════════════════════════════════════════════════════════
// 9. ACCESSIBILITY HELPERS
// ═════════════════════════════════════════════════════════════

function makeAccessible(element) {
  // Ensure buttons are focusable
  if (element.tagName !== 'BUTTON' && element.onclick) {
    element.setAttribute('role', 'button');
    element.setAttribute('tabindex', '0');
    element.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        element.click();
      }
    });
  }
}

// ═════════════════════════════════════════════════════════════
// 10. SCROLL TO TOP BUTTON
// ═════════════════════════════════════════════════════════════

function addScrollToTopButton() {
  if (document.querySelector('[data-scroll-to-top]')) return; // Already added

  const btn = document.createElement('button');
  btn.innerHTML = '⬆️';
  btn.setAttribute('data-scroll-to-top', 'true');
  btn.style.cssText = `
    position: fixed;
    bottom: 20px;
    right: 20px;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    border: none;
    background: var(--color-primary);
    color: white;
    cursor: pointer;
    display: none;
    z-index: 999;
    transition: all var(--transition-base);
  `;

  document.body.appendChild(btn);

  window.addEventListener('scroll', () => {
    btn.style.display = window.scrollY > 300 ? 'flex' : 'none';
    btn.style.justifyContent = 'center';
    btn.style.alignItems = 'center';
  });

  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

// ═════════════════════════════════════════════════════════════
// 11. PHONE INPUT AUTO-FORMAT
// ═════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('input[type="tel"]').forEach(input => {
    input.addEventListener('input', (e) => {
      e.target.value = formatPhoneNumber(e.target.value);
    });
  });
});

// ═════════════════════════════════════════════════════════════
// 12. AUTO-INITIALIZE ACCESSIBILITY
// ═════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[onclick]').forEach(makeAccessible);
  addScrollToTopButton();
});
