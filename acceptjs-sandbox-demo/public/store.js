const CART_KEY = "harbor-cart";
const RECEIPT_KEY = "harbor-receipt";

function money(cents) {
  return (cents / 100).toFixed(2);
}

function readCart() {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(CART_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCart(items) {
  sessionStorage.setItem(CART_KEY, JSON.stringify(items));
  updateCartCount();
}

function cartCount() {
  return readCart().reduce((sum, item) => sum + Number(item.quantity || 0), 0);
}

function updateCartCount() {
  document.querySelectorAll("[data-cart-count]").forEach((node) => {
    node.textContent = String(cartCount());
  });
}

function addToCart(id, quantity) {
  const qty = Math.max(1, Math.min(99, Number(quantity) || 1));
  const items = readCart();
  const existing = items.find((item) => item.id === id);
  if (existing) existing.quantity = Math.min(99, existing.quantity + qty);
  else items.push({ id, quantity: qty });
  writeCart(items);
}

function setQuantity(id, quantity) {
  const qty = Number(quantity);
  const items = [];
  let found = false;
  for (const item of readCart()) {
    if (item.id === id) {
      found = true;
      if (qty > 0) items.push({ id, quantity: Math.min(99, qty) });
    } else {
      items.push(item);
    }
  }
  if (!found && qty > 0) items.push({ id, quantity: Math.min(99, qty) });
  writeCart(items);
}

function saveReceipt(receipt) {
  sessionStorage.setItem(RECEIPT_KEY, JSON.stringify(receipt));
}

function readReceipt() {
  try {
    return JSON.parse(sessionStorage.getItem(RECEIPT_KEY) || "null");
  } catch {
    return null;
  }
}

async function loadCatalog() {
  const response = await fetch("/api/catalog");
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "The catalog could not be loaded.");
  return body;
}

async function quoteCart() {
  const items = readCart();
  if (!items.length) return { empty: true, items: [], amount: "0.00" };
  const response = await fetch("/api/quote", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ items }),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "The cart could not be priced.");
  return body;
}

function productById(catalog, id) {
  return (catalog.products || []).find((product) => product.id === id);
}

function header(active) {
  return `<header class="site-header"><div class="wrap">
    <a class="brand" href="/">Harbor and Co.</a>
    <nav class="nav">
      <a href="/" ${active === "shop" ? 'aria-current="page"' : ""}>Shop</a>
      <a href="/cart" ${active === "cart" ? 'aria-current="page"' : ""}>Cart (<span data-cart-count>0</span>)</a>
      <a href="/checkout" ${active === "checkout" ? 'aria-current="page"' : ""}>Checkout</a>
    </nav>
  </div></header>`;
}

function footer() {
  return `<footer class="site-footer"><div class="wrap">
    <p>Harbor and Co. · 18 Pier Street, Seattle WA 98101 · Wholesale paper goods</p>
    <p class="sandbox">Sandbox checkout. Use an Authorize.Net test card. This store does not keep card numbers after payment.</p>
  </div></footer>`;
}

function mountChrome(active) {
  const headerHost = document.getElementById("site-header");
  const footerHost = document.getElementById("site-footer");
  if (headerHost) headerHost.outerHTML = header(active);
  if (footerHost) footerHost.outerHTML = footer();
  updateCartCount();
}

window.HarborStore = {
  money,
  readCart,
  writeCart,
  addToCart,
  setQuantity,
  saveReceipt,
  readReceipt,
  loadCatalog,
  quoteCart,
  productById,
  mountChrome,
};
