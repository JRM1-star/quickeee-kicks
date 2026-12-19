# Quickeee Kicks 👟

A complete 5-screen shopping flow built for the Quickeee Software Development
Intern assignment: **Listing → Bag → Coupons → Checkout → Order Success**.
It sells sneakers, runs entirely in the browser (no backend), and mocks all
payments.

**Live link:** https://jrm1-star.github.io/quickeee-kicks/
**Built by:** Jatin Mewada

## How to run

No build step, no dependencies. Either:

- Open `index.html` directly in a browser, or
- Serve the folder: `npx serve .` (or `python -m http.server`) and open the URL.

To deploy: drag this folder onto [Netlify Drop](https://app.netlify.com/drop),
or import the GitHub repo into Vercel/Netlify — framework preset "Other",
no build command, output directory = project root.

## Stack choice — and why

Plain **HTML + CSS + vanilla JavaScript**, deliberately:

1. **Every line is explainable.** The brief says I must explain the code in the
   review call; with no framework magic, I can.
2. **Zero build/deploy risk.** Static files deploy anywhere in seconds and
   can't break from a dependency update the night before submission.
3. The assignment is about UI craft, state sync and edge cases — not about
   framework knowledge. Vanilla JS shows those fundamentals directly.

The code is still structured like a real app, with concerns separated:

```
index.html          shell: header, footer, screen container
css/styles.css      design system + responsive layout
js/data.js          catalogue + coupon rules (pure data)
js/state.js         bag state, localStorage, THE totals function
js/app.js           hash routing + one render function per screen
```

## Key decisions

- **One totals function.** Every screen reads money from
  `calculateTotals()` in `state.js` and nowhere else:
  `payable = Σ(price × qty) − couponDiscount + delivery`, where delivery is
  ₹0 when `(subtotal − couponDiscount) ≥ ₹999`, else ₹49. Because there is a
  single source of truth, the bag, coupons and checkout can never disagree.
- **Coupon minimums are checked against the subtotal** (after product
  discounts, before coupon). If you shrink the bag below an applied coupon's
  minimum, the coupon removes itself and tells you why, instead of silently
  keeping a discount you no longer qualify for.
- **One coupon at a time** — applying a second replaces the first.
- **Bag survives refresh** via `localStorage` (bag, coupon and address).
  "Continue Shopping" on the success screen clears the bag, per the brief.
- **Hash routing** (`#/listing`, `#/bag`, …) so each screen has a shareable
  URL and the back button works, with guards: no checkout with an empty bag,
  no success screen without an order.
- **Payments are mocked and validated, never stored.** UPI ID format, card
  grouping in 4s with live Visa/Mastercard/RuPay detection + Luhn check,
  MM/YY expiry in the future, CVV, net-banking list, and COD disabled at
  ₹5,000 or more. The Pay button shows the exact amount, stays disabled
  until the selected method is valid, shows a processing state, and ignores
  double-taps.
- **Money is formatted the Indian way** — `₹1,299`, `₹16,995` — via
  `toLocaleString("en-IN")`.
- **Accessibility basics:** labelled controls, `aria-pressed` on toggles,
  focus-visible outlines, 40px+ tap targets, live regions for the bag count
  and toasts, and `prefers-reduced-motion` support.
- **Responsive 360px → 1440px.** On mobile the checkout summary becomes a
  sticky bar above the footer so the payable amount and Pay button are
  always in view; on desktop it's a sticky side panel.

## Edge cases handled

- Empty bag, empty search/filter results, and a first-load skeleton state.
- Same shoe + same size merges quantity; changing size in the bag merges
  into an existing line instead of duplicating it.
- Quantity clamped 1–10; stepper buttons disable at the bounds.
- Coupons show Available vs Unavailable **with the exact reason**
  ("Add ₹240 more…", "expired on 30 Nov 2026" — one coupon, `FESTIVE20`, is
  deliberately expired so this state is always visible). Manual code entry
  gives specific errors for unknown / expired / below-minimum codes.
- Percent coupons are capped (e.g. KICKZ10 = 10% up to ₹500) and a coupon
  can never discount below ₹0.
- Free-delivery progress bar recalculates after coupon changes, because the
  ₹999 threshold is checked after the coupon discount.
- Dark mode (persisted, follows OS preference first visit), product
  deep links (`#/listing?product=p3` opens that shoe), search suggestions,
  skeleton loaders on filter changes, and a PWA manifest + favicon.
- Delivery-slot picker, a payment-failure + retry path (test it with a
  UPI ID containing "fail" or a card ending 0002 — bag stays intact),
  recently-viewed strip, and an order-progress timeline on success.
- Product quick-view modal, max-price slider, top-rated sort,
  save-for-later from the bag, and tap-to-copy coupon codes.
- A wishlist (heart any shoe, filter to just your saved pairs) and
  undo-remove in the bag, plus a "best coupon" suggestion that computes
  the eligible coupon saving you the most on the current bag.
- Invalid/expired cards, bad UPI IDs, missing bank selection and invalid
  address fields (6-digit pincode, 10-digit phone) all block payment with
  inline errors.

## Try it in 60 seconds

1. Add any shoe (pick a size first) — watch the bag count pop.
2. In the bag, apply coupon `KICKZ10` from the coupons screen.
3. Checkout with UPI ID `jatin@okhdfcbank`, or card `4111 1111 1111 1111`,
   any future expiry, any 3-digit CVV.
4. Refresh mid-flow — your bag is still there.

## With more time

Moving
the catalogue behind a small API. The state layer is already shaped for that:
`data.js` would become a fetch, everything else stays.

## Credits

Product photos from [Unsplash](https://unsplash.com) (free licence).
Footer on every screen, as required: Made with ❤️ by Jatin Mewada.
