/* Olive & Oat Market - shop page: aisle chips, live search, sorting, "saved only",
   "on sale" toggle, and FLIP animations (transform/opacity) when the grid re-orders. */
(function () {
  'use strict';
  var OO = window.OO;
  var $ = OO.$;
  var $$ = OO.$$;
  var icon = OO.icon;

  var grid = $('[data-grid]');
  if (!grid) return;
  var chipsBox = $('[data-chips]');
  var search = $('[data-search]');
  var clearBtn = $('[data-search-clear]');
  var sortSel = $('[data-sort]');
  var dealsOnly = $('[data-only-deals]');
  var savedOnly = $('[data-only-saved]');
  var emptyTitle = $('[data-empty-title]');
  var emptyText = $('[data-empty-text]');
  var countEl = $('[data-result-count]');
  var emptyBox = $('[data-empty]');
  var bar = $('.shop-bar');

  var params = new URLSearchParams(location.search);
  var state = {
    cat: OO.catById[params.get('cat')] ? params.get('cat') : 'all',
    q: params.get('q') || '',
    sort: 'featured',
    deals: false,
    saved: params.get('saved') === '1'
  };

  /* ---------- chips ---------- */
  chipsBox.innerHTML =
    '<button class="chip chip-all" type="button" data-cat="all" aria-pressed="false">All <span class="chip-count">' + OO.products.length + '</span></button>' +
    OO.categories.map(function (c) {
      var n = OO.products.filter(function (p) { return p.cat === c.id; }).length;
      return '<button class="chip" type="button" data-cat="' + c.id + '" aria-pressed="false">' + icon(c.icon) + OO.escape(c.name) + ' <span class="chip-count">' + n + '</span></button>';
    }).join('');
  // The active chip fades its own background in (CSS ::before, opacity + transform).
  // This only keeps the active chip visible when the row scrolls sideways on phones.
  function revealChip(instant) {
    var active = $('.chip[aria-pressed="true"]', chipsBox);
    if (!active) return;
    var left = active.offsetLeft - 24;
    var right = active.offsetLeft + active.offsetWidth + 24;
    if (left < chipsBox.scrollLeft || right > chipsBox.scrollLeft + chipsBox.clientWidth) {
      chipsBox.scrollTo({ left: Math.max(0, left), behavior: instant || OO.reduced() ? 'auto' : 'smooth' });
    }
  }
  function setChip(cat) {
    $$('.chip', chipsBox).forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-cat') === cat)); });
  }

  /* ---------- cards ---------- */
  grid.innerHTML = OO.products.map(OO.cardHTML).join('');
  var cards = {};
  $$('.product-card', grid).forEach(function (el) { cards[el.getAttribute('data-id')] = el; });
  var order = OO.products.map(function (p) { return p.id; });

  function matches(p) {
    if (state.cat !== 'all' && p.cat !== state.cat) return false;
    if (state.deals && !p.old) return false;
    if (state.saved && !OO.isFav(p.id)) return false;
    if (state.q) {
      var hay = (p.name + ' ' + p.icon + ' ' + (p.tags || '') + ' ' + OO.catById[p.cat].name + ' ' + p.desc).toLowerCase();
      var words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
      for (var i = 0; i < words.length; i++) if (hay.indexOf(words[i]) === -1) return false;
    }
    return true;
  }
  function sorted(list) {
    var s = list.slice();
    var by = {
      'price-asc': function (a, b) { return a.price - b.price; },
      'price-desc': function (a, b) { return b.price - a.price; },
      rating: function (a, b) { return b.rating - a.rating; },
      name: function (a, b) { return a.name.localeCompare(b.name); }
    }[state.sort];
    return by ? s.sort(by) : s;
  }

  /* ---------- apply filters with a FLIP animation ---------- */
  var firstRun = true;
  function apply() {
    var animate = !firstRun && !OO.reduced() && !!Element.prototype.animate;
    var gridRect = grid.getBoundingClientRect();
    var before = {};
    if (animate) {
      Object.keys(cards).forEach(function (id) {
        if (!cards[id].hidden) before[id] = cards[id].getBoundingClientRect();
      });
    }

    var list = sorted(OO.products.filter(matches));
    var visible = {};
    list.forEach(function (p) { visible[p.id] = true; });

    // Exiting cards: leave a fading ghost where they were.
    if (animate) {
      Object.keys(before).forEach(function (id) {
        if (visible[id]) return;
        var r = before[id];
        var ghost = cards[id].cloneNode(true);
        ghost.classList.add('ghost');
        ghost.classList.remove('enter');
        ghost.setAttribute('aria-hidden', 'true');
        ghost.setAttribute('inert', '');
        ghost.style.cssText += ';left:' + (r.left - gridRect.left) + 'px;top:' + (r.top - gridRect.top) + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
        grid.appendChild(ghost);
        ghost.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.8)' }], { duration: 320, easing: 'ease-in', fill: 'forwards' })
          .onfinish = function () { ghost.remove(); };
      });
    }

    // Re-order and show/hide.
    var newOrder = list.map(function (p) { return p.id; });
    var orderChanged = newOrder.join() !== order.filter(function (id) { return visible[id]; }).join();
    Object.keys(cards).forEach(function (id) { cards[id].hidden = !visible[id]; });
    if (orderChanged || firstRun) {
      list.forEach(function (p) { grid.appendChild(cards[p.id]); });
      $$('.ghost', grid).forEach(function (g) { grid.appendChild(g); });
      order = newOrder.concat(order.filter(function (id) { return !visible[id]; }));
    }

    if (firstRun) {
      list.forEach(function (p, i) {
        var c = cards[p.id];
        c.style.setProperty('--i', String(Math.min(i, 12)));
        c.classList.add('enter');
        setTimeout(function () { c.classList.remove('enter'); }, 1400);
      });
    } else if (animate) {
      var k = 0;
      list.forEach(function (p) {
        var c = cards[p.id];
        c.classList.remove('enter');
        var now = c.getBoundingClientRect();
        var was = before[p.id];
        if (was) {
          var dx = was.left - now.left;
          var dy = was.top - now.top;
          if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
            c.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.22,1,.36,1)' });
          }
        } else {
          c.animate([{ opacity: 0, transform: 'scale(.85) translateY(20px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 120 + Math.min(k++, 10) * 40, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
        }
      });
    }

    // Results text + empty state.
    var n = list.length;
    countEl.innerHTML = 'Showing <strong>' + n + '</strong> of ' + OO.products.length + ' products' +
      (state.cat !== 'all' ? ' in <strong>' + OO.escape(OO.catById[state.cat].name) + '</strong>' : '') +
      (state.q ? ' for <strong>&ldquo;' + OO.escape(state.q) + '&rdquo;</strong>' : '') +
      (state.saved ? ' from your <strong>saved items</strong>' : '');
    emptyBox.hidden = n !== 0;
    clearBtn.hidden = !state.q;
    var noSaved = state.saved && OO.favCount() === 0;
    emptyTitle.textContent = noSaved ? 'No saved items yet' : 'Nothing on this shelf';
    emptyText.textContent = noSaved ? 'Tap the heart on any product and it will wait for you here.' : 'Try another word, or look through every aisle.';

    // Keep the URL shareable.
    var qs = new URLSearchParams();
    if (state.cat !== 'all') qs.set('cat', state.cat);
    if (state.q) qs.set('q', state.q);
    if (state.saved) qs.set('saved', '1');
    var url = location.pathname + (qs.toString() ? '?' + qs.toString() : '') + location.hash;
    try { history.replaceState(null, '', url); } catch (e) { /* file:// in some browsers */ }
    firstRun = false;
  }

  /* ---------- events ---------- */
  chipsBox.addEventListener('click', function (e) {
    var chip = e.target.closest('.chip');
    if (!chip) return;
    state.cat = chip.getAttribute('data-cat');
    setChip(state.cat);
    revealChip(false);
    apply();
  });
  var typing = 0;
  search.addEventListener('input', function () {
    clearTimeout(typing);
    typing = setTimeout(function () { state.q = search.value.trim(); apply(); }, 160);
  });
  clearBtn.addEventListener('click', function () {
    search.value = '';
    state.q = '';
    apply();
    search.focus();
  });
  sortSel.addEventListener('change', function () { state.sort = sortSel.value; apply(); });
  dealsOnly.addEventListener('change', function () { state.deals = dealsOnly.checked; apply(); });
  savedOnly.addEventListener('change', function () { state.saved = savedOnly.checked; apply(); });
  // Un-saving a product while "Saved only" is on takes it off the shelf.
  document.addEventListener('fav:change', function () { if (state.saved) apply(); });
  $$('[data-reset]').forEach(function (b) {
    b.addEventListener('click', function () {
      state = { cat: 'all', q: '', sort: state.sort, deals: false, saved: false };
      search.value = '';
      dealsOnly.checked = false;
      savedOnly.checked = false;
      setChip('all');
      revealChip(false);
      apply();
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) && !$('.modal.is-open') && !document.body.classList.contains('cart-open')) {
      e.preventDefault();
      search.focus();
    }
  });
  // Sticky filter bar gets a backdrop once it sticks under the header.
  if (bar && 'IntersectionObserver' in window) {
    var sentinel = document.createElement('div');
    sentinel.style.height = '1px';
    bar.parentNode.insertBefore(sentinel, bar);
    var stickTop = (parseFloat(getComputedStyle(bar).top) || 72) + 1;
    new IntersectionObserver(function (entries) {
      bar.classList.toggle('is-stuck', !entries[0].isIntersecting);
    }, { rootMargin: '-' + stickTop + 'px 0px 0px 0px' }).observe(sentinel);
  }

  /* ---------- init ---------- */
  search.value = state.q;
  savedOnly.checked = state.saved;
  setChip(state.cat);
  apply();
  revealChip(true);
  if (location.hash === '#search') setTimeout(function () { search.focus({ preventScroll: false }); }, 400);
})();
