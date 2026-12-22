const cartStorageKey = "chommell-cart-v1";
const { orderWhatsapp: orderWhatsappNumber, receiptWhatsapp: receiptWhatsappNumber, receiptRecipient } = document.body.dataset;
const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
const cartItems = document.querySelector("#cart-items");
const cartTotal = document.querySelector("#cart-total");
const checkoutButton = document.querySelector("#checkout-button");
const qrisPanel = document.querySelector("#qris-panel");
const receiptResult = document.querySelector("#receipt-result");
const receiptItems = document.querySelector("#receipt-items");
const whatsappLink = document.querySelector("#whatsapp-link");
const checkoutForm = document.querySelector("#checkout-form");
const receiptStatus = document.querySelector("#receipt-status");
let cart;

try {
    cart = JSON.parse(sessionStorage.getItem(cartStorageKey) || "[]");
    if (!Array.isArray(cart)) cart = [];
} catch {
    cart = [];
}

function saveCart() {
    sessionStorage.setItem(cartStorageKey, JSON.stringify(cart));
}

function updateCartCounts() {
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.querySelectorAll("[data-cart-count]").forEach((badge) => {
        badge.textContent = count;
    });
}

function renderCart() {
    updateCartCounts();
    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    cartTotal.textContent = rupiah.format(total);
    checkoutButton.disabled = cart.length === 0;

    if (cart.length === 0) {
        cartItems.innerHTML = '<p class="cart-empty">Keranjang masih kosong.</p>';
        updateReceipt();
        return;
    }

    cartItems.innerHTML = `<div class="cart-list">${cart.map((item) => `
    <article class="cart-row">
      <img class="cart-thumb" src="${item.image}" alt="${item.imageAlt}">
      <div>
        <span class="cart-item-name">${item.name}</span>
        <span class="cart-item-meta">Variasi: ${item.variant}</span>
        <span class="cart-item-meta">${rupiah.format(item.price)} per item</span>
        <span class="cart-item-sum">${rupiah.format(item.price * item.quantity)}</span>
      </div>
      <div>
        <div class="quantity-control" aria-label="Jumlah ${item.name}, ${item.variant}">
          <button class="quantity-button" type="button" data-change="${item.key}" data-delta="-1" aria-label="Kurangi ${item.name}">−</button>
          <span class="quantity-value">${item.quantity}</span>
          <button class="quantity-button" type="button" data-change="${item.key}" data-delta="1" aria-label="Tambah ${item.name}">+</button>
        </div>
        <button class="remove-button" type="button" data-remove="${item.key}">Hapus</button>
      </div>
    </article>
  `).join("")}</div>`;
    updateReceipt();
}

function updateReceipt() {
    const formData = new FormData(checkoutForm);
    const name = formData.get("name").trim();
    const contact = formData.get("contact").trim();
    const notes = formData.get("notes").trim();
    const payment = formData.get("payment");
    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

    receiptResult.hidden = cart.length === 0 || !name || !contact;
    if (receiptResult.hidden) return;

    document.querySelector("#receipt-name").textContent = name;
    document.querySelector("#receipt-contact").textContent = contact;
    document.querySelector("#receipt-payment").textContent = payment;
    document.querySelector("#receipt-date").textContent = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date());
    document.querySelector("#receipt-total").textContent = rupiah.format(total);
    document.querySelector("#receipt-notes-row").hidden = !notes;
    document.querySelector("#receipt-notes").textContent = notes;
    receiptItems.innerHTML = cart.map((item) => `
    <article class="receipt-item">
      <img src="${item.image}" alt="${item.imageAlt}">
      <div class="receipt-item-copy">
        <strong>${item.name}</strong>
        <span>${item.variant}</span>
        <span>${item.quantity} x ${rupiah.format(item.price)}</span>
      </div>
      <strong class="receipt-item-total">${rupiah.format(item.price * item.quantity)}</strong>
    </article>
  `).join("");
}

