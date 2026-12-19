/* ============================================================
   app.js — routing + one render function per screen.
   Screens: listing -> bag -> coupons -> checkout -> success.
   All money comes from calculateTotals() in state.js.
   ============================================================ */

const app = document.getElementById("app");
const escapeHtml = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let toastTimer;
function toast(message, actionLabel, onAction) {
  const el = document.getElementById("toast");
  el.innerHTML = "";
  el.append(document.createTextNode(message));
  if (actionLabel && onAction) {
    const btn = document.createElement("button");
    btn.textContent = actionLabel;
    btn.addEventListener("click", () => { el.classList.remove("show"); onAction(); });
    el.append(btn);
  }
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), actionLabel ? 5000 : 2600);
}

function updateHeader() {
  const count = bagCount();
  const badge = document.getElementById("bagCount");
  badge.textContent = count;
  badge.classList.toggle("visible", count > 0);
  const route = currentRoute();
  document.querySelectorAll("[data-step]").forEach((a) =>
    a.classList.toggle("active", a.dataset.step === route));
}

const currentRoute = () => (location.hash.replace("#/", "") || "listing").split("?")[0];

function navigate(route) { location.hash = "#/" + route; }

window.addEventListener("hashchange", render);

function render() {
  const route = currentRoute();
  // Guards: no checkout with an empty bag, no success without an order.
  if (route === "checkout" && state.bag.length === 0) return navigate("bag");
  if (route === "success" && !state.lastOrder) return navigate("listing");

  ({ listing: renderListing, bag: renderBag, coupons: renderCoupons,
     checkout: renderCheckout, success: renderSuccess }[route] || renderListing)();
  updateHeader();
  window.scrollTo({ top: 0 });
}

/* ============================================================
   SCREEN 1 — LISTING
   ============================================================ */
const listingUI = { sort: "featured", category: "All", search: "", sizes: {}, loaded: false, wishlistOnly: false, maxPrice: 17000, gridLoading: false };
const CATEGORIES = ["All", "Running", "Lifestyle", "Basketball", "Training"];

