/* ============================================================
   state.js — single source of truth for the bag.
   Every screen reads totals from calculateTotals() and only
   from there, so the bag, coupons and checkout can never
   disagree. State persists in localStorage, so a refresh
   keeps your bag.
   ============================================================ */

const STORAGE_KEY = "quickeee-kicks-v1";
const FREE_DELIVERY_ABOVE = 999;
const DELIVERY_FEE = 49;

const defaultState = () => ({
  bag: [],            // [{ productId, size, qty }]
  couponCode: null,   // one coupon at a time, by design
  wishlist: [],       // product ids the user hearted
  recentlyViewed: [], // product ids, most recent first (max 6)
  address: {
    name: "Jatin Mewada",
    line: "Flat 402, Shree Heights, MG Road",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "401209",
    phone: "98765 43210",
  },
  lastOrder: null,    // snapshot shown on the success screen
});

let state = loadState();

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.bag)) return { ...defaultState(), ...saved };
  } catch (e) { /* corrupted storage -> start fresh */ }
  return defaultState();
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/* ---------- money formatting: ₹1,299 (Indian grouping) ---------- */
const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN");

const productById = (id) => PRODUCTS.find((p) => p.id === id);
const couponByCode = (code) =>
  COUPONS.find((c) => c.code === String(code || "").trim().toUpperCase());

/* ---------- bag operations ---------- */
function addToBag(productId, size) {
  const existing = state.bag.find((i) => i.productId === productId && i.size === size);
  if (existing) existing.qty = Math.min(existing.qty + 1, 10);
  else state.bag.push({ productId, size, qty: 1 });
  saveState();
}

function setQty(productId, size, qty) {
  const item = state.bag.find((i) => i.productId === productId && i.size === size);
  if (!item) return;
  item.qty = Math.max(1, Math.min(qty, 10));
  saveState();
}

function changeSize(productId, oldSize, newSize) {
  const item = state.bag.find((i) => i.productId === productId && i.size === oldSize);
  if (!item || oldSize === newSize) return;
  const clash = state.bag.find((i) => i.productId === productId && i.size === newSize);
  if (clash) {           // same shoe+size already in bag -> merge quantities
    clash.qty = Math.min(clash.qty + item.qty, 10);
    state.bag = state.bag.filter((i) => i !== item);
  } else {
    item.size = newSize;
  }
  saveState();
}

function removeFromBag(productId, size) {
  state.bag = state.bag.filter((i) => !(i.productId === productId && i.size === size));
  saveState();
}

const bagCount = () => state.bag.reduce((sum, i) => sum + i.qty, 0);

/* ---------- wishlist ---------- */
const isWishlisted = (id) => state.wishlist.includes(id);
function toggleWishlist(id) {
  state.wishlist = isWishlisted(id)
    ? state.wishlist.filter((x) => x !== id)
    : [...state.wishlist, id];
  saveState();
  return isWishlisted(id);
}

/* ---------- coupon rules ---------- */
/* Returns { ok, reason } — the reason is shown to the user
   verbatim, e.g. "Add ₹240 more to use this coupon". */
function couponStatus(coupon, subtotal) {
  if (!coupon) return { ok: false, reason: "That code doesn't exist. Check the spelling and try again." };
  if (new Date(coupon.expiry + "T23:59:59") < new Date())
    return { ok: false, reason: `This coupon expired on ${formatDate(coupon.expiry)}.` };
  if (subtotal < coupon.minOrder)
    return { ok: false, reason: `Add ${inr(coupon.minOrder - subtotal)} more to use this coupon.` };
  return { ok: true, reason: "" };
}

function couponDiscountFor(coupon, subtotal) {
  if (!coupon) return 0;
  const raw = coupon.type === "flat" ? coupon.value : (subtotal * coupon.value) / 100;
  const capped = coupon.cap ? Math.min(raw, coupon.cap) : raw;
  return Math.min(Math.floor(capped), subtotal); // never discount below ₹0
}

/* ---------- THE totals function ----------
   payable = Σ(price × qty) − couponDiscount + delivery
   delivery = ₹0 when (subtotal − couponDiscount) ≥ ₹999, else ₹49.
   Every screen uses this. Nowhere else computes money. */
function calculateTotals() {
  let mrpTotal = 0, subtotal = 0;
  for (const item of state.bag) {
    const p = productById(item.productId);
    if (!p) continue;
    mrpTotal += p.mrp * item.qty;
    subtotal += p.price * item.qty;
  }

  // If the bag shrank below the applied coupon's minimum, the
  // coupon drops off automatically instead of silently lying.
  let coupon = couponByCode(state.couponCode);
  let couponRemoved = false;
  if (coupon && !couponStatus(coupon, subtotal).ok) {
    state.couponCode = null;
    coupon = null;
    couponRemoved = true;
    saveState();
  }

  const couponDiscount = couponDiscountFor(coupon, subtotal);
  const afterCoupon = subtotal - couponDiscount;
  const delivery = state.bag.length === 0 || afterCoupon >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;

  return {
    mrpTotal,
    subtotal,
    productDiscount: mrpTotal - subtotal,
    coupon,
    couponDiscount,
    couponRemoved,
    delivery,
    payable: afterCoupon + delivery,
    awayFromFreeDelivery: Math.max(0, FREE_DELIVERY_ABOVE - afterCoupon),
  };
}

function formatDate(iso) {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
  });
}

/* ---------- recently viewed ---------- */
function markViewed(id) {
  state.recentlyViewed = [id, ...state.recentlyViewed.filter((x) => x !== id)].slice(0, 6);
  saveState();
}
