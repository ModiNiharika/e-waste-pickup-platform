// ═════════════════════════════════════════════════════════════
// CHAKRA SUPPORT CHATBOT (chat.js)
// Simple keyword matching and FAQs (No AI)
// ═════════════════════════════════════════════════════════════

function ensureChatbotInjected() {
    if (document.getElementById('chatbot-widget')) return;
    const chatbotHTML = `
    <div id="chatbot-widget" class="chatbot-widget" style="position: fixed; bottom: 20px; right: 20px; z-index: 9900; display: flex; flex-direction: column; align-items: flex-end;">
        <div id="chatbot-panel" class="hidden" style="width: 320px; height: 420px; background: white; border: 1px solid var(--color-border-light); border-radius: var(--radius-lg); box-shadow: var(--shadow-xl); display: flex; flex-direction: column; margin-bottom: 16px; overflow: hidden; transform-origin: bottom right; transition: all var(--transition-fast);">
            <div style="background: var(--color-primary); color: white; padding: 16px; font-weight: bold; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 2px 4px rgba(0,0,0,0.1); z-index: 2;">
                <div style="display: flex; align-items: center; gap: 8px;">
                    <span style="font-size: 1.2rem;">💬</span>
                    <span>Chakra Support</span>
                </div>
                <button onclick="document.getElementById('chatbot-panel').classList.add('hidden')" style="background: none; border: none; color: white; cursor: pointer; font-size: 1.4rem; line-height: 1;">&times;</button>
            </div>
            <div id="chatbot-messages" style="flex: 1; padding: 16px; overflow-y: auto; display: flex; flex-direction: column; gap: 12px; background: var(--color-bg-secondary);">
                <div style="align-self: flex-start; background: white; padding: 12px 16px; border-radius: 16px; border-bottom-left-radius: 4px; box-shadow: var(--shadow-sm); max-width: 85%; line-height: 1.4;">
                    Hi there! 👋 Welcome to Chakra. How can I help you today?
                </div>
                <div class="chatbot-quick-replies" style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 4px;">
                    <button class="btn btn-outline btn-sm" style="padding: 6px 12px; border: 1px solid var(--color-primary); border-radius: var(--radius-full); background: transparent; cursor: pointer; font-size: 0.85rem; color: var(--color-primary);" onclick="sendChatbotMessage('Schedule a Pickup')">Schedule Pickup</button>
                    <button class="btn btn-outline btn-sm" style="padding: 6px 12px; border: 1px solid var(--color-primary); border-radius: var(--radius-full); background: transparent; cursor: pointer; font-size: 0.85rem; color: var(--color-primary);" onclick="sendChatbotMessage('Check my rewards')">My Rewards</button>
                    <button class="btn btn-outline btn-sm" style="padding: 6px 12px; border: 1px solid var(--color-primary); border-radius: var(--radius-full); background: transparent; cursor: pointer; font-size: 0.85rem; color: var(--color-primary);" onclick="sendChatbotMessage('Track my e-waste')">Track E-Waste</button>
                </div>
            </div>
            <div style="padding: 12px; border-top: 1px solid var(--color-border-light); display: flex; background: white; z-index: 2;">
                <input type="text" id="chatbot-input" placeholder="Type a message..." style="flex: 1; padding: 10px 16px; border: 1px solid var(--color-border-default); border-radius: var(--radius-full); outline: none; font-family: inherit;">
                <button onclick="sendChatbotInput()" class="btn btn-primary" style="margin-left: 8px; border-radius: 50%; width: 40px; height: 40px; padding: 0; display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow-sm);">➤</button>
            </div>
        </div>
        <button id="chatbot-toggle" class="btn btn-primary" style="border-radius: 50%; width: 60px; height: 60px; display: flex; justify-content: center; align-items: center; box-shadow: var(--shadow-lg); font-size: 1.8rem; transition: transform 0.2s; cursor: pointer;">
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

window.sendChatbotInput = function() {
    const input = document.getElementById('chatbot-input');
    const msg = input.value.trim();
    if (msg) {
        window.sendChatbotMessage(msg);
        input.value = '';
    }
};

window.sendChatbotMessage = async function(msg) {
    const messagesDiv = document.getElementById('chatbot-messages');
    
    // Append User Message
    const userBubble = document.createElement('div');
    userBubble.style.cssText = 'align-self: flex-end; background: var(--color-primary); color: white; padding: 12px 16px; border-radius: 16px; border-bottom-right-radius: 4px; max-width: 85%; box-shadow: var(--shadow-sm); line-height: 1.4;';
    userBubble.textContent = msg;
    messagesDiv.appendChild(userBubble);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;

    // Hide quick replies
    const quickReplies = messagesDiv.querySelector('.chatbot-quick-replies');
    if (quickReplies) quickReplies.style.display = 'none';

    // Typing Indicator
    const typingBubble = document.createElement('div');
    typingBubble.style.cssText = 'align-self: flex-start; background: white; padding: 12px 16px; border-radius: 16px; border-bottom-left-radius: 4px; box-shadow: var(--shadow-sm); color: var(--color-text-tertiary); font-style: italic;';
    typingBubble.textContent = 'Typing...';
    messagesDiv.appendChild(typingBubble);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;

    // Fake delay
    await new Promise(r => setTimeout(r, 600 + Math.random() * 400));
    typingBubble.remove();

    // Logic matching
    let botMsg = "I'm sorry, I don't understand that right now. Please try one of the quick options.";
    const lowerMsg = msg.toLowerCase();

    if (lowerMsg.includes('schedule') || lowerMsg.includes('pickup')) {
        botMsg = "You can schedule a pickup by going to the 'Schedule Pickup' page! We accept Mobiles, Laptops, Accessories, and Large Appliances.";
    } else if (lowerMsg.includes('cashback') || lowerMsg.includes('points') || lowerMsg.includes('reward')) {
        const user = typeof getUser === 'function' ? getUser() : null;
        const pts = user ? (user.total_points || 0) : 0;
        botMsg = `You currently have ${pts} points available. You can redeem them for cashback by clicking on your points badge in the navbar!`;
    } else if (lowerMsg.includes('track') || lowerMsg.includes('status')) {
        botMsg = "Head over to the 'My Pickups' page to track the exact status of your current requests.";
    } else if (lowerMsg.includes('wipe') || lowerMsg.includes('data')) {
        botMsg = "Yes! For laptops and mobiles, we provide a secure data wipe certificate once the item reaches our facility. You can download it from 'My Pickups'.";
    }

    // Append Bot Message
    const botBubble = document.createElement('div');
    botBubble.style.cssText = 'align-self: flex-start; background: white; padding: 12px 16px; border-radius: 16px; border-bottom-left-radius: 4px; box-shadow: var(--shadow-sm); max-width: 85%; line-height: 1.4; color: var(--color-text-primary);';
    botBubble.textContent = botMsg;
    messagesDiv.appendChild(botBubble);

    // Show quick replies again
    if (quickReplies) {
        quickReplies.style.display = 'flex';
        messagesDiv.appendChild(quickReplies);
    }
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
};

// Auto-init if dom is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureChatbotInjected);
} else {
    ensureChatbotInjected();
}