function visibleProducts() {
  let list = PRODUCTS.filter((p) =>
    (!listingUI.wishlistOnly || isWishlisted(p.id)) &&
    (listingUI.category === "All" || p.category === listingUI.category) &&
    p.price <= listingUI.maxPrice &&
    (p.brand + " " + p.name).toLowerCase().includes(listingUI.search.toLowerCase()));
  const discount = (p) => (p.mrp - p.price) / p.mrp;
  if (listingUI.sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
  if (listingUI.sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
  if (listingUI.sort === "discount") list = [...list].sort((a, b) => discount(b) - discount(a));
  if (listingUI.sort === "rating") list = [...list].sort((a, b) => b.rating - a.rating);
  return list;
}

/* Brief skeleton shimmer when filters change, like a real catalogue fetch. */
function refreshListingWithSkeleton() {
  listingUI.gridLoading = true;
  renderListing();
  setTimeout(() => {
    listingUI.gridLoading = false;
    if (currentRoute() === "listing") renderListing();
  }, 280);
}

function renderListing() {
  if (!listingUI.loaded) {           // brief loading state, once
    app.innerHTML = `<section class="page"><div class="skeleton-grid" aria-label="Loading products">
      ${"<div class='skeleton-card'></div>".repeat(8)}</div></section>`;
    setTimeout(() => { listingUI.loaded = true; if (currentRoute() === "listing") renderListing(); }, 650);
    return;
  }

  const list = visibleProducts();
  app.innerHTML = `
  <section class="page">
    <p class="promo-strip">🚚 Free delivery over ₹999 &nbsp;·&nbsp; 🏷️ Code <strong>KICKZ10</strong> = 10% off up to ₹500 &nbsp;·&nbsp; ↩️ 7-day easy returns</p>
    <div class="hero">
      <p class="hero-kicker">New drops every Friday</p>
      <h1>Run the city.<br><span>Own the street.</span></h1>
      <p class="hero-sub">14 styles from Nike, Adidas, Puma &amp; more — up to 43% off, free delivery over ₹999.</p>
    </div>

    <div class="toolbar">
      <div class="chips" role="group" aria-label="Filter by category">
        ${CATEGORIES.map((c) => `<button class="chip ${listingUI.category === c ? "active" : ""}"
          data-action="category" data-value="${c}" aria-pressed="${listingUI.category === c}">${c}</button>`).join("")}
      </div>
      <div class="toolbar-right">
        <button class="chip ${listingUI.wishlistOnly ? "active" : ""}" data-action="wishlist-filter"
                aria-pressed="${listingUI.wishlistOnly}">♥ Wishlist (${state.wishlist.length})</button>
        <label class="search-box">
          <span class="sr-only">Search shoes</span>
          <input id="searchInput" type="search" placeholder="Search brand or shoe…  ( / )"
                 list="searchSuggestions" value="${escapeHtml(listingUI.search)}" />
          <datalist id="searchSuggestions">
            ${[...new Set(PRODUCTS.map((p) => p.brand))].map((b) => `<option value="${b}"></option>`).join("")}
            ${PRODUCTS.map((p) => `<option value="${escapeHtml(p.brand + " " + p.name)}"></option>`).join("")}
          </datalist>
        </label>
        <label class="sort-box">Sort
          <select id="sortSelect" aria-label="Sort products">
            <option value="featured" ${listingUI.sort === "featured" ? "selected" : ""}>Featured</option>
            <option value="price-asc" ${listingUI.sort === "price-asc" ? "selected" : ""}>Price: Low to High</option>
            <option value="price-desc" ${listingUI.sort === "price-desc" ? "selected" : ""}>Price: High to Low</option>
            <option value="discount" ${listingUI.sort === "discount" ? "selected" : ""}>Discount</option>
            <option value="rating" ${listingUI.sort === "rating" ? "selected" : ""}>Top Rated</option>
          </select>
        </label>
      </div>
    </div>

    <div class="price-filter">
      <label for="priceRange">Max price: <strong id="priceLabel">${inr(listingUI.maxPrice)}</strong></label>
      <input id="priceRange" type="range" min="3000" max="17000" step="500" value="${listingUI.maxPrice}" />
    </div>
    <p class="result-count" aria-live="polite">${list.length} style${list.length === 1 ? "" : "s"}</p>

    ${listingUI.gridLoading ? `<div class="skeleton-grid" aria-label="Loading products">
        ${"<div class='skeleton-card'></div>".repeat(8)}</div>` :
      list.length === 0 ? `
      <div class="empty-state">
        <p class="empty-emoji" aria-hidden="true">👟</p>
        <h2>${listingUI.wishlistOnly ? "Your wishlist is empty" : "No shoes match that"}</h2>
        <p>${listingUI.wishlistOnly ? "Tap the heart on any shoe to save it here." : "Try a different category or clear your search."}</p>
        <button class="btn btn-primary" data-action="clear-filters">Clear filters</button>
      </div>` : `
      <div class="product-grid">${list.map(productCard).join("")}</div>`}
    ${state.recentlyViewed.length ? `
    <h2 class="section-title">Recently viewed</h2>
    <div class="recent-strip">
      ${state.recentlyViewed.map((id) => { const p = productById(id); return p ? `
        <button class="recent-card" data-action="quick-view" data-id="${p.id}">
          <img src="${p.image}" alt="" /><span>${p.brand} ${p.name}</span><strong>${inr(p.price)}</strong>
        </button>` : ""; }).join("")}
    </div>` : ""}
  </section>`;

  document.getElementById("sortSelect").addEventListener("change", (e) => {
    listingUI.sort = e.target.value; refreshListingWithSkeleton();
  });
  const range = document.getElementById("priceRange");
  range.addEventListener("input", () =>
    document.getElementById("priceLabel").textContent = inr(Number(range.value)));
  range.addEventListener("change", () => { listingUI.maxPrice = Number(range.value); refreshListingWithSkeleton(); });
  const search = document.getElementById("searchInput");
  search.addEventListener("input", (e) => {
    listingUI.search = e.target.value;
    const pos = e.target.selectionStart;
    renderListing();
    const again = document.getElementById("searchInput");
    again.focus(); again.setSelectionRange(pos, pos);
  });
}

function productCard(p) {
  const off = Math.round(((p.mrp - p.price) / p.mrp) * 100);
  const chosen = listingUI.sizes[p.id] || "UK 9";
  return `
  <article class="card">
    <div class="card-media">
      <button class="card-media-btn" data-action="quick-view" data-id="${p.id}"
              aria-label="Quick view ${escapeHtml(p.brand + " " + p.name)}">
        <img src="${p.image}" alt="${escapeHtml(p.brand + " " + p.name)}" loading="lazy" />
      </button>
      ${p.tag ? `<span class="tag">${p.tag}</span>` : ""}
      <button class="wish-btn ${isWishlisted(p.id) ? "active" : ""}" data-action="wishlist" data-id="${p.id}"
              aria-pressed="${isWishlisted(p.id)}"
              aria-label="${isWishlisted(p.id) ? "Remove" : "Add"} ${escapeHtml(p.name)} ${isWishlisted(p.id) ? "from" : "to"} wishlist">${isWishlisted(p.id) ? "♥" : "♡"}</button>
      <span class="off-badge">${off}% OFF</span>
    </div>
    <div class="card-body">
      <p class="brand">${p.brand} · ${p.category}</p>
      <h3><button class="title-btn" data-action="quick-view" data-id="${p.id}">${p.name}</button></h3>
      <p class="rating" aria-label="Rated ${p.rating} out of 5">★ ${p.rating}</p>
      <p class="price-row">
        <strong>${inr(p.price)}</strong>
        <s>${inr(p.mrp)}</s>
        <span class="off-text">${off}% off</span>
      </p>
      <div class="size-row" role="group" aria-label="Choose size for ${escapeHtml(p.name)}">
        ${SIZES.map((s) => `<button class="size-pill ${chosen === s ? "active" : ""}"
          data-action="size" data-id="${p.id}" data-value="${s}"
          aria-pressed="${chosen === s}">${s.replace("UK ", "")}</button>`).join("")}
      </div>
      <button class="btn btn-primary btn-block" data-action="add" data-id="${p.id}">
        Add to Bag · ${chosen}
      </button>
    </div>
  </article>`;
}

/* ============================================================
   SCREEN 2 — BAG
   ============================================================ */
function priceBreakdown(t, { showCouponRow = true } = {}) {
  return `
  <dl class="breakdown">
    <div><dt>Total MRP</dt><dd>${inr(t.mrpTotal)}</dd></div>
    <div class="green"><dt>Discount on MRP</dt><dd>− ${inr(t.productDiscount)}</dd></div>
    ${showCouponRow && t.coupon ? `<div class="green"><dt>Coupon (${t.coupon.code})</dt><dd>− ${inr(t.couponDiscount)}</dd></div>` : ""}
    <div><dt>Delivery</dt><dd>${t.delivery === 0 ? '<span class="green">FREE</span>' : inr(t.delivery)}</dd></div>
    <div class="payable"><dt>Total Payable</dt><dd>${inr(t.payable)}</dd></div>
  </dl>`;
}

function freeDeliveryBar(t) {
  if (state.bag.length === 0) return "";
  if (t.awayFromFreeDelivery === 0)
    return `<p class="delivery-note success">🎉 You've unlocked FREE delivery!</p>`;
  const pct = Math.min(100, ((FREE_DELIVERY_ABOVE - t.awayFromFreeDelivery) / FREE_DELIVERY_ABOVE) * 100);
  return `
    <div class="delivery-note">
      <p>Add <strong>${inr(t.awayFromFreeDelivery)}</strong> more for FREE delivery</p>
      <div class="progress" role="progressbar" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100">
        <span style="width:${pct}%"></span>
      </div>
    </div>`;
}

/* The eligible coupon that saves the most right now, if any. */
function bestCoupon(subtotal) {
  let best = null;
  for (const c of COUPONS) {
    if (!couponStatus(c, subtotal).ok) continue;
    const saving = couponDiscountFor(c, subtotal);
    if (!best || saving > best.saving) best = { coupon: c, saving };
  }
  return best;
}

function renderBag() {
  const t = calculateTotals();
  if (t.couponRemoved) toast("Coupon removed — your bag no longer meets its minimum order.");

  if (state.bag.length === 0) {
    app.innerHTML = `<section class="page"><div class="empty-state">
      <p class="empty-emoji" aria-hidden="true">🛍️</p>
      <h2>Your bag is empty</h2>
      <p>Good shoes wait for no one. Go find your pair.</p>
      <a class="btn btn-primary" href="#/listing">Start shopping</a>
    </div></section>`;
    return;
  }

  app.innerHTML = `
  <section class="page">
    <h1 class="page-title">Your Bag <span>(${bagCount()} item${bagCount() === 1 ? "" : "s"})</span></h1>
    <div class="two-col">
      <div class="bag-items">
        ${state.bag.map(bagItemRow).join("")}
      </div>
      <aside class="summary-card" aria-label="Price summary">
        <h2>Price Details</h2>
        ${freeDeliveryBar(t)}
        ${!t.coupon && bestCoupon(t.subtotal) ? `
          <div class="best-coupon">
            <div><strong>Best coupon: ${bestCoupon(t.subtotal).coupon.code}</strong>
            <small>Saves you ${inr(bestCoupon(t.subtotal).saving)} on this bag</small></div>
            <button class="btn btn-dark" data-action="apply-coupon" data-code="${bestCoupon(t.subtotal).coupon.code}">Apply</button>
          </div>` : ""}
        ${t.coupon ? `
          <div class="applied-coupon">
            <div><strong>${t.coupon.code}</strong><small>Saving ${inr(t.couponDiscount)}</small></div>
            <button class="link-btn danger" data-action="remove-coupon">Remove</button>
          </div>` : `
          <a class="coupon-link" href="#/coupons">
            <span>🏷️ Apply a coupon</span><span aria-hidden="true">→</span>
          </a>`}
        ${priceBreakdown(t)}
        <button class="btn btn-primary btn-block btn-large" data-action="go-checkout">
          Place Order · ${inr(t.payable)}
        </button>
        <a class="continue-link" href="#/listing">← Continue shopping</a>
      </aside>
    </div>
  </section>`;
}

function bagItemRow(item) {
  const p = productById(item.productId);
  const off = Math.round(((p.mrp - p.price) / p.mrp) * 100);
  return `
  <article class="bag-item">
    <img src="${p.image}" alt="${escapeHtml(p.brand + " " + p.name)}" />
    <div class="bag-item-info">
      <p class="brand">${p.brand}</p>
      <h3>${p.name}</h3>
      <label class="variant-label">Size
        <select data-action-change="change-size" data-id="${p.id}" data-size="${item.size}"
                aria-label="Change size for ${escapeHtml(p.name)}">
          ${SIZES.map((s) => `<option ${s === item.size ? "selected" : ""}>${s}</option>`).join("")}
        </select>
      </label>
      <p class="price-row"><strong>${inr(p.price * item.qty)}</strong>
        <s>${inr(p.mrp * item.qty)}</s><span class="off-text">${off}% off</span></p>
      <div class="bag-item-actions">
        <div class="stepper" role="group" aria-label="Quantity for ${escapeHtml(p.name)}">
          <button data-action="qty" data-id="${p.id}" data-size="${item.size}" data-delta="-1"
                  ${item.qty === 1 ? "disabled" : ""} aria-label="Decrease quantity">−</button>
          <span aria-live="polite">${item.qty}</span>
          <button data-action="qty" data-id="${p.id}" data-size="${item.size}" data-delta="1"
                  ${item.qty === 10 ? "disabled" : ""} aria-label="Increase quantity">+</button>
        </div>
        <button class="link-btn" data-action="save-later" data-id="${p.id}" data-size="${item.size}">Save for later</button>
        <button class="link-btn danger" data-action="remove-item" data-id="${p.id}" data-size="${item.size}">Remove</button>
      </div>
    </div>
  </article>`;
}

/* ============================================================
   SCREEN 3 — COUPONS
   ============================================================ */
function renderCoupons(errorMessage = "") {
  const t = calculateTotals();
  const withStatus = COUPONS.map((c) => ({ coupon: c, status: couponStatus(c, t.subtotal) }));
  const available = withStatus.filter((x) => x.status.ok);
  const unavailable = withStatus.filter((x) => !x.status.ok);

  const card = ({ coupon: c, status }) => `
    <article class="coupon-card ${status.ok ? "" : "unavailable"}">
      <div class="coupon-main">
        <p class="coupon-code"><button class="copy-code" data-action="copy-code" data-code="${c.code}"
          aria-label="Copy coupon code ${c.code}">${c.code} ⧉</button></p>
        <h3>${c.title}</h3>
        <p>${c.description}</p>
        <p class="coupon-meta">Min. order ${inr(c.minOrder)} · Expires ${formatDate(c.expiry)}</p>
        ${status.ok
          ? `<p class="coupon-save">You save ${inr(couponDiscountFor(c, t.subtotal))} on this bag</p>`
          : `<p class="coupon-reason">${status.reason}</p>`}
      </div>
      <button class="btn ${state.couponCode === c.code ? "btn-ghost" : "btn-primary"}"
              data-action="apply-coupon" data-code="${c.code}" ${status.ok ? "" : "disabled"}>
        ${state.couponCode === c.code ? "Applied ✓" : "Apply"}
      </button>
    </article>`;

  app.innerHTML = `
  <section class="page narrow">
    <h1 class="page-title">Coupons</h1>
    <p class="page-sub">Bag subtotal: <strong>${inr(t.subtotal)}</strong> · One coupon per order.</p>

    <form id="couponForm" class="coupon-form">
      <label class="sr-only" for="couponInput">Enter coupon code</label>
      <input id="couponInput" type="text" placeholder="Enter coupon code (try KICKZ10)"
             autocomplete="off" autocapitalize="characters" />
      <button class="btn btn-dark" type="submit">Apply</button>
    </form>
    ${errorMessage ? `<p class="form-error" role="alert">${escapeHtml(errorMessage)}</p>` : ""}

    <h2 class="section-title">Available (${available.length})</h2>
    ${available.length ? available.map(card).join("") : `<p class="muted">No coupons unlock at this subtotal yet — the ones below tell you exactly how close you are.</p>`}
    <h2 class="section-title">Unavailable (${unavailable.length})</h2>
    ${unavailable.map(card).join("")}
    <a class="continue-link" href="#/bag">← Back to bag</a>
  </section>`;

  document.getElementById("couponForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const code = document.getElementById("couponInput").value;
    applyCoupon(code, (msg) => renderCoupons(msg));
  });
}

function applyCoupon(code, onError) {
  const t = calculateTotals();
  const coupon = couponByCode(code);
  const status = couponStatus(coupon, t.subtotal);
  if (!status.ok) return onError(status.reason);
  state.couponCode = coupon.code;      // replaces any previous coupon
  saveState();
  toast(`${coupon.code} applied — you save ${inr(couponDiscountFor(coupon, t.subtotal))}!`);
  navigate("bag");                      // brief: applying returns to bag
}

/* ============================================================
   SCREEN 4 — CHECKOUT
   ============================================================ */
const checkoutUI = { method: "upi", upiApp: "Google Pay", processing: false, slotDay: 4, slotTime: "10 AM – 1 PM" };

function renderCheckout() {
  const t = calculateTotals();
  const a = state.address;
  const codAllowed = t.payable < 5000;

  app.innerHTML = `
  <section class="page">
    <h1 class="page-title">Checkout</h1>
    <div class="two-col checkout-grid">
      <div class="checkout-main">
        <section class="panel" aria-labelledby="addrTitle">
          <div class="panel-head"><h2 id="addrTitle">📍 Delivery Address</h2>
            <button class="link-btn" data-action="edit-address">Change / Add</button></div>
          <p><strong>${escapeHtml(a.name)}</strong> · ${escapeHtml(a.phone)}</p>
          <p class="muted">${escapeHtml(a.line)}, ${escapeHtml(a.city)}, ${escapeHtml(a.state)} — ${escapeHtml(a.pincode)}</p>
          <p class="delivery-eta">🚚 Choose a delivery slot:</p>
          <div class="chips slot-row" role="group" aria-label="Delivery day">
            ${[3, 4, 5].map((d) => `<button type="button" class="chip ${checkoutUI.slotDay === d ? "active" : ""}"
              data-action="slot-day" data-value="${d}" aria-pressed="${checkoutUI.slotDay === d}">
              ${new Date(Date.now() + d * 864e5).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</button>`).join("")}
          </div>
          <div class="chips slot-row" role="group" aria-label="Delivery time">
            ${["10 AM – 1 PM", "1 – 4 PM", "4 – 8 PM"].map((slot) => `<button type="button"
              class="chip ${checkoutUI.slotTime === slot ? "active" : ""}"
              data-action="slot-time" data-value="${slot}" aria-pressed="${checkoutUI.slotTime === slot}">${slot}</button>`).join("")}
          </div>
        </section>

        <section class="panel" aria-labelledby="payTitle">
          <h2 id="payTitle">💳 Payment Method</h2>
          <p class="muted small">Demo checkout — payments are mocked. Never enter real card details.</p>

          <div class="method ${checkoutUI.method === "upi" ? "open" : ""}">
            <label class="method-head">
              <input type="radio" name="method" value="upi" ${checkoutUI.method === "upi" ? "checked" : ""} />
              <span><strong>UPI</strong><small>Google Pay, PhonePe, Paytm &amp; more</small></span>
            </label>
            <div class="method-body">
              <div class="chips" role="group" aria-label="Choose UPI app">
                ${["Google Pay", "PhonePe", "Paytm"].map((appName) =>
                  `<button type="button" class="chip ${checkoutUI.upiApp === appName ? "active" : ""}"
                     data-action="upi-app" data-value="${appName}" aria-pressed="${checkoutUI.upiApp === appName}">${appName}</button>`).join("")}
              </div>
              <label class="field">Your UPI ID
                <input id="upiId" type="text" placeholder="yourname@okhdfcbank" autocomplete="off" />
                <small class="field-error" id="upiError"></small>
              </label>
            </div>
          </div>

          <div class="method ${checkoutUI.method === "card" ? "open" : ""}">
            <label class="method-head">
              <input type="radio" name="method" value="card" ${checkoutUI.method === "card" ? "checked" : ""} />
              <span><strong>Credit / Debit Card</strong><small>Visa, Mastercard, RuPay</small></span>
              <span class="card-brand" id="cardBrand"></span>
            </label>
            <div class="method-body">
              <label class="field">Card number
                <input id="cardNumber" type="text" inputmode="numeric" placeholder="4111 1111 1111 1111" autocomplete="off" />
                <small class="field-error" id="cardNumberError"></small>
              </label>
              <div class="field-row">
                <label class="field">Expiry (MM/YY)
                  <input id="cardExpiry" type="text" inputmode="numeric" placeholder="12/28" autocomplete="off" />
                  <small class="field-error" id="cardExpiryError"></small>
                </label>
                <label class="field">CVV
                  <input id="cardCvv" type="password" inputmode="numeric" placeholder="•••" maxlength="4" autocomplete="off" />
                  <small class="field-error" id="cardCvvError"></small>
                </label>
              </div>
              <label class="field">Name on card
                <input id="cardName" type="text" placeholder="JATIN MEWADA" autocomplete="off" />
                <small class="field-error" id="cardNameError"></small>
              </label>
            </div>
          </div>

          <div class="method ${checkoutUI.method === "netbanking" ? "open" : ""}">
            <label class="method-head">
              <input type="radio" name="method" value="netbanking" ${checkoutUI.method === "netbanking" ? "checked" : ""} />
              <span><strong>Net Banking</strong><small>All major Indian banks</small></span>
            </label>
            <div class="method-body">
              <div class="chips" role="group" aria-label="Popular banks">
                ${BANKS.slice(0, 4).map((b) =>
                  `<button type="button" class="chip" data-action="bank" data-value="${b}">${b}</button>`).join("")}
              </div>
              <label class="field">Select your bank
                <select id="bankSelect">
                  <option value="">— Choose a bank —</option>
                  ${BANKS.map((b) => `<option>${b}</option>`).join("")}
                </select>
                <small class="field-error" id="bankError"></small>
              </label>
            </div>
          </div>

          <div class="method ${checkoutUI.method === "cod" ? "open" : ""} ${codAllowed ? "" : "disabled"}">
            <label class="method-head">
              <input type="radio" name="method" value="cod" ${checkoutUI.method === "cod" ? "checked" : ""} ${codAllowed ? "" : "disabled"} />
              <span><strong>Cash on Delivery</strong>
              <small>${codAllowed ? "Pay when your shoes arrive" : `Not available for orders of ₹5,000 or more (yours is ${inr(t.payable)})`}</small></span>
            </label>
          </div>
        </section>
      </div>

      <aside class="summary-card sticky" aria-label="Order summary">
        <h2>Order Summary</h2>
        <ul class="summary-items">
          ${state.bag.map((i) => { const p = productById(i.productId); return `
            <li><img src="${p.image}" alt="" />
              <span>${p.brand} ${p.name}<small>${i.size} × ${i.qty}</small></span>
              <strong>${inr(p.price * i.qty)}</strong></li>`; }).join("")}
        </ul>
        ${freeDeliveryBar(t)}
        ${priceBreakdown(t)}
        <p id="payFailure" class="pay-failure" role="alert" hidden></p>
        <button id="payButton" class="btn btn-primary btn-block btn-large" data-action="pay" disabled>
          Pay ${inr(t.payable)}
        </button>
        <p class="muted small center">🔒 Mock payment · No real money moves<br>
        Test a failure: UPI ID containing "fail", or a card ending 0002</p>
      </aside>
    </div>
  </section>`;

  wireCheckout();
}

/* --- payment validation (each returns an error string or "") --- */
const validUpi = (v) => /^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(v.trim())
  ? "" : "Enter a valid UPI ID, e.g. yourname@okhdfcbank";

function cardBrandOf(digits) {
  if (/^4/.test(digits)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(digits)) return "Mastercard";
  if (/^(60|65|81|82|508)/.test(digits)) return "RuPay";
  return "";
}
function luhnOk(digits) {
  let sum = 0, double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (double) { d *= 2; if (d > 9) d -= 9; }
    sum += d; double = !double;
  }
  return digits.length >= 13 && sum % 10 === 0;
}
const validCardNumber = (v) => {
  const d = v.replace(/\s/g, "");
  if (!/^\d{13,19}$/.test(d)) return "Enter the 16-digit card number.";
  if (!luhnOk(d)) return "That card number doesn't look right — check it and retry.";
  return "";
};
const validExpiry = (v) => {
  const m = v.match(/^(\d{2})\/(\d{2})$/);
  if (!m) return "Use MM/YY format.";
  const month = Number(m[1]), year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return "Month must be between 01 and 12.";
  const endOfMonth = new Date(year, month, 0, 23, 59, 59);
  return endOfMonth < new Date() ? "This card has expired." : "";
};
const validCvv = (v) => /^\d{3,4}$/.test(v) ? "" : "CVV is the 3-digit code on the back.";
const validName = (v) => v.trim().length >= 3 ? "" : "Enter the name printed on the card.";

function checkoutErrors() {
  const val = (id) => document.getElementById(id)?.value || "";
  if (checkoutUI.method === "upi") return { upi: validUpi(val("upiId")) };
  if (checkoutUI.method === "card") return {
    cardNumber: validCardNumber(val("cardNumber")),
    cardExpiry: validExpiry(val("cardExpiry")),
    cardCvv: validCvv(val("cardCvv")),
    cardName: validName(val("cardName")),
  };
  if (checkoutUI.method === "netbanking")
    return { bank: val("bankSelect") ? "" : "Select your bank to continue." };
  return {}; // COD needs nothing
}

function refreshPayButton(showErrors = false) {
  const errors = checkoutErrors();
  const valid = Object.values(errors).every((e) => e === "");
  const btn = document.getElementById("payButton");
  if (btn && !checkoutUI.processing) btn.disabled = !valid;
  if (showErrors) {
    for (const [key, msg] of Object.entries(errors)) {
      const el = document.getElementById(key + "Error");
      if (el) el.textContent = msg;
    }
  }
  return valid;
}

function wireCheckout() {
  document.querySelectorAll('input[name="method"]').forEach((radio) =>
    radio.addEventListener("change", () => { checkoutUI.method = radio.value; renderCheckout(); }));

  const onInput = (id, format) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("input", () => {
      if (format) el.value = format(el.value);
      const err = document.getElementById(id + "Error");
      if (err) err.textContent = "";
      refreshPayButton();
    });
    el.addEventListener("blur", () => refreshPayButton(true));
  };

  onInput("upiId");
  onInput("cardNumber", (v) => {           // group in 4s + detect brand live
    const digits = v.replace(/\D/g, "").slice(0, 19);
    document.getElementById("cardBrand").textContent = cardBrandOf(digits);
    return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
  });
  onInput("cardExpiry", (v) => {
    const d = v.replace(/\D/g, "").slice(0, 4);
    return d.length > 2 ? d.slice(0, 2) + "/" + d.slice(2) : d;
  });
  onInput("cardCvv", (v) => v.replace(/\D/g, "").slice(0, 4));
  onInput("cardName");
  document.getElementById("bankSelect")?.addEventListener("change", () => refreshPayButton(true));
  refreshPayButton();
}

