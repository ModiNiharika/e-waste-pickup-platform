/**
 * Payment System - Razorpay Integration
 * Handles point redemption & cashback
 */

async function initiatePayment(points) {
  const user = getUser();
  if (!user || !user.id) {
    showNotification('Please login first', 'error');
    return;
  }
  const userId = user.id;

  const btn = document.getElementById('cashback-btn');
  if (btn) setButtonLoading(btn, true);

  try {
    // Create Razorpay order - backend expects user_id and points as query params
    const order = await fetchJSON(`/api/payments/create-order?user_id=${userId}&points=${points}`, {
      method: 'POST'
    });

    // Initialize Razorpay — set window.RAZORPAY_KEY before loading this file to override
    const options = {
      key: window.RAZORPAY_KEY || 'rzp_test_placeholder',
      amount: order.amount,
      currency: order.currency,
      order_id: order.order_id,
      handler: async (response) => {
        await verifyPayment(order.order_id, userId, response.razorpay_payment_id);
      },
      prefill: {
        contact: user.phone_number || '',
        email: user.email || ''
      },
      notes: {
        user_id: userId.toString(),
        points_redeemed: points.toString()
      }
    };

    const razorpay = new Razorpay(options);
    razorpay.open();
  } catch (error) {
    showNotification('Failed to create payment: ' + error.message, 'error');
  } finally {
    if (btn) setButtonLoading(btn, false);
  }
}

async function verifyPayment(orderId, userId, paymentId) {
  try {
    // Verify payment - backend expects order_id and user_id as query params
    const res = await fetchJSON(`/api/payments/verify?order_id=${orderId}&user_id=${userId}`, {
      method: 'POST'
    });

    showNotification(`✓ ₹${res.amount} credited to your account!`, 'success');
    
    // Close rewards modal if it exists
    closeModal('rewards-modal');
    
    // Update local user points in UI dynamically
    const user = getUser();
    if (user) {
      user.total_points = Math.max(0, user.total_points - (res.amount * 10)); // 100 points = 10 rupees
      setUser(user);
      
      const ptsDisp = document.getElementById('points-display');
      const ptsTot = document.getElementById('total-points');
      if (ptsDisp) ptsDisp.textContent = user.total_points;
      if (ptsTot) ptsTot.textContent = user.total_points;
    }
    
    // Reload after a delay so they see the success notification
    setTimeout(() => {
      location.reload();
    }, 1500);
  } catch (error) {
    showNotification('Payment verification failed: ' + error.message, 'error');
  }
}

// Cashback redemption is now handled by chakra-updates.js
