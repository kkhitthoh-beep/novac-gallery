(() => {
  const cfg = window.NOVAC_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const rupiah = (value) => new Intl.NumberFormat("id-ID", {style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(value)||0);
  let supabase = null;
let products = [];
let cart = [];
let categories = [];
let selectedCategory = "all"; 
  function setStatus(message) { $("status").textContent = message; }
  function safeText(value) { return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  function getImage(p) { return p.image_url || p.image || p.photo_url || p.image_path || ""; }
  function renderProducts() {
  const host = $("product-list");
  host.innerHTML = "";

  const filteredProducts = selectedCategory === "all"
    ? products
    : products.filter(p => String(p.category_id) === String(selectedCategory));

  if (!filteredProducts.length) {
    setStatus("Belum ada produk dalam kategori ini.");
    return;
  }

  setStatus(`${filteredProducts.length} produk tersedia`);

  filteredProducts.forEach((p, index) => {
    const colors = Array.isArray(p.color_options) ? p.color_options : [];
    const image = getImage(p);
    const card = document.createElement("article");
    card.className = "product-card";

    const colorControl = colors.length
      ? `<label for="color-${index}">Pilih warna</label>
         <select id="color-${index}">
           ${colors.map(c => `<option value="${safeText(c)}">${safeText(c)}</option>`).join("")}
         </select>`
      : "";

    card.innerHTML = `${image
      ? `<img class="product-image" src="${safeText(image)}" alt="${safeText(p.name)}" loading="lazy">`
      : `<div class="image-placeholder">NOVAC</div>`}
      <div class="product-info">
        <h3 class="product-name">${safeText(p.name || "Produk")}</h3>
        <p class="product-price">${rupiah(p.price)}</p>
        <p class="stock">${Number(p.stock) > 0 ? `Stok: ${Number(p.stock)}` : "Stok belum tersedia"}</p>
        ${colorControl}
        <button class="add-button" type="button" ${Number(p.stock) === 0 ? "disabled" : ""}>
          Tambah ke keranjang
        </button>
      </div>`;

    card.querySelector("button").addEventListener("click", () => {
      const color = colors.length ? card.querySelector("select").value : "";
      addToCart(p, color);
    });

    host.appendChild(card);
  });
  }
 
  

async function loadCategories() {
  if (!supabase) return;

  const { data, error } = await supabase
    .from("categories")
    .select("id, name, is_active")
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (error) {
    console.error("Gagal memuat kategori:", error.message);
    return;
  }

  const allCategories = data || [];

  // Kelompok kategori utama
  const groups = [
    {
      name: "ATK",
      keywords: ["atk", "alat tulis"]
    },
    {
      name: "Fashion",
      keywords: ["fashion", "kerudung", "hijab", "sarung"]
    },
    {
      name: "Beauty",
      keywords: ["beauty", "skincare", "make up", "makeup", "parfum", "minyak wangi"]
    }
  ];

  // Gabungkan ID kategori berdasarkan kelompok
  categories = groups
    .map(group => ({
      name: group.name,
      ids: allCategories
        .filter(category =>
          group.keywords.includes(category.name.trim().toLowerCase())
        )
        .map(category => category.id)
    }))
    .filter(group => group.ids.length > 0);

  const host = $("category-filter");
  host.innerHTML = "";

  const buttons = [
    { name: "Semua", value: "all" },
    ...categories.map(group => ({
      name: group.name,
      value: group.ids.join(",")
    }))
  ];

  buttons.forEach((item, index) => {
    const button = document.createElement("button");

    button.className = "category-btn";
    if (index === 0) button.classList.add("active");

    button.dataset.category = item.value;
    button.textContent = item.name;
    button.type = "button";

    host.appendChild(button);

    button.addEventListener("click", () => {
      selectedCategory = item.value;

      host.querySelectorAll(".category-btn").forEach(btn => {
        btn.classList.remove("active");
      });

      button.classList.add("active");
      renderProducts();
    });
  });

  selectedCategory = "all";
  renderProducts();
}


  async function loadProducts() {
    if (!supabase) { setStatus("Konfigurasi Supabase belum diisi. Isi config.js terlebih dahulu."); return; }
    setStatus("Memuat produk dari Supabase...");
    const { data, error } = await supabase.from("products").select("*").order("name");
    if (error) { setStatus(`Gagal memuat produk: ${error.message}`); return; }
    products = data || [];
    renderProducts();
  }
  function addToCart(product, color) {
    const key = `${product.id ?? product.name}::${color}`;
    const existing = cart.find(item => item.key === key);
    if (existing) existing.quantity += 1;
    else cart.push({key, id:product.id, name:product.name, price:Number(product.price)||0, color, quantity:1});
    renderCart();
    openCart();
  }
  function renderCart() {
    $("cart-count").textContent = cart.reduce((sum,item)=>sum+item.quantity,0);
    $("cart-total").textContent = rupiah(cart.reduce((sum,item)=>sum+item.price*item.quantity,0));
    const host = $("cart-items");
    if (!cart.length) { host.innerHTML = '<p class="muted">Keranjang masih kosong.</p>'; return; }
    host.innerHTML = cart.map((item,i)=>`<div class="cart-row"><div><strong>${safeText(item.name)}</strong><small>${item.color ? "Warna: "+safeText(item.color)+" · " : ""}${rupiah(item.price)} / item</small></div><div class="qty-controls"><button type="button" data-minus="${i}">−</button><span>${item.quantity}</span><button type="button" data-plus="${i}">+</button></div></div>`).join("");
    host.querySelectorAll("[data-minus]").forEach(b=>b.addEventListener("click",()=>changeQty(Number(b.dataset.minus),-1)));
    host.querySelectorAll("[data-plus]").forEach(b=>b.addEventListener("click",()=>changeQty(Number(b.dataset.plus),1)));
  }
  function changeQty(index, delta) {
    if (!cart[index]) return;
    cart[index].quantity += delta;
    if (cart[index].quantity <= 0) cart.splice(index,1);
    renderCart();
  }
  function openCart() { $("cart-drawer").classList.add("open"); $("cart-drawer").setAttribute("aria-hidden","false"); $("cart-backdrop").hidden=false; }
  function closeCart() { $("cart-drawer").classList.remove("open"); $("cart-drawer").setAttribute("aria-hidden","true"); $("cart-backdrop").hidden=true; }
  function checkout() {
    if (!cart.length) { alert("Keranjang masih kosong."); return; }
    const number = String(cfg.whatsappNumber || "").replace(/\D/g,"");
    if (!number || number.includes("xxxxxxxx")) { alert("Nomor WhatsApp toko belum diisi di config.js."); return; }
    const name = $("customer-name").value.trim() || "Pelanggan";
    const note = $("customer-note").value.trim();
    const lines = cart.map(item=>`- ${item.name}${item.color ? " ("+item.color+")" : ""} x${item.quantity} = ${rupiah(item.price*item.quantity)}`);
    const total = cart.reduce((sum,item)=>sum+item.price*item.quantity,0);
    const message = `Halo NOVAC GALLERY, saya ${name} ingin memesan:\n${lines.join("\n")}\n\nTotal: ${rupiah(total)}${note ? "\nCatatan: "+note : ""}`;
    window.open(`https://wa.me/${number}?text=${encodeURIComponent(message)}`,"_blank");
  }
  function init() {
    $("open-cart").addEventListener("click",openCart);
    $("close-cart").addEventListener("click",closeCart);
    $("cart-backdrop").addEventListener("click",closeCart);
    $("checkout").addEventListener("click",checkout);
    $("reload-products").addEventListener("click",loadProducts);
    if (window.supabase && cfg.supabaseUrl && cfg.supabaseAnonKey &&
        !cfg.supabaseUrl.includes("TEMPEL_") && !cfg.supabaseAnonKey.includes("TEMPEL_")) {
      supabase = window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);
loadCategories();
loadProducts();
    } else {
      setStatus("File siap. Hubungkan Supabase dengan mengisi URL dan anon/publishable key di config.js.");
    }
  }
  document.addEventListener("DOMContentLoaded",init);
})();