function paymentMethodLabel() {
  if (checkoutUI.method === "upi")
    return `UPI (${checkoutUI.upiApp}) · ${document.getElementById("upiId").value.trim()}`;
  if (checkoutUI.method === "card") {
    const digits = document.getElementById("cardNumber").value.replace(/\s/g, "");
    return `${cardBrandOf(digits) || "Card"} ending ${digits.slice(-4)}`;
  }
  if (checkoutUI.method === "netbanking")
    return `Net Banking · ${document.getElementById("bankSelect").value}`;
  return "Cash on Delivery";
}

function placeOrder() {
  if (checkoutUI.processing) return;               // double-tap guard
  if (!refreshPayButton(true)) return;
  checkoutUI.processing = true;
  const btn = document.getElementById("payButton");
  const t = calculateTotals();
  btn.disabled = true;
  btn.innerHTML = `<span class="spinner" aria-hidden="true"></span> Processing payment…`;

  const willFail =
    (checkoutUI.method === "upi" && document.getElementById("upiId").value.toLowerCase().includes("fail")) ||
    (checkoutUI.method === "card" && document.getElementById("cardNumber").value.replace(/\s/g, "").endsWith("0002"));

  setTimeout(() => {                                // mocked payment gateway
    if (willFail) {                                 // failure path: bag stays intact
      checkoutUI.processing = false;
      btn.disabled = false;
      btn.textContent = `Retry Payment · ${inr(t.payable)}`;
      const banner = document.getElementById("payFailure");
      banner.hidden = false;
      banner.textContent = "❌ Payment failed — your bank declined it. No money was deducted. Check your details and retry.";
      return;
    }
    const now = new Date();
    state.lastOrder = {
      id: "QK" + now.getTime().toString().slice(-8),
      amount: t.payable,
      method: paymentMethodLabel(),
      placedAt: now.toISOString(),
      deliveryBy: new Date(now.getTime() + checkoutUI.slotDay * 864e5).toISOString(),
      slotTime: checkoutUI.slotTime,
      items: state.bag.map((i) => {
        const p = productById(i.productId);
        return { name: `${p.brand} ${p.name}`, size: i.size, qty: i.qty, price: p.price, image: p.image };
      }),
      address: { ...state.address },
    };
    saveState();
    checkoutUI.processing = false;
    navigate("success");
  }, 1800);
}

