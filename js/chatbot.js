/* Smart Ghar AI shopping assistant. AI calls go only to our same-origin serverless route. */
(function (window, document) {
  'use strict';
  var SG = window.SG;
  if (!SG) return;
  var U = SG.utils;
  var products = [];
  var loaded = false;
  var loading = null;
  var history = [];

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function build() {
    var launcher = el('button', 'sg-chat-launcher');
    launcher.type = 'button';
    launcher.setAttribute('aria-label', 'Open Smart Ghar AI assistant');
    launcher.setAttribute('aria-expanded', 'false');
    launcher.innerHTML = '<img class="sg-chat-launcher__mark" src="/images/chatbot-mark.svg" alt=""><span class="sg-chat-launcher__tip">Smart Ghar AI assistant</span><span class="sg-chat-launcher__ping" aria-hidden="true"></span>';

    var panel = el('section', 'sg-chat');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Smart Ghar AI shopping assistant');
    panel.setAttribute('aria-hidden', 'true');
    panel.innerHTML = '<header class="sg-chat__head"><img class="sg-chat__logo" src="/images/chatbot-mark.svg" alt=""><span class="sg-chat__brand"><strong>Smart Ghar Assistant</strong><small><i></i> AI shopping help</small></span><button type="button" class="sg-chat__close" aria-label="Close chat"><i class="fa-solid fa-xmark"></i></button></header>' +
      '<div class="sg-chat__messages" aria-live="polite" aria-relevant="additions"></div><div class="sg-chat__quick"><button type="button" data-chat-prompt="Popular products dikhao">Popular products</button><button type="button" data-chat-prompt="Delivery charges kya hain?">Delivery</button></div>' +
      '<form class="sg-chat__form"><input name="question" type="text" maxlength="600" placeholder="Apna sawal likhein…" aria-label="Your question" autocomplete="off"><button type="submit" aria-label="Send message"><i class="fa-solid fa-arrow-up"></i></button></form><div class="sg-chat__note">AI answers can be imperfect · Verify prices at checkout</div>';
    document.body.appendChild(launcher);
    document.body.appendChild(panel);

    var messages = panel.querySelector('.sg-chat__messages');
    var input = panel.querySelector('input[name="question"]');
    var send = panel.querySelector('.sg-chat__form button');
    function open() {
      panel.classList.add('is-open'); panel.setAttribute('aria-hidden', 'false');
      launcher.setAttribute('aria-expanded', 'true');
      if (!messages.childElementCount) addMessage('assistant', 'Assalam-o-alaikum! 👋 Main Smart Ghar ka AI shopping assistant hoon. Product, features ya apni need ke baare mein poochhein—main current catalog se madad karunga.');
      input.focus(); ensureCatalog();
    }
    function close() {
      panel.classList.remove('is-open'); panel.setAttribute('aria-hidden', 'true'); launcher.setAttribute('aria-expanded', 'false'); launcher.focus();
    }
    function addMessage(kind, text) {
      var bubble = el('div', 'sg-chat__bubble sg-chat__bubble--' + kind, text);
      messages.appendChild(bubble); messages.scrollTop = messages.scrollHeight;
      return bubble;
    }
    function ensureCatalog() {
      if (loaded || loading || !SG.sb) return loading;
      loading = SG.sb.from('products').select('id,title,short_description,full_description,category,sale_price,original_price,stock_quantity,image_url').eq('is_active', true).limit(200)
        .then(function (res) { if (!res.error) { products = res.data || []; loaded = true; } })
        .catch(function () {}).finally(function () { loading = null; });
      return loading;
    }
    function catalogContext() {
      return products.slice(0, 40).map(function (p) {
        return {
          title: p.title,
          category: p.category,
          short_description: p.short_description,
          full_description: p.full_description,
          sale_price: p.sale_price,
          original_price: p.original_price,
          stock_quantity: p.stock_quantity
        };
      });
    }
    function addSupportLink(question) {
      var wa = el('a', 'sg-chat__support', 'WhatsApp support se baat karein');
      wa.href = U.waLink('Hi Smart Ghar! I need help: ' + question); wa.target = '_blank'; wa.rel = 'noopener noreferrer';
      messages.appendChild(wa); messages.scrollTop = messages.scrollHeight;
    }
    async function answer(question) {
      var q = question.trim(); if (!q || send.disabled) return;
      addMessage('user', q);
      input.value = ''; send.disabled = true; launcher.classList.add('is-thinking');
      history.push({ role: 'user', content: q });
      var pending = addMessage('assistant', 'Soch raha hoon…'); pending.classList.add('is-typing');
      try {
        await ensureCatalog();
        var response = await fetch('/api/chat', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: history.slice(-10), catalog: catalogContext() })
        });
        var data = await response.json().catch(function () { return {}; });
        if (!response.ok || !data.reply) throw new Error(data.error || 'Assistant abhi jawab nahi de saka.');
        pending.textContent = data.reply; pending.classList.remove('is-typing');
        history.push({ role: 'assistant', content: data.reply });
      } catch (error) {
        pending.textContent = error.message || 'Assistant abhi available nahi. Thori dair baad try karein.';
        pending.classList.remove('is-typing'); addSupportLink(q);
        history.pop();
      } finally {
        send.disabled = false; launcher.classList.remove('is-thinking'); messages.scrollTop = messages.scrollHeight;
      }
    }

    launcher.addEventListener('click', function () { panel.classList.contains('is-open') ? close() : open(); });
    panel.querySelector('.sg-chat__close').addEventListener('click', close);
    panel.querySelector('.sg-chat__form').addEventListener('submit', function (e) { e.preventDefault(); answer(input.value); });
    panel.querySelectorAll('[data-chat-prompt]').forEach(function (button) { button.addEventListener('click', function () { answer(button.dataset.chatPrompt); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('is-open')) close(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})(window, document);
