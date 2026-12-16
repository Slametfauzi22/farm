const products = JSON.parse(document.querySelector("#product-data").textContent);

    const cartStorageKey = "chommell-cart-v1";
    let cart;
    try {
      cart = JSON.parse(sessionStorage.getItem(cartStorageKey) || "[]");
      if (!Array.isArray(cart)) cart = [];
    } catch {
      cart = [];
    }
    const productGrid = document.querySelector("#product-grid");
    const emptyProducts = document.querySelector("#products-empty");
    const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

    function renderProducts(category = "Semua") {
      const visibleProducts = category === "Semua" ? products : products.filter((product) => product.category === category);
      document.querySelector("#product-count").textContent = `${visibleProducts.length} produk`;
      emptyProducts.hidden = visibleProducts.length > 0;
      productGrid.innerHTML = visibleProducts.map((product) => `
        <article class="product-card">
          <img class="product-image" src="${product.image}" alt="${product.imageAlt}">
          <div class="product-copy">
            <span class="product-category">${product.category}</span>
            <h3>${product.name}</h3>
            <p class="product-description">${product.description}</p>
            <div class="variant-field">
              <label for="variant-${product.id}">Pilih variasi</label>
              <select class="variant-select" id="variant-${product.id}" data-variant="${product.id}">
                ${product.variants.map((variant) => `<option value="${variant.id}">${variant.label}</option>`).join("")}
              </select>
            </div>
            <div class="product-card-bottom">
              <span class="product-price" data-price>${rupiah.format(product.variants[0].price)}</span>
              <button class="add-button" type="button" data-add="${product.id}" aria-label="Tambah ${product.name} ke keranjang">Tambah</button>
            </div>
          </div>
        </article>
      `).join("");
    }

    function updateCartCount() {
      const count = cart.reduce((sum, item) => sum + item.quantity, 0);
      document.querySelectorAll("[data-cart-count]").forEach((badge) => {
        badge.textContent = count;
      });
    }

    document.querySelector(".filters").addEventListener("click", (event) => {
      const button = event.target.closest("[data-category]");
      if (!button) return;
      document.querySelectorAll(".filter-button").forEach((filter) => {
        filter.setAttribute("aria-pressed", String(filter === button));
      });
      renderProducts(button.dataset.category);
    });

    productGrid.addEventListener("click", (event) => {
      const button = event.target.closest("[data-add]");
      if (!button) return;
      const card = button.closest(".product-card");
      const product = products.find((item) => item.id === button.dataset.add);
      const variant = product.variants.find((item) => item.id === card.querySelector(".variant-select").value);
      const key = `${product.id}|${variant.id}`;
      const existing = cart.find((item) => item.key === key);
      if (existing) existing.quantity += 1;
      else cart.push({ key, id: product.id, name: product.name, variantId: variant.id, variant: variant.label, image: product.image, imageAlt: product.imageAlt, price: variant.price, quantity: 1 });
      sessionStorage.setItem(cartStorageKey, JSON.stringify(cart));
      updateCartCount();
    });

    productGrid.addEventListener("change", (event) => {
      const select = event.target.closest(".variant-select");
      if (!select) return;
      const product = products.find((item) => item.id === select.dataset.variant);
      const variant = product.variants.find((item) => item.id === select.value);
      select.closest(".product-card").querySelector("[data-price]").textContent = rupiah.format(variant.price);
    });

    renderProducts();
    updateCartCount();