/* ============================================================
   SCREEN 5 — SUCCESS
   ============================================================ */
function renderSuccess() {
  const o = state.lastOrder;
  const placed = new Date(o.placedAt);
  app.innerHTML = `
  <section class="page narrow center-page">
    <div class="success-hero">
      <div class="confetti" aria-hidden="true">${Array.from({ length: 24 }, (_, i) =>
        `<span style="left:${(i * 41) % 100}%;animation-delay:${(i % 8) * 0.12}s"></span>`).join("")}</div>
      <svg class="check-svg" viewBox="0 0 52 52" aria-hidden="true">
        <circle cx="26" cy="26" r="24" fill="none"/>
        <path fill="none" d="M14 27l8 8 16-17"/>
      </svg>
      <h1>Order placed!</h1>
      <p class="muted">Thanks, ${escapeHtml(o.address.name.split(" ")[0])} — your kicks are being packed.</p>
    </div>

    <div class="panel order-card">
      <dl class="breakdown">
        <div><dt>Order ID</dt><dd><strong>${o.id}</strong></dd></div>
        <div><dt>Amount ${o.method.startsWith("Cash") ? "to pay on delivery" : "paid"}</dt><dd><strong>${inr(o.amount)}</strong></dd></div>
        <div><dt>Payment method</dt><dd>${escapeHtml(o.method)}</dd></div>
        <div><dt>Placed on</dt><dd>${placed.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })},
          ${placed.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}</dd></div>
        <div><dt>Estimated delivery</dt><dd><strong>${new Date(o.deliveryBy).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}${o.slotTime ? ", " + escapeHtml(o.slotTime) : ""}</strong></dd></div>
        <div><dt>Deliver to</dt><dd>${escapeHtml(o.address.line)}, ${escapeHtml(o.address.city)} — ${escapeHtml(o.address.pincode)}</dd></div>
      </dl>
      <ol class="order-timeline" aria-label="Order progress">
        <li class="done"><span>✓</span>Placed</li>
        <li class="done"><span>✓</span>Packed</li>
        <li><span>3</span>Shipped</li>
        <li><span>4</span>Delivered</li>
      </ol>
      <h2 class="section-title">Your items</h2>
      <ul class="summary-items">
        ${o.items.map((i) => `<li><img src="${i.image}" alt="" />
          <span>${escapeHtml(i.name)}<small>${i.size} × ${i.qty}</small></span>
          <strong>${inr(i.price * i.qty)}</strong></li>`).join("")}
      </ul>
    </div>

    <button class="btn btn-primary btn-large" data-action="continue-shopping">Continue Shopping</button>
  </section>`;
}

