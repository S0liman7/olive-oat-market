/* Olive & Oat Market - shared behaviour for every page:
   sticky header state, scroll progress, mobile menu, fade-up on scroll,
   count-up numbers, toasts and the fade between pages.
   All motion is transform/opacity and is skipped when the visitor prefers reduced motion. */
(function () {
  'use strict';
  var OO = (window.OO = window.OO || {});
  var reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  OO.reduced = function () { return reduceQuery.matches; };
  OO.$ = function (sel, root) { return (root || document).querySelector(sel); };
  OO.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  OO.money = function (n) { return '$' + n.toFixed(2); };
  OO.escape = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  /** Restarts a CSS animation class on an element. */
  OO.restart = function (el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  };
  /** localStorage wrapper that never throws (private windows, blocked storage). */
  OO.store = {
    get: function (key, fallback) {
      try {
        var v = window.localStorage.getItem(key);
        return v ? JSON.parse(v) : fallback;
      } catch (e) { return fallback; }
    },
    set: function (key, value) {
      try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable */ }
    }
  };

  /* ---------- toasts ---------- */
  var toastBox;
  OO.toast = function (text, iconName) {
    if (!toastBox) {
      toastBox = document.createElement('div');
      toastBox.className = 'toasts';
      toastBox.setAttribute('role', 'status');
      toastBox.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastBox);
    }
    var t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = '<span class="toast-icon">' + OO.icon(iconName || 'check') + '</span><span></span>';
    t.lastChild.textContent = text;
    toastBox.appendChild(t);
    while (toastBox.children.length > 3) toastBox.firstChild.remove();
    setTimeout(function () {
      t.classList.add('out');
      setTimeout(function () { t.remove(); }, 320);
    }, 2600);
  };

  /* ---------- light / dark theme ----------
     The head script already set data-theme (saved choice, else the system setting).
     The switch saves the choice; with no saved choice the page follows the system. */
  var THEME_KEY = 'oo-theme';
  var darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
  var root = document.documentElement;
  function savedTheme() {
    try { var t = window.localStorage.getItem(THEME_KEY); return t === 'light' || t === 'dark' ? t : null; } catch (e) { return null; }
  }
  function applyTheme(t) {
    root.setAttribute('data-theme', t);
    var meta = OO.$('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#0D1210' : '#0F4C3A');
    OO.$$('[data-theme-toggle]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(t === 'dark'));
      b.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    });
  }
  OO.theme = function () { return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; };
  applyTheme(OO.theme());
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('[data-theme-toggle]')) return;
    var next = OO.theme() === 'dark' ? 'light' : 'dark';
    try { window.localStorage.setItem(THEME_KEY, next); } catch (err) { /* storage unavailable */ }
    // A crossfade (opacity only) where the browser supports view transitions.
    if (document.startViewTransition && !OO.reduced()) document.startViewTransition(function () { applyTheme(next); });
    else applyTheme(next);
  });
  var onSystemTheme = function (e) { if (!savedTheme()) applyTheme(e.matches ? 'dark' : 'light'); };
  if (darkQuery.addEventListener) darkQuery.addEventListener('change', onSystemTheme);
  window.addEventListener('storage', function (e) { if (e.key === THEME_KEY) applyTheme(savedTheme() || (darkQuery.matches ? 'dark' : 'light')); });

  /* ---------- header (sticky style after 20px), progress bar, back-to-top ---------- */
  var header = OO.$('[data-header]');
  var progress = OO.$('.scroll-progress');
  var toTop = OO.$('[data-to-top]');
  var ring = toTop && OO.$('.ring-fg', toTop);
  var scrollQueued = false;

  function onScroll() {
    scrollQueued = false;
    var y = window.scrollY;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(1, y / max) : 0;
    if (header) header.classList.toggle('is-scrolled', y > 20);
    if (progress) progress.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    if (toTop) {
      toTop.classList.toggle('is-visible', y > 700);
      if (ring) ring.style.strokeDashoffset = (151 - 151 * p).toFixed(1);
    }
  }
  window.addEventListener('scroll', function () {
    if (!scrollQueued) { scrollQueued = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();
  if (toTop) toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: OO.reduced() ? 'auto' : 'smooth' }); });

  /* ---------- mobile menu ---------- */
  var menuBtn = OO.$('[data-menu]');
  function setMenu(open) {
    document.body.classList.toggle('menu-open', open);
    if (menuBtn) {
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', function () { setMenu(!document.body.classList.contains('menu-open')); });
    OO.$$('.main-nav a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  }

  /* ---------- fade up on scroll (once) & persistent in-view flags ---------- */
  var hasIO = 'IntersectionObserver' in window;
  var revealIO = hasIO ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      revealIO.unobserve(el);
      el.classList.add('is-in');
      var delay = parseFloat(el.style.getPropertyValue('--d')) || 0;
      // Once the fade is done, hand the element back to its normal hover transitions.
      setTimeout(function () {
        el.removeAttribute('data-reveal');
        el.classList.remove('is-in');
        el.style.removeProperty('--d');
      }, 800 + delay * 1000);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }) : null;

  var inviewIO = hasIO ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in-view');
      inviewIO.unobserve(e.target);
      e.target.dispatchEvent(new CustomEvent('inview'));
    });
  }, { threshold: 0.3 }) : null;

  OO.reveal = function (root) {
    OO.$$('[data-stagger]', root).forEach(function (group) {
      Array.prototype.forEach.call(group.children, function (el, i) {
        if (!el.hasAttribute('data-reveal')) el.setAttribute('data-reveal', '');
        el.style.setProperty('--d', (i * 0.09).toFixed(2) + 's');
      });
      group.removeAttribute('data-stagger');
    });
    OO.$$('[data-reveal]:not(.is-in)', root).forEach(function (el) {
      if (revealIO) revealIO.observe(el); else el.removeAttribute('data-reveal');
    });
    OO.$$('[data-inview]:not(.in-view)', root).forEach(function (el) {
      if (inviewIO) inviewIO.observe(el); else { el.classList.add('in-view'); el.dispatchEvent(new CustomEvent('inview')); }
    });
  };

  /* ---------- count-up numbers (start when visible, after any fade-in they sit in) ---------- */
  OO.countUp = function (el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
    var suffix = el.getAttribute('data-suffix') || '';
    var fmt = function (v) {
      return v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
    };
    if (OO.reduced()) { el.textContent = fmt(target); return; }
    var host = el.closest('[data-anim]');
    var wait = host ? (parseFloat(getComputedStyle(host).animationDelay) || 0) * 1000 : 0;
    setTimeout(function () {
      var start = performance.now();
      (function frame(now) {
        var t = Math.min(1, (now - start) / 800);
        var eased = 1 - Math.pow(1 - t, 3);
        el.textContent = fmt(target * eased);
        if (t < 1) requestAnimationFrame(frame);
      })(start);
    }, wait);
  };
  var countIO = hasIO ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      countIO.unobserve(e.target);
      OO.countUp(e.target);
    });
  }, { threshold: 0.6 }) : null;
  OO.$$('[data-count]').forEach(function (el) { if (countIO) countIO.observe(el); else OO.countUp(el); });

  /* ---------- tween a money value in text ---------- */
  OO.tweenMoney = function (el, to) {
    var from = parseFloat(el.getAttribute('data-value') || '0');
    el.setAttribute('data-value', String(to));
    if (OO.reduced() || Math.abs(to - from) < 0.005) { el.textContent = OO.money(to); return; }
    var start = performance.now();
    (function frame(now) {
      var t = Math.min(1, (now - start) / 400);
      var eased = 1 - Math.pow(1 - t, 3);
      el.textContent = OO.money(from + (to - from) * eased);
      if (t < 1) requestAnimationFrame(frame);
    })(start);
  };

  /* ---------- fade out before moving to another page of the site ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target && a.target !== '_self') return;
    var href = a.getAttribute('href');
    if (!/^[\w-]+\.html(\?[^#]*)?(#.*)?$/.test(href)) return;
    var url = new URL(a.href, location.href);
    if (url.pathname === location.pathname && url.search === location.search) return; // same page: let anchors scroll
    if (OO.reduced()) return;
    e.preventDefault();
    document.body.classList.add('page-leave');
    setTimeout(function () { location.href = a.href; }, 220);
  });
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) document.body.classList.remove('page-leave');
  });

  OO.$$('[data-year]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });

  OO.reveal(document);
})();
