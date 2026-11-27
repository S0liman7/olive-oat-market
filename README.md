# Olive & Oat Market

An animated demo website for a made-up neighbourhood supermarket. It is plain HTML, CSS and JavaScript, with no framework, no build step and no image files: every food drawing is inline SVG.

**Live site:** https://s0liman7.github.io/olive-oat-market/

![Home page, light theme](assets/screenshot-light.jpg)

| Dark theme | Product page |
|---|---|
| ![Home page, dark theme](assets/screenshot-dark.jpg) | ![Product page](assets/screenshot-product.jpg) |

## Features

- **Home page:** hero, offer ticker, aisles, deals of the day with a live countdown, an animated delivery scene, how it works, numbers that count up, the weekly fresh box, a reviews carousel, a store map with live opening hours, and a newsletter.
- **Shop:** all 26 products, with aisle filters, live search (press `/` to jump to it), sorting, and "On sale only" and "Saved only" switches. The grid re-orders with a FLIP animation, and every filter is kept in the URL, so links can be shared.
- **Product pages** (`product.html?id=...`): price and savings, quantity, favourite, storage and origin notes, and related products from the same aisle.
- **Basket:** a slide-in drawer with a free-delivery progress bar, promo codes, checkout with delivery slots, and a fly-to-basket animation.
- **Saved items:** the heart on any product saves it, the header shows how many are saved, and `shop.html?saved=1` lists them.
- **Light and dark themes:** the site follows the system setting until you use the switch in the header, then remembers your choice. At night the delivery scene's sun becomes a moon.
- The basket, favourites, promo code and theme are kept in the browser (localStorage) and stay in sync across pages and tabs.

### Promo codes (demo)

| Code | What it does |
|---|---|
| `FRESH10` | 10% off the basket (the basket hints at it) |
| `WELCOME10` | $10 off orders of $30 or more (the newsletter form gives it out) |

Free delivery is judged on the subtotal before any discount.

## Run it locally

- Download or clone the repository, then double-click `index.html`. Nothing needs to be installed.
- It works offline. With internet it loads Plus Jakarta Sans (headings) and Inter (text) from Google Fonts; without internet it falls back to Segoe UI or the system font.

## Design system (top of `css/style.css`)

- **Colours:** every colour is a CSS variable.
  - Brand palette: `--color-primary` (deep emerald), `--color-primary-hover`, `--color-primary-soft`, the gold `--color-accent`, `--color-ink`, `--color-text`, `--color-bg`, `--color-surface`, `--color-border` and `--color-success`. `--color-danger` is used only for form errors.
  - Role colours, such as `--color-primary-ink` (primary used as text), `--color-inverse` (dark strips) and `--color-on-accent`. In light mode they equal the palette; the dark theme gives them their own values.
  - Illustration colours (sky, map, kraft bag, truck) are `--art-*` variables. The food drawings in `js/icons.js` keep their natural colours.
- **Dark theme:** `:root[data-theme="dark"]` redefines the same variables. A small script in each page's `<head>` sets `data-theme` before the page paints, so it never flashes the wrong theme.
- **Type:** Plus Jakarta Sans 700 for headings (letter-spacing -0.02em, line-height 1.05). Inter for text, with 18px / 1.6 body copy capped at 560px (`.lead`).
- **Spacing:** an 8px scale (`--space-1` = 8px … `--space-14` = 112px), with a 4px half-step for fine detail.
- **Radius:** 12px for cards, 8px for nested items, 999px for pills and buttons.
- **Shadows:** `--shadow-card` and a stronger `--shadow-card-hover`.

## Motion

Everything uses `cubic-bezier(0.22, 1, 0.36, 1)` and lasts 300-800 ms. Only `transform` and `opacity` are animated; the SVG underline and checkmark draw with `stroke-dashoffset`. Stronger hover shadows fade in on a pseudo-element instead of animating `box-shadow`.

- **Page load (90 ms apart):**
  1. The navbar fades down.
  2. The pill fades in, and its dot pulses.
  3. The headline lines rise in one by one.
  4. The gold underline draws itself.
  5. The paragraph, buttons and stats fade up.
  6. The bag scales in from 0.95.
- **Ambient:**
  - The produce bobs on 4-6 s loops, and the dashed orbit turns once a minute.
  - The order bar fills to 70%.
  - Mouse parallax moves the hero art by at most 10 px.
- **Scroll:**
  - After 20 px the header gets a blurred background and a border, and becomes 8 px shorter.
  - Numbers count up when they come into view.
  - Each section fades up once.
- **Micro-interactions:**
  - Buttons lift 2 px, and arrows slide 4 px.
  - Nav underlines slide in from the left.
  - The basket badge pops, and cards lift 4 px.
  - The theme switch crossfades the page with a view transition.
- **Reduced motion:** with `prefers-reduced-motion`, everything appears at once and nothing loops.

## Accessibility

- All text meets WCAG AA contrast in both themes. This was checked by scanning every visible text element on every page.
- It has a skip link, visible focus styles, and focus trapping in the basket and dialogs. Escape closes them.
- Buttons have labels, live regions announce basket and filter changes, and the theme switch reports its state (`aria-pressed`).

## Files

```
index.html, shop.html, product.html
404.html          self-contained "page not found" page (used by GitHub Pages)
css/style.css     all styles; tokens and the dark theme at the top
js/icons.js       every icon and food drawing (inline SVG sprite)
js/data.js        aisles, products, prices, reviews and stores; edit this to change the shop
js/main.js        shared: theme switch, header, scroll reveals, counters, toasts, page fade
js/store.js       basket, promo codes, favourites, product cards, quick view, checkout
js/home.js        home page: parallax, countdown, reviews carousel, map, newsletter
js/shop.js        shop page: filters, search, sorting, FLIP animation
js/product.js     product page
assets/           screenshots and the social preview image
```

## Change things

- **Add a product:** copy a line in `js/data.js` and change the values. `icon` must be one of the drawings in `js/icons.js` (the `art` list). Add `old:` with a higher price to put it on sale. The product gets its own page automatically.
- **Change colours:** edit the variables at the top of `css/style.css`, and the dark values in `:root[data-theme="dark"]` just below them.
- **Change promo codes:** edit `PROMOS` near the top of `js/store.js`.

Everything on the site (the store, products, prices, people, addresses and phone numbers) is invented. No real order or payment happens.
