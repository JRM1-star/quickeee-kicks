/* ============================================================
   data.js — the catalogue. Pure data, no logic.
   In a real store this would come from an API; here it is a
   local array so the whole flow works with no backend.
   Prices are in rupees. `mrp` is the struck-through price.
   ============================================================ */

const SIZES = ["UK 7", "UK 8", "UK 9", "UK 10", "UK 11"];

const PRODUCTS = [
  { id: "p1",  brand: "Nike",        name: "Air Zoom Velocity Red",     category: "Running",    price: 8995,  mrp: 12995, rating: 4.6, tag: "Bestseller", image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80&auto=format&fit=crop" },
  { id: "p2",  brand: "Adidas",      name: "Ultraboost Light Runner",   category: "Running",    price: 11999, mrp: 17999, rating: 4.8, tag: "New",        image: "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800&q=80&auto=format&fit=crop" },
  { id: "p3",  brand: "Puma",        name: "RS-X Reinvention",          category: "Lifestyle",  price: 6499,  mrp: 10999, rating: 4.4, tag: "",           image: "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=800&q=80&auto=format&fit=crop" },
  { id: "p4",  brand: "Nike",        name: "Court Vision Low Yellow",   category: "Lifestyle",  price: 4995,  mrp: 7995,  rating: 4.3, tag: "Trending",   image: "https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=800&q=80&auto=format&fit=crop" },
  { id: "p5",  brand: "New Balance", name: "327 Casual Classic",        category: "Lifestyle",  price: 7499,  mrp: 9999,  rating: 4.5, tag: "",           image: "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=800&q=80&auto=format&fit=crop" },
  { id: "p6",  brand: "Asics",       name: "Gel-Kayano Stability",      category: "Running",    price: 10499, mrp: 14999, rating: 4.7, tag: "",           image: "https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=800&q=80&auto=format&fit=crop" },
  { id: "p7",  brand: "Nike",        name: "Air Force 1 '07 Blue",      category: "Lifestyle",  price: 8295,  mrp: 9695,  rating: 4.6, tag: "Icon",       image: "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=800&q=80&auto=format&fit=crop" },
  { id: "p8",  brand: "Reebok",      name: "Classic Leather Legacy",    category: "Lifestyle",  price: 3999,  mrp: 6999,  rating: 4.2, tag: "",           image: "https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=800&q=80&auto=format&fit=crop" },
  { id: "p9",  brand: "Jordan",      name: "Retro High OG Black",       category: "Basketball", price: 16995, mrp: 18995, rating: 4.9, tag: "Limited",    image: "https://images.unsplash.com/photo-1512374382149-233c42b6a83b?w=800&q=80&auto=format&fit=crop" },
  { id: "p10", brand: "Adidas",      name: "Grand Court White",         category: "Lifestyle",  price: 4599,  mrp: 6599,  rating: 4.4, tag: "",           image: "https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800&q=80&auto=format&fit=crop" },
  { id: "p11", brand: "Puma",        name: "Velocity Nitro Trainer",    category: "Training",   price: 8999,  mrp: 12999, rating: 4.5, tag: "",           image: "https://images.unsplash.com/photo-1605348532760-6753d2c43329?w=800&q=80&auto=format&fit=crop" },
  { id: "p12", brand: "Nike",        name: "Pegasus Trail Runner",      category: "Running",    price: 9995,  mrp: 13995, rating: 4.6, tag: "New",        image: "https://images.unsplash.com/photo-1584735175315-9d5df23860e6?w=800&q=80&auto=format&fit=crop" },
  { id: "p13", brand: "Skechers",    name: "Go Run Consistent",         category: "Training",   price: 3499,  mrp: 5499,  rating: 4.1, tag: "Value pick", image: "https://images.unsplash.com/photo-1597045566677-8cf032ed6634?w=800&q=80&auto=format&fit=crop" },
  { id: "p14", brand: "Vans",        name: "Old Skool Street",          category: "Lifestyle",  price: 5499,  mrp: 7499,  rating: 4.5, tag: "",           image: "https://images.unsplash.com/photo-1539185441755-769473a23570?w=800&q=80&auto=format&fit=crop" },
];

/* Coupons: two kinds — "flat" (fixed ₹ off) and "percent"
   (% off, capped at `cap`). `minOrder` is checked against the
   bag subtotal (after product discounts, before coupon).
   One coupon (FESTIVE20) is deliberately expired so the
   "unavailable with a reason" state is always demonstrable. */
const COUPONS = [
  { code: "FIRST200",  title: "₹200 off your first order",      description: "Flat ₹200 off on orders above ₹1,499.",            type: "flat",    value: 200, cap: null, minOrder: 1499, expiry: "2027-01-31" },
  { code: "KICKZ10",   title: "10% off, up to ₹500",            description: "10% off on orders above ₹999. Maximum discount ₹500.", type: "percent", value: 10,  cap: 500,  minOrder: 999,  expiry: "2027-02-15" },
  { code: "BIGSAVE15", title: "15% off, up to ₹1,200",          description: "15% off on orders above ₹4,999. Maximum discount ₹1,200.", type: "percent", value: 15, cap: 1200, minOrder: 4999, expiry: "2027-01-20" },
  { code: "FLAT750",   title: "₹750 off big hauls",             description: "Flat ₹750 off on orders above ₹7,999.",            type: "flat",    value: 750, cap: null, minOrder: 7999, expiry: "2027-03-01" },
  { code: "STUDENT5",  title: "5% student discount",            description: "5% off on orders above ₹499. Maximum discount ₹300.", type: "percent", value: 5,   cap: 300,  minOrder: 499,  expiry: "2027-06-30" },
  { code: "FESTIVE20", title: "20% festive offer",              description: "20% off on orders above ₹2,999. Maximum discount ₹1,000.", type: "percent", value: 20, cap: 1000, minOrder: 2999, expiry: "2026-11-30" },
];

const BANKS = [
  "HDFC Bank", "ICICI Bank", "State Bank of India", "Axis Bank",
  "Kotak Mahindra Bank", "Punjab National Bank", "Bank of Baroda",
  "Canara Bank", "IDFC First Bank", "Yes Bank", "Union Bank of India",
  "IndusInd Bank",
];
