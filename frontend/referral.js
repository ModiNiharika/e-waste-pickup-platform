/**
 * Referral System
 * Share and earn rewards
 */

async function loadReferralData() {
  try {
    const user = getUser();
    if (!user || !user.token) return;

    const res = await fetchJSON('/api/users/me/referral-code', {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${user.token}` }
    });

    // Display referral code
    const codeEl = document.getElementById('referral-code');
    const totalEl = document.getElementById('total-referrals');
    const bonusEl = document.getElementById('bonus-earned');
    if (codeEl) codeEl.textContent = res.referral_code || '—';
    if (totalEl) totalEl.textContent = res.total_referrals || 0;
    if (bonusEl) bonusEl.textContent = res.total_bonus_earned || 0;

    // Load list of referrals
    loadReferralsList(user.token);
  } catch (error) {
    console.error('Failed to load referral data', error);
  }
}

async function loadReferralsList(authToken) {
  try {
    const res = await fetchJSON('/api/users/me/referrals', {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${authToken}` }
    });

    const container = document.getElementById('referrals-list');
    if (!container) return;
    if (!res || res.length === 0) {
      container.innerHTML = '<p style="color: var(--color-text-secondary);">No referrals yet. Share your code!</p>';
      return;
    }

    container.innerHTML = res.map(ref => `
      <div style="padding: var(--space-3); border-bottom: 1px solid var(--color-border-light);">
        <div style="font-weight: 600;">${ref.referee_name}</div>
        <div style="font-size: var(--font-size-sm); color: var(--color-text-secondary);">
          Status: ${ref.status === 'completed' ? '✓ Earned' : '⏳ Pending'} • +${ref.bonus_amount} pts
        </div>
      </div>
    `).join('');
  } catch (error) {
    console.error('Failed to load referrals', error);
  }
}

function copyReferralCode() {
  const code = document.getElementById('referral-code').textContent;
  navigator.clipboard.writeText(code);
  showNotification('Code copied!', 'success');
}

function shareViaWhatsApp() {
  const code = document.getElementById('referral-code').textContent;
  const msg = `Join Chakra and earn rewards for recycling! Use my referral code: ${code} 🌍`;
  window.location.href = `https://wa.me/?text=${encodeURIComponent(msg)}`;
}

function shareViaEmail() {
  const code = document.getElementById('referral-code').textContent;
  const subject = 'Join Chakra - E-waste Recycling with Rewards!';
  const body = `Hi,\n\nJoin me on Chakra and earn rewards for recycling e-waste responsibly!\n\nUse my referral code: ${code}\n\nEarn 500 bonus points when you complete your first pickup!\n\nLet's make a difference together! 🌍\n\nhttps://chakra.app`;
  window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

// Load on page load
window.addEventListener('DOMContentLoaded', loadReferralData);