/* ============================================================
   QUICK VIEW MODAL
   ============================================================ */
let quickViewSize = "UK 9";
function openQuickView(id) {
  const p = productById(id);
  markViewed(id);
  quickViewSize = listingUI.sizes[id] || "UK 9";
  const off = Math.round(((p.mrp - p.price) / p.mrp) * 100);
  const deliveryBy = new Date(Date.now() + 4 * 864e5)
    .toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
  document.getElementById("modalRoot").innerHTML = `
  <div class="modal-backdrop" data-action="close-modal">
    <div class="modal quick-view" role="dialog" aria-modal="true" aria-label="${escapeHtml(p.brand + " " + p.name)}"
         onclick="event.stopPropagation()">
      <button class="link-btn modal-close" data-action="close-modal" aria-label="Close">✕</button>
      <img src="${p.image}" alt="${escapeHtml(p.brand + " " + p.name)}" />
      <div class="quick-view-body">
        <p class="brand">${p.brand} · ${p.category}</p>
        <h2>${p.name}</h2>
        <p class="rating">★ ${p.rating} <span class="muted">· 7-day easy returns</span></p>
        <p class="price-row"><strong>${inr(p.price)}</strong><s>${inr(p.mrp)}</s>
          <span class="off-text">${off}% off</span></p>
        <p class="muted small">🚚 Free delivery over ₹999 · Get it by <strong>${deliveryBy}</strong></p>
        <div class="size-row" role="group" aria-label="Choose size">
          ${SIZES.map((s) => `<button class="size-pill ${quickViewSize === s ? "active" : ""}"
            data-action="qv-size" data-id="${p.id}" data-value="${s}"
            aria-pressed="${quickViewSize === s}">${s.replace("UK ", "")}</button>`).join("")}
        </div>
        <button class="btn btn-primary btn-block" data-action="qv-add" data-id="${p.id}">
          Add to Bag · ${quickViewSize}
        </button>
        <button class="btn btn-block" data-action="share-product" data-id="${p.id}">🔗 Copy product link</button>
      </div>
    </div>
  </div>`;
}

