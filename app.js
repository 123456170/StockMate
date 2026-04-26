const STORAGE_KEY = "stockmate_web_data_v1";

const state = {
  products: [],
  sales: []
};

const views = {
  dashboard: document.getElementById("view-dashboard"),
  inventory: document.getElementById("view-inventory"),
  sales: document.getElementById("view-sales"),
  reports: document.getElementById("view-reports"),
  settings: document.getElementById("view-settings")
};

const els = {
  navButtons: document.querySelectorAll(".nav-btn"),
  inventoryList: document.getElementById("inventoryList"),
  salesList: document.getElementById("salesList"),
  reportLowStockList: document.getElementById("reportLowStockList"),
  dashboardTotalProducts: document.getElementById("dashboardTotalProducts"),
  dashboardLowStock: document.getElementById("dashboardLowStock"),
  dashboardSalesToday: document.getElementById("dashboardSalesToday"),
  reportStockValue: document.getElementById("reportStockValue"),
  reportSalesCount: document.getElementById("reportSalesCount"),
  openProductModalBtn: document.getElementById("openProductModalBtn"),
  seedDataBtn: document.getElementById("seedDataBtn"),
  clearDataBtn: document.getElementById("clearDataBtn"),
  exportDataBtn: document.getElementById("exportDataBtn"),
  importDataInput: document.getElementById("importDataInput"),
  productModal: document.getElementById("productModal"),
  productModalTitle: document.getElementById("productModalTitle"),
  cancelProductModal: document.getElementById("cancelProductModal"),
  productForm: document.getElementById("productForm"),
  productId: document.getElementById("productId"),
  productName: document.getElementById("productName"),
  productCategory: document.getElementById("productCategory"),
  productQuantity: document.getElementById("productQuantity"),
  productPrice: document.getElementById("productPrice"),
  productThreshold: document.getElementById("productThreshold"),
  saleForm: document.getElementById("saleForm"),
  saleProduct: document.getElementById("saleProduct"),
  saleQuantity: document.getElementById("saleQuantity"),
  saleDate: document.getElementById("saleDate"),
  stockModal: document.getElementById("stockModal"),
  stockForm: document.getElementById("stockForm"),
  stockProductId: document.getElementById("stockProductId"),
  stockAmount: document.getElementById("stockAmount"),
  cancelStockModal: document.getElementById("cancelStockModal"),
  detailModal: document.getElementById("detailModal"),
  detailName: document.getElementById("detailName"),
  detailCategory: document.getElementById("detailCategory"),
  detailQuantity: document.getElementById("detailQuantity"),
  detailPrice: document.getElementById("detailPrice"),
  detailThreshold: document.getElementById("detailThreshold"),
  detailEditBtn: document.getElementById("detailEditBtn"),
  detailAddStockBtn: document.getElementById("detailAddStockBtn"),
  detailDeleteBtn: document.getElementById("detailDeleteBtn"),
  closeDetailModal: document.getElementById("closeDetailModal")
};

let activeDetailProductId = null;

function uid(prefix) {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
}

function toCurrency(value) {
  return `Rs ${Number(value || 0).toFixed(2)}`;
}

function getTodayKey(dateLike = new Date()) {
  const d = new Date(dateLike);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;

  try {
    const parsed = JSON.parse(raw);
    state.products = Array.isArray(parsed.products) ? parsed.products : [];
    state.sales = Array.isArray(parsed.sales) ? parsed.sales : [];
  } catch (err) {
    console.warn("Could not parse StockMate data", err);
  }
}

function setView(viewName) {
  Object.entries(views).forEach(([name, viewEl]) => {
    viewEl.classList.toggle("active", name === viewName);
  });
  els.navButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });
}

function attachNav() {
  els.navButtons.forEach((btn) => {
    btn.addEventListener("click", () => setView(btn.dataset.view));
  });
}

function renderAll() {
  renderInventory();
  renderSaleFormProducts();
  renderSalesToday();
  renderReports();
  renderDashboard();
}

