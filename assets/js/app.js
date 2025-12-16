// ====== SETTINGS (EDIT THESE) ======
const STORE = {
  name: "Aurum Gold Traders",
  phoneWhatsApp: "256700000000", // <- change to your WhatsApp number (no +)
  email: "sales@yourdomain.com",  // <- change
  currency: "USD",                // e.g. USD, UGX
};

// ====== DEMO PRODUCTS (EDIT THESE) ======
const PRODUCTS = [
  {
    id: "bar-50g",
    name: "Gold Bar 50g",
    purity: "999.9 (24K)",
    origin: "Uganda",
    price: 0, // Use 0 if you prefer “Price on request”
    image: "assets/img/gold-1.jpg",
    description: "Investment-grade gold bar. COA available on request. Secure delivery and verification supported."
  },
  {
    id: "bar-100g",
    name: "Gold Bar 100g",
    purity: "999.9 (24K)",
    origin: "Uganda",
    price: 0,
    image: "assets/img/gold-2.jpg",
    description: "High purity gold bar for serious buyers. Documentation available depending on destination requirements."
  },
  {
    id: "nuggets-1kg",
    name: "Gold Nuggets 1kg Lot",
    purity: "95%+ (assay required)",
    origin: "East Africa",
    price: 0,
    image: "assets/img/gold-3.jpg",
    description: "Natural gold nuggets. Assay and inspection supported for qualified buyers."
  },
  {
    id: "dust-500g",
    name: "Gold Dust 500g",
    purity: "Assay required",
    origin: "East Africa",
    price: 0,
    image: "assets/img/gold-4.jpg",
    description: "Gold dust supply. Compliance and verification supported. Serious inquiries only."
  }
];

// ====== CART STORAGE ======
const CART_KEY = "gold_site_cart_v1";

function loadCart(){
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; }
  catch { return []; }
}
function saveCart(cart){
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartCount();
}
function updateCartCount(){
  const cart = loadCart();
  const count = cart.reduce((a,i)=>a+(i.qty||0),0);
  document.querySelectorAll("[data-cart-count]").forEach(el => el.textContent = String(count));
}

function money(value){
  if (!value || value === 0) return "Price on request";
  return `${STORE.currency} ${Number(value).toLocaleString()}`;
}

function getProduct(id){
  return PRODUCTS.find(p => p.id === id);
}

function addToCart(id){
  const p = getProduct(id);
  if (!p) return;
  const cart = loadCart();
  const idx = cart.findIndex(i => i.id === id);
  if (idx >= 0) cart[idx].qty += 1;
  else cart.push({ id, qty: 1 });
  saveCart(cart);
  toast(`Added: ${p.name}`);
}

function removeFromCart(id){
  const cart = loadCart().filter(i => i.id !== id);
  saveCart(cart);
  renderCart();
}

function setQty(id, qty){
  qty = Math.max(1, Math.min(999, Number(qty || 1)));
  const cart = loadCart();
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.qty = qty;
  saveCart(cart);
  renderCart();
}

function cartTotals(){
  const cart = loadCart();
  let subtotal = 0;
  let hasPOR = false;

  for (const item of cart){
    const p = getProduct(item.id);
    if (!p) continue;
    if (!p.price || p.price === 0) hasPOR = true;
    else subtotal += (p.price * item.qty);
  }

  return { subtotal, hasPOR };
}

function buildInquiryText(extraMessage=""){
  const cart = loadCart();
  const lines = [];
  lines.push(`Hello ${STORE.name},`);
  lines.push(`I would like to inquire / place an order for the following items:`);

  for (const item of cart){
    const p = getProduct(item.id);
    if (!p) continue;
    lines.push(`- ${p.name} | Qty: ${item.qty} | Purity: ${p.purity}`);
  }

  if (extraMessage && extraMessage.trim()){
    lines.push("");
    lines.push("Message:");
    lines.push(extraMessage.trim());
  }

  lines.push("");
  lines.push("Please share availability, price, documentation options, and delivery terms.");
  return lines.join("\n");
}

function whatsappCheckout(extraMessage=""){
  const txt = encodeURIComponent(buildInquiryText(extraMessage));
  const url = `https://wa.me/${STORE.phoneWhatsApp}?text=${txt}`;
  window.open(url, "_blank", "noopener");
}

function emailCheckout(extraMessage=""){
  const subject = encodeURIComponent(`Gold Inquiry / Order - ${STORE.name}`);
  const body = encodeURIComponent(buildInquiryText(extraMessage));
  const url = `mailto:${STORE.email}?subject=${subject}&body=${body}`;
  window.location.href = url;
}