/* ============================================================
   ADDRESS MODAL (mocked change / add)
   ============================================================ */
function openAddressModal() {
  const a = state.address;
  const field = (id, label, value, attrs = "") => `
    <label class="field">${label}
      <input id="addr-${id}" value="${escapeHtml(value)}" ${attrs} />
      <small class="field-error" id="addr-${id}-error"></small>
    </label>`;
  document.getElementById("modalRoot").innerHTML = `
  <div class="modal-backdrop" data-action="close-modal">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="addrModalTitle"
         onclick="event.stopPropagation()">
      <div class="panel-head"><h2 id="addrModalTitle">Delivery Address</h2>
        <button class="link-btn" data-action="close-modal" aria-label="Close">✕</button></div>
      <form id="addressForm">
        ${field("name", "Full name", a.name)}
        ${field("line", "Address line", a.line)}
        <div class="field-row">
          ${field("city", "City", a.city)}
          ${field("state", "State", a.state)}
        </div>
        <div class="field-row">
          ${field("pincode", "Pincode", a.pincode, 'inputmode="numeric" maxlength="6"')}
          ${field("phone", "Phone", a.phone, 'inputmode="tel" maxlength="13"')}
        </div>
        <button class="btn btn-primary btn-block" type="submit">Save address</button>
      </form>
    </div>
  </div>`;

  document.getElementById("addressForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const get = (id) => document.getElementById("addr-" + id).value.trim();
    const next = { name: get("name"), line: get("line"), city: get("city"),
                   state: get("state"), pincode: get("pincode"), phone: get("phone") };
    const errors = {
      name: next.name.length >= 3 ? "" : "Enter your full name.",
      line: next.line.length >= 8 ? "" : "Enter a complete address line.",
      city: next.city ? "" : "Enter your city.",
      state: next.state ? "" : "Enter your state.",
      pincode: /^\d{6}$/.test(next.pincode) ? "" : "Pincode must be 6 digits.",
      phone: next.phone.replace(/\D/g, "").length >= 10 ? "" : "Enter a 10-digit phone number.",
    };
    let ok = true;
    for (const [k, msg] of Object.entries(errors)) {
      document.getElementById(`addr-${k}-error`).textContent = msg;
      if (msg) ok = false;
    }
    if (!ok) return;
    state.address = next;
    saveState();
    closeModal();
    toast("Address saved.");
    renderCheckout();
  });
}
const closeModal = () => { document.getElementById("modalRoot").innerHTML = ""; };

