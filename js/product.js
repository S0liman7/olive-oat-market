/* Olive & Oat Market - product page (product.html?id=...).
   Fills the page from js/data.js: details, quantity and basket, favourite,
   "good to know" notes for the aisle and related products. */
(function () {
  'use strict';
  var OO = window.OO;
  var $ = OO.$;
  var icon = OO.icon;
  var esc = OO.escape;

  var page = $('[data-pd]');
  if (!page) return;
  var id = new URLSearchParams(location.search).get('id');
  var p = OO.byId[id];

  if (!p) {
    page.hidden = true;
    OO.$$('[data-pd-more]').forEach(function (s) { s.hidden = true; });
    $('[data-pd-missing]').hidden = false;
    document.title = 'Product not found | Olive & Oat Market';
    return;
  }

  var cat = OO.catById[p.cat];
  var aisleUrl = 'shop.html?cat=' + cat.id;

  /* ---------- details ---------- */
  document.title = p.name + ' | Olive & Oat Market';
  var metaDesc = $('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', p.name + ' (' + p.unit + ') for ' + OO.money(p.price) + ' at Olive & Oat Market. ' + p.desc);
  $('[data-pd-cat-link]').textContent = cat.name;
  $('[data-pd-cat-link]').setAttribute('href', aisleUrl);
  $('[data-pd-crumb]').textContent = p.name;
  $('[data-pd-cat]').textContent = cat.name;
  $('[data-pd-name]').textContent = p.name;
  $('[data-pd-img]').innerHTML = icon(p.icon);
  $('[data-pd-meta]').innerHTML =
    '<span class="stars" style="--r:' + p.rating + '" aria-label="Rated ' + p.rating + ' out of 5">&#9733;&#9733;&#9733;&#9733;&#9733;</span>' +
    '<span>' + p.rating + '</span><span class="sep" aria-hidden="true">&middot;</span><span>' + esc(p.unit) + '</span>';
  $('[data-pd-price]').innerHTML = '<strong>' + OO.money(p.price) + '</strong>' +
    (p.old ? '<s aria-label="was ' + OO.money(p.old) + '">' + OO.money(p.old) + '</s><span class="pd-save">You save ' + OO.money(p.old - p.price) + '</span>' : '');
  $('[data-pd-desc]').textContent = p.desc;

  var badge = $('[data-pd-badge]');
  if (p.badge === 'sale' && p.old) { badge.className = 'badge badge-sale pd-badge'; badge.textContent = '-' + Math.round((1 - p.price / p.old) * 100) + '%'; }
  else if (p.badge === 'new') { badge.className = 'badge badge-new pd-badge'; badge.textContent = 'New'; }
  else if (p.badge === 'organic') { badge.className = 'badge badge-organic pd-badge'; badge.textContent = 'Organic'; }
  else badge.remove();

  /* ---------- quantity, basket and favourite ---------- */
  var qty = 1;
  var qtyEl = $('[data-pd-qty]');
  var favBtn = $('[data-pd-fav]');
  var inBasket = $('[data-pd-in-basket]');
  var shipNote = $('[data-pd-ship]');
  favBtn.setAttribute('data-fav', p.id);
  favBtn.setAttribute('aria-pressed', String(OO.isFav(p.id)));
  favBtn.setAttribute('aria-label', 'Save ' + p.name + ' to favourites');

  function setQty(n) {
    qty = Math.max(1, Math.min(99, n));
    qtyEl.innerHTML = '<span class="bump-num">' + qty + '</span>';
  }
  function syncBasket() {
    var q = OO.cart.qty(p.id);
    inBasket.hidden = !q;
    if (q) inBasket.innerHTML = icon('check') + '<span>' + q + ' in your basket. <button type="button" class="link-btn" data-cart-open>View basket</button></span>';
    var left = 35 - OO.cart.subtotal();
    shipNote.textContent = left > 0 ? 'Add ' + OO.money(left) + ' more to unlock it' : 'Unlocked for this order';
  }
  page.addEventListener('click', function (e) {
    if (e.target.closest('[data-pd-inc]')) setQty(qty + 1);
    else if (e.target.closest('[data-pd-dec]')) setQty(qty - 1);
    else if (e.target.closest('[data-pd-add]')) {
      OO.cart.add(p.id, qty, $('[data-pd-img]'));
      setQty(1);
    }
  });
  document.addEventListener('cart:change', syncBasket);
  syncBasket();

  /* ---------- good to know (by aisle) ---------- */
  var KNOW = {
    fruits: ['Keep most fruit in the fridge drawer. Bananas, avocados and stone fruit ripen best on the counter.', 'Orchards and growers within 80 km, picked a day or two before delivery.', 'Snacks, lunchboxes, smoothies and quick desserts.'],
    vegetables: ['Most veg keeps best in the fridge. Store potatoes and onions somewhere cool and dark.', 'Local market gardens, harvested to order through the season.', 'Roasting trays, soups, salads and weeknight stir-fries.'],
    bakery: ['Keep in a paper bag for two days, or slice and freeze. Toast straight from frozen.', 'Baked every morning in our own bakery, from slow-proved dough.', 'Breakfast, sandwiches and wiping the plate clean.'],
    dairy: ['Keep chilled at 1 to 4 °C and use by the date on the pack.', 'Family dairies and free-range farms close to the city.', 'Breakfast, baking and cheese boards.'],
    meat: ['Keep in the coldest part of the fridge. Freeze on the day if you will not cook it soon.', 'Free-range and responsibly caught, from suppliers we visit.', 'Sunday roasts, grills and quick pan dinners.'],
    drinks: ['Chill before serving. Once opened, keep in the fridge and finish within three days.', 'Local roasters, juice presses and dairies.', 'Busy mornings, picnics and the afternoon slump.'],
    snacks: ['Keep sealed in a cool, dry cupboard.', 'Small makers and our own bakery team.', 'Lunchboxes, film nights and sharing.'],
    pantry: ['Store in a cool, dry cupboard. Refrigerate after opening where the label says so.', 'Mills, beekeepers and producers we have worked with for years.', 'Stocking up for easy home cooking.']
  };
  var notes = KNOW[cat.id] || KNOW.pantry;
  var titles = [['Storage', 'box'], ['Where it comes from', 'leaf'], ['Great for', 'star']];
  $('[data-pd-know]').innerHTML = titles.map(function (t, i) {
    return '<article class="know-card"><span class="hc-icon">' + icon(t[1]) + '</span><h3>' + t[0] + '</h3><p>' + esc(notes[i]) + '</p></article>';
  }).join('');

  /* ---------- related products: same aisle first, then deals ---------- */
  var related = OO.products.filter(function (x) { return x.cat === p.cat && x.id !== p.id; });
  OO.products.forEach(function (x) {
    if (related.length < 4 && x.id !== p.id && x.cat !== p.cat && x.old) related.push(x);
  });
  related = related.slice(0, 4);
  $('[data-pd-related]').innerHTML = related.map(OO.cardHTML).join('');
  $('[data-pd-aisle-link]').setAttribute('href', aisleUrl);
  $('[data-pd-related-eyebrow]').textContent = 'More from ' + cat.name;
  OO.reveal(document);
})();
