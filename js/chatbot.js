/* ===================================================================
   CLAIR DE LOI — AI Chatbot Widget
   Powered by Google Gemini via the site's own /api/chat proxy.
   The API key lives on the server only — never put it in this file.
   =================================================================== */
import { loadOpportunities } from './opportunities.js';

const MAX_TURNS = 20; // keep the conversation sent to the server short

// The assistant's instructions live on the server (CHAT_SYSTEM_PROMPT in app.py), so this
// endpoint can't be reused as an open Gemini proxy. The browser only adds site context.


let siteContext = '';
let contextLoaded = false;

async function buildSiteContext() {
  if (contextLoaded) return siteContext;
  contextLoaded = true;
  const parts = [];
  try {
    const res = await fetch('/api/articles');
    if (res.ok) {
      const list = await res.json();
      const arts = (Array.isArray(list) ? list : list.articles || [])
        .filter(a => a && a.title && (a.status === undefined || a.status === 'published'))
        .slice(0, 30)
        .map(a => `- "${a.title}"${a.category ? ` (${a.category})` : ''} → #/article/${a.id}`);
      if (arts.length) parts.push('Articles currently on the site (link to them when relevant):\n' + arts.join('\n'));
    }
  } catch (e) { /* context is optional */ }
  try {
    const list = await loadOpportunities();
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const open = list.filter(o => !o._deadline || o._deadline >= today).slice(0, 40)
      .map(o => `- ${o.title} — ${o.org_name} (${o.opp_type}, ${o.interest}, ${o._dur}, ages ${o.age_min}–${o.age_max}${o.deadline ? `, apply by ${o.deadline}` : ', rolling'})`);
    parts.push(open.length ? 'Opportunities currently listed on the portal (#/opportunities):\n' + open.join('\n') : 'The Opportunities portal (#/opportunities) has no open listings right now.');
  } catch (e) { /* context is optional */ }
  siteContext = parts.join('\n\n');
  return siteContext;
}

const SUGGEST = {
  portal: [['Help me write a cover email', 'Help me write a short cover email for a law internship.'], ['Can I work at 15 in Singapore?', 'Can I work or intern at 15 in Singapore? What are the rules?'], ['Law degree options', 'What are my options for studying law in Singapore?'], ['Find me a short placement', 'Find me a short placement on this site that suits a 16-year-old interested in law.']],
  site: [['What is a tort?', 'What is a tort?'], ['Find me an internship', 'Find me an internship on this site for a 16-year-old who likes law.'], ['How do I study law?', 'How do I study law in Singapore, and what should I do now to prepare?']]
};
function renderSuggestions(el) {
  if (!el || el.dataset.used) return;
  const set = (location.hash || '').startsWith('#/opportunities') || (location.hash || '').startsWith('#/internships') ? SUGGEST.portal : SUGGEST.site;
  el.innerHTML = set.map(([label, q]) => `<button class="chat-suggestion" data-q="${q.replace(/"/g, '&quot;')}">${label}</button>`).join('');
}

let chatHistory = [];
let chatOpen = false;

function renderChatWidget() {
  return `
    <button class="chat-toggle" id="chat-toggle" aria-label="Open the Ask Clair assistant" aria-expanded="false">
      <span class="chat-toggle-pulse"></span>
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>
      <span>ASK CLAIR</span>
    </button>
    <div class="chat-window" id="chat-window" role="dialog" aria-label="Ask Clair, the Clair De Loi AI assistant">
      <div class="chat-header">
        <div class="chat-header-avatar">CL</div>
        <div class="chat-header-info">
          <div class="chat-header-name">ASK CLAIR</div>
          <div class="chat-header-status"><div class="chat-status-dot"></div><span>AI assistant · online</span></div>
        </div>
        <button class="chat-close" id="chat-close" aria-label="Close chat">✕</button>
      </div>
      <div class="chat-messages" id="chat-messages" aria-live="polite">
        <div class="chat-message bot">Hi! I can help with legal concepts, the glossary, quizzes, internships on this site, and general questions about studying law, or anything else you're curious about.</div>
      </div>
      <div class="chat-suggestions" id="chat-suggestions"></div>
      <div class="chat-footer">
        <input type="text" class="chat-input" id="chat-input" placeholder="Type a question…" autocomplete="off" maxlength="2000" aria-label="Message">
        <button class="chat-send" id="chat-send" aria-label="Send message">SEND</button>
      </div>
      <p class="chat-note">AI answers can be wrong. For advice on your own legal situation, speak to a lawyer.</p>
    </div>
  `;
}

