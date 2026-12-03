/* ============================================================
   Ny Mart POS — catalogue, inventory, orders & POS actions
   ============================================================ */
(function () {
  'use strict';

  const P = window.POS;
  const H = P.helpers;
  const db = P.db;
  const { esc, money, round2, num, uid, todayKey } = P;
  const A = P.app;

  const fld = (label, inner, full) =>
    '<label class="field' + (full ? ' field--full' : '') + '"><span>' + esc(label) + '</span>' + inner + '</label>';
  const input = (label, name, value, opts) => {
    const o = opts || {};
    return fld(
      label,
      '<input type="' +
        (o.type || 'text') +
        '" name="' +
        name +
        '" value="' +
        esc(value == null ? '' : value) +
        '"' +
        (o.required ? ' required' : '') +
        (o.min != null ? ' min="' + o.min + '"' : '') +
        (o.max != null ? ' max="' + o.max + '"' : '') +
        (o.step != null ? ' step="' + o.step + '"' : '') +
        (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
        ' />',
      o.full
    );
  };
  const textarea = (label, name, value, opts) => {
    const o = opts || {};
    return fld(
      label,
      '<textarea name="' + name + '" rows="' + (o.rows || 2) + '"' + (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') + '>' + esc(value || '') + '</textarea>',
      o.full
    );
  };
  const select = (label, name, selected, options, opts) => {
    const o = opts || {};
    return fld(
      label,
      '<select name="' + name + '">' +
        options
          .map((op) => {
            const value = Array.isArray(op) ? op[0] : op;
            const text = Array.isArray(op) ? op[1] : op;
            return '<option value="' + esc(value) + '"' + (String(value) === String(selected) ? ' selected' : '') + '>' + esc(text) + '</option>';
          })
          .join('') +
        '</select>',
      o.full
    );
  };
  const formActions = (label, extra) =>
    '<div class="form-actions field--full">' +
    (extra || '') +
    '<button class="btn btn--outline" type="button" data-action="modal-close">Cancel</button><button class="btn btn--primary" type="submit">' +
    esc(label) +
    '</button></div>';

  /* ---------------- products ---------------- */
  function openProductForm(id) {
    const p = id ? P.productById(id) : null;
    const v = p || {
      name: '',
      sku: P.nextSku(),
      barcode: P.nextBarcode(),
      categoryId: (db.categories[0] || {}).id || '',
      supplierId: '',
      cost: '',
      price: '',
      stock: 0,
      reorderLevel: db.settings.lowStockThreshold || 10,
      unit: 'piece',
      emoji: '📦',
      active: true,
      image: '',
    };
    const catOptions = db.categories.map((c) => [c.id, c.emoji + ' ' + c.name]);
    const supOptions = [['', 'No supplier']].concat(db.suppliers.map((s) => [s.id, s.name]));
    A.openModal({
      eyebrow: p ? 'Edit product' : 'New product',
      title: p ? p.name : 'Add a product',
      wide: true,
      body:
        '<form class="form-grid" data-form="product" data-id="' + esc(p ? p.id : '') + '" novalidate>' +
        '<div class="field field--full"><span>Product image</span><div class="image-field"><div class="image-preview" id="image-preview">' +
        (v.image ? '<img src="' + esc(v.image) + '" alt="Product preview" />' : '<span>' + esc(v.emoji || '📦') + '</span>') +
        '</div><div class="image-copy"><label class="btn btn--outline btn--sm file-btn">Upload image<input type="file" accept="image/*" data-image-input hidden /></label><button class="btn btn--ghost btn--sm" type="button" data-action="image-remove">Remove</button><small>Square images look best. Resized to 900px and stored on this device.</small></div></div><input type="hidden" name="imageData" value="' +
        esc(v.image || '') +
        '" /></div>' +
        input('Product name', 'name', v.name, { required: true, full: true, placeholder: 'e.g. Angkor Purified Water 1.5L' }) +
        input('SKU', 'sku', v.sku, { placeholder: 'SKU-001' }) +
        input('Barcode', 'barcode', v.barcode, { placeholder: '8850001000011' }) +
        select('Category', 'categoryId', v.categoryId, catOptions) +
        select('Supplier', 'supplierId', v.supplierId, supOptions) +
        input('Purchase cost (USD)', 'cost', v.cost, { type: 'number', min: 0, step: 0.01, placeholder: '0.00' }) +
        input('Selling price (USD)', 'price', v.price, { type: 'number', min: 0, step: 0.01, required: true, placeholder: '0.00' }) +
        input('Stock on hand', 'stock', v.stock, { type: 'number', min: 0, step: 1 }) +
        input('Reorder level', 'reorderLevel', v.reorderLevel, { type: 'number', min: 0, step: 1 }) +
        input('Unit', 'unit', v.unit, { placeholder: 'piece, box, bottle…' }) +
        input('Emoji fallback', 'emoji', v.emoji, { placeholder: '📦' }) +
        '<label class="check field--full"><input type="checkbox" name="active"' +
        (v.active !== false ? ' checked' : '') +
        ' /> <span>Active — show this product in the register</span></label>' +
        formActions(p ? 'Save product' : 'Add product') +
        '</form>',
    });
  }

  function saveProduct(form) {
    const id = form.dataset.id || '';
    const v = A.formValues(form);
    const name = String(v.name || '').trim();
    if (!name) return A.toast('Please enter a product name.', 'error');
    const price = round2(num(v.price));
    if (price <= 0) return A.toast('Selling price must be greater than zero.', 'error');
    const sku = String(v.sku || '').trim() || P.nextSku();
    const barcode = String(v.barcode || '').trim();
    const duplicateSku = db.products.find((p) => p.id !== id && String(p.sku).toLowerCase() === sku.toLowerCase());
    if (duplicateSku) return A.toast('That SKU is already used by ' + duplicateSku.name + '.', 'error');
    const duplicateBarcode = barcode && db.products.find((p) => p.id !== id && String(p.barcode) === barcode);
    if (duplicateBarcode) return A.toast('That barcode is already used by ' + duplicateBarcode.name + '.', 'error');
    const data = {
      name,
      sku,
      barcode,
      categoryId: v.categoryId || '',
      supplierId: v.supplierId || '',
      cost: round2(num(v.cost)),
      price,
      stock: Math.max(0, Math.round(num(v.stock))),
      reorderLevel: Math.max(0, Math.round(num(v.reorderLevel))),
      unit: String(v.unit || 'piece').trim(),
      emoji: String(v.emoji || '📦').trim().slice(0, 4) || '📦',
      active: !!v.active,
      image: v.imageData || '',
    };
    if (id) {
      const product = P.productById(id);
      if (!product) return;
      Object.assign(product, data);
    } else {
      db.products.push(Object.assign({ id: uid('p'), createdAt: new Date().toISOString() }, data));
    }
    P.save();
    A.closeModal();
    A.refreshView();
    A.toast(id ? 'Product updated.' : 'Product added to the catalogue.', 'success');
  }

  function openCategoryForm(id) {
    const c = id ? P.categoryById(id) : null;
    const v = c || { name: '', emoji: '📦', color: '#7ef0c1', description: '' };
    A.openModal({
      eyebrow: c ? 'Edit category' : 'New category',
      title: c ? c.name : 'Add a category',
      small: true,
      body:
        '<form class="form-grid" data-form="category" data-id="' + esc(c ? c.id : '') + '" novalidate>' +
        input('Name', 'name', v.name, { required: true, full: true, placeholder: 'e.g. Beverages' }) +
        input('Emoji', 'emoji', v.emoji, { placeholder: '🥤' }) +
        fld('Colour', '<input type="color" name="color" value="' + esc(v.color || '#7ef0c1') + '" />') +
        textarea('Description', 'description', v.description, { full: true, rows: 2, placeholder: 'What belongs in this category?' }) +
        formActions(c ? 'Save category' : 'Add category') +
        '</form>',
    });
  }

  function saveCategory(form) {
    const id = form.dataset.id || '';
    const v = A.formValues(form);
    const name = String(v.name || '').trim();
    if (!name) return A.toast('Category name is required.', 'error');
    const data = {
      name,
      emoji: String(v.emoji || '📦').trim().slice(0, 4) || '📦',
      color: v.color || '#7ef0c1',
      description: String(v.description || '').trim(),
    };
    if (id) {
      const category = P.categoryById(id);
      if (!category) return;
      Object.assign(category, data);
    } else {
      db.categories.push(Object.assign({ id: uid('c') }, data));
    }
    P.save();
    A.closeModal();
    A.refreshView();
    A.toast(id ? 'Category updated.' : 'Category created.', 'success');
  }

  /* ---------------- stock ---------------- */
  function stockIn(form) {
    const v = A.formValues(form);
    const product = P.productById(v.productId);
    const qty = Math.round(num(v.qty));
    if (!product) return A.toast('Choose a product.', 'error');
    if (qty <= 0) return A.toast('Quantity must be at least 1.', 'error');
    const unitCost = v.unitCost === '' ? num(product.cost) : round2(num(v.unitCost));
    let purchase = null;
    const supplierId = v.supplierId || '';
    if (supplierId) {
      const total = round2(unitCost * qty);
      const paidNow = !!v.paid;
      purchase = {
        id: uid('pur'),
        invoice: P.nextPurchaseInvoice(),
        supplierId,
        productId: product.id,
        qty,
        unitCost,
        total,
        paid: paidNow ? total : 0,
        date: new Date().toISOString(),
        note: String(v.note || ''),
      };
      db.purchases.unshift(purchase);
    }
    product.stock = round2(num(product.stock) + qty);
    if (v.unitCost !== '') product.cost = unitCost;
    P.addMove(product.id, 'in', qty, String(v.note || (purchase ? purchase.invoice : 'Manual restock')), (P.auth.current() || {}).id, unitCost);
    P.save();
    A.refreshView();
    A.toast('Added ' + qty + ' × ' + product.name + ' to stock.', 'success');
  }

  function stockOut(form) {
    const v = A.formValues(form);
    const product = P.productById(v.productId);
    const qty = Math.round(num(v.qty));
    if (!product) return A.toast('Choose a product.', 'error');
    if (qty <= 0) return A.toast('Quantity must be at least 1.', 'error');
    if (qty > num(product.stock)) return A.toast('Only ' + num(product.stock) + ' in stock.', 'error');
    product.stock = round2(num(product.stock) - qty);
    const reason = v.reason || 'Adjustment';
    const note = reason + (v.note ? ' — ' + v.note : '');
    P.addMove(product.id, 'out', -qty, note, (P.auth.current() || {}).id, product.cost);
    P.save();
    A.refreshView();
    A.toast('Removed ' + qty + ' × ' + product.name + '.', 'success');
  }

  /* ---------------- orders ---------------- */
  function openOrder(id) {
    const sale = P.saleById(id);
    if (!sale) return A.toast('That order no longer exists.', 'error');
    const status = P.saleStatus(sale);
    const balance = Math.max(0, round2(num(sale.total) - num(sale.paid)));
    A.openModal({
      eyebrow: 'Order details',
      title: sale.invoice,
      wide: true,
      body:
        '<div class="order-detail">' +
        '<div class="order-info">' +
        '<div><span>Items</span><strong>' + sale.items.reduce((n, it) => n + num(it.qty), 0) + '</strong></div>' +
        '<div><span>Method</span><strong>' + esc(sale.method ? sale.method.toUpperCase() : 'CASH') + '</strong></div>' +
        '<div><span>Placed</span><strong>' + esc(P.fmtDate(sale.createdAt)) + '</strong></div>' +
        '<div><span>Balance</span><strong>' + money(balance) + '</strong></div>' +
        '</div>' +
        '<div class="order-status-strip"><span class="badge badge--' + (status === 'paid' ? 'ok' : status === 'refunded' ? 'muted' : 'warn') + '">' + esc(status) + '</span><span class="muted">Paid ' + money(sale.paid) + ' of ' + money(sale.total) + '</span></div>' +
        P.receiptHTML(sale) +
        '<div class="receipt-actions">' +
        (balance > 0 && status !== 'refunded' ? '<button class="btn btn--outline" type="button" data-action="order-pay" data-id="' + esc(sale.id) + '">Collect ' + money(balance) + '</button>' : '') +
        '<button class="btn btn--outline" type="button" data-action="receipt-print" data-id="' + esc(sale.id) + '">' + P.icon('print') + ' Print</button>' +
        '<button class="btn btn--primary" type="button" data-action="modal-close">Close</button></div></div>',
    });
  }

  function openSalePayment(id) {
    const sale = P.saleById(id);
    if (!sale) return;
    const balance = round2(num(sale.total) - num(sale.paid));
    if (balance <= 0.001) return A.toast('This sale is already settled.', 'info');
    A.openModal({
      eyebrow: 'Record payment',
      title: sale.invoice,
      small: true,
      body:
        '<form class="form-grid" data-form="sale-payment" data-id="' + esc(sale.id) + '" novalidate>' +
        '<p class="form-note field--full">Outstanding balance: <strong>' + money(balance) + '</strong></p>' +
        input('Amount received (USD)', 'amount', H.moneyInput(balance), { type: 'number', min: 0.01, step: 0.01, required: true, full: true }) +
        select('Method', 'method', sale.method, [['cash', 'Cash'], ['qr', 'QR Code'], ['aba', 'ABA Bank'], ['acleda', 'ACLEDA']], { full: true }) +
        formActions('Record payment') +
        '</form>',
    });
  }

  function applySalePayment(form) {
    const sale = P.saleById(form.dataset.id);
    if (!sale) return A.toast('That sale no longer exists.', 'error');
    const v = A.formValues(form);
    const amount = round2(Math.min(num(v.amount), num(sale.total) - num(sale.paid)));
    if (amount <= 0) return A.toast('Enter a valid amount.', 'error');
    sale.paid = round2(num(sale.paid) + amount);
    sale.method = v.method || sale.method;
    if (sale.paid >= num(sale.total) - 0.001) {
      sale.paid = num(sale.total);
      sale.status = 'paid';
    }
    P.save();
    A.closeModal();
    A.refreshView();
    A.toast('Payment recorded — ' + money(amount), 'success');
  }

  async function refundOrder(id) {
    const sale = P.saleById(id);
    if (!sale) return;
    const ok = await A.askConfirm('Refund ' + sale.invoice + ' and return ' + sale.items.length + ' line(s) to stock?', {
      title: 'Refund this sale?',
      confirmLabel: 'Refund sale',
    });
    if (!ok) return;
    const user = P.auth.current() || {};
    sale.status = 'refunded';
    sale.paid = 0;
    sale.items.forEach((item) => {
      const product = P.productById(item.productId);
      if (product) {
        product.stock = round2(num(product.stock) + num(item.qty));
        P.addMove(product.id, 'in', num(item.qty), 'Refund ' + sale.invoice, user.id, item.cost);
      }
    });
    P.save();
    A.closeModal();
    A.refreshView();
    A.toast('Sale refunded and stock restored.', 'success');
  }

  function exportOrders() {
    const rows = db.sales.map((s) => [
      s.invoice,
      H.fmtDateTime(s.createdAt),
      s.customerId ? (P.customerById(s.customerId) || {}).name || 'Walk-in' : 'Walk-in',
      (P.employeeById(s.employeeId) || {}).name || '',
      s.method,
      num(s.subtotal).toFixed(2),
      num(s.discount).toFixed(2),
      num(s.tax).toFixed(2),
      num(s.total).toFixed(2),
      num(s.paid).toFixed(2),
      P.saleStatus(s),
    ]);
    H.downloadFile(
      'orders-' + todayKey() + '.csv',
      H.toCsv(['Invoice', 'Date', 'Customer', 'Cashier', 'Method', 'Subtotal', 'Discount', 'Tax', 'Total', 'Paid', 'Status'], rows),
      'text/csv;charset=utf-8'
    );
    A.toast('Orders exported as CSV.', 'success');
  }

  /* ---------------- action map ---------------- */
  Object.assign(P.actions, {
    'modal-close': () => A.closeModal(),
    'image-remove': (target) => {
      const form = target.closest('form');
      if (!form) return;
      if (form.elements.imageData) form.elements.imageData.value = '';
      const preview = form.querySelector('#image-preview');
      if (preview) preview.innerHTML = '<span>📦</span>';
    },

    /* POS */
    'pos-add': (target) => A.addToCart(target.dataset.id),
    'pos-inc': (target) => {
      const product = P.productById(target.dataset.id);
      const line = P.app.ui.pos.cart.find((l) => l.productId === target.dataset.id);
      if (!line || !product) return;
      if (line.qty + 1 > num(product.stock)) return A.toast('Only ' + num(product.stock) + ' in stock.', 'warn');
      line.qty += 1;
      A.renderPosCart();
    },
    'pos-dec': (target) => {
      const line = P.app.ui.pos.cart.find((l) => l.productId === target.dataset.id);
      if (!line) return;
      line.qty -= 1;
      if (line.qty <= 0) P.app.ui.pos.cart = P.app.ui.pos.cart.filter((l) => l.productId !== target.dataset.id);
      A.renderPosCart();
    },
    'pos-remove': (target) => {
      P.app.ui.pos.cart = P.app.ui.pos.cart.filter((l) => l.productId !== target.dataset.id);
      A.renderPosCart();
    },
    'pos-clear': () => {
      const pos = P.app.ui.pos;
      if (!pos.cart.length) return;
      pos.cart = [];
      pos.cashReceived = 0;
      pos.discountValue = 0;
      A.renderPosCart();
      A.toast('Cart cleared.', 'info', 1600);
    },
    'pos-method': (target) => {
      P.app.ui.pos.method = target.dataset.method;
      A.renderPosCart();
    },
    'pos-cash': (target) => {
      const pos = P.app.ui.pos;
      const amount = target.dataset.amount === 'exact' ? P.app.posTotals().totals.total : num(target.dataset.amount);
      pos.cashReceived = amount;
      const inputEl = P.app.el('pos-cash-input');
      if (inputEl) inputEl.value = amount ? H.moneyInput(amount) : '';
      A.updatePosTotals();
    },
    'pos-checkout': () => A.checkout(),
    'receipt-print': (target) => A.printReceipt(P.saleById(target.dataset.id)),

    /* products */
    'product-new': () => openProductForm(null),
    'product-edit': (target) => openProductForm(target.dataset.id),
    'product-delete': async (target) => {
      const product = P.productById(target.dataset.id);
      if (!product) return;
      const ok = await A.askConfirm('Delete “' + product.name + '” from the catalogue? Past sales keep their record.', {
        title: 'Delete product?',
      });
      if (!ok) return;
      db.products = db.products.filter((p) => p.id !== product.id);
      P.save();
      A.refreshView();
      A.toast('Product deleted.', 'success');
    },

    /* categories */
    'category-new': () => openCategoryForm(null),
    'category-edit': (target) => openCategoryForm(target.dataset.id),
    'category-delete': async (target) => {
      const category = P.categoryById(target.dataset.id);
      if (!category) return;
      const used = db.products.filter((p) => p.categoryId === category.id).length;
      if (used) return A.toast('Move or delete the ' + used + ' product(s) in this category first.', 'error');
      const ok = await A.askConfirm('Delete the “' + category.name + '” category?', { title: 'Delete category?' });
      if (!ok) return;
      db.categories = db.categories.filter((c) => c.id !== category.id);
      P.save();
      A.refreshView();
      A.toast('Category deleted.', 'success');
    },

    /* inventory */
    'inv-tab': (target) => {
      P.app.ui.inventoryTab = target.dataset.tab;
      A.renderView('inventory');
    },
    'inv-in': () => {
      P.app.ui.inventoryTab = 'in';
      A.renderView('inventory');
    },

    /* orders */
    'order-view': (target) => openOrder(target.dataset.id),
    'order-pay': (target) => openSalePayment(target.dataset.id),
    'order-refund': (target) => refundOrder(target.dataset.id),
    'orders-export': () => exportOrders(),
  });

  Object.assign(P.actions, {
    'form:product': (form) => saveProduct(form),
    'form:category': (form) => saveCategory(form),
    'form:stock-in': (form) => stockIn(form),
    'form:stock-out': (form) => stockOut(form),
    'form:sale-payment': (form) => applySalePayment(form),
  });

  P.app.openProductForm = openProductForm;
  P.app.openCategoryForm = openCategoryForm;
  P.app.openSalePayment = openSalePayment;
  P.app.exportOrders = exportOrders;
  P.app.qs = A.qs;
})();
