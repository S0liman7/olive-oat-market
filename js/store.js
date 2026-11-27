/* Olive & Oat Market - basket, product cards, quick view, checkout.
   Shared by every page. The basket is kept in localStorage so it survives page changes. */
(function () {
  'use strict';
  var OO = window.OO;
  var $ = OO.$;
  var $$ = OO.$$;
  var icon = OO.icon;
  var esc = OO.escape;

  var byId = {};
  OO.products.forEach(function (p) { byId[p.id] = p; });
  var catById = {};
  OO.categories.forEach(function (c) { catById[c.id] = c; });
  OO.byId = byId;
  OO.catById = catById;

  var CART_KEY = 'oo-cart-v1';
  var FAV_KEY = 'oo-favs-v1';
  var PROMO_KEY = 'oo-promo-v1';
  var FREE_AT = 35;
  var FEE = 3.99;
  // Demo promo codes. FRESH10 is hinted in the basket; WELCOME10 is given by the newsletter form.
  var PROMOS = {
    FRESH10: { label: '10% off your basket', min: 0, off: function (sub) { return sub * 0.1; } },
    WELCOME10: { label: '$10 off orders of $30+', min: 30, off: function () { return 10; } }
  };

  function sanitize(obj) {
    var out = {};
    if (obj && typeof obj === 'object') {
      Object.keys(obj).forEach(function (id) {
        var n = Math.floor(Number(obj[id]));
        if (byId[id] && n > 0) out[id] = Math.min(n, 99);
      });
    }
    return out;
  }
  var cart = sanitize(OO.store.get(CART_KEY, {}));
  function loadFavs() {
    var list = OO.store.get(FAV_KEY, []);
    return (Array.isArray(list) ? list : []).filter(function (id) { return byId[id]; });
  }
  var favs = loadFavs();
  function loadPromo() {
    var code = OO.store.get(PROMO_KEY, null);
    return typeof code === 'string' && PROMOS[code] ? code : null;
  }
  var promo = loadPromo();

  /* ---------- basket model ---------- */
  var Cart = (OO.cart = {
    qty: function (id) { return cart[id] || 0; },
    count: function () { return Object.keys(cart).reduce(function (s, id) { return s + cart[id]; }, 0); },
    subtotal: function () { return Object.keys(cart).reduce(function (s, id) { return s + byId[id].price * cart[id]; }, 0); },
    delivery: function () { var s = Cart.subtotal(); return s === 0 || s >= FREE_AT ? 0 : FEE; },
    /** Promo discount, rounded to cents. Free delivery is still judged on the subtotal before it. */
    discount: function () {
      if (!promo) return 0;
      var s = Cart.subtotal();
      if (s < PROMOS[promo].min) return 0;
      return Math.round(Math.min(s, PROMOS[promo].off(s)) * 100) / 100;
    },
    total: function () { return Math.max(0, Cart.subtotal() - Cart.discount()) + Cart.delivery(); },
    promo: function () { return promo; },
    setPromo: function (code) {
      promo = code && PROMOS[code] ? code : null;
      OO.store.set(PROMO_KEY, promo);
      renderDrawer();
    },
    set: function (id, q) {
      q = Math.max(0, Math.min(99, q));
      if (q) cart[id] = q; else delete cart[id];
      OO.store.set(CART_KEY, cart);
      changed(id);
    },
    add: function (id, n, fromEl) {
      var before = Cart.qty(id);
      Cart.set(id, before + (n || 1));
      fly(fromEl, byId[id].icon);
      if (before === 0) OO.toast(byId[id].name + ' added to your basket');
    },
    clear: function () {
      cart = {};
      OO.store.set(CART_KEY, cart);
      changed(null);
    }
  });

  function changed(id) {
    updateBadges();
    renderDrawer();
    if (id) updateActions(id); else Object.keys(byId).forEach(updateActions);
    document.dispatchEvent(new CustomEvent('cart:change', { detail: { id: id } }));
  }

  function updateBadges() {
    var n = Cart.count();
    $$('[data-cart-count]').forEach(function (el) {
      if (el.textContent !== String(n)) {
        el.textContent = String(n);
        OO.restart(el, 'pop');
      }
    });
    var label = $('[data-cart-count-text]');
    if (label) label.textContent = n === 1 ? '1 item' : n + ' items';
  }

  function bumpCart() {
    $$('.cart-btn').forEach(function (b) { OO.restart(b, 'bump'); });
  }

  /* ---------- fly an icon from a product into the basket button ---------- */
  function fly(fromEl, iconName) {
    var target = $$('.cart-btn').filter(function (b) { return b.offsetParent !== null; })[0];
    if (!fromEl || !target || OO.reduced() || !Element.prototype.animate) { bumpCart(); return; }
    var a = fromEl.getBoundingClientRect();
    var b = target.getBoundingClientRect();
    var size = Math.max(40, Math.min(a.width, a.height, 110));
    var x0 = a.left + a.width / 2;
    var y0 = a.top + a.height / 2;
    var dx = b.left + b.width / 2 - x0;
    var dy = b.top + b.height / 2 - y0;
    var outer = document.createElement('div');
    outer.className = 'fly';
    outer.style.cssText = 'left:' + (x0 - size / 2) + 'px;top:' + (y0 - size / 2) + 'px;width:' + size + 'px;height:' + size + 'px';
    var inner = document.createElement('div');
    inner.className = 'fly-inner';
    inner.innerHTML = icon(iconName);
    outer.appendChild(inner);
    document.body.appendChild(outer);
    var dur = 700;
    // X eases out while Y eases in, so the item travels on a gentle curve (transform and opacity only).
    outer.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(' + dx + 'px)' }], { duration: dur, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });
    var anim = inner.animate([
      { transform: 'translateY(0) scale(1)', opacity: 1 },
      { transform: 'translateY(' + dy + 'px) scale(.2)', opacity: 0.4 }
    ], { duration: dur, easing: 'cubic-bezier(0.55, 0, 0.75, 0.4)', fill: 'forwards' });
    anim.onfinish = function () { outer.remove(); bumpCart(); };
  }

  /* ---------- product card ---------- */
  OO.actionHTML = function (p) {
    var q = Cart.qty(p.id);
    if (!q) {
      return '<button class="add-btn" type="button" data-add="' + p.id + '" aria-label="Add ' + esc(p.name) + ' to basket">' + icon('plus') + '</button>';
    }
    return stepperHTML(p, q, '');
  };
  function stepperHTML(p, q, extra) {
    return '<div class="stepper ' + extra + '" role="group" aria-label="' + esc(p.name) + ' quantity">' +
      '<button type="button" data-dec="' + p.id + '" data-icon="' + (q === 1 ? 'trash' : 'minus') + '" aria-label="Remove one ' + esc(p.name) + '">' + icon(q === 1 ? 'trash' : 'minus') + '</button>' +
      '<output aria-live="polite">' + q + '</output>' +
      '<button type="button" data-inc="' + p.id + '" aria-label="Add one more ' + esc(p.name) + '">' + icon('plus') + '</button></div>';
  }

  OO.cardHTML = function (p, i) {
    var cat = catById[p.cat];
    var badge = '';
    if (p.badge === 'sale' && p.old) badge = '<span class="badge badge-sale">-' + Math.round((1 - p.price / p.old) * 100) + '%</span>';
    else if (p.badge === 'new') badge = '<span class="badge badge-new">New</span>';
    else if (p.badge === 'organic') badge = '<span class="badge badge-organic">Organic</span>';
    var fav = favs.indexOf(p.id) > -1;
    return '<article class="product-card" data-id="' + p.id + '" style="--i:' + (i || 0) + '">' +
      '<div class="pc-media">' + badge +
        '<button class="fav-btn" type="button" data-fav="' + p.id + '" aria-pressed="' + fav + '" aria-label="Save ' + esc(p.name) + ' to favourites">' + icon('heart') + '</button>' +
        '<button class="pc-img" type="button" data-quick="' + p.id + '" aria-label="Quick view: ' + esc(p.name) + '">' + icon(p.icon) + '</button>' +
      '</div>' +
      '<div class="pc-body">' +
        '<span class="pc-cat">' + esc(cat.name) + '</span>' +
        '<h3 class="pc-name"><a href="product.html?id=' + p.id + '">' + esc(p.name) + '</a></h3>' +
        '<div class="pc-meta"><span class="stars" style="--r:' + p.rating + '" aria-label="Rated ' + p.rating + ' out of 5">&#9733;&#9733;&#9733;&#9733;&#9733;</span><span class="sep" aria-hidden="true">&middot;</span><span>' + esc(p.unit) + '</span></div>' +
        '<div class="pc-foot">' +
          '<div class="price"><strong>' + OO.money(p.price) + '</strong>' + (p.old ? '<s aria-label="was ' + OO.money(p.old) + '">' + OO.money(p.old) + '</s>' : '') + '</div>' +
          '<div class="pc-action" data-action="' + p.id + '">' + OO.actionHTML(p) + '</div>' +
        '</div>' +
      '</div></article>';
  };

  function updateActions(id) {
    var p = byId[id];
    var q = Cart.qty(id);
    $$('[data-action="' + id + '"]').forEach(function (box) {
      if (box.closest('.is-leaving, .ghost')) return;
      var stepper = $('.stepper', box);
      var hadFocus = box.contains(document.activeElement);
      if (q && stepper) {
        var out = $('output', stepper);
        if (out.textContent !== String(q)) {
          out.innerHTML = '<span class="bump-num">' + q + '</span>';
        }
        var dec = $('[data-dec]', stepper);
        var want = q === 1 ? 'trash' : 'minus';
        if (dec.getAttribute('data-icon') !== want) {
          dec.setAttribute('data-icon', want);
          dec.innerHTML = icon(want);
        }
        return;
      }
      box.innerHTML = OO.actionHTML(p);
      if (hadFocus) {
        var next = $(q ? '[data-inc]' : '[data-add]', box);
        if (next) next.focus();
      }
    });
  }

  /* ---------- favourites ---------- */
  function toggleFav(id, btn) {
    var i = favs.indexOf(id);
    if (i > -1) favs.splice(i, 1); else favs.push(id);
    OO.store.set(FAV_KEY, favs);
    var on = i === -1;
    syncFavButtons();
    if (on) {
      OO.restart(btn, 'burst');
      OO.toast('Saved ' + byId[id].name + ' to favourites', 'heart');
    }
    document.dispatchEvent(new CustomEvent('fav:change', { detail: { id: id, on: on } }));
  }
  OO.isFav = function (id) { return favs.indexOf(id) > -1; };
  OO.favCount = function () { return favs.length; };

  function syncFavButtons() {
    $$('[data-fav]').forEach(function (b) { b.setAttribute('aria-pressed', String(favs.indexOf(b.getAttribute('data-fav')) > -1)); });
    $$('[data-saved-count]').forEach(function (el) {
      var n = String(favs.length);
      el.hidden = favs.length === 0;
      if (el.textContent !== n) { el.textContent = n; OO.restart(el, 'pop'); }
    });
    $$('.saved-btn').forEach(function (a) { a.setAttribute('aria-label', favs.length ? 'Saved items (' + favs.length + ')' : 'Saved items'); });
  }

  /* ---------- drawer ---------- */
  var drawer, overlay, list, emptyBox, foot, shipBox, shipMsg, shipBar, lastFocus;

  function buildDrawer() {
    var html =
      '<div class="drawer-overlay" data-cart-close></div>' +
      '<aside class="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title" inert>' +
        '<header class="drawer-head"><h2 id="cart-title">Your basket <span data-cart-count-text>0 items</span></h2>' +
        '<button class="icon-btn" type="button" data-cart-close aria-label="Close basket">' + icon('x') + '</button></header>' +
        '<div class="ship" data-ship><p data-ship-msg></p><div class="bar"><span data-ship-bar></span></div></div>' +
        '<ul class="cart-list" data-cart-list></ul>' +
        '<div class="cart-empty" data-cart-empty>' + icon('basket') +
          '<h3>Your basket is empty</h3><p>Fresh things are waiting. Let us fill it up.</p>' +
          '<a class="btn" href="shop.html">Start shopping ' + icon('arrow', 'ico ico-go') + '</a></div>' +
        '<footer class="drawer-foot" data-cart-foot>' +
          '<form class="promo" data-promo-form novalidate>' +
            '<label class="sr-only" for="promo-code">Promo code</label>' +
            '<span class="promo-field">' + icon('tag') + '<input id="promo-code" name="code" placeholder="Promo code" autocomplete="off" spellcheck="false" maxlength="20" data-promo-input></span>' +
            '<button class="promo-apply" type="submit">Apply</button>' +
          '</form>' +
          '<div class="promo-on" data-promo-on hidden>' + icon('tag') + '<span data-promo-label></span>' +
            '<button class="promo-remove" type="button" data-promo-remove aria-label="Remove promo code">' + icon('x') + '</button></div>' +
          '<p class="promo-msg" data-promo-msg aria-live="polite"></p>' +
          '<div class="sum-row"><span>Subtotal</span><span data-sum-sub>$0.00</span></div>' +
          '<div class="sum-row sum-discount" data-sum-disc-row hidden><span>Discount</span><span data-sum-disc>-$0.00</span></div>' +
          '<div class="sum-row"><span>Delivery</span><span data-sum-del>$0.00</span></div>' +
          '<div class="sum-row total"><span>Total</span><span data-sum-total>$0.00</span></div>' +
          '<button class="btn btn-lg btn-block" type="button" data-checkout><span class="btn-label">Checkout</span>' + icon('arrow', 'ico ico-go') + '</button>' +
        '</footer>' +
      '</aside>';
    document.body.insertAdjacentHTML('beforeend', html);
    drawer = $('.cart-drawer');
    overlay = $('.drawer-overlay');
    list = $('[data-cart-list]');
    emptyBox = $('[data-cart-empty]');
    foot = $('[data-cart-foot]');
    shipBox = $('[data-ship]');
    shipMsg = $('[data-ship-msg]');
    shipBar = $('[data-ship-bar]');
    $('[data-promo-form]').addEventListener('submit', applyPromo);
    $('[data-promo-input]').addEventListener('input', function () {
      var msg = $('[data-promo-msg]');
      if (msg.classList.contains('is-error')) { msg.classList.remove('is-error'); this.removeAttribute('aria-invalid'); renderPromo(); }
    });
  }

  function lineHTML(p, q) {
    return '<div class="ci-thumb">' + icon(p.icon) + '</div>' +
      '<div><div class="ci-name">' + esc(p.name) + '</div><div class="ci-unit">' + esc(p.unit) + ' &middot; ' + OO.money(p.price) + '</div>' +
      '<button class="ci-remove" type="button" data-remove="' + p.id + '">' + icon('trash') + 'Remove</button></div>' +
      '<div class="ci-right"><span class="ci-price" data-line-price></span>' +
      '<div class="pc-action" data-action="' + p.id + '">' + stepperHTML(p, q, 'stepper-sm') + '</div></div>';
  }

  var rendered = false;
  function renderDrawer() {
    if (!list) return;
    var ids = Object.keys(cart);
    $$('[data-line]', list).forEach(function (li) {
      if (!cart[li.getAttribute('data-line')] && !li.classList.contains('is-leaving')) {
        li.classList.add('is-leaving');
        setTimeout(function () { li.remove(); }, 360);
      }
    });
    ids.forEach(function (id) {
      var li = $('[data-line="' + id + '"]:not(.is-leaving)', list);
      if (!li) {
        li = document.createElement('li');
        li.className = 'cart-item' + (rendered ? ' is-new' : '');
        li.setAttribute('data-line', id);
        li.innerHTML = lineHTML(byId[id], cart[id]);
        list.appendChild(li);
      }
      $('[data-line-price]', li).textContent = OO.money(byId[id].price * cart[id]);
    });
    rendered = true;

    var empty = ids.length === 0;
    emptyBox.hidden = !empty;
    foot.hidden = empty;
    shipBox.hidden = empty;
    list.hidden = empty && !$('.is-leaving', list);

    var sub = Cart.subtotal();
    var left = FREE_AT - sub;
    shipBox.classList.toggle('is-free', left <= 0);
    shipMsg.innerHTML = icon(left <= 0 ? 'sparkle' : 'truck') + (left <= 0 ? 'You have unlocked free delivery!' : 'Add <strong>' + OO.money(left) + '</strong> more for free delivery');
    shipBar.style.transform = 'scaleX(' + Math.min(1, sub / FREE_AT).toFixed(3) + ')';
    OO.tweenMoney($('[data-sum-sub]'), sub);
    var delEl = $('[data-sum-del]');
    var del = Cart.delivery();
    delEl.innerHTML = del === 0 ? '<span class="free-tag">Free</span>' : OO.money(del);
    renderPromo();
    OO.tweenMoney($('[data-sum-total]'), Cart.total());
  }

  /* ---------- promo code ---------- */
  function renderPromo() {
    var form = $('[data-promo-form]');
    var on = $('[data-promo-on]');
    var msg = $('[data-promo-msg]');
    var row = $('[data-sum-disc-row]');
    if (!form) return;
    var code = Cart.promo();
    var disc = Cart.discount();
    form.hidden = !!code;
    on.hidden = !code;
    row.hidden = !disc;
    $('[data-sum-disc]').textContent = '-' + OO.money(disc);
    if (!code) {
      if (!msg.classList.contains('is-error')) msg.innerHTML = 'Try <strong>FRESH10</strong> for 10% off.';
      return;
    }
    $('[data-promo-label]').innerHTML = '<strong>' + code + '</strong> ' + esc(PROMOS[code].label);
    msg.classList.remove('is-error');
    var short = PROMOS[code].min - Cart.subtotal();
    msg.innerHTML = short > 0 ? 'Add <strong>' + OO.money(short) + '</strong> more to use this code.' : 'You save <strong>' + OO.money(disc) + '</strong>.';
  }
  function applyPromo(e) {
    e.preventDefault();
    var input = $('[data-promo-input]');
    var msg = $('[data-promo-msg]');
    var code = input.value.trim().toUpperCase().replace(/\s+/g, '');
    if (!code) { input.focus(); return; }
    if (!PROMOS[code]) {
      msg.classList.add('is-error');
      msg.textContent = '"' + code + '" is not a valid code.';
      input.setAttribute('aria-invalid', 'true');
      OO.restart(e.currentTarget, 'shake');
      return;
    }
    input.value = '';
    input.removeAttribute('aria-invalid');
    msg.classList.remove('is-error');
    Cart.setPromo(code);
    OO.toast('Code ' + code + ' applied', 'tag');
    var remove = $('[data-promo-remove]');
    if (remove) remove.focus();
  }

  function openDrawer() {
    lastFocus = document.activeElement;
    document.body.classList.add('cart-open', 'no-scroll');
    drawer.inert = false;
    setTimeout(function () { var c = $('[data-cart-close].icon-btn', drawer); if (c) c.focus(); }, 60);
  }
  function closeDrawer() {
    if (!document.body.classList.contains('cart-open')) return;
    document.body.classList.remove('cart-open');
    if (!$('.modal.is-open')) document.body.classList.remove('no-scroll');
    drawer.inert = true;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  OO.openCart = openDrawer;

  function removeLine(id) {
    Cart.set(id, 0);
  }

  /* ---------- modals ---------- */
  var modalFocus = null;
  function openModal(m) {
    modalFocus = document.activeElement;
    m.classList.add('is-open');
    m.removeAttribute('inert');
    document.body.classList.add('no-scroll');
    setTimeout(function () {
      var f = $('[data-autofocus]', m) || $('.modal-close', m);
      if (f) f.focus();
    }, 80);
  }
  function closeModal(m) {
    if (!m || !m.classList.contains('is-open')) return;
    m.classList.remove('is-open');
    m.setAttribute('inert', '');
    if (!document.body.classList.contains('cart-open')) document.body.classList.remove('no-scroll');
    if (modalFocus && modalFocus.focus && document.contains(modalFocus)) modalFocus.focus();
  }

  function trapFocus(container, e) {
    var f = $$('a[href], button:not([disabled]), input:not([disabled]), select, [tabindex]:not([tabindex="-1"])', container)
      .filter(function (el) { return el.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0];
    var last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ---------- quick view ---------- */
  var qv, qvId = null, qvQty = 1;
  function buildQuickView() {
    document.body.insertAdjacentHTML('beforeend',
      '<div class="modal" data-modal="quick" role="dialog" aria-modal="true" aria-labelledby="qv-title" inert>' +
        '<div class="modal-backdrop" data-modal-close></div>' +
        '<div class="modal-panel"><button class="icon-btn modal-close" type="button" data-modal-close aria-label="Close">' + icon('x') + '</button>' +
          '<div class="qv"><div class="qv-media" data-qv-media><div class="qv-img" data-qv-img></div></div>' +
          '<div class="qv-body"><span class="pc-cat" data-qv-cat></span><h2 id="qv-title" data-qv-name></h2>' +
            '<div class="pc-meta" data-qv-meta></div><div class="price" data-qv-price></div>' +
            '<p class="qv-desc" data-qv-desc></p>' +
            '<a class="link-arrow qv-more" href="shop.html" data-qv-link>See full details ' + icon('arrow', 'ico ico-go') + '</a>' +
            '<div class="qv-facts"><span>' + icon('leaf') + 'Locally sourced</span><span>' + icon('truck') + '30 min delivery</span><span>' + icon('shield') + 'Freshness promise</span></div>' +
            '<div class="qv-buy"><div class="stepper" role="group" aria-label="Quantity">' +
              '<button type="button" data-qv-dec aria-label="Decrease quantity">' + icon('minus') + '</button><output data-qv-qty>1</output>' +
              '<button type="button" data-qv-inc aria-label="Increase quantity">' + icon('plus') + '</button></div>' +
              '<button class="btn btn-lg" type="button" data-qv-add data-autofocus><span class="btn-label">Add to basket</span>' + icon('bag') + '</button></div>' +
          '</div></div></div></div>');
    qv = $('[data-modal="quick"]');
  }
  function openQuick(id) {
    var p = byId[id];
    var cat = catById[p.cat];
    qvId = id;
    qvQty = 1;
    var img = $('[data-qv-img]', qv);
    img.innerHTML = icon(p.icon);
    OO.restart(img, 'qv-img');
    $('[data-qv-cat]', qv).textContent = cat.name;
    $('[data-qv-name]', qv).textContent = p.name;
    $('[data-qv-meta]', qv).innerHTML = '<span class="stars" style="--r:' + p.rating + '">&#9733;&#9733;&#9733;&#9733;&#9733;</span><span>' + p.rating + ' &middot; ' + esc(p.unit) + '</span>';
    $('[data-qv-price]', qv).innerHTML = '<strong>' + OO.money(p.price) + '</strong>' + (p.old ? '<s>' + OO.money(p.old) + '</s>' : '');
    $('[data-qv-desc]', qv).textContent = p.desc;
    $('[data-qv-link]', qv).setAttribute('href', 'product.html?id=' + p.id);
    $('[data-qv-qty]', qv).textContent = '1';
    openModal(qv);
  }

  /* ---------- checkout ---------- */
  var co;
  function buildCheckout() {
    document.body.insertAdjacentHTML('beforeend',
      '<div class="modal" data-modal="checkout" role="dialog" aria-modal="true" aria-labelledby="co-title" inert>' +
        '<div class="modal-backdrop" data-modal-close></div>' +
        '<div class="modal-panel"><button class="icon-btn modal-close" type="button" data-modal-close aria-label="Close">' + icon('x') + '</button>' +
          '<div class="co" data-co-form-wrap><h2 id="co-title">Checkout</h2><p class="co-sub">Almost there. Tell us where to bring your groceries.</p>' +
            '<form class="co-grid" data-co-form novalidate><div>' +
              '<div class="field"><label for="co-name">Full name</label><input id="co-name" name="name" autocomplete="name" required data-autofocus></div>' +
              '<div class="field-row"><div class="field"><label for="co-phone">Phone</label><input id="co-phone" name="phone" type="tel" autocomplete="tel" required></div>' +
              '<div class="field"><label for="co-zip">Postcode</label><input id="co-zip" name="zip" autocomplete="postal-code" required></div></div>' +
              '<div class="field"><label for="co-addr">Street address</label><input id="co-addr" name="addr" autocomplete="street-address" required></div>' +
              '<fieldset><legend class="field-legend">Delivery slot</legend><div class="choice-grid">' +
                '<label class="choice"><input type="radio" name="slot" value="asap" checked>' + icon('clock') + 'As soon as possible<small>~30 min</small></label>' +
                '<label class="choice"><input type="radio" name="slot" value="evening">' + icon('truck') + 'Today, 6-7 pm<small>Free</small></label>' +
                '<label class="choice"><input type="radio" name="slot" value="tomorrow">' + icon('box') + 'Tomorrow, 9-10 am<small>Free</small></label>' +
              '</div></fieldset>' +
              '<fieldset><legend class="field-legend">Payment</legend><div class="choice-grid">' +
                '<label class="choice"><input type="radio" name="pay" value="card" checked>' + icon('card') + 'Card at the door</label>' +
                '<label class="choice"><input type="radio" name="pay" value="cash">' + icon('cash') + 'Cash on delivery</label>' +
              '</div></fieldset>' +
            '</div><aside class="co-summary"><h3>Order summary</h3><ul class="co-lines" data-co-lines></ul>' +
              '<div class="sum-row"><span>Subtotal</span><span data-co-sub></span></div>' +
              '<div class="sum-row sum-discount" data-co-disc-row hidden><span data-co-disc-label>Discount</span><span data-co-disc></span></div>' +
              '<div class="sum-row"><span>Delivery</span><span data-co-del></span></div>' +
              '<div class="sum-row total"><span>Total</span><span data-co-total></span></div>' +
              '<button class="btn btn-lg btn-block" type="submit" data-co-submit><span class="btn-label">Place order</span></button>' +
              '<p class="co-note">Demo store: no real order is placed and no payment is taken.</p>' +
            '</aside></form></div>' +
          '<div class="co-done" data-co-done hidden>' +
            '<svg class="check-draw" viewBox="0 0 110 110" aria-hidden="true"><circle cx="55" cy="55" r="48"/><path d="M34 57l14 14 28-30"/></svg>' +
            '<h2 tabindex="-1" data-co-done-title>Order placed!</h2>' +
            '<p>Order <strong data-co-number></strong> is being packed by our team. It should be with you in about <strong>30 minutes</strong>.</p>' +
            '<div class="order-track"><div class="bar"><span></span></div><div class="order-steps"><span>Packing</span><span>On the way</span><span>Delivered</span></div></div>' +
            '<button class="btn btn-lg" type="button" data-modal-close>Back to the shop</button>' +
          '</div>' +
        '</div></div>');
    co = $('[data-modal="checkout"]');
    $('[data-co-form]', co).addEventListener('submit', placeOrder);
  }
  function openCheckout() {
    if (!Cart.count()) return;
    $('[data-co-form-wrap]', co).hidden = false;
    $('[data-co-done]', co).hidden = true;
    var lines = Object.keys(cart).map(function (id) {
      var p = byId[id];
      return '<li><span>' + cart[id] + ' &times; ' + esc(p.name) + '</span><span>' + OO.money(p.price * cart[id]) + '</span></li>';
    }).join('');
    $('[data-co-lines]', co).innerHTML = lines;
    var sub = Cart.subtotal();
    var del = Cart.delivery();
    var disc = Cart.discount();
    var total = Cart.total();
    $('[data-co-sub]', co).textContent = OO.money(sub);
    $('[data-co-disc-row]', co).hidden = !disc;
    $('[data-co-disc-label]', co).textContent = disc ? 'Discount (' + Cart.promo() + ')' : 'Discount';
    $('[data-co-disc]', co).textContent = '-' + OO.money(disc);
    $('[data-co-del]', co).innerHTML = del ? OO.money(del) : '<span class="free-tag">Free</span>';
    $('[data-co-total]', co).textContent = OO.money(total);
    $('[data-co-submit] .btn-label', co).textContent = 'Place order · ' + OO.money(total);
    closeDrawer();
    openModal(co);
  }
  function placeOrder(e) {
    e.preventDefault();
    var form = e.currentTarget;
    var bad = $$('input[required]', form).filter(function (i) { return !i.value.trim(); });
    if (bad.length) {
      bad.forEach(function (i) { i.setAttribute('aria-invalid', 'true'); });
      bad[0].focus();
      OO.restart(form, 'shake');
      OO.toast('Please fill in your name, phone, postcode and address', 'pin');
      return;
    }
    $$('input', form).forEach(function (i) { i.removeAttribute('aria-invalid'); });
    var btn = $('[data-co-submit]', form);
    btn.classList.add('is-loading');
    setTimeout(function () {
      btn.classList.remove('is-loading');
      $('[data-co-form-wrap]', co).hidden = true;
      var done = $('[data-co-done]', co);
      $('[data-co-number]', done).textContent = 'OO-' + Math.floor(10000 + Math.random() * 89999);
      done.hidden = false;
      var title = $('[data-co-done-title]', done);
      title.focus();
      form.reset();
      Cart.setPromo(null);
      Cart.clear();
    }, 900);
  }

  /* ---------- one delegated click handler for the whole site ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null;
    if (!t) return;
    var el;
    if ((el = t.closest('[data-add]'))) {
      var card = el.closest('.product-card');
      Cart.add(el.getAttribute('data-add'), 1, card ? $('.pc-img', card) : el);
    } else if ((el = t.closest('[data-inc]'))) {
      var id = el.getAttribute('data-inc');
      Cart.set(id, Cart.qty(id) + 1);
      bumpCart();
    } else if ((el = t.closest('[data-dec]'))) {
      var idd = el.getAttribute('data-dec');
      if (Cart.qty(idd) <= 1) removeLine(idd); else Cart.set(idd, Cart.qty(idd) - 1);
    } else if ((el = t.closest('[data-remove]'))) {
      removeLine(el.getAttribute('data-remove'));
    } else if (t.closest('[data-promo-remove]')) {
      Cart.setPromo(null);
      var promoInput = $('[data-promo-input]');
      if (promoInput) promoInput.focus();
    } else if ((el = t.closest('[data-fav]'))) {
      toggleFav(el.getAttribute('data-fav'), el);
    } else if ((el = t.closest('[data-quick]'))) {
      openQuick(el.getAttribute('data-quick'));
    } else if (t.closest('[data-cart-open]')) {
      openDrawer();
    } else if (t.closest('[data-cart-close]')) {
      closeDrawer();
    } else if (t.closest('[data-checkout]')) {
      openCheckout();
    } else if ((el = t.closest('[data-modal-close]'))) {
      closeModal(el.closest('.modal'));
    } else if (t.closest('[data-qv-inc]')) {
      qvQty = Math.min(99, qvQty + 1);
      $('[data-qv-qty]', qv).innerHTML = '<span class="bump-num">' + qvQty + '</span>';
    } else if (t.closest('[data-qv-dec]')) {
      qvQty = Math.max(1, qvQty - 1);
      $('[data-qv-qty]', qv).innerHTML = '<span class="bump-num">' + qvQty + '</span>';
    } else if (t.closest('[data-qv-add]')) {
      var imgEl = $('[data-qv-img]', qv);
      var rect = imgEl.getBoundingClientRect();
      var ghost = document.createElement('div');
      ghost.style.cssText = 'position:fixed;left:' + rect.left + 'px;top:' + rect.top + 'px;width:' + rect.width + 'px;height:' + rect.height + 'px;pointer-events:none';
      document.body.appendChild(ghost);
      closeModal(qv);
      Cart.add(qvId, qvQty, ghost);
      setTimeout(function () { ghost.remove(); }, 50);
    }
  });

  document.addEventListener('keydown', function (e) {
    var openM = $('.modal.is-open');
    if (e.key === 'Escape') {
      if (openM) closeModal(openM); else closeDrawer();
    } else if (e.key === 'Tab') {
      if (openM) trapFocus($('.modal-panel', openM), e);
      else if (document.body.classList.contains('cart-open')) trapFocus(drawer, e);
    }
  });

  /* ---------- init ---------- */
  buildDrawer();
  buildQuickView();
  buildCheckout();
  updateBadges();
  renderDrawer();
  syncFavButtons();
  // Keep pages in sync if the basket, favourites or promo code change in another tab.
  window.addEventListener('storage', function (e) {
    if (e.key === CART_KEY) {
      cart = sanitize(OO.store.get(CART_KEY, {}));
      changed(null);
    } else if (e.key === FAV_KEY) {
      favs = loadFavs();
      syncFavButtons();
      document.dispatchEvent(new CustomEvent('fav:change', { detail: { id: null } }));
    } else if (e.key === PROMO_KEY) {
      promo = loadPromo();
      renderDrawer();
    }
  });
})();
