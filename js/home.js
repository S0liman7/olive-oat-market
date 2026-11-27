/* Olive & Oat Market - home page: hero parallax, aisles, deals countdown,
   testimonial carousel, store map and newsletter. */
(function () {
  'use strict';
  var OO = window.OO;
  var $ = OO.$;
  var $$ = OO.$$;
  var icon = OO.icon;

  /* ---------- hero: light mouse parallax, never more than 10px ---------- */
  (function heroParallax() {
    var root = $('[data-parallax-root]');
    if (!root || OO.reduced()) return;
    var MAX = 10; // px, reached by layers with data-depth="1"
    var hero = root.closest('.hero') || root;
    var layers = $$('[data-depth]', root).map(function (el) {
      return { el: el, d: Math.min(1, parseFloat(el.getAttribute('data-depth')) || 0) };
    });
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    function kick() { if (!raf) raf = requestAnimationFrame(step); }
    function step() {
      raf = 0;
      cx += (tx - cx) * 0.1;
      cy += (ty - cy) * 0.1;
      layers.forEach(function (l) {
        // `translate` is a transform property, so it composes with the CSS entrance animations.
        l.el.style.translate = (cx * l.d * MAX).toFixed(2) + 'px ' + (cy * l.d * MAX).toFixed(2) + 'px';
      });
      if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) kick();
    }
    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = hero.getBoundingClientRect();
      // -1 .. 1 across the hero
      tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
      ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
      kick();
    });
    hero.addEventListener('pointerleave', function () { tx = 0; ty = 0; kick(); });
  })();

  /* ---------- marquee: duplicate the track so the loop is seamless ---------- */
  $$('.marquee').forEach(function (m) {
    var track = $('.marquee-track', m);
    if (!track) return;
    var copy = track.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    m.appendChild(copy);
  });

  /* ---------- aisles ---------- */
  var catGrid = $('[data-cats]');
  if (catGrid) {
    catGrid.innerHTML = OO.categories.map(function (c) {
      var n = OO.products.filter(function (p) { return p.cat === c.id; }).length;
      return '<a class="cat-card" href="shop.html?cat=' + c.id + '">' +
        '<span class="cat-icon">' + icon(c.icon) + '</span>' +
        '<span class="cat-name">' + OO.escape(c.name) + icon('arrow') + '</span>' +
        '<span class="cat-count">' + n + ' products</span></a>';
    }).join('');
    OO.reveal(catGrid.parentNode);
  }

  /* ---------- deals of the day ---------- */
  var dealGrid = $('[data-deals]');
  if (dealGrid) {
    var deals = OO.products.filter(function (p) { return p.old; }).slice(0, 8);
    dealGrid.innerHTML = deals.map(OO.cardHTML).join('');
    OO.reveal(dealGrid.parentNode);
  }

  /* ---------- countdown to midnight ---------- */
  (function countdown() {
    var box = $('[data-countdown]');
    if (!box) return;
    var els = { h: $('[data-cd="h"]', box), m: $('[data-cd="m"]', box), s: $('[data-cd="s"]', box) };
    var prev = {};
    function tick() {
      var now = new Date();
      var end = new Date(now);
      end.setHours(24, 0, 0, 0);
      var left = Math.max(0, Math.floor((end - now) / 1000));
      var v = { h: Math.floor(left / 3600), m: Math.floor((left % 3600) / 60), s: left % 60 };
      Object.keys(v).forEach(function (k) {
        var t = String(v[k]).padStart(2, '0');
        if (prev[k] !== t) {
          prev[k] = t;
          els[k].textContent = t;
          OO.restart(els[k], 'tick');
        }
      });
      box.setAttribute('aria-label', 'Deals end in ' + v.h + ' hours ' + v.m + ' minutes');
    }
    tick();
    setInterval(tick, 1000);
  })();

  /* ---------- testimonials carousel ---------- */
  (function carousel() {
    var root = $('[data-carousel]');
    if (!root) return;
    var track = $('.carousel-track', root);
    var dotsBox = $('.dots', root);
    track.innerHTML = OO.testimonials.map(function (t) {
      var initials = t.name.split(' ').map(function (w) { return w[0]; }).join('');
      return '<figure class="t-slide"><div class="t-card">' +
        '<span class="t-quote-ico">' + icon('quote') + '</span>' +
        '<blockquote class="t-text">' + OO.escape(t.text) + '</blockquote>' +
        '<figcaption class="t-person"><span class="t-avatar">' + OO.escape(initials) + '</span>' +
        '<span><strong>' + OO.escape(t.name) + '</strong><small>' + OO.escape(t.place) + '</small></span>' +
        '<span class="stars" aria-label="5 out of 5">&#9733;&#9733;&#9733;&#9733;&#9733;</span></figcaption>' +
        '</div></figure>';
    }).join('');
    var slides = $$('.t-slide', track);
    var index = 0, timer = 0, hovering = false;

    function perView() { return parseInt(getComputedStyle(root).getPropertyValue('--pv'), 10) || 1; }
    function maxIndex() { return Math.max(0, slides.length - perView()); }
    function buildDots() {
      var n = maxIndex() + 1;
      var html = '';
      for (var i = 0; i < n; i++) html += '<button class="dot" type="button" data-dot="' + i + '" aria-label="Show review ' + (i + 1) + '"></button>';
      dotsBox.innerHTML = html;
    }
    function go(i) {
      var m = maxIndex();
      index = i > m ? 0 : i < 0 ? m : i;
      var w = slides[0].getBoundingClientRect().width;
      var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      track.style.transform = 'translateX(' + (-index * (w + gap)).toFixed(1) + 'px)';
      $$('.dot', dotsBox).forEach(function (d, k) { d.setAttribute('aria-current', k === index ? 'true' : 'false'); });
      slides.forEach(function (s, k) {
        var visible = k >= index && k < index + perView();
        s.setAttribute('aria-hidden', String(!visible));
      });
    }
    function play() {
      clearInterval(timer);
      if (OO.reduced()) return;
      timer = setInterval(function () { if (!hovering && !document.hidden) go(index + 1); }, 5000);
    }
    $('[data-prev]', root).addEventListener('click', function () { go(index - 1); play(); });
    $('[data-next]', root).addEventListener('click', function () { go(index + 1); play(); });
    dotsBox.addEventListener('click', function (e) {
      var d = e.target.closest('[data-dot]');
      if (d) { go(parseInt(d.getAttribute('data-dot'), 10)); play(); }
    });
    root.addEventListener('pointerenter', function () { hovering = true; });
    root.addEventListener('pointerleave', function () { hovering = false; });
    root.addEventListener('focusin', function () { hovering = true; });
    root.addEventListener('focusout', function () { hovering = false; });
    // swipe
    var startX = null;
    var viewport = $('.carousel-viewport', root);
    viewport.addEventListener('pointerdown', function (e) { startX = e.clientX; });
    viewport.addEventListener('pointerup', function (e) {
      if (startX === null) return;
      var dx = e.clientX - startX;
      startX = null;
      if (Math.abs(dx) > 45) { go(index + (dx < 0 ? 1 : -1)); play(); }
    });
    var lastPv = perView();
    window.addEventListener('resize', function () {
      if (perView() !== lastPv) { lastPv = perView(); buildDots(); }
      go(index);
    });
    buildDots();
    go(0);
    play();
  })();

  /* ---------- stores & map ---------- */
  (function stores() {
    var list = $('[data-stores]');
    var map = $('[data-map]');
    if (!list || !map) return;
    var hour = new Date().getHours();
    function fmt(h) { return h === 12 ? '12 pm' : h > 12 ? (h - 12) + ' pm' : h + ' am'; }
    list.innerHTML = OO.stores.map(function (s, i) {
      var open = hour >= s.open && hour < s.close;
      return '<li><button class="store" type="button" data-store="' + i + '" aria-pressed="false">' +
        '<span class="store-ico">' + icon('pin') + '</span>' +
        '<span><strong>' + OO.escape(s.name) + '</strong><small>' + OO.escape(s.addr) + ' &middot; ' + fmt(s.open) + ' to ' + fmt(s.close) + '</small></span>' +
        '<span class="status ' + (open ? 'open' : 'closed') + '">' + (open ? 'Open now' : 'Closed') + '</span></button></li>';
    }).join('');
    map.insertAdjacentHTML('beforeend', OO.stores.map(function (s, i) {
      return '<button class="pin" type="button" data-store="' + i + '" style="--x:' + s.x + '%;--y:' + s.y + '%;--i:' + i + '" aria-label="' + OO.escape(s.name) + ' store on the map">' +
        '<span class="pin-head">' + icon('logo') + '</span><span class="pin-label">' + OO.escape(s.name) + '</span></button>';
    }).join(''));
    function select(i) {
      $$('[data-store]').forEach(function (el) {
        var on = el.getAttribute('data-store') === String(i);
        el.classList.toggle('is-active', on);
        if (el.classList.contains('store')) el.setAttribute('aria-pressed', String(on));
      });
    }
    document.addEventListener('click', function (e) {
      var el = e.target.closest && e.target.closest('[data-store]');
      if (el) select(el.getAttribute('data-store'));
    });
    select(0);
    OO.reveal(map.parentNode);
  })();

  /* ---------- newsletter ---------- */
  (function newsletter() {
    var form = $('[data-newsletter]');
    if (!form) return;
    var input = $('input', form);
    var msg = $('.form-msg', form.parentNode);
    var label = $('.btn-label', form);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.value.trim());
      if (!ok) {
        OO.restart(form, 'shake');
        msg.textContent = 'Please enter a valid email address.';
        msg.className = 'form-msg is-error';
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        return;
      }
      input.removeAttribute('aria-invalid');
      OO.restart(form, 'is-sent');
      label.textContent = 'Subscribed';
      msg.innerHTML = 'You are in! Use code <span class="news-code">WELCOME10</span> in your basket for $10 off an order of $30 or more.';
      msg.className = 'form-msg is-ok';
      input.value = '';
      setTimeout(function () { form.classList.remove('is-sent'); label.textContent = 'Subscribe'; }, 4000);
    });
  })();
})();