// ====== RENDER PRODUCTS ======
function renderProducts(){
  const grid = document.querySelector("[data-products-grid]");
  if (!grid) return;

  grid.innerHTML = PRODUCTS.map(p => `
    <article class="product">
      <div class="thumb"><img src="${p.image}" alt="${escapeHtml(p.name)}"></div>
      <div class="body">
        <p class="name">${escapeHtml(p.name)}</p>
        <p class="meta">Purity: ${escapeHtml(p.purity)} • Origin: ${escapeHtml(p.origin)}</p>
        <div class="row">
          <span class="price">${money(p.price)}</span>
          <button class="btn btnSmall btnGold" data-add="${p.id}">Add to Cart</button>
        </div>
      </div>
    </article>
  `).join("");

  grid.querySelectorAll("[data-add]").forEach(btn=>{
    btn.addEventListener("click", ()=> addToCart(btn.getAttribute("data-add")));
  });
}

// ====== RENDER CART ======
function renderCart(){
  const tableBody = document.querySelector("[data-cart-body]");
  const empty = document.querySelector("[data-cart-empty]");
  const summarySubtotal = document.querySelector("[data-subtotal]");
  const summaryTotal = document.querySelector("[data-total]");
  const porNote = document.querySelector("[data-por-note]");

  if (!tableBody || !summarySubtotal || !summaryTotal) return;

  const cart = loadCart();
  if (cart.length === 0){
    tableBody.innerHTML = "";
    if (empty) empty.style.display = "block";
    summarySubtotal.textContent = `${STORE.currency} 0`;
    summaryTotal.textContent = `${STORE.currency} 0`;
    if (porNote) porNote.style.display = "none";
    updateCartCount();
    return;
  }

  if (empty) empty.style.display = "none";

  tableBody.innerHTML = cart.map(item => {
    const p = getProduct(item.id);
    if (!p) return "";
    const linePrice = (!p.price || p.price === 0) ? "Price on request" : money(p.price * item.qty);

    return `
      <tr>
        <td>${escapeHtml(p.name)}<div class="smallPrint">Purity: ${escapeHtml(p.purity)}</div></td>
        <td>${money(p.price)}</td>
        <td>
          <input class="qty" type="number" min="1" max="999" value="${item.qty}" data-qty="${p.id}">
        </td>
        <td>${linePrice}</td>
        <td><button class="btn btnSmall" data-remove="${p.id}">Remove</button></td>
      </tr>
    `;
  }).join("");

  tableBody.querySelectorAll("[data-remove]").forEach(btn=>{
    btn.addEventListener("click", ()=> removeFromCart(btn.getAttribute("data-remove")));
  });
  tableBody.querySelectorAll("[data-qty]").forEach(inp=>{
    inp.addEventListener("change", ()=> setQty(inp.getAttribute("data-qty"), inp.value));
  });

  const totals = cartTotals();
  summarySubtotal.textContent = money(totals.subtotal || 0);
  summaryTotal.textContent = money(totals.subtotal || 0);

  if (porNote) porNote.style.display = totals.hasPOR ? "block" : "none";
  updateCartCount();
}

// ====== CONTACT FORM HANDLERS ======
function wireContact(){
  const form = document.querySelector("[data-contact-form]");
  if (!form) return;

  form.addEventListener("submit", (e)=>{
    e.preventDefault();
    const name = form.querySelector("[name=name]").value || "";
    const email = form.querySelector("[name=email]").value || "";
    const msg = form.querySelector("[name=message]").value || "";

    const combined = `Name: ${name}\nEmail: ${email}\n\n${msg}`;
    // Choose WhatsApp or Email:
    whatsappCheckout(combined);
  });
}

// ====== MINI TOAST ======
let toastTimer = null;
function toast(text){
  let el = document.querySelector("#toast");
  if (!el){
    el = document.createElement("div");
    el.id = "toast";
    el.style.position = "fixed";
    el.style.bottom = "16px";
    el.style.left = "50%";
    el.style.transform = "translateX(-50%)";
    el.style.padding = "10px 12px";
    el.style.borderRadius = "12px";
    el.style.border = "1px solid rgba(212,175,55,.35)";
    el.style.background = "rgba(0,0,0,.65)";
    el.style.color = "#fff";
    el.style.zIndex = "9999";
    el.style.fontSize = "14px";
    document.body.appendChild(el);
  }
  el.textContent = text;
  el.style.display = "block";
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>{ el.style.display = "none"; }, 1800);
}

function escapeHtml(str){
  return String(str).replace(/[&<>\"']/g, s => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"
  }[s]));
}

// ====== INIT ======
document.addEventListener("DOMContentLoaded", ()=>{
  updateCartCount();
  renderProducts();
  renderCart();
  wireContact();

  // Wire checkout buttons if present
  const waBtn = document.querySelector("[data-checkout-wa]");
  const emBtn = document.querySelector("[data-checkout-email]");
  const note = document.querySelector("[data-checkout-note]");

  if (waBtn){
    waBtn.addEventListener("click", ()=>{
      whatsappCheckout(note ? note.value : "");
    });
  }
  if (emBtn){
    emBtn.addEventListener("click", ()=>{
      emailCheckout(note ? note.value : "");
    });
  }
});