const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function formatBotMessage(text) {
  // Escape first so model output can never inject HTML, then apply light markdown.
  let s = escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<em>$2</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    // on-site links like #/internships or #/article/12
    .replace(/(^|[\s(])(#\/[A-Za-z0-9/_-]*)/g, '$1<a href="$2" style="color:var(--crimson);text-decoration:underline;">$2</a>')
    // plain https links
    .replace(/(^|[\s(])(https:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener noreferrer" style="color:var(--crimson);text-decoration:underline;">$2</a>');

  // Lists and paragraphs
  const lines = s.split('\n');
  let html = '', list = null;
  const close = () => { if (list) { html += `</${list}>`; list = null; } };
  for (const raw of lines) {
    const line = raw.trimEnd();
    let m;
    if ((m = line.match(/^\s*[-•*]\s+(.*)/))) { if (list !== 'ul') { close(); html += '<ul style="margin:.35em 0 .35em 1.1em;list-style:disc;">'; list = 'ul'; } html += `<li>${m[1]}</li>`; }
    else if ((m = line.match(/^\s*\d+[.)]\s+(.*)/))) { if (list !== 'ol') { close(); html += '<ol style="margin:.35em 0 .35em 1.2em;list-style:decimal;">'; list = 'ol'; } html += `<li>${m[1]}</li>`; }
    else if (!line.trim()) { close(); }
    else if ((m = line.match(/^#{1,4}\s+(.*)/))) { close(); html += `<p><strong>${m[1]}</strong></p>`; }
    else { close(); html += `<p>${line}</p>`; }
  }
  close();
  return html;
}

function addMessage(container, text, role) {
  const msg = document.createElement('div');
  msg.className = `chat-message ${role}`;
  if (role === 'bot') msg.innerHTML = formatBotMessage(text);
  else msg.textContent = text;
  container.appendChild(msg);
  container.scrollTop = container.scrollHeight;
}

function showTyping(container) {
  const typing = document.createElement('div');
  typing.className = 'chat-typing';
  typing.id = 'chat-typing';
  typing.innerHTML = '<div class="chat-typing-dot"></div><div class="chat-typing-dot"></div><div class="chat-typing-dot"></div>';
  container.appendChild(typing);
  container.scrollTop = container.scrollHeight;
  return typing;
}

async function sendToGemini(userMessage) {
  chatHistory.push({ role: 'user', parts: [{ text: userMessage }] });
  if (chatHistory.length > MAX_TURNS * 2) chatHistory = chatHistory.slice(-MAX_TURNS * 2);

  const context = await buildSiteContext();
  const page = (location.hash || '#/').slice(1);
  const body = { contents: chatHistory, context: `${context}${context ? '\n\n' : ''}The visitor is on page: ${page}` };

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      console.error('Chat proxy error:', res.status, await res.text());
      throw new Error('API request failed');
    }
    const data = await res.json();
    const reply = data.reply || "Sorry, I couldn't come up with an answer. Could you try asking another way?";
    chatHistory.push({ role: 'model', parts: [{ text: reply }] });
    return reply;
  } catch (error) {
    console.error('Chat error:', error);
    chatHistory.pop(); // don't keep the unanswered question in history
    return "I'm sorry, I couldn't reach the server just now. Please check your connection and try again.";
  }
}

export function initChatbot() {
  const wrapper = document.createElement('div');
  wrapper.id = 'chatbot-widget';
  wrapper.innerHTML = renderChatWidget();
  document.body.appendChild(wrapper);

  const toggle = document.getElementById('chat-toggle');
  const window_ = document.getElementById('chat-window');
  const close = document.getElementById('chat-close');
  const input = document.getElementById('chat-input');
  const send = document.getElementById('chat-send');
  const messages = document.getElementById('chat-messages');
  const suggestions = document.getElementById('chat-suggestions');
  let busy = false;

  toggle.addEventListener('click', () => {
    chatOpen = !chatOpen;
    window_.classList.toggle('active', chatOpen);
    toggle.setAttribute('aria-expanded', String(chatOpen));
    if (chatOpen) { input.focus(); buildSiteContext(); renderSuggestions(suggestions); }
  });

  close.addEventListener('click', () => {
    chatOpen = false;
    window_.classList.remove('active');
  });

  // Links inside answers that point to pages on this site close the chat on small screens.
  messages.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#/"]');
    if (a && window.innerWidth < 640) { chatOpen = false; window_.classList.remove('active'); }
  });

  async function handleSend() {
    const text = input.value.trim();
    if (!text || busy) return;
    busy = true; send.disabled = true;
    input.value = '';
    suggestions.style.display = 'none'; suggestions.dataset.used = '1';
    addMessage(messages, text, 'user');
    const typing = showTyping(messages);
    const reply = await sendToGemini(text);
    typing.remove();
    addMessage(messages, reply, 'bot');
    busy = false; send.disabled = false; input.focus();
  }

  send.addEventListener('click', handleSend);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  });

  renderSuggestions(suggestions);
  window.addEventListener('hashchange', () => renderSuggestions(suggestions));
  suggestions.addEventListener('click', (e) => {
    const btn = e.target.closest('.chat-suggestion');
    if (btn) { input.value = btn.dataset.q; handleSend(); }
  });
}