function renderDashboard() {
  const todayKey = getTodayKey();
  const salesTodayCount = state.sales.filter((s) => s.date === todayKey).length;
  const lowStockCount = state.products.filter((p) => p.quantity < p.threshold).length;

  els.dashboardTotalProducts.textContent = String(state.products.length);
  els.dashboardLowStock.textContent = String(lowStockCount);
  els.dashboardSalesToday.textContent = String(salesTodayCount);
}

function renderInventory() {
  if (!state.products.length) {
    els.inventoryList.innerHTML = '<p class="empty">No products yet. Click Add Product to start.</p>';
    return;
  }

  const cards = state.products
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((product) => {
      const isLow = product.quantity < product.threshold;
      const badgeClass = isLow ? "low" : "ok";
      const badgeText = isLow ? "Low Stock" : "In Stock";

      return `
        <article class="item-card ${isLow ? "low-stock" : ""}">
          <div class="item-head">
            <div>
              <h4>${escapeHtml(product.name)}</h4>
              <p class="item-meta">${escapeHtml(product.category)}</p>
            </div>
            <span class="badge ${badgeClass}">${badgeText}</span>
          </div>
          <p class="item-meta">Quantity: ${product.quantity} | Price: ${toCurrency(product.price)} | Threshold: ${product.threshold}</p>
          <div class="item-actions">
            <button class="ghost-btn" data-action="detail" data-id="${product.id}">View Detail</button>
            <button class="ghost-btn" data-action="edit" data-id="${product.id}">Edit</button>
            <button class="ghost-btn" data-action="add-stock" data-id="${product.id}">Add Stock</button>
            <button class="danger-btn" data-action="delete" data-id="${product.id}">Delete</button>
          </div>
        </article>
      `;
    })
    .join("");

  els.inventoryList.innerHTML = cards;
}

function renderSaleFormProducts() {
  if (!state.products.length) {
    els.saleProduct.innerHTML = '<option value="">No products available</option>';
    return;
  }

  els.saleProduct.innerHTML = state.products
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((p) => `<option value="${p.id}">${escapeHtml(p.name)} (Stock: ${p.quantity})</option>`)
    .join("");
}

function renderSalesToday() {
  const todayKey = getTodayKey();
  const todaysSales = state.sales.filter((s) => s.date === todayKey).sort((a, b) => b.createdAt - a.createdAt);

  if (!todaysSales.length) {
    els.salesList.innerHTML = '<p class="empty">No sales recorded today.</p>';
    return;
  }

  els.salesList.innerHTML = todaysSales
    .map((sale) => `
      <article class="item-card">
        <div class="item-head">
          <div>
            <h4>${escapeHtml(sale.productName)}</h4>
            <p class="item-meta">Qty Sold: ${sale.quantity} | Date: ${sale.date}</p>
          </div>
          <span class="badge ok">${toCurrency(sale.total)}</span>
        </div>
      </article>
    `)
    .join("");
}

function renderReports() {
  const totalStockValue = state.products.reduce((sum, p) => sum + Number(p.quantity) * Number(p.price), 0);
  const totalSalesCount = state.sales.length;
  const lowStockItems = state.products.filter((p) => p.quantity < p.threshold);

  els.reportStockValue.textContent = toCurrency(totalStockValue);
  els.reportSalesCount.textContent = String(totalSalesCount);

  if (!lowStockItems.length) {
    els.reportLowStockList.innerHTML = '<p class="empty">No low stock items.</p>';
    return;
  }

  els.reportLowStockList.innerHTML = lowStockItems
    .sort((a, b) => a.quantity - b.quantity)
    .map((p) => `
      <article class="item-card low-stock">
        <div class="item-head">
          <div>
            <h4>${escapeHtml(p.name)}</h4>
            <p class="item-meta">${escapeHtml(p.category)}</p>
          </div>
          <span class="badge low">Qty ${p.quantity}</span>
        </div>
        <p class="item-meta">Threshold: ${p.threshold} | Price: ${toCurrency(p.price)}</p>
      </article>
    `)
    .join("");
}