/* ============================================================
   GLOBAL CLICK / CHANGE DELEGATION
   ============================================================ */
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const { action, id, size, value, code, delta } = el.dataset;

  if (action === "category") { listingUI.category = value; refreshListingWithSkeleton(); }
  if (action === "clear-filters") { listingUI.category = "All"; listingUI.search = ""; listingUI.wishlistOnly = false; listingUI.maxPrice = 17000; renderListing(); }
  if (action === "size") { listingUI.sizes[id] = value; renderListing(); }
  if (action === "add") {
    const chosen = listingUI.sizes[id] || "UK 9";
    addToBag(id, chosen);
    updateHeader();
    const badge = document.getElementById("bagCount");
    badge.classList.remove("pop"); void badge.offsetWidth; badge.classList.add("pop");
    toast(`${productById(id).brand} ${productById(id).name} (${chosen}) added to bag.`,
      "View Bag", () => navigate("bag"));
  }
  if (action === "qty") {
    const item = state.bag.find((i) => i.productId === id && i.size === size);
    setQty(id, size, item.qty + Number(delta));
    renderBag(); updateHeader();
  }
  if (action === "wishlist") {
    const nowOn = toggleWishlist(id);
    el.classList.toggle("active", nowOn);
    el.textContent = nowOn ? "♥" : "♡";
    el.setAttribute("aria-pressed", nowOn);
    toast(nowOn ? "Saved to wishlist." : "Removed from wishlist.");
    if (listingUI.wishlistOnly) renderListing();
  }
  if (action === "wishlist-filter") { listingUI.wishlistOnly = !listingUI.wishlistOnly; refreshListingWithSkeleton(); }
  if (action === "remove-item") {
    const index = state.bag.findIndex((i) => i.productId === id && i.size === size);
    const removed = state.bag[index];
    removeFromBag(id, size); renderBag(); updateHeader();
    toast("Removed from bag.", "Undo", () => {
      state.bag.splice(Math.min(index, state.bag.length), 0, removed);
      saveState(); renderBag(); updateHeader();
    });
  }
  if (action === "remove-coupon") { state.couponCode = null; saveState(); renderBag(); toast("Coupon removed."); }
  if (action === "apply-coupon") applyCoupon(code, (msg) => toast(msg));
  if (action === "go-checkout") navigate("checkout");
  if (action === "upi-app") { checkoutUI.upiApp = value; renderCheckout(); }
  if (action === "bank") {
    document.getElementById("bankSelect").value = value;
    document.querySelectorAll("[data-action='bank']").forEach((b) =>
      b.classList.toggle("active", b.dataset.value === value));
    refreshPayButton(true);
  }
  if (action === "quick-view") openQuickView(id);
  if (action === "qv-size") { quickViewSize = value; openQuickView(id); }
  if (action === "qv-add") {
    addToBag(id, quickViewSize); closeModal(); updateHeader();
    toast(`${productById(id).brand} ${productById(id).name} (${quickViewSize}) added to bag.`,
      "View Bag", () => navigate("bag"));
  }
  if (action === "save-later") {
    if (!isWishlisted(id)) toggleWishlist(id);
    removeFromBag(id, size); renderBag(); updateHeader();
    toast("Saved to your wishlist for later.");
  }
  if (action === "copy-code") {
    if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
    toast(`Code ${code} copied.`);
  }
  if (action === "slot-day" || action === "slot-time") {
    if (action === "slot-day") checkoutUI.slotDay = Number(value);
    else checkoutUI.slotTime = value;
    document.querySelectorAll(`[data-action="${action}"]`).forEach((b) => {
      const on = b.dataset.value === value;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on);
    });
  }
  if (action === "share-product") {
    const url = location.origin + location.pathname + "#/listing?product=" + id;
    if (navigator.clipboard) navigator.clipboard.writeText(url).catch(() => {});
    toast("Product link copied — it opens this shoe directly.");
  }
  if (action === "pay") placeOrder();
  if (action === "edit-address") openAddressModal();
  if (action === "close-modal") closeModal();
  if (action === "continue-shopping") {
    state.bag = [];               // brief: Continue Shopping clears the bag
    state.couponCode = null;
    saveState();
    navigate("listing");
  }
});

document.addEventListener("change", (e) => {
  const el = e.target.closest("[data-action-change]");
  if (!el) return;
  if (el.dataset.actionChange === "change-size") {
    changeSize(el.dataset.id, el.dataset.size, el.value);
    renderBag(); updateHeader();
    toast(`Size changed to ${el.value}.`);
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
  if (e.key === "/" && currentRoute() === "listing" &&
      !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
    e.preventDefault();
    document.getElementById("searchInput")?.focus();
  }
});

/* ---------- dark mode (persisted, respects OS preference first time) ---------- */
const THEME_KEY = "quickeee-kicks-theme";
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.getElementById("themeToggle").textContent = theme === "dark" ? "☀️" : "🌙";
  localStorage.setItem(THEME_KEY, theme);
}
applyTheme(localStorage.getItem(THEME_KEY) ||
  (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
document.getElementById("themeToggle").addEventListener("click", () =>
  applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));

/* First paint. If the app is opened without a hash, land on listing. */
if (!location.hash) history.replaceState(null, "", "#/listing");
render();
/* Deep link: #/listing?product=p3 opens that shoe's quick view. */
const deepLink = location.hash.match(/product=(\w+)/);
if (deepLink && productById(deepLink[1])) openQuickView(deepLink[1]);
