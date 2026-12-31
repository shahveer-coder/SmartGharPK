/* Smart Ghar catalog helper — deterministic answers grounded in active catalog data. */
(function (window, document) {
  'use strict';
  var SG = window.SG;
  if (!SG) return;
  var U = SG.utils;
  var products = [];
  var loaded = false;
  var loading = null;

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function build() {
    var launcher = el('button', 'sg-chat-launcher');
    launcher.type = 'button';
    launcher.setAttribute('aria-label', 'Ask Smart Ghar assistant');
    launcher.setAttribute('aria-expanded', 'false');
    launcher.innerHTML = '<span class="sg-chat-launcher__mark" aria-hidden="true"><i class="fa-solid fa-sparkles"></i></span><span class="sg-chat-launcher__tip">Ask Smart Ghar</span>';

    var panel = el('section', 'sg-chat');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Smart Ghar shopping assistant');
    panel.setAttribute('aria-hidden', 'true');
    panel.innerHTML = '<header class="sg-chat__head"><span class="sg-chat__logo"><i class="fa-solid fa-house"></i></span><span class="sg-chat__brand"><strong>Smart Ghar</strong><small><i></i> Shopping assistant</small></span><button type="button" class="sg-chat__close" aria-label="Close chat"><i class="fa-solid fa-xmark"></i></button></header>' +
      '<div class="sg-chat__messages" aria-live="polite"></div><div class="sg-chat__quick"><button type="button" data-chat-prompt="Show me popular products">Popular products</button><button type="button" data-chat-prompt="How much is delivery?">Delivery</button></div>' +
      '<form class="sg-chat__form"><input name="question" type="text" maxlength="240" placeholder="Ask about products…" aria-label="Your question" autocomplete="off"><button type="submit" aria-label="Send message"><i class="fa-solid fa-arrow-up"></i></button></form><div class="sg-chat__note">Answers use Smart Ghar’s current catalog</div>';
    document.body.appendChild(launcher);
    document.body.appendChild(panel);

    var messages = panel.querySelector('.sg-chat__messages');
    var input = panel.querySelector('input[name="question"]');
    function open() {
      panel.classList.add('is-open'); panel.setAttribute('aria-hidden', 'false');
      launcher.setAttribute('aria-expanded', 'true');
      if (!messages.childElementCount) addMessage('bot', 'Assalam-o-alaikum! 👋 Main Smart Ghar ka shopping assistant hoon. Product ka naam ya apni need batayein—main catalog se options dhoondta hoon.');
      input.focus();
      ensureCatalog();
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
      loading = SG.sb.from('products').select('id,title,short_description,full_description,category,sale_price,original_price,stock_quantity,image_url,is_active').eq('is_active', true).limit(200)
        .then(function (res) { if (!res.error) { products = res.data || []; loaded = true; } })
        .catch(function () {}).finally(function () { loading = null; });
      return loading;
    }
    function rank(query) {
      var words = query.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, ' ').split(/\s+/).filter(function (w) { return w.length > 1; });
      return products.map(function (p) {
        var hay = [p.title, p.category, p.short_description, p.full_description].join(' ').toLowerCase();
        var score = words.reduce(function (sum, w) { return sum + (hay.indexOf(w) !== -1 ? (String(p.title).toLowerCase().indexOf(w) !== -1 ? 4 : 1) : 0); }, 0);
        return { product: p, score: score };
      }).filter(function (x) { return x.score > 0; }).sort(function (a, b) { return b.score - a.score; }).slice(0, 3).map(function (x) { return x.product; });
    }
    function showProducts(list) {
      var wrap = el('div', 'sg-chat__products');
      list.forEach(function (p) {
        var card = el('a', 'sg-chat__product');
        card.href = 'product-detail.html?id=' + encodeURIComponent(p.id);
        var img = el('img'); img.src = U.safeUrl(p.image_url); img.alt = ''; img.loading = 'lazy';
        var info = el('span', 'sg-chat__product-info');
        info.appendChild(el('strong', '', p.title));
        var price = Number(p.sale_price != null ? p.sale_price : p.original_price);
        info.appendChild(el('small', '', Number.isFinite(price) && price > 0 ? U.money(price) : 'Price not listed'));
        if (Number(p.stock_quantity) <= 0) info.appendChild(el('small', 'sg-chat__stock', 'Currently out of stock'));
        card.appendChild(img); card.appendChild(info); wrap.appendChild(card);
      });
      messages.appendChild(wrap); messages.scrollTop = messages.scrollHeight;
    }
    async function answer(question) {
      var q = question.trim(); if (!q) return;
      addMessage('user', q);
      input.value = '';
      await ensureCatalog();
      var low = q.toLowerCase();
      if (/delivery|shipping|deliver|delivery fee|shipping fee|charges/.test(low)) {
        var threshold = Number(SG.site.freeShipping) || 0;
        var fee = Number(SG.site.shippingFee) || 0;
        addMessage('bot', 'Delivery charges ' + (fee ? U.money(fee) : 'site settings ke mutabiq') + ' hain. ' + (threshold ? U.money(threshold) + ' ya us se zyada ke order par free delivery hai. ' : '') + 'Checkout par final charges confirm kar lena.');
        return;
      }
      if (/cash on delivery|\bcod\b|payment|pay|easypaisa|jazzcash/.test(low)) {
        addMessage('bot', 'Website par Cash on Delivery available hai. Checkout page par jo payment options aapke order ke liye show hon, unhein choose karein.');
        return;
      }
      var results = rank(q);
      if (results.length) {
        addMessage('bot', 'Catalog mein ye matching options mile. Price aur stock current listing ke mutabiq hain:');
        showProducts(results);
      } else if (/popular|best|product|products|recommend|suggest|show/.test(low) && products.length) {
        showProducts(products.slice(0, 3));
        addMessage('bot', 'Yeh available catalog ke kuch products hain. Kisi specific need ya category ka naam batayein, main relevant items dhoond dunga.');
      } else {
        addMessage('bot', 'Is sawal ka verified jawab catalog mein nahi mila. WhatsApp par team se pooch sakte hain.');
        var wa = el('a', 'sg-chat__support', 'WhatsApp support se poochein');
        wa.href = U.waLink('Hi Smart Ghar! I have a question: ' + q); wa.target = '_blank'; wa.rel = 'noopener noreferrer';
        messages.appendChild(wa); messages.scrollTop = messages.scrollHeight;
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