function openProductModal(product = null) {
  if (product) {
    els.productModalTitle.textContent = "Edit Product";
    els.productId.value = product.id;
    els.productName.value = product.name;
    els.productCategory.value = product.category;
    els.productQuantity.value = product.quantity;
    els.productPrice.value = product.price;
    els.productThreshold.value = product.threshold;
  } else {
    els.productModalTitle.textContent = "Add Product";
    els.productForm.reset();
    els.productId.value = "";
  }
  els.productModal.showModal();
}

function closeProductModal() {
  els.productModal.close();
}

function openStockModal(productId) {
  els.stockProductId.value = productId;
  els.stockAmount.value = "";
  els.stockModal.showModal();
}

function closeStockModal() {
  els.stockModal.close();
}

function openDetailModal(product) {
  activeDetailProductId = product.id;
  els.detailName.textContent = product.name;
  els.detailCategory.textContent = `Category: ${product.category}`;
  els.detailQuantity.textContent = `Quantity: ${product.quantity}`;
  els.detailPrice.textContent = `Price: ${toCurrency(product.price)}`;
  els.detailThreshold.textContent = `Low Stock Threshold: ${product.threshold}`;
  els.detailModal.showModal();
}

function closeDetailModal() {
  activeDetailProductId = null;
  els.detailModal.close();
}

function handleProductSubmit(event) {
  event.preventDefault();

  const id = els.productId.value;
  const name = els.productName.value.trim();
  const category = els.productCategory.value;
  const quantity = Number(els.productQuantity.value);
  const price = Number(els.productPrice.value);
  const threshold = Number(els.productThreshold.value);

  if (!name || Number.isNaN(quantity) || Number.isNaN(price) || Number.isNaN(threshold)) {
    alert("Please fill all fields correctly.");
    return;
  }

  if (id) {
    const target = state.products.find((p) => p.id === id);
    if (!target) return;
    target.name = name;
    target.category = category;
    target.quantity = quantity;
    target.price = price;
    target.threshold = threshold;
  } else {
    state.products.push({
      id: uid("p"),
      name,
      category,
      quantity,
      price,
      threshold,
      createdAt: Date.now()
    });
  }

  saveState();
  renderAll();
  closeProductModal();
}

function handleInventoryActions(event) {
  const btn = event.target.closest("button[data-action]");
  if (!btn) return;

  const action = btn.dataset.action;
  const id = btn.dataset.id;
  const product = state.products.find((p) => p.id === id);
  if (!product) return;

  if (action === "edit") {
    openProductModal(product);
    return;
  }

  if (action === "delete") {
    const ok = confirm(`Delete ${product.name}?`);
    if (!ok) return;
    state.products = state.products.filter((p) => p.id !== id);
    state.sales = state.sales.filter((s) => s.productId !== id);
    saveState();
    renderAll();
    return;
  }

  if (action === "add-stock") {
    openStockModal(id);
    return;
  }

  if (action === "detail") {
    openDetailModal(product);
  }
}

function handleDetailAction(actionType) {
  if (!activeDetailProductId) return;
  const product = state.products.find((p) => p.id === activeDetailProductId);
  if (!product) {
    closeDetailModal();
    return;
  }

  if (actionType === "edit") {
    closeDetailModal();
    openProductModal(product);
    return;
  }

  if (actionType === "add-stock") {
    closeDetailModal();
    openStockModal(product.id);
    return;
  }

  if (actionType === "delete") {
    const ok = confirm(`Delete ${product.name}?`);
    if (!ok) return;
    state.products = state.products.filter((p) => p.id !== product.id);
    state.sales = state.sales.filter((s) => s.productId !== product.id);
    saveState();
    renderAll();
    closeDetailModal();
  }
}

function handleStockSubmit(event) {
  event.preventDefault();
  const productId = els.stockProductId.value;
  const addAmount = Number(els.stockAmount.value);

  if (Number.isNaN(addAmount) || addAmount <= 0) {
    alert("Enter a valid stock amount.");
    return;
  }

  const product = state.products.find((p) => p.id === productId);
  if (!product) return;

  product.quantity += addAmount;
  saveState();
  renderAll();
  closeStockModal();
}

