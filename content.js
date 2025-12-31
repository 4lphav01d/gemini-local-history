const STORAGE_KEY = 'gemini_local_db';

// --- ROBUST SELECTORS ---
const SELECTORS = {
  chatContainer: 'main',
  messages: 'div[role="article"]',
  inputBox: 'div[role="textbox"]',
  sidebar: 'nav',
  chatTitle: 'h1'
};

const saveChat = () => {
  const articles = document.querySelectorAll(SELECTORS.messages);
  if (articles.length === 0) return;

  const messages = Array.from(articles).map(m => {
    // Check for "You" or user-specific icons/labels
    const isUser = m.innerText.toLowerCase().includes("you") || m.querySelector('img[alt*="User"]');
    return {
      role: isUser ? "user" : "model",
      content: m.innerText.trim()
    };
  });

  const title = document.querySelector(SELECTORS.chatTitle)?.innerText || "Untitled Conversation";
  const chatId = window.location.pathname.split('/').pop() || 'active-session';

  chrome.storage.local.get({ [STORAGE_KEY]: {} }, (res) => {
    const db = res[STORAGE_KEY];
    db[chatId] = { title, messages, timestamp: Date.now() };
    chrome.storage.local.set({ [STORAGE_KEY]: db });
  });
};

const injectUI = () => {
  const nav = document.querySelector(SELECTORS.sidebar);
  if (!nav || document.getElementById('glhp-root')) return;

  const root = document.createElement('div');
  root.id = 'glhp-root';
  root.innerHTML = `
    <div class="glhp-label">LOCAL HISTORY</div>
    <input type="text" id="glhp-search" placeholder="Search local chats...">
    <div id="glhp-list"></div>
  `;
  nav.appendChild(root);

  document.getElementById('glhp-search').oninput = (e) => {
    const q = e.target.value.toLowerCase();
    document.querySelectorAll('.glhp-item').forEach(el => {
      el.style.display = el.innerText.toLowerCase().includes(q) ? "block" : "none";
    });
  };
  refreshList();
};

const refreshList = () => {
  const list = document.getElementById('glhp-list');
  chrome.storage.local.get({ [STORAGE_KEY]: {} }, (res) => {
    const chats = Object.entries(res[STORAGE_KEY]).sort((a,b) => b[1].timestamp - a[1].timestamp);
    list.innerHTML = chats.map(([id, data]) => `
      <div class="glhp-item" data-id="${id}">${data.title}</div>
    `).join('');

    document.querySelectorAll('.glhp-item').forEach(el => {
      el.onclick = () => resumeChat(el.dataset.id);
    });
  });
};

const resumeChat = (id) => {
  chrome.storage.local.get({ [STORAGE_KEY]: {} }, (res) => {
    const chat = res[STORAGE_KEY][id];
    const summary = chat.messages.slice(-8).map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n\n');
    const input = document.querySelector(SELECTORS.inputBox);
    if (input) {
      input.focus();
      input.innerText = `[RECALLING CONTEXT]\n${summary}\n---\nContinue: `;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
};

// Start the engine
setInterval(() => {
  saveChat();
  injectUI();
}, 4000);