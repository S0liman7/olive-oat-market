/* Olive & Oat Market - inline SVG sprite.
   Injected into the page so <use href="#i-..."> works even when the site is opened from file://.
   UI icons (24x24) are stroked with currentColor via the .ico class; "art" icons (64x64) carry their own colours. */
(function () {
  'use strict';

  var ui = {
    cart: '<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.5L21 8H6.2"/><circle cx="10" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/>',
    bag: '<path d="M5 9h14l-1.2 9.6a2 2 0 0 1-2 1.7H8.2a2 2 0 0 1-2-1.7z"/><path d="M9 9V7a3 3 0 0 1 6 0v2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    truck: '<path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="currentColor" stroke="none"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    'arrow-up': '<path d="M12 19V5M6 11l6-6 6 6"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    leaf: '<path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15"/><path d="M5 19c3-4 6-6.5 10-8.5"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    phone: '<path d="M6.6 3h3l1.5 4.5-2 1.3a11 11 0 0 0 5.1 5.1l1.3-2L20 13.4v3A2.6 2.6 0 0 1 17.4 19 14.4 14.4 0 0 1 4 5.6 2.6 2.6 0 0 1 6.6 3z"/>',
    shield: '<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z"/><path d="m9 12 2 2 4-4"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
    'chev-left': '<path d="m15 6-6 6 6 6"/>',
    'chev-right': '<path d="m9 6 6 6-6 6"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
    box: '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    send: '<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/>',
    cash: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
    quote: '<path d="M4 18v-5c0-4 2-7 6-8l1 2c-2 1-3 2.5-3 5h3v6zM13 18v-5c0-4 2-7 6-8l1 2c-2 1-3 2.5-3 5h3v6z" fill="currentColor" stroke="none"/>',
    sparkle: '<path d="M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7z"/>'
  };

  var art = {
    // The logo takes its colours from CSS variables, so it re-themes with the palette
    // (--logo-bg / --logo-leaf can be overridden per area, e.g. in the footer).
    logo: '<rect width="64" height="64" rx="18" style="fill:var(--logo-bg, var(--color-primary))"/><path d="M18 44c0-15 9-25 28-25 0 17-11 27-26 27" style="fill:var(--logo-leaf, var(--color-primary-soft))"/><path d="M18 46c5-8 11-13 19-17" stroke-width="3.4" stroke-linecap="round" fill="none" style="stroke:var(--logo-bg, var(--color-primary))"/>',
    apple: '<path d="M32 20c-4-3-9-4-14-2-7 3-10 11-8 20 2 10 8 18 14 19 3 1 5-1 8-1s5 2 8 1c6-1 12-9 14-19 2-9-1-17-8-20-5-2-10-1-14 2z" fill="#e8413a"/><path d="M18 27c-3 3-4 8-3 12" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M32 20c0-5 1-9 4-12" stroke="#6b4423" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M35 12c4-5 10-6 14-4-2 5-8 8-14 4z" fill="#3fa34d"/>',
    orange: '<circle cx="32" cy="36" r="22" fill="#ff9a1f"/><path d="M18 30c2-6 7-10 13-11" stroke="#fff" stroke-opacity=".45" stroke-width="3.5" stroke-linecap="round" fill="none"/><g fill="#e57f0c"><circle cx="40" cy="44" r="1.3"/><circle cx="45" cy="36" r="1.3"/><circle cx="34" cy="50" r="1.3"/><circle cx="24" cy="46" r="1.3"/><circle cx="42" cy="28" r="1.3"/></g><path d="M32 14c0-3 1-5 3-6" stroke="#6b4423" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M34 13c5-5 12-4 15-1-4 5-10 6-15 1z" fill="#3fa34d"/>',
    banana: '<path d="M12 12C10 42 32 58 56 50c-1-5-5-6-9-6C33 42 25 30 24 12z" fill="#ffd23f"/><path d="M17 20c2 15 12 25 29 28" stroke="#e5b52a" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M13 13l-1-7 8-1 3 8z" fill="#7a5a2b"/><circle cx="55" cy="49" r="2.2" fill="#5a4220"/>',
    strawberry: '<path d="M32 58C19 51 10 40 11 29c1-7 7-11 14-10 3 0 5 1 7 2 2-1 4-2 7-2 7-1 13 3 14 10 1 11-8 22-21 29z" fill="#ec3b4a"/><g fill="#ffe28a"><ellipse cx="22" cy="30" rx="1.3" ry="2"/><ellipse cx="32" cy="29" rx="1.3" ry="2"/><ellipse cx="42" cy="30" rx="1.3" ry="2"/><ellipse cx="18" cy="39" rx="1.3" ry="2"/><ellipse cx="27" cy="38" rx="1.3" ry="2"/><ellipse cx="37" cy="38" rx="1.3" ry="2"/><ellipse cx="46" cy="39" rx="1.3" ry="2"/><ellipse cx="24" cy="47" rx="1.3" ry="2"/><ellipse cx="33" cy="47" rx="1.3" ry="2"/><ellipse cx="41" cy="46" rx="1.3" ry="2"/><ellipse cx="31" cy="54" rx="1.3" ry="2"/></g><path d="M32 22c-3-3-8-4-12-2 2-3 5-5 9-5-1-3-1-6 1-9 2 3 3 6 2 9 4-1 8 1 10 4-4-1-8 0-10 3z" fill="#3fa34d"/>',
    grapes: '<path d="M32 14c0-4 2-7 5-9" stroke="#6b4423" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M34 12c6-6 14-5 18-1-5 6-12 7-18 1z" fill="#3fa34d"/><g fill="#7b3fb5" stroke="#5e2a91" stroke-width="1.5"><circle cx="24" cy="22" r="8"/><circle cx="40" cy="22" r="8"/><circle cx="16" cy="34" r="8"/><circle cx="48" cy="34" r="8"/><circle cx="32" cy="32" r="8"/><circle cx="24" cy="44" r="8"/><circle cx="40" cy="44" r="8"/><circle cx="32" cy="55" r="7.5"/></g><g fill="#fff" opacity=".35"><circle cx="21" cy="19" r="2.2"/><circle cx="37" cy="19" r="2.2"/><circle cx="13" cy="31" r="2.2"/><circle cx="29" cy="29" r="2.2"/><circle cx="45" cy="31" r="2.2"/><circle cx="21" cy="41" r="2.2"/><circle cx="37" cy="41" r="2.2"/><circle cx="29" cy="52" r="2"/></g>',
    lemon: '<path d="M8 36c0-12 11-22 24-22 7 0 13 3 17 7l6-1-1 6c2 3 2 6 2 9 0 12-11 21-24 21-7 0-13-3-17-7l-6 1 1-6c-2-3-2-5-2-8z" fill="#ffe14d"/><path d="M18 30c2-5 7-9 13-10" stroke="#fff" stroke-opacity=".6" stroke-width="3.5" stroke-linecap="round" fill="none"/><path d="M46 18c2-6 8-9 13-8-1 6-7 9-13 8z" fill="#3fa34d"/>',
    avocado: '<path d="M32 6c-9 0-13 10-15 19-2 7-6 11-6 19 0 9 9 16 21 16s21-7 21-16c0-8-4-12-6-19C45 16 41 6 32 6z" fill="#2f6b2f"/><path d="M32 10c-7 0-10 8-12 16-2 6-5 10-5 17 0 7 7 13 17 13s17-6 17-13c0-7-3-11-5-17-2-8-5-16-12-16z" fill="#c9e27a"/><circle cx="32" cy="41" r="9" fill="#8a5a2b"/><circle cx="29" cy="38" r="2.5" fill="#fff" opacity=".35"/>',
    tomato: '<circle cx="32" cy="36" r="21" fill="#f0473a"/><path d="M19 32c1-5 5-9 10-10" stroke="#fff" stroke-opacity=".45" stroke-width="3.5" stroke-linecap="round" fill="none"/><path d="M32 15l3 5 6-2-3 5 6 2-6 2 1 4-7-3-7 3 1-4-6-2 6-2-3-5 6 2z" fill="#3a9a46"/><path d="M32 16V9" stroke="#3a9a46" stroke-width="3" stroke-linecap="round"/>',
    carrot: '<path d="M44 20c-5-5-12-4-16 1L9 52c-2 3 1 6 4 4l31-19c5-4 6-11 0-17z" fill="#ff8a1f"/><path d="M22 34l5 3M17 42l4 2M30 27l4 3" stroke="#e06f0f" stroke-width="2.5" stroke-linecap="round"/><path d="M44 20c0-6 2-11 6-14 0 5-1 9-3 12 3-3 8-4 12-3-2 4-6 6-11 6 4 0 7 2 9 5-4 1-9 0-12-3z" fill="#3fa34d"/>',
    broccoli: '<path d="M27 38h10l4 20H23z" fill="#9ccc65"/><path d="M30 40l-6-6M34 40l6-6" stroke="#9ccc65" stroke-width="4" stroke-linecap="round"/><g fill="#2e8b3a"><circle cx="20" cy="28" r="11"/><circle cx="44" cy="28" r="11"/><circle cx="32" cy="18" r="12"/><circle cx="32" cy="32" r="10"/></g><g fill="#3fa34d"><circle cx="17" cy="25" r="4"/><circle cx="29" cy="14" r="4.5"/><circle cx="41" cy="24" r="4"/><circle cx="30" cy="29" r="3.5"/></g>',
    pepper: '<path d="M22 22c-6 2-10 9-9 18 1 10 7 17 13 17 3 0 4-2 6-2s3 2 6 2c6 0 12-7 13-17 1-9-3-16-9-18-3-1-6 0-10 0s-7-1-10 0z" fill="#ef3b3b"/><path d="M32 24v30" stroke="#c92a2a" stroke-width="2" opacity=".5"/><path d="M20 30c-2 5-2 11 0 15" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M24 20c4 3 12 3 16 0" stroke="#2f8f3a" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M32 21c0-5 2-9 7-11" stroke="#2f8f3a" stroke-width="4" stroke-linecap="round" fill="none"/>',
    bread: '<path d="M8 36c0-11 11-18 24-18s24 7 24 18v14c0 3-2 5-5 5H13c-3 0-5-2-5-5z" fill="#e0a458"/><path d="M8 36c0-11 11-18 24-18s24 7 24 18c0 3-3 4-6 4H14c-3 0-6-1-6-4z" fill="#b8742f"/><path d="M20 26l5 6M30 23l5 7M40 25l5 6" stroke="#f3c98a" stroke-width="3" stroke-linecap="round"/>',
    croissant: '<path d="M6 40c4-10 12-16 26-16s22 6 26 16c-3 4-7 5-11 3-3 5-9 7-15 7s-12-2-15-7c-4 2-8 1-11-3z" fill="#e9a54b"/><path d="M20 28c2 6 3 12 2 19M32 25v24M44 28c-2 6-3 12-2 19" stroke="#c07a2a" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M14 34c3-3 6-5 10-6" stroke="#fff" stroke-opacity=".4" stroke-width="2.5" stroke-linecap="round" fill="none"/>',
    milk: '<path d="M20 22l6-12h12l6 12v34a3 3 0 0 1-3 3H23a3 3 0 0 1-3-3z" fill="#ffffff"/><path d="M20 22l6-12h12l6 12z" fill="#e6eef7"/><rect x="25" y="5" width="14" height="6" rx="2" fill="#3b82d6"/><path d="M20 32h24v16H20z" fill="#3b82d6"/><path d="M32 35c-3 4-4 6-4 8a4 4 0 0 0 8 0c0-2-1-4-4-8z" fill="#fff"/><path d="M20 22v34a3 3 0 0 0 3 3h18a3 3 0 0 0 3-3V22" fill="none" stroke="#c9d6e4" stroke-width="2"/>',
    cheese: '<path d="M6 40 46 16l12 10v24a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" fill="#ffc93c"/><path d="M6 40 46 16l12 10z" fill="#ffe17d"/><g fill="#e9a91f"><circle cx="20" cy="46" r="3.2"/><circle cx="36" cy="43" r="4.2"/><circle cx="49" cy="47" r="2.6"/><circle cx="28" cy="51" r="2"/><circle cx="48" cy="35" r="2.2"/></g>',
    egg: '<ellipse cx="24" cy="36" rx="13" ry="17" fill="#f3dcc0"/><path d="M17 28c1-4 3-7 6-8" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-linecap="round" fill="none"/><ellipse cx="41" cy="40" rx="12" ry="15.5" fill="#fff8ec" stroke="#ead8bd" stroke-width="2"/>',
    fish: '<path d="M8 32c6-10 16-15 26-15 8 0 14 5 18 15-4 10-10 15-18 15-10 0-20-5-26-15z" fill="#f48c6a"/><path d="M50 32l10-10v20z" fill="#e2704d"/><path d="M28 22c3 6 3 14 0 20M36 21c3 7 3 15 0 22" stroke="#fff" stroke-opacity=".5" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="18" cy="29" r="2.5" fill="#1b2a22"/>',
    drumstick: '<ellipse cx="38" cy="26" rx="17" ry="14" transform="rotate(-35 38 26)" fill="#c9733b"/><path d="M33 17c4-3 9-3 12 0" stroke="#fff" stroke-opacity=".4" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M27 37L15 49" stroke="#f3ead9" stroke-width="7" stroke-linecap="round"/><circle cx="11" cy="49" r="4.5" fill="#f3ead9"/><circle cx="15" cy="54" r="4.5" fill="#f3ead9"/>',
    juice: '<path d="M24 10h16v2l4 8v34c0 2-2 4-4 4H24c-2 0-4-2-4-4V20l4-8z" fill="#ffffff" stroke="#d9dfe6" stroke-width="2"/><path d="M21 28h22v26c0 2-1 3-3 3H24c-2 0-3-1-3-3z" fill="#ff9a1f"/><rect x="23" y="4" width="18" height="7" rx="2" fill="#2a9461"/><circle cx="32" cy="42" r="6" fill="#ffd23f"/><path d="M32 36v-3" stroke="#3fa34d" stroke-width="2.5" stroke-linecap="round"/>',
    coffee: '<path d="M44 28h4c4 0 7 3 7 7s-3 7-7 7h-4" stroke="#6f4a32" stroke-width="4" fill="none"/><path d="M14 24h30v20c0 8-6 14-14 14h-2c-8 0-14-6-14-14z" fill="#6f4a32"/><path d="M14 24h30v6H14z" fill="#a8774f"/><path d="M24 18c-3-3 3-6 0-10M34 18c-3-3 3-6 0-10" stroke="#b9a89a" stroke-width="2.5" fill="none" stroke-linecap="round"/>',
    water: '<path d="M27 6h10v5c4 3 6 7 6 12v31c0 3-2 6-6 6H27c-4 0-6-3-6-6V23c0-5 2-9 6-12z" fill="#bfe3f7"/><rect x="26" y="3" width="12" height="5" rx="1.5" fill="#2f86c9"/><rect x="21" y="30" width="22" height="14" fill="#2f86c9"/><g fill="#fff"><circle cx="28" cy="51" r="1.6"/><circle cx="35" cy="54" r="1.2"/><circle cx="33" cy="24" r="1.4"/><circle cx="28" cy="20" r="1"/></g>',
    cookie: '<circle cx="32" cy="32" r="24" fill="#dca468" stroke="#c88a4c" stroke-width="2"/><g fill="#5a3a22"><path d="M21 21l5-1 1 5-5 1z"/><circle cx="40" cy="22" r="3"/><circle cx="30" cy="34" r="3.2"/><circle cx="44" cy="38" r="2.6"/><circle cx="21" cy="40" r="2.8"/><circle cx="34" cy="47" r="2.4"/><circle cx="25" cy="30" r="1.8"/></g>',
    popcorn: '<g fill="#fff4cf" stroke="#ecd38a" stroke-width="1.5"><circle cx="20" cy="24" r="6"/><circle cx="28" cy="17" r="7"/><circle cx="38" cy="18" r="7"/><circle cx="45" cy="25" r="6"/><circle cx="32" cy="24" r="6"/></g><path d="M15 26h34l-5 32H20z" fill="#fff"/><path d="M23 26l2 32M32 26v32M41 26l-2 32" stroke="#ef3b3b" stroke-width="4"/><path d="M15 26h34l-5 32H20z" fill="none" stroke="#ef3b3b" stroke-width="2"/>',
    pasta: '<path d="M14 32c2-8 10-12 18-12s16 4 18 12" fill="#ffd56b"/><path d="M18 30c4-4 9-6 14-6M26 31c4-3 9-4 14-3M44 30c-2-3-5-5-9-6" stroke="#e8b942" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="32" cy="25" r="6.5" fill="#e8413a"/><path d="M36 19c3-4 8-4 10-2-2 4-6 5-10 2z" fill="#3fa34d"/><path d="M8 32h48c0 13-11 22-24 22S8 45 8 32z" fill="#e8f1f8"/><path d="M8 32h48" stroke="#c9d6e4" stroke-width="3" stroke-linecap="round"/>',
    oil: '<path d="M28 6h8v6c6 3 10 8 10 15v27c0 3-2 6-6 6H24c-4 0-6-3-6-6V27c0-7 4-12 10-15z" fill="#a9c23f"/><rect x="27" y="3" width="10" height="5" rx="1.5" fill="#1d7a4c"/><rect x="20" y="32" width="24" height="16" rx="3" fill="#fbf7ef"/><ellipse cx="32" cy="40" rx="4" ry="5" fill="#4d6b1f"/><path d="M23 20c-2 3-3 6-3 9" stroke="#fff" stroke-opacity=".4" stroke-width="2.5" stroke-linecap="round" fill="none"/>',
    honey: '<rect x="18" y="8" width="28" height="9" rx="3" fill="#8a5a2b"/><rect x="14" y="16" width="36" height="42" rx="9" fill="#f5a623"/><path d="M14 24h36" stroke="#d98a12" stroke-width="2"/><path d="M32 30l7 4v8l-7 4-7-4v-8z" fill="#fff6dd"/><path d="M20 26v24" stroke="#fff" stroke-opacity=".4" stroke-width="3" stroke-linecap="round"/>',
    basket: '<path d="M20 24c0-9 5-15 12-15s12 6 12 15" stroke="#b8742f" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M10 28h44l-5 24a5 5 0 0 1-5 4H20a5 5 0 0 1-5-4z" fill="#e0a458"/><path d="M6 24h52a3 3 0 0 1 0 6H6a3 3 0 0 1 0-6z" fill="#b8742f"/><path d="M22 34l2 16M32 34v16M42 34l-2 16" stroke="#b8742f" stroke-width="3" stroke-linecap="round"/>'
  };

  var s = '<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false">';
  Object.keys(ui).forEach(function (k) { s += '<symbol id="i-' + k + '" viewBox="0 0 24 24">' + ui[k] + '</symbol>'; });
  Object.keys(art).forEach(function (k) { s += '<symbol id="i-' + k + '" viewBox="0 0 64 64">' + art[k] + '</symbol>'; });
  s += '</svg>';
  document.body.insertAdjacentHTML('afterbegin', s);

  var OO = (window.OO = window.OO || {});
  /** Returns the markup for an icon from the sprite. */
  OO.icon = function (name, cls) {
    var c = cls || (Object.prototype.hasOwnProperty.call(ui, name) ? 'ico' : 'art');
    return '<svg class="' + c + '" aria-hidden="true" focusable="false"><use href="#i-' + name + '"></use></svg>';
  };
})();