function safeFileName(name) {
    return name
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9_-]+/g, "-")
        .replace(/^-+|-+$/g, "") || "Pelanggan";
}

cartItems.addEventListener("click", (event) => {
    const changeButton = event.target.closest("[data-change]");
    const removeButton = event.target.closest("[data-remove]");
    if (removeButton) {
        cart = cart.filter((item) => item.key !== removeButton.dataset.remove);
    } else if (changeButton) {
        const item = cart.find((entry) => entry.key === changeButton.dataset.change);
        if (!item) return;
        item.quantity += Number(changeButton.dataset.delta);
        if (item.quantity <= 0) cart = cart.filter((entry) => entry.key !== item.key);
    } else {
        return;
    }
    saveCart();
    renderCart();
});

document.querySelectorAll('input[name="payment"]').forEach((input) => {
    input.addEventListener("change", () => {
        qrisPanel.hidden = input.value !== "QRIS Dana";
        updateReceipt();
    });
});

checkoutForm.addEventListener("input", updateReceipt);

checkoutForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (cart.length === 0) return;

    const formData = new FormData(event.currentTarget);
    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const separator = "--------------------------------";
    const lines = [
        "CHOMMELL FARM",
        "STRUK PEMESANAN",
        separator,
        `Tanggal : ${document.querySelector("#receipt-date").textContent}`,
        separator,
        ...cart.flatMap((item, index) => [
            `${index + 1}. ${item.name}`,
            `   Varian : ${item.variant}`,
            `   Qty    : ${item.quantity} x ${rupiah.format(item.price)}`,
            `   Jumlah : ${rupiah.format(item.price * item.quantity)}`
        ]),
        separator,
        `Subtotal : ${rupiah.format(total)}`,
        separator,
        "DATA PEMESAN",
        `Nama     : ${formData.get("name").trim()}`,
        `WhatsApp : ${formData.get("contact").trim()}`,
        `Tujuan   : ${receiptRecipient}`,
        `Bayar    : ${formData.get("payment")}`,
        ...(formData.get("notes").trim() ? [`Catatan  : ${formData.get("notes").trim()}`] : []),
        separator,
        "Mohon konfirmasi stok dan total akhir. Terima kasih."
    ];
    const receipt = lines.join("\n");
        const orderUrl = `https://wa.me/${orderWhatsappNumber}?text=${encodeURIComponent(receipt)}`;
        window.open(orderUrl, "_blank", "noopener,noreferrer");
});

document.querySelector("#send-receipt").addEventListener("click", async () => {
    const name = document.querySelector("#customer-name").value.trim();
    if (!name) {
        document.querySelector("#customer-name").focus();
        return;
    }
    const fileName = `Struk-${safeFileName(name)}.png`;
    const receiptSheet = document.querySelector("#receipt-sheet");
    const receiptMessage = `Halo ${receiptRecipient}, struk pesanan atas nama ${name} siap dilampirkan.`;
    whatsappLink.href = `https://wa.me/${receiptWhatsappNumber}?text=${encodeURIComponent(receiptMessage)}`;
    whatsappLink.hidden = false;

    try {
        receiptStatus.textContent = "Menyiapkan struk HD...";
        const dataUrl = await htmltoimage.toPng(receiptSheet, {
            pixelRatio: 3,
            backgroundColor: "#ffffff",
            cacheBust: true
        });
        const link = document.createElement("a");
        link.download = fileName;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        receiptStatus.textContent = `Struk disimpan sebagai ${fileName}. Lampirkan pada chat WhatsApp.`;
        const whatsappTab = window.open("about:blank", "_blank");
        if (whatsappTab) whatsappTab.location.href = whatsappLink.href;
    } catch (error) {
        console.error(error);
        receiptStatus.textContent = "Gagal menyimpan struk. Coba lagi.";
        const whatsappTab = window.open("about:blank", "_blank");
        if (whatsappTab) whatsappTab.location.href = whatsappLink.href;
    }
});

renderCart();