function handleSaleSubmit(event) {
  event.preventDefault();

  const productId = els.saleProduct.value;
  const quantity = Number(els.saleQuantity.value);
  const date = els.saleDate.value;

  if (!productId || Number.isNaN(quantity) || quantity <= 0 || !date) {
    alert("Please select product, date, and valid quantity.");
    return;
  }

  const product = state.products.find((p) => p.id === productId);
  if (!product) {
    alert("Selected product no longer exists.");
    return;
  }

  if (quantity > product.quantity) {
    alert("Insufficient stock.");
    return;
  }

  product.quantity -= quantity;

  state.sales.push({
    id: uid("s"),
    productId: product.id,
    productName: product.name,
    quantity,
    date,
    total: quantity * Number(product.price),
    createdAt: Date.now()
  });

  saveState();
  renderAll();
  els.saleForm.reset();
  els.saleDate.value = getTodayKey();
}

function seedSampleData() {
  if (state.products.length || state.sales.length) {
    const ok = confirm("Existing data found. Replace with sample data?");
    if (!ok) return;
  }

  const today = getTodayKey();
  const p1 = { id: uid("p"), name: "LED Bulb 9W", category: "Electronics", quantity: 18, price: 220, threshold: 10, createdAt: Date.now() };
  const p2 = { id: uid("p"), name: "Notebook A5", category: "Stationery", quantity: 6, price: 95, threshold: 8, createdAt: Date.now() };
  const p3 = { id: uid("p"), name: "Tea Pack 500g", category: "Food and Beverages", quantity: 25, price: 310, threshold: 12, createdAt: Date.now() };

  state.products = [p1, p2, p3];
  state.sales = [
    { id: uid("s"), productId: p1.id, productName: p1.name, quantity: 2, date: today, total: 440, createdAt: Date.now() - 3600000 },
    { id: uid("s"), productId: p3.id, productName: p3.name, quantity: 1, date: today, total: 310, createdAt: Date.now() - 1800000 }
  ];

  p1.quantity -= 2;
  p3.quantity -= 1;

  saveState();
  renderAll();
}

function clearAllData() {
  const ok = confirm("This will delete all products and sales. Continue?");
  if (!ok) return;

  state.products = [];
  state.sales = [];
  saveState();
  renderAll();
}

function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `stockmate-backup-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function importData(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || "{}"));
      if (!Array.isArray(parsed.products) || !Array.isArray(parsed.sales)) {
        throw new Error("Invalid format");
      }
      state.products = parsed.products;
      state.sales = parsed.sales;
      saveState();
      renderAll();
      alert("Data imported successfully.");
    } catch (err) {
      alert("Import failed. Please use a valid StockMate JSON file.");
    }
  };
  reader.readAsText(file);
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function wireEvents() {
  attachNav();

  els.openProductModalBtn.addEventListener("click", () => openProductModal(null));
  els.cancelProductModal.addEventListener("click", closeProductModal);
  els.productForm.addEventListener("submit", handleProductSubmit);

  els.inventoryList.addEventListener("click", handleInventoryActions);

  els.stockForm.addEventListener("submit", handleStockSubmit);
  els.cancelStockModal.addEventListener("click", closeStockModal);

  els.closeDetailModal.addEventListener("click", closeDetailModal);
  els.detailEditBtn.addEventListener("click", () => handleDetailAction("edit"));
  els.detailAddStockBtn.addEventListener("click", () => handleDetailAction("add-stock"));
  els.detailDeleteBtn.addEventListener("click", () => handleDetailAction("delete"));

  els.saleForm.addEventListener("submit", handleSaleSubmit);
  els.seedDataBtn.addEventListener("click", seedSampleData);
  els.clearDataBtn.addEventListener("click", clearAllData);
  els.exportDataBtn.addEventListener("click", exportData);
  els.importDataInput.addEventListener("change", (event) => {
    const file = event.target.files && event.target.files[0];
    importData(file);
    event.target.value = "";
  });
}

function init() {
  loadState();
  wireEvents();
  els.saleDate.value = getTodayKey();
  renderAll();
  setView("dashboard");
}

init();
