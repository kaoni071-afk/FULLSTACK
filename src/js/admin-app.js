/* ============================================================
   Ny Mart POS — core app: shell, auth, routing, POS, receipts
   ============================================================ */
(function () {
  'use strict';

  const P = window.POS;
  const H = P.helpers;
  const db = P.db;
  const { esc, money, round2, num, numFmt, initials, fmtDateTime, todayKey, dateKeyOf } = P;

  const ui = (P.ui = {
    productFilter: {},
    inventoryTab: 'in',
    employeeTab: 'team',
    attDate: todayKey(),
    attLastScan: null,
    expenseTab: 'overview',
    report: { tab: 'daily', from: todayKey().slice(0, 7) + '-01', to: todayKey() },
    pos: {
      cart: [],
      customerId: '',
      discountType: 'percent',
      discountValue: 0,
      method: 'cash',
      status: 'paid',
      cashReceived: 0,
      query: '',
      category: '',
    },
    posNewCustomer: false,
  });

  P.actions = P.actions || {};

  const el = (id) => document.getElementById(id);
  const qs = (sel, root) => (root || document).querySelector(sel);
  const qsa = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const loginScreen = el('login-screen');
  const app = el('app');
  const viewRoot = el('view-root');
  const navEl = el('main-nav');
  const modal = el('modal');
  const confirmDialog = el('confirm-dialog');
  const toastRegion = el('toast-region');
  const printArea = el('print-area');
  const appMain = qs('.app-main');
  const sidebar = el('sidebar');
  const sidebarOverlay = el('sidebar-overlay');

  let confirmResolver = null;
  let renderedKey = null;
  let started = false;

  /* ---------------- toast ---------------- */
  function toast(message, type, ms) {
    const kind = type || 'info';
    const node = document.createElement('div');
    node.className = 'toast toast--' + kind;
    node.setAttribute('role', 'status');
    node.innerHTML =
      P.icon(kind === 'error' ? 'close' : kind === 'success' ? 'check' : 'bell') + '<span>' + esc(message) + '</span>';
    toastRegion.appendChild(node);
    requestAnimationFrame(() => node.classList.add('is-in'));
    setTimeout(() => {
      node.classList.remove('is-in');
      setTimeout(() => node.remove(), 240);
    }, ms || 3200);
  }
  P.toast = toast;

  /* ---------------- confirm ---------------- */
  function askConfirm(message, opts) {
    const o = opts || {};
    if (confirmResolver) {
      confirmResolver(false);
      confirmResolver = null;
    }
    return new Promise((resolve) => {
      confirmResolver = resolve;
      el('confirm-title').textContent = o.title || 'Are you sure?';
      el('confirm-message').textContent = message;
      const ok = el('confirm-ok');
      ok.textContent = o.confirmLabel || 'Delete';
      ok.className = 'btn ' + (o.danger === false ? 'btn--primary' : 'btn--danger');
      el('confirm-cancel').textContent = o.cancelLabel || 'Cancel';
      if (!confirmDialog.open) confirmDialog.showModal();
    });
  }
  function settleConfirm(value) {
    if (!confirmResolver) return;
    const resolve = confirmResolver;
    confirmResolver = null;
    if (confirmDialog.open) confirmDialog.close();
    resolve(value);
  }

  /* ---------------- modal ---------------- */
  function openModal(o) {
    modal.className = 'modal-sheet' + (o.wide ? ' modal-sheet--wide' : '') + (o.small ? ' modal-sheet--sm' : '');
    modal.innerHTML =
      '<div class="modal-head"><div><p class="eyebrow">' +
      esc(o.eyebrow || 'Ny Mart') +
      '</p><h2>' +
      esc(o.title || '') +
      '</h2></div><button class="icon-btn modal-x" type="button" data-action="modal-close" aria-label="Close dialog">' +
      P.icon('close') +
      '</button></div><div class="modal-body">' +
      (o.body || '') +
      '</div>';
    if (!modal.open) modal.showModal();
    const body = qs('.modal-body', modal);
    if (body) body.scrollTop = 0;
  }
  function closeModal() {
    if (modal.open) modal.close();
  }

  /* ---------------- misc helpers ---------------- */
  function formValues(form) {
    const out = {};
    Array.from(form.elements).forEach((input) => {
      if (!input.name) return;
      if (input.type === 'checkbox') out[input.name] = input.checked;
      else if (input.type === 'radio') {
        if (input.checked) out[input.name] = input.value;
      } else if (input.tagName === 'SELECT' && input.multiple) {
        out[input.name] = Array.from(input.selectedOptions).map((op) => op.value);
      } else out[input.name] = input.value;
    });
    return out;
  }

  function roleLabel(role) {
    return { admin: 'Administrator', manager: 'Manager', cashier: 'Cashier' }[role] || role;
  }
  function currentKey() {
    const key = location.hash.replace(/^#\/?/, '').split('?')[0];
    return P.MODULES.some((m) => m.key === key) ? key : null;
  }
  function navigate(key) {
    if (location.hash === '#/' + key) renderApp();
    else location.hash = '#/' + key;
  }
  function closeSidebar() {
    if (sidebar) sidebar.classList.remove('is-open');
    if (sidebarOverlay) sidebarOverlay.classList.remove('is-open');
    document.body.classList.remove('nav-open');
  }

  function showLogin() {
    app.hidden = true;
    loginScreen.hidden = false;
    document.body.classList.add('mode-login');
    const input = el('login-user');
    if (input) setTimeout(() => input.focus(), 60);
  }
  function showApp() {
    loginScreen.hidden = true;
    app.hidden = false;
    document.body.classList.remove('mode-login');
  }

  /* ---------------- shell rendering ---------------- */
  function renderApp() {
    const user = P.auth.current();
    if (!user) {
      showLogin();
      return;
    }
    let key = currentKey();
    if (!key || !P.auth.can(user, key)) {
      key = P.auth.landing(user);
      history.replaceState(null, '', '#/' + key);
    }
    renderNav(key);
    renderTopbar(user, key);
    renderView(key);
    closeSidebar();
  }

  function renderNav(activeKey) {
    const user = P.auth.current();
    if (!user) return;
    const groups = [];
    P.MODULES.forEach((m) => {
      if (!groups.includes(m.group)) groups.push(m.group);
    });
    const low = P.lowStock().length;
    navEl.innerHTML = groups
      .map((group) => {
        const items = P.MODULES.filter((m) => m.group === group && P.auth.can(user, m.key));
        if (!items.length) return '';
        return (
          '<p class="nav-label">' +
          esc(group) +
          '</p>' +
          items
            .map(
              (m) =>
                '<a class="nav-link' +
                (m.key === activeKey ? ' is-active' : '') +
                '" href="#/' +
                m.key +
                '"' +
                (m.key === activeKey ? ' aria-current="page"' : '') +
                '>' +
                P.icon(m.icon) +
                '<span>' +
                esc(m.label) +
                '</span>' +
                (m.key === 'inventory' && low ? '<span class="nav-badge">' + low + '</span>' : '') +
                '</a>'
            )
            .join('')
        );
      })
      .join('');
  }

  function renderTopbar(user, key) {
    const module = P.MODULES.find((m) => m.key === key) || P.MODULES[0];
    const low = P.lowStock();
    el('sidebar-store').textContent = db.settings.storeName;
    el('sidebar-tagline').textContent = db.settings.storeTagline;
    el('sidebar-user-name').textContent = user.name;
    el('sidebar-user-role').textContent = roleLabel(user.role);
    el('sidebar-avatar').textContent = initials(user.name);
    el('topbar-avatar').textContent = initials(user.name);
    el('topbar-user-name').textContent = user.name.split(' ')[0];
    el('topbar-user-role').textContent = roleLabel(user.role);
    el('crumb-store').textContent = db.settings.storeName;
    el('crumb-page').textContent = module.label;
    el('topbar-date').textContent = H.nowLabel();
    const count = el('lowstock-count');
    count.textContent = low.length;
    count.hidden = low.length === 0;

    el('lowstock-list').innerHTML = low.length
      ? low
          .slice(0, 6)
          .map(
            (p) =>
              '<a class="low-item" href="#/inventory"><span class="low-emoji">' +
              esc(p.emoji || '📦') +
              '</span><span class="low-main"><strong>' +
              esc(p.name) +
              '</strong><small>' +
              num(p.stock) +
              ' left · reorder at ' +
              num(p.reorderLevel) +
              '</small></span><span class="low-cta">Restock</span></a>'
          )
          .join('')
      : '<div class="low-empty"><span>✓</span><p>All products are above their reorder level.</p></div>';

    const themeBtn = el('theme-toggle');
    if (themeBtn) {
      themeBtn.setAttribute('aria-pressed', P.theme.get() === 'light' ? 'true' : 'false');
      themeBtn.setAttribute('aria-label', P.theme.get() === 'light' ? 'Switch to dark mode' : 'Switch to light mode');
    }
    document.title = module.label + ' — ' + db.settings.storeName;
  }

  function renderView(key) {
    const module = P.MODULES.find((m) => m.key === key);
    if (!module || !P.views[key]) {
      viewRoot.innerHTML = '<div class="empty-state"><h3>Coming soon</h3><p>This module is not available yet.</p></div>';
      return;
    }
    viewRoot.innerHTML = P.views[key]();
    if (renderedKey !== key) {
      window.scrollTo({ top: 0 });
      if (appMain) appMain.scrollTop = 0;
      renderedKey = key;
    }
    if (key === 'pos') renderPosCart();
    applyFilters();
  }

  function refreshView() {
    const key = currentKey();
    if (!key || !P.auth.current()) return;
    renderView(key);
    renderNav(key);
  }

  function applyFilters() {
    qsa('[data-filter-table]').forEach((table) => {
      const name = table.dataset.filterTable;
      const controls = qsa('[data-filter-for="' + name + '"]');
      const values = {};
      controls.forEach((c) => {
        values[c.dataset.filterKey] = String(c.value || '').toLowerCase();
      });
      const rows = Array.from(table.tBodies[0] ? table.tBodies[0].rows : []);
      let visible = 0;
      rows.forEach((row) => {
        let ok = true;
        Object.keys(values).forEach((key) => {
          const val = values[key];
          if (!val) return;
          if (key === 'q') {
            if (!String(row.dataset.search || '').includes(val)) ok = false;
          } else if (String(row.dataset[key] || '').toLowerCase().indexOf(val) === -1) {
            ok = false;
          }
        });
        row.hidden = !ok;
        if (ok) visible += 1;
      });
      const empty = qs('[data-filter-empty="' + name + '"]');
      if (empty) empty.hidden = visible > 0;
    });
  }

  /* ---------------- POS ---------------- */
  function cartLines() {
    return ui.pos.cart
      .map((line) => {
        const product = P.productById(line.productId);
        return product
          ? { productId: product.id, name: product.name, qty: line.qty, price: num(product.price), cost: num(product.cost), stock: num(product.stock) }
          : null;
      })
      .filter(Boolean);
  }
  function posTotals() {
    const items = cartLines();
    const totals = P.calcTotals(items, ui.pos.discountType, ui.pos.discountValue, db.settings.taxRate);
    return { items, totals };
  }

  function addToCart(id) {
    const product = P.productById(id);
    if (!product) return;
    const stock = num(product.stock);
    if (stock <= 0) {
      toast('That product is out of stock.', 'error');
      return;
    }
    const line = ui.pos.cart.find((l) => l.productId === id);
    if (line) {
      if (line.qty + 1 > stock) {
        toast('Only ' + stock + ' in stock.', 'warn');
        return;
      }
      line.qty += 1;
    } else {
      ui.pos.cart.push({ productId: id, qty: 1 });
    }
    renderPosCart();
  }

  function renderPosCart() {
    if (currentKey() !== 'pos') return;
    const pos = ui.pos;
    const { items, totals } = posTotals();
    const count = items.reduce((sum, i) => sum + i.qty, 0);
    const countEl = el('pos-cart-count');
    if (countEl) countEl.textContent = count;

    const box = el('pos-cart-items');
    if (!box) return;
    if (!items.length) {
      box.innerHTML =
        '<div class="cart-empty"><span aria-hidden="true">🛒</span><p>Cart is empty</p><small>Tap a product to start a sale, or scan a barcode.</small></div>';
    } else {
      box.innerHTML = items
        .map(
          (item) =>
            '<div class="cart-item"><span class="cart-thumb" aria-hidden="true">' +
            esc((P.productById(item.productId) || {}).emoji || '📦') +
            '</span><div class="cart-main"><strong>' +
            esc(item.name) +
            '</strong><small>' +
            money(item.price) +
            ' each</small></div><div class="stepper"><button type="button" data-action="pos-dec" data-id="' +
            esc(item.productId) +
            '" aria-label="Decrease quantity">−</button><span>' +
            item.qty +
            '</span><button type="button" data-action="pos-inc" data-id="' +
            esc(item.productId) +
            '" aria-label="Increase quantity">+</button></div><strong class="cart-line-total">' +
            money(item.price * item.qty) +
            '</strong><button class="cart-remove" type="button" data-action="pos-remove" data-id="' +
            esc(item.productId) +
            '" aria-label="Remove ' +
            esc(item.name) +
            '">×</button></div>'
        )
        .join('');
    }

    const select = el('pos-customer');
    if (select) select.value = pos.customerId || '';

    const summary = el('pos-summary');
    if (summary) summary.innerHTML = posSummaryHTML(totals, items);
    updatePosTotals();
  }

  function posSummaryHTML(totals, items) {
    const pos = ui.pos;
    const isCash = pos.method === 'cash' && pos.status === 'paid';
    const methodBtn = (m) =>
      '<button type="button" class="pay-method' +
      (pos.method === m ? ' is-active' : '') +
      '" data-action="pos-method" data-method="' +
      m +
      '" aria-pressed="' +
      (pos.method === m) +
      '"><span class="pay-emoji">' +
      ({ cash: '💵', qr: '🔳', aba: '🏦', acleda: '🏛️' }[m] || '💵') +
      '</span><span>' +
      ({ cash: 'Cash', qr: 'QR', aba: 'ABA', acleda: 'ACLEDA' }[m] || m) +
      '</span></button>';
    return (
      '<div class="summary-lines">' +
      '<div class="summary-line"><span>Subtotal</span><strong id="pos-subtotal-value">' +
      money(totals.subtotal) +
      '</strong></div>' +
      '<div class="summary-line summary-line--discount"><span>Discount</span><div class="discount-inline"><select data-pos-discount-type aria-label="Discount type"><option value="percent"' +
      (pos.discountType === 'percent' ? ' selected' : '') +
      '>%</option><option value="amount"' +
      (pos.discountType === 'amount' ? ' selected' : '') +
      '>$</option></select><input type="number" min="0" step="0.01" data-pos-discount value="' +
      esc(pos.discountValue || '') +
      '" placeholder="0" aria-label="Discount value" /></div></div>' +
      (totals.tax > 0
        ? '<div class="summary-line"><span>Tax (' + esc(db.settings.taxRate) + '%)</span><strong id="pos-tax-value">' + money(totals.tax) + '</strong></div>'
        : '') +
      '<div class="summary-line summary-line--total"><span>Total</span><strong id="pos-total-value">' +
      money(totals.total) +
      '</strong></div></div>' +
      '<div class="pay-label">Payment method</div><div class="pay-methods">' +
      methodBtn('cash') +
      methodBtn('qr') +
      methodBtn('aba') +
      methodBtn('acleda') +
      '</div>' +
      '<label class="field field--tight"><span>Payment status</span><select data-pos-status><option value="paid"' +
      (pos.status === 'paid' ? ' selected' : '') +
      '>Paid now</option><option value="pending"' +
      (pos.status === 'pending' ? ' selected' : '') +
      '>Pay later (record debt)</option></select></label>' +
      (isCash
        ? '<div class="cash-box"><label class="field field--tight"><span>Cash received</span><input id="pos-cash-input" type="number" min="0" step="0.01" data-pos-cash value="' +
          esc(pos.cashReceived ? H.moneyInput(pos.cashReceived) : '') +
          '" placeholder="0.00" /></label><div class="quick-cash">' +
          '<button type="button" data-action="pos-cash" data-amount="1">$1</button>' +
          '<button type="button" data-action="pos-cash" data-amount="5">$5</button>' +
          '<button type="button" data-action="pos-cash" data-amount="10">$10</button>' +
          '<button type="button" data-action="pos-cash" data-amount="20">$20</button>' +
          '<button type="button" data-action="pos-cash" data-amount="exact">Exact</button></div>' +
          '<div class="change-line" id="pos-change-line">Change <strong id="pos-change-value">' +
          money(Math.max(0, num(pos.cashReceived) - totals.total)) +
          '</strong></div></div>'
        : '') +
      '<button class="btn btn--primary btn--full btn--lg pos-charge" type="button" data-action="pos-checkout"' +
      (items.length ? '' : ' disabled') +
      '>' +
      (pos.status === 'paid'
        ? 'Charge <span id="pos-charge-amount">' + money(totals.total) + '</span>'
        : 'Save unpaid sale <span id="pos-charge-amount">' + money(totals.total) + '</span>') +
      '</button>' +
      '<p class="pos-note">' + P.icon('check') + ' Stock and reports update automatically.</p>'
    );
  }

  function updatePosTotals() {
    const { totals } = posTotals();
    const set = (id, value) => {
      const node = el(id);
      if (node) node.textContent = value;
    };
    set('pos-total-value', money(totals.total));
    set('pos-subtotal-value', money(totals.subtotal));
    set('pos-tax-value', money(totals.tax));
    set('pos-charge-amount', money(totals.total));
    const change = num(ui.pos.cashReceived) - totals.total;
    const changeLine = el('pos-change-line');
    set('pos-change-value', money(Math.max(0, change)));
    if (changeLine) {
      changeLine.classList.toggle('is-short', change < -0.001);
      const label = changeLine.firstChild;
      if (label) label.textContent = change < -0.001 ? 'Short by ' : 'Change ';
    }
    const btn = qs('[data-action="pos-checkout"]');
    if (btn) btn.disabled = ui.pos.cart.length === 0;
  }

  function checkout() {
    const pos = ui.pos;
    if (!pos.cart.length) {
      toast('Add a product to the cart first.', 'warn');
      return;
    }
    const { items, totals } = posTotals();
    for (const item of items) {
      const product = P.productById(item.productId);
      if (!product || num(product.stock) < item.qty) {
        toast('Not enough stock for ' + item.name + '.', 'error');
        return;
      }
    }
    const user = P.auth.current();
    const paidNow = pos.status === 'paid';
    if (paidNow && pos.method === 'cash' && num(pos.cashReceived) < totals.total - 0.001) {
      toast('Cash received is less than the total.', 'error');
      return;
    }
    const received = paidNow ? (pos.method === 'cash' ? num(pos.cashReceived) : totals.total) : 0;
    const change = paidNow && pos.method === 'cash' ? round2(Math.max(0, received - totals.total)) : 0;
    const customer = pos.customerId ? P.customerById(pos.customerId) : null;
    const employee = db.employees.find((e) => e.name === user.name) || db.employees[0] || null;
    const sale = {
      id: H.uid('sale'),
      invoice: P.nextInvoice(),
      items,
      subtotal: totals.subtotal,
      discountType: pos.discountType,
      discountValue: pos.discountValue,
      discount: totals.discount,
      tax: totals.tax,
      total: totals.total,
      cogs: totals.cogs,
      profit: totals.profit,
      method: pos.method,
      status: paidNow ? 'paid' : 'pending',
      paid: paidNow ? totals.total : 0,
      received,
      change,
      customerId: customer ? customer.id : null,
      employeeId: employee ? employee.id : null,
      createdAt: new Date().toISOString(),
      note: '',
    };
    db.sales.unshift(sale);
    items.forEach((item) => {
      const product = P.productById(item.productId);
      product.stock = round2(num(product.stock) - item.qty);
      P.addMove(product.id, 'sale', -item.qty, sale.invoice, user.id, item.cost);
    });
    if (customer && paidNow) customer.points = num(customer.points) + Math.floor(totals.total);
    P.save();
    ui.pos.cart = [];
    pos.cashReceived = 0;
    pos.discountValue = 0;
    pos.discountType = 'percent';
    pos.status = 'paid';
    pos.customerId = '';
    renderView('pos');
    renderNav('pos');
    openReceipt(sale);
    toast('Sale completed — ' + money(sale.total), 'success');
    const low = items
      .map((item) => P.productById(item.productId))
      .filter((product) => product && num(product.stock) <= num(product.reorderLevel));
    if (low.length) {
      setTimeout(() => toast('Low stock: ' + low.map((p) => p.name).join(', '), 'warn', 5200), 500);
    }
  }

  function openReceipt(sale) {
    openModal({
      eyebrow: 'Sale complete',
      title: sale.invoice,
      body:
        '<div class="receipt-shell">' +
        P.receiptHTML(sale) +
        '<div class="receipt-actions"><button class="btn btn--outline" type="button" data-action="modal-close">Close</button><button class="btn btn--primary" type="button" data-action="receipt-print" data-id="' +
        esc(sale.id) +
        '">' +
        P.icon('print') +
        ' Print receipt</button></div></div>',
    });
  }

  function printHTML(html) {
    printArea.innerHTML = html;
    document.body.classList.add('is-printing');
    setTimeout(() => {
      window.print();
      setTimeout(() => document.body.classList.remove('is-printing'), 300);
    }, 40);
  }

  function printReceipt(sale) {
    if (!sale) return;
    printHTML(P.receiptHTML(sale, true));
  }

  /* ---------------- auth ---------------- */
  function loginFromForm(event) {
    event.preventDefault();
    const username = el('login-user').value.trim();
    const password = el('login-pass').value;
    const errorEl = el('login-error');
    const result = P.auth.login(username, password);
    if (!result.ok) {
      errorEl.textContent = result.error;
      errorEl.hidden = false;
      el('login-pass').select();
      return;
    }
    errorEl.hidden = true;
    el('login-pass').value = '';
    showApp();
    navigate(P.auth.landing(result.user));
    toast('Welcome back, ' + result.user.name.split(' ')[0] + '.', 'success');
  }

  function logout() {
    P.auth.logout();
    ui.pos.cart = [];
    ui.pos.customerId = '';
    closeModal();
    closeSidebar();
    history.replaceState(null, '', location.pathname + location.search);
    started = false;
    showLogin();
  }

  /* ---------------- global events ---------------- */
  function bindEvents() {
    el('login-form').addEventListener('submit', loginFromForm);
    el('login-show').addEventListener('click', () => {
      const pass = el('login-pass');
      const showing = pass.type === 'text';
      pass.type = showing ? 'password' : 'text';
      el('login-show').textContent = showing ? 'Show' : 'Hide';
      el('login-show').setAttribute('aria-pressed', showing ? 'false' : 'true');
    });
    qsa('[data-demo-user]').forEach((button) => {
      button.addEventListener('click', () => {
        el('login-user').value = button.dataset.demoUser;
        el('login-pass').value = button.dataset.demoPass;
        el('login-pass').focus();
      });
    });

    el('logout-btn').addEventListener('click', logout);
    el('sidebar-toggle').addEventListener('click', () => {
      const open = !sidebar.classList.contains('is-open');
      sidebar.classList.toggle('is-open', open);
      sidebarOverlay.classList.toggle('is-open', open);
      document.body.classList.toggle('nav-open', open);
      el('sidebar-toggle').setAttribute('aria-expanded', String(open));
    });
    sidebarOverlay.addEventListener('click', closeSidebar);
    navEl.addEventListener('click', (event) => {
      if (event.target.closest('a')) closeSidebar();
    });

    el('lowstock-btn').addEventListener('click', (event) => {
      event.stopPropagation();
      const wrap = el('lowstock-wrap');
      const open = !wrap.classList.contains('is-open');
      wrap.classList.toggle('is-open', open);
      el('lowstock-btn').setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', (event) => {
      const wrap = el('lowstock-wrap');
      if (wrap && !wrap.contains(event.target)) {
        wrap.classList.remove('is-open');
        el('lowstock-btn').setAttribute('aria-expanded', 'false');
      }
    });

    el('theme-toggle').addEventListener('click', () => {
      P.theme.toggle();
      const user = P.auth.current();
      if (user) renderTopbar(user, currentKey() || P.auth.landing(user));
      if (currentKey() === 'settings') renderView('settings');
    });

    confirmDialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      settleConfirm(false);
    });
    confirmDialog.addEventListener('close', () => settleConfirm(false));
    el('confirm-ok').addEventListener('click', () => settleConfirm(true));
    el('confirm-cancel').addEventListener('click', () => settleConfirm(false));

    modal.addEventListener('click', (event) => {
      if (event.target === modal) closeModal();
    });

    document.addEventListener('click', (event) => {
      const categoryBtn = event.target.closest('[data-pos-category]');
      if (categoryBtn) {
        ui.pos.category = categoryBtn.dataset.posCategory || '';
        qsa('[data-pos-category]').forEach((chip) => {
          chip.classList.toggle('is-active', (chip.dataset.posCategory || '') === ui.pos.category);
        });
        const grid = el('pos-products');
        if (grid) grid.innerHTML = P.posProductsHTML();
        return;
      }
      const target = event.target.closest('[data-action]');
      if (!target) return;
      const action = target.dataset.action;
      const handler = P.actions[action];
      if (!handler) return;
      event.preventDefault();
      try {
        const result = handler(target, event);
        if (result && typeof result.catch === 'function') {
          result.catch((error) => {
            console.error(error);
            toast('Something went wrong. Please try again.', 'error');
          });
        }
      } catch (error) {
        console.error(error);
        toast('Something went wrong. Please try again.', 'error');
      }
    });

    document.addEventListener('submit', (event) => {
      const form = event.target.closest('form[data-form]');
      if (!form) return;
      event.preventDefault();
      const handler = P.actions['form:' + form.dataset.form];
      if (!handler) return;
      try {
        const result = handler(form, event);
        if (result && typeof result.catch === 'function') {
          result.catch((error) => {
            console.error(error);
            toast('Could not save that change.', 'error');
          });
        }
      } catch (error) {
        console.error(error);
        toast('Could not save that change.', 'error');
      }
    });

    document.addEventListener('input', (event) => {
      const input = event.target;
      if (input.matches('[data-filter-for]')) applyFilters();
      if (input.matches('[data-pos-search]')) {
        ui.pos.query = input.value;
        const grid = el('pos-products');
        if (grid) grid.innerHTML = P.posProductsHTML();
      }
      if (input.matches('[data-pos-discount]')) {
        ui.pos.discountValue = num(input.value);
        updatePosTotals();
      }
      if (input.matches('[data-pos-cash]')) {
        ui.pos.cashReceived = num(input.value);
        updatePosTotals();
      }
    });

    document.addEventListener('change', async (event) => {
      const input = event.target;
      if (input.matches('[data-filter-for]')) applyFilters();
      if (input.matches('[data-pos-customer]')) {
        ui.pos.customerId = input.value;
        updatePosTotals();
      }
      if (input.matches('[data-pos-discount-type]')) {
        ui.pos.discountType = input.value;
        updatePosTotals();
      }
      if (input.matches('[data-pos-status]')) {
        ui.pos.status = input.value;
        renderPosCart();
      }
      if (input.matches('[data-att-date]')) {
        ui.attDate = input.value || todayKey();
        renderView('employees');
      }
      if (input.matches('[data-report-from]')) ui.report.from = input.value;
      if (input.matches('[data-report-to]')) ui.report.to = input.value;
      if (input.matches('[data-image-input]')) {
        const file = input.files && input.files[0];
        if (!file) return;
        const form = input.closest('form');
        try {
          const data = await H.resizeImage(file, 900);
          if (form && form.elements.imageData) form.elements.imageData.value = data;
          const preview = form && form.querySelector('#image-preview');
          if (preview) preview.innerHTML = '<img src="' + data + '" alt="Product preview" />';
          toast('Image ready — save to apply.', 'success', 1800);
        } catch (error) {
          toast(error.message || 'Could not read that image.', 'error');
        }
      }
      if (input.matches('[data-perm-role]') && P.actions['perm:toggle']) {
        P.actions['perm:toggle'](input);
      }
      if (input.id === 'backup-file' && P.actions['backup:file']) {
        P.actions['backup:file'](input);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeSidebar();
        const wrap = el('lowstock-wrap');
        if (wrap) wrap.classList.remove('is-open');
        if (modal.open && !confirmDialog.open) closeModal();
      }
      if (event.key === 'F2' && currentKey() === 'pos') {
        event.preventDefault();
        const search = el('pos-search');
        if (search) search.focus();
      }
      if (event.key === 'Enter' && event.target.matches('[data-pos-search]')) {
        const value = String(event.target.value || '').trim().toLowerCase();
        if (!value) return;
        const match = db.products.find((p) => String(p.barcode).toLowerCase() === value || String(p.sku).toLowerCase() === value);
        if (match) {
          event.preventDefault();
          addToCart(match.id);
          event.target.value = '';
          ui.pos.query = '';
          const grid = el('pos-products');
          if (grid) grid.innerHTML = P.posProductsHTML();
          toast(match.name + ' added', 'success', 1400);
        }
      }
    });

    window.addEventListener('hashchange', () => {
      if (!P.auth.current()) return;
      renderApp();
    });
    window.addEventListener('afterprint', () => document.body.classList.remove('is-printing'));
  }

  /* ---------------- expose ---------------- */
  P.app = {
    ui,
    toast,
    askConfirm,
    openModal,
    closeModal,
    formValues,
    roleLabel,
    navigate,
    renderApp,
    renderView,
    refreshView,
    applyFilters,
    renderPosCart,
    addToCart,
    posTotals,
    updatePosTotals,
    checkout,
    openReceipt,
    printHTML,
    printReceipt,
    closeSidebar,
    currentKey,
    loginScreen,
    app,
    modal,
    el,
    qs,
    qsa,
  };

  function init() {
    P.theme.init();
    bindEvents();
    const user = P.auth.current();
    if (user) {
      showApp();
      renderApp();
    } else {
      showLogin();
    }
    const year = el('login-year');
    if (year) year.textContent = new Date().getFullYear();
    started = true;
  }

  init();
})();
