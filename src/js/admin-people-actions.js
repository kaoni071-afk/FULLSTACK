/* ============================================================
   Ny Mart POS — customers, suppliers, employees, money actions
   ============================================================ */
(function () {
  'use strict';

  const P = window.POS;
  const H = P.helpers;
  const db = P.db;
  const { esc, money, round2, num, uid, todayKey, dateKeyOf, fmtDate, fmtTime } = P;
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
  const formActions = (label) =>
    '<div class="form-actions field--full"><button class="btn btn--outline" type="button" data-action="modal-close">Cancel</button><button class="btn btn--primary" type="submit">' +
    esc(label) +
    '</button></div>';

  const categoryOptions = ['Wages', 'Rent', 'Utilities', 'Supplies', 'Transport', 'Marketing', 'Other'];
  const incomeCategories = ['Other income', 'Supplier income', 'Bottle returns', 'Service income'];
  const methods = [['cash', 'Cash'], ['qr', 'QR Code'], ['aba', 'ABA Bank'], ['acleda', 'ACLEDA']];

  /* ---------------- customers ---------------- */
  function openCustomerForm(id, source) {
    const c = id ? P.customerById(id) : null;
    const v = c || { name: '', phone: '', address: '', points: 0, note: '' };
    A.openModal({
      eyebrow: c ? 'Edit customer' : 'New customer',
      title: c ? c.name : 'Add a customer',
      body:
        '<form class="form-grid" data-form="customer" data-id="' + esc(c ? c.id : '') + '" novalidate>' +
        '<input type="hidden" name="source" value="' + esc(source || '') + '" />' +
        input('Full name', 'name', v.name, { required: true, full: true, placeholder: 'e.g. Sokha Chan' }) +
        input('Phone number', 'phone', v.phone, { placeholder: '012 345 678' }) +
        input('Membership points', 'points', v.points, { type: 'number', min: 0, step: 1 }) +
        input('Address', 'address', v.address, { full: true, placeholder: 'Street, district, city' }) +
        textarea('Note', 'note', v.note, { full: true, rows: 2, placeholder: 'Preferences, reminders…' }) +
        formActions(c ? 'Save customer' : 'Add customer') +
        '</form>',
    });
  }

  function saveCustomer(form) {
    const id = form.dataset.id || '';
    const v = A.formValues(form);
    const name = String(v.name || '').trim();
    if (!name) return A.toast('Customer name is required.', 'error');
    const data = {
      name,
      phone: String(v.phone || '').trim(),
      address: String(v.address || '').trim(),
      points: Math.max(0, Math.round(num(v.points))),
      note: String(v.note || '').trim(),
    };
    let customerId = id;
    if (id) {
      const customer = P.customerById(id);
      if (!customer) return;
      Object.assign(customer, data);
    } else {
      customerId = uid('cu');
      db.customers.push(Object.assign({ id: customerId }, data));
    }
    if (v.source === 'pos') {
      P.app.ui.pos.customerId = customerId;
      P.app.ui.posNewCustomer = false;
    }
    P.save();
    A.closeModal();
    A.refreshView();
    A.toast(id ? 'Customer updated.' : 'Customer added.', 'success');
  }

  function openCustomerDetail(id) {
    const customer = P.customerById(id);
    if (!customer) return A.toast('Customer not found.', 'error');
    A.openModal({
      eyebrow: 'Customer profile',
      title: customer.name,
      wide: true,
      body: P.customerDetailHTML(id),
    });
  }

  function openCustomerPoints(id) {
    const customer = P.customerById(id);
    if (!customer) return;
    A.openModal({
      eyebrow: 'Membership',
      title: 'Adjust points',
      small: true,
      body:
        '<form class="form-grid" data-form="customer-points" data-id="' + esc(id) + '" novalidate>' +
        '<p class="form-note field--full"><strong>' + esc(customer.name) + '</strong> currently has ' + num(customer.points) + ' points.</p>' +
        input('New points balance', 'points', customer.points, { type: 'number', min: 0, step: 1, required: true, full: true }) +
        formActions('Save points') +
        '</form>',
    });
  }

  function saveCustomerPoints(form) {
    const customer = P.customerById(form.dataset.id);
    if (!customer) return;
    const v = A.formValues(form);
    customer.points = Math.max(0, Math.round(num(v.points)));
    P.save();
    A.closeModal();
    A.refreshView();
    A.toast('Points updated.', 'success');
  }

  function openCustomerPayment(id) {
    const customer = P.customerById(id);
    if (!customer) return;
    const debt = P.customerDebt(id);
    if (debt <= 0) return A.toast('This customer has no outstanding balance.', 'info');
    A.openModal({
      eyebrow: 'Receive payment',
      title: customer.name,
      small: true,
      body:
        '<form class="form-grid" data-form="customer-payment" data-id="' + esc(id) + '" novalidate>' +
        '<p class="form-note field--full">Outstanding balance: <strong>' + money(debt) + '</strong></p>' +
        input('Amount received (USD)', 'amount', H.moneyInput(debt), { type: 'number', min: 0.01, step: 0.01, required: true, full: true }) +
        select('Method', 'method', 'cash', methods, { full: true }) +
        formActions('Record payment') +
        '</form>',
    });
  }

  function applyCustomerPayment(form) {
    const customer = P.customerById(form.dataset.id);
    if (!customer) return;
    const v = A.formValues(form);
    let remaining = round2(num(v.amount));
    if (remaining <= 0) return A.toast('Enter a valid amount.', 'error');
    const sales = db.sales
      .filter((s) => s.customerId === customer.id && s.status !== 'refunded' && num(s.total) - num(s.paid) > 0.001)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    let applied = 0;
    sales.forEach((sale) => {
      if (remaining <= 0) return;
      const balance = round2(num(sale.total) - num(sale.paid));
      const take = Math.min(remaining, balance);
      sale.paid = round2(num(sale.paid) + take);
      sale.method = v.method || sale.method;
      if (sale.paid >= num(sale.total) - 0.001) {
        sale.paid = num(sale.total);
        sale.status = 'paid';
      }
      remaining = round2(remaining - take);
      applied += take;
    });
    P.save();
    A.closeModal();
    A.refreshView();
    A.toast('Received ' + money(applied) + ' from ' + customer.name + '.', 'success');
  }

  async function deleteCustomer(id) {
    const customer = P.customerById(id);
    if (!customer) return;
    const sales = db.sales.filter((s) => s.customerId === id).length;
    if (sales) return A.toast('This customer has purchase history and cannot be deleted.', 'error');
    const ok = await A.askConfirm('Delete “' + customer.name + '” from the customer list?', { title: 'Delete customer?' });
    if (!ok) return;
    db.customers = db.customers.filter((c) => c.id !== id);
    P.save();
    A.refreshView();
    A.toast('Customer deleted.', 'success');
  }

  /* ---------------- suppliers ---------------- */
  function openSupplierForm(id) {
    const s = id ? P.supplierById(id) : null;
    const v = s || { name: '', phone: '', address: '', note: '' };
    A.openModal({
      eyebrow: s ? 'Edit supplier' : 'New supplier',
      title: s ? s.name : 'Add a supplier',
      body:
        '<form class="form-grid" data-form="supplier" data-id="' + esc(s ? s.id : '') + '" novalidate>' +
        input('Supplier name', 'name', v.name, { required: true, full: true, placeholder: 'e.g. Angkor Beverage Co.' }) +
        input('Phone number', 'phone', v.phone, { placeholder: '012 345 678' }) +
        input('Address', 'address', v.address, { full: true, placeholder: 'Street, market, city' }) +
        textarea('Note', 'note', v.note, { full: true, rows: 2, placeholder: 'Delivery schedule, terms…' }) +
        formActions(s ? 'Save supplier' : 'Add supplier') +
        '</form>',
    });
  }

  function saveSupplier(form) {
    const id = form.dataset.id || '';
    const v = A.formValues(form);
    const name = String(v.name || '').trim();
    if (!name) return A.toast('Supplier name is required.', 'error');
    const data = {
      name,
      phone: String(v.phone || '').trim(),
      address: String(v.address || '').trim(),
      note: String(v.note || '').trim(),
    };
    if (id) {
      const supplier = P.supplierById(id);
      if (!supplier) return;
      Object.assign(supplier, data);
    } else {
      db.suppliers.push(Object.assign({ id: uid('s') }, data));
    }
    P.save();
    A.closeModal();
    A.refreshView();
    A.toast(id ? 'Supplier updated.' : 'Supplier added.', 'success');
  }

  function openSupplierDetail(id) {
    const supplier = P.supplierById(id);
    if (!supplier) return A.toast('Supplier not found.', 'error');
    A.openModal({
      eyebrow: 'Supplier profile',
      title: supplier.name,
      wide: true,
      body: P.supplierDetailHTML(id),
    });
  }

  function openPurchaseForm(supplierId) {
    A.openModal({
      eyebrow: 'Supplier purchase',
      title: 'Record a purchase',
      body:
        '<form class="form-grid" data-form="purchase" novalidate>' +
        select('Supplier', 'supplierId', supplierId || '', [['', 'Choose a supplier']].concat(db.suppliers.map((s) => [s.id, s.name])), { full: true }) +
        select('Product', 'productId', '', [['', 'Choose a product']].concat(db.products.map((p) => [p.id, p.name + ' · ' + money(p.cost) + ' cost'])), { full: true }) +
        input('Quantity', 'qty', 10, { type: 'number', min: 1, step: 1, required: true }) +
        input('Unit cost (USD)', 'unitCost', '', { type: 'number', min: 0, step: 0.01, placeholder: 'Blank = current cost' }) +
        input('Purchase date', 'date', todayKey(), { type: 'date', required: true }) +
        input('Reference / note', 'note', '', { full: true, placeholder: 'Delivery note, invoice…' }) +
        '<label class="check field--full"><input type="checkbox" name="paid" checked /> <span>Paid in full now</span></label>' +
        formActions('Record purchase') +
        '</form>',
    });
  }

  function savePurchase(form) {
    const v = A.formValues(form);
    const supplier = P.supplierById(v.supplierId);
    const product = P.productById(v.productId);
    const qty = Math.round(num(v.qty));
    if (!supplier) return A.toast('Choose a supplier.', 'error');
    if (!product) return A.toast('Choose a product.', 'error');
    if (qty <= 0) return A.toast('Quantity must be at least 1.', 'error');
    const unitCost = v.unitCost === '' ? num(product.cost) : round2(num(v.unitCost));
    const total = round2(unitCost * qty);
    const purchase = {
      id: uid('pur'),
      invoice: P.nextPurchaseInvoice(),
      supplierId: supplier.id,
      productId: product.id,
      qty,
      unitCost,
      total,
      paid: v.paid ? total : 0,
      date: new Date((v.date || todayKey()) + 'T12:00:00').toISOString(),
      note: String(v.note || ''),
    };
    db.purchases.unshift(purchase);
    product.stock = round2(num(product.stock) + qty);
    if (v.unitCost !== '') product.cost = unitCost;
    P.addMove(product.id, 'in', qty, purchase.invoice, (P.auth.current() || {}).id, unitCost);
    P.save();
    A.closeModal();
    A.refreshView();
    A.toast('Purchase recorded — stock updated.', 'success');
  }

  function openSupplierPayment(id) {
    const supplier = P.supplierById(id);
    if (!supplier) return;
    const debt = P.supplierDebt(id);
    if (debt <= 0) return A.toast('This supplier has no outstanding balance.', 'info');
    A.openModal({
      eyebrow: 'Pay supplier',
      title: supplier.name,
      small: true,
      body:
        '<form class="form-grid" data-form="supplier-payment" data-id="' + esc(id) + '" novalidate>' +
        '<p class="form-note field--full">Outstanding payable: <strong>' + money(debt) + '</strong></p>' +
        input('Amount paid (USD)', 'amount', H.moneyInput(debt), { type: 'number', min: 0.01, step: 0.01, required: true, full: true }) +
        select('Method', 'method', 'cash', methods, { full: true }) +
        formActions('Record payment') +
        '</form>',
    });
  }

  function applySupplierPayment(form) {
    const supplier = P.supplierById(form.dataset.id);
    if (!supplier) return;
    const v = A.formValues(form);
    let remaining = round2(num(v.amount));
    if (remaining <= 0) return A.toast('Enter a valid amount.', 'error');
    const purchases = db.purchases
      .filter((p) => p.supplierId === supplier.id && num(p.total) - num(p.paid) > 0.001)
      .sort((a, b) => new Date(a.date) - new Date(b.date));
    let applied = 0;
    purchases.forEach((purchase) => {
      if (remaining <= 0) return;
      const balance = round2(num(purchase.total) - num(purchase.paid));
      const take = Math.min(remaining, balance);
      purchase.paid = round2(num(purchase.paid) + take);
      purchase.method = v.method || 'cash';
      remaining = round2(remaining - take);
      applied += take;
    });
    P.save();
    A.closeModal();
    A.refreshView();
    A.toast('Paid ' + money(applied) + ' to ' + supplier.name + '.', 'success');
  }

  async function deleteSupplier(id) {
    const supplier = P.supplierById(id);
    if (!supplier) return;
    if (P.supplierDebt(id) > 0) return A.toast('Settle this supplier’s balance before deleting.', 'error');
    const purchases = db.purchases.filter((p) => p.supplierId === id).length;
    if (purchases) return A.toast('This supplier has purchase history and cannot be deleted.', 'error');
    const ok = await A.askConfirm('Delete “' + supplier.name + '” from the supplier list?', { title: 'Delete supplier?' });
    if (!ok) return;
    db.suppliers = db.suppliers.filter((s) => s.id !== id);
    P.save();
    A.refreshView();
    A.toast('Supplier deleted.', 'success');
  }

  function openPurchasePayment(id) {
    const purchase = P.purchaseById(id);
    if (!purchase) return;
    const balance = round2(num(purchase.total) - num(purchase.paid));
    if (balance <= 0.001) return A.toast('This purchase is already settled.', 'info');
    A.openModal({
      eyebrow: 'Purchase payment',
      title: purchase.invoice,
      small: true,
      body:
        '<form class="form-grid" data-form="purchase-payment" data-id="' + esc(id) + '" novalidate>' +
        '<p class="form-note field--full">Outstanding balance: <strong>' + money(balance) + '</strong></p>' +
        input('Amount paid (USD)', 'amount', H.moneyInput(balance), { type: 'number', min: 0.01, step: 0.01, required: true, full: true }) +
        select('Method', 'method', purchase.method || 'cash', methods, { full: true }) +
        formActions('Record payment') +
        '</form>',
    });
  }

  function applyPurchasePayment(form) {
    const purchase = P.purchaseById(form.dataset.id);
    if (!purchase) return;
    const v = A.formValues(form);
    const amount = round2(Math.min(num(v.amount), num(purchase.total) - num(purchase.paid)));
    if (amount <= 0) return A.toast('Enter a valid amount.', 'error');
    purchase.paid = round2(num(purchase.paid) + amount);
    purchase.method = v.method || purchase.method || 'cash';
    P.save();
    A.closeModal();
    A.refreshView();
    A.toast('Supplier payment recorded.', 'success');
  }

  /* ---------------- employees ---------------- */
  function openEmployeeForm(id) {
    const e = id ? P.employeeById(id) : null;
    const v = e || { name: '', phone: '', role: 'Cashier', salary: '', startDate: todayKey(), active: true, badge: P.nextBadge() };
    A.openModal({
      eyebrow: e ? 'Edit employee' : 'New employee',
      title: e ? e.name : 'Add an employee',
      body:
        '<form class="form-grid" data-form="employee" data-id="' + esc(e ? e.id : '') + '" novalidate>' +
        input('Full name', 'name', v.name, { required: true, full: true }) +
        input('Phone', 'phone', v.phone, { placeholder: '012 345 678' }) +
        input('Badge code', 'badge', v.badge || '', { placeholder: 'NYM-1006' }) +
        select('Role', 'role', v.role, ['Owner', 'Manager', 'Cashier', 'Stock keeper']) +
        input('Monthly salary (USD)', 'salary', v.salary, { type: 'number', min: 0, step: 0.01, required: true }) +
        input('Start date', 'startDate', String(v.startDate || todayKey()).slice(0, 10), { type: 'date', required: true }) +
        input('Status', 'activeLabel', v.active === false ? 'Inactive' : 'Active', { placeholder: '' }) +
        '<label class="check field--full"><input type="checkbox" name="active"' + (v.active !== false ? ' checked' : '') + ' /> <span>Active employee</span></label>' +
        formActions(e ? 'Save employee' : 'Add employee') +
        '</form>',
    });
    const statusInput = A.qs('input[name="activeLabel"]', A.modal);
    if (statusInput) {
      statusInput.disabled = true;
      statusInput.value = v.active === false ? 'Inactive' : 'Active';
    }
  }

  function saveEmployee(form) {
    const id = form.dataset.id || '';
    const v = A.formValues(form);
    const name = String(v.name || '').trim();
    const salary = round2(num(v.salary));
    const existing = id ? P.employeeById(id) : null;
    const badge = P.normalizeBadge(v.badge) || (existing && existing.badge) || P.nextBadge();
    const badgeOwner = db.employees.find((employee) => employee.id !== id && P.normalizeBadge(employee.badge) === badge);
    if (!name) return A.toast('Employee name is required.', 'error');
    if (salary < 0) return A.toast('Salary cannot be negative.', 'error');
    if (badgeOwner) return A.toast('That badge code is already assigned to ' + badgeOwner.name + '.', 'error');
    const data = {
      name,
      phone: String(v.phone || '').trim(),
      badge,
      role: v.role || 'Cashier',
      salary,
      startDate: v.startDate || todayKey(),
      active: !!v.active,
    };
    if (id) {
      const employee = P.employeeById(id);
      if (!employee) return;
      Object.assign(employee, data);
    } else {
      db.employees.push(Object.assign({ id: uid('e') }, data));
    }
    P.save();
    A.closeModal();
    A.refreshView();
    A.toast(id ? 'Employee updated.' : 'Employee added.', 'success');
  }

  async function deleteEmployee(id) {
    const employee = P.employeeById(id);
    if (!employee) return;
    const ok = await A.askConfirm('Remove “' + employee.name + '” and their attendance records?', {
      title: 'Remove employee?',
      confirmLabel: 'Remove employee',
    });
    if (!ok) return;
    db.employees = db.employees.filter((e) => e.id !== id);
    db.attendance = db.attendance.filter((a) => a.employeeId !== id);
    P.save();
    A.refreshView();
    A.toast('Employee removed.', 'success');
  }

  function markAttendance(employeeId, status) {
    const date = P.app.ui.attDate || todayKey();
    const record = P.attendanceFor(employeeId, date);
    if (record) {
      record.status = status;
      if (status === 'absent' || status === 'leave') {
        delete record.checkIn;
        delete record.checkOut;
      }
    } else {
      db.attendance.push({ id: uid('att'), employeeId, date, status, hours: 8 });
    }
    P.save();
    A.renderView('employees');
  }

  /* ---------------- employee QR badges ---------------- */
  function employeeQrHTML(employee, extraClass) {
    const code = employee.badge || employee.id;
    const qr = P.qr.svg(code, { quiet: 4 });
    return (
      '<article class="qr-badge-card' + (extraClass ? ' ' + extraClass : '') + '">' +
      '<div class="qr-badge-head"><div><p class="eyebrow">' + esc(db.settings.storeName) + ' · Staff badge</p><h3>' + esc(employee.name) + '</h3><span class="qr-badge-role">' + esc(employee.role) + '</span></div><span class="qr-badge-mark" aria-hidden="true">NY</span></div>' +
      '<div class="qr-badge-qr">' + qr + '</div>' +
      '<strong class="qr-badge-id">' + esc(code) + '</strong>' +
      '<p class="qr-badge-hint">Scan at attendance to check in or out.</p>' +
      '</article>'
    );
  }

  function openEmployeeQr(id) {
    const employee = P.employeeById(id);
    if (!employee) return;
    if (!P.qr) return A.toast('QR generator is unavailable.', 'error');
    A.openModal({
      eyebrow: 'Attendance badge',
      title: employee.name,
      body:
        '<div class="qr-badge-wrap">' +
        employeeQrHTML(employee) +
        '<p class="qr-badge-note">Use the camera button on the attendance tab, or any QR scanner.</p>' +
        '<div class="form-actions"><button class="btn btn--outline" type="button" data-action="modal-close">Close</button><button class="btn btn--primary" type="button" data-action="employee-qr-print" data-id="' + esc(employee.id) + '">' + P.icon('print') + 'Print badge</button></div>' +
        '</div>',
    });
  }

  function printEmployeeQr(id) {
    const employee = P.employeeById(id);
    if (!employee || !P.qr) return;
    A.closeModal();
    A.printHTML(employeeQrHTML(employee, 'qr-badge-card--print'));
  }

  /* ---------------- scan to attendance ---------------- */
  const LATE_AFTER_MINUTES = 9 * 60;
  let cameraStream = null;
  let cameraFrame = 0;
  let cameraBusy = false;

  function scanStatus(date) {
    if (date !== todayKey()) return 'present';
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes() > LATE_AFTER_MINUTES ? 'late' : 'present';
  }

  function processAttendanceCode(rawCode) {
    const code = String(rawCode || '').trim();
    if (!code) {
      A.toast('Scan or enter a badge code first.', 'error');
      return false;
    }

    const employee = P.findEmployeeByCode(code);
    if (!employee) {
      A.toast('No employee matches “' + code + '”. Check the badge code.', 'error');
      return false;
    }
    if (employee.active === false) {
      A.toast(employee.name + ' is inactive and cannot check in.', 'error');
      return false;
    }

    const date = P.app.ui.attDate || todayKey();
    const now = new Date();
    let record = P.attendanceFor(employee.id, date);
    let action = 'in';

    if (!record) {
      record = { id: uid('att'), employeeId: employee.id, date, status: scanStatus(date), hours: 8, checkIn: now.toISOString() };
      db.attendance.push(record);
    } else if (!record.checkIn) {
      record.checkIn = now.toISOString();
      delete record.checkOut;
    } else if (!record.checkOut) {
      record.checkOut = now.toISOString();
      record.hours = Math.max(0, round2((new Date(record.checkOut) - new Date(record.checkIn)) / 3600000));
      action = 'out';
    } else {
      A.toast(employee.name + ' has already checked in and out on ' + fmtDate(date) + '.', 'info');
      return false;
    }

    if (action === 'in') record.status = scanStatus(date);
    P.save();
    P.app.ui.attLastScan = { employeeId: employee.id, action, at: now.toISOString(), date };
    A.renderView('employees');

    const input = A.qs('[data-att-scan]');
    if (input) input.focus();

    if (action === 'out') {
      A.toast(employee.name + ' checked out at ' + fmtTime(now) + '.', 'success');
    } else {
      A.toast(
        employee.name + ' checked in at ' + fmtTime(now) + (record.status === 'late' ? ' — marked late.' : '.'),
        record.status === 'late' ? 'info' : 'success'
      );
    }
    return true;
  }

  function stopCameraScan() {
    if (cameraFrame) cancelAnimationFrame(cameraFrame);
    cameraFrame = 0;
    cameraBusy = false;
    if (cameraStream) cameraStream.getTracks().forEach((track) => track.stop());
    cameraStream = null;
  }

  async function openCameraScan() {
    const input = A.qs('[data-att-scan]');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      A.toast('Camera scanning needs localhost or HTTPS. Use a scanner or type the badge code.', 'error');
      if (input) input.focus();
      return;
    }
    if (!('BarcodeDetector' in window)) {
      A.toast('This browser cannot scan with the camera. Use a USB/Bluetooth scanner or type the badge code.', 'error');
      if (input) input.focus();
      return;
    }

    stopCameraScan();
    A.openModal({
      eyebrow: 'Staff attendance',
      title: 'Scan employee badge',
      body:
        '<div class="att-camera">' +
        '<div class="att-camera-view"><video id="att-scan-video" playsinline muted></video><span class="att-camera-frame" aria-hidden="true"></span></div>' +
        '<p class="att-scan-help">Point the camera at an employee QR badge. Camera scanning needs a browser with BarcodeDetector support.</p>' +
        '<div class="form-actions"><button class="btn btn--outline" type="button" data-action="modal-close">Cancel</button></div>' +
        '</div>',
    });

    const video = A.qs('#att-scan-video', A.modal);
    try {
      cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      if (!A.modal.open) {
        stopCameraScan();
        return;
      }
      video.srcObject = cameraStream;
      await video.play();
    } catch (error) {
      stopCameraScan();
      A.closeModal();
      A.toast('Camera permission was denied or no camera was found.', 'error');
      return;
    }

    let detector;
    try {
      detector = new window.BarcodeDetector({ formats: ['qr_code', 'code_128', 'code_39', 'ean_13'] });
    } catch (error) {
      try {
        detector = new window.BarcodeDetector();
      } catch (fallbackError) {
        stopCameraScan();
        A.closeModal();
        A.toast('Camera scanning is not available in this browser.', 'error');
        return;
      }
    }

    let lastFrame = 0;
    const tick = async (timestamp) => {
      if (!cameraStream) return;
      if (timestamp - lastFrame > 220 && !cameraBusy && video.readyState >= 2) {
        lastFrame = timestamp;
        cameraBusy = true;
        try {
          const results = await detector.detect(video);
          if (results && results.length && results[0].rawValue) {
            const raw = results[0].rawValue;
            stopCameraScan();
            A.closeModal();
            processAttendanceCode(raw);
            return;
          }
        } catch (error) {
          /* Ignore frame-level detection errors and keep scanning. */
        } finally {
          cameraBusy = false;
        }
      }
      cameraFrame = requestAnimationFrame(tick);
    };
    cameraFrame = requestAnimationFrame(tick);
  }

  /* ---------------- expenses & income ---------------- */
  function openExpenseForm(id) {
    const x = id ? db.expenses.find((item) => item.id === id) : null;
    const v = x || { title: '', category: 'Supplies', amount: '', method: 'cash', date: todayKey(), note: '' };
    A.openModal({
      eyebrow: x ? 'Edit expense' : 'New expense',
      title: x ? x.title : 'Record an expense',
      body:
        '<form class="form-grid" data-form="expense" data-id="' + esc(x ? x.id : '') + '" novalidate>' +
        input('Description', 'title', v.title, { required: true, full: true, placeholder: 'e.g. Electricity bill' }) +
        select('Category', 'category', v.category, categoryOptions) +
        input('Amount (USD)', 'amount', v.amount, { type: 'number', min: 0.01, step: 0.01, required: true }) +
        select('Paid with', 'method', v.method, methods) +
        input('Date', 'date', String(v.date || todayKey()).slice(0, 10), { type: 'date', required: true }) +
        textarea('Note', 'note', v.note, { full: true, rows: 2 }) +
        formActions(x ? 'Save expense' : 'Add expense') +
        '</form>',
    });
  }

  function saveExpense(form) {
    const id = form.dataset.id || '';
    const v = A.formValues(form);
    const title = String(v.title || '').trim();
    const amount = round2(num(v.amount));
    if (!title) return A.toast('Expense description is required.', 'error');
    if (amount <= 0) return A.toast('Amount must be greater than zero.', 'error');
    const data = {
      title,
      category: v.category || 'Other',
      amount,
      method: v.method || 'cash',
      date: new Date((v.date || todayKey()) + 'T12:00:00').toISOString(),
      note: String(v.note || '').trim(),
    };
    if (id) {
      const expense = db.expenses.find((x) => x.id === id);
      if (!expense) return;
      Object.assign(expense, data);
    } else {
      db.expenses.push(Object.assign({ id: uid('x') }, data));
    }
    P.save();
    A.closeModal();
    A.refreshView();
    A.toast(id ? 'Expense updated.' : 'Expense recorded.', 'success');
  }

  function openIncomeForm() {
    A.openModal({
      eyebrow: 'Other income',
      title: 'Record income',
      body:
        '<form class="form-grid" data-form="income" novalidate>' +
        input('Description', 'title', '', { required: true, full: true, placeholder: 'e.g. Bottle deposit returns' }) +
        select('Category', 'category', 'Other income', incomeCategories) +
        input('Amount (USD)', 'amount', '', { type: 'number', min: 0.01, step: 0.01, required: true }) +
        input('Date', 'date', todayKey(), { type: 'date', required: true }) +
        textarea('Note', 'note', '', { full: true, rows: 2 }) +
        formActions('Record income') +
        '</form>',
    });
  }

  function saveIncome(form) {
    const v = A.formValues(form);
    const title = String(v.title || '').trim();
    const amount = round2(num(v.amount));
    if (!title) return A.toast('Description is required.', 'error');
    if (amount <= 0) return A.toast('Amount must be greater than zero.', 'error');
    db.incomes.push({
      id: uid('i'),
      title,
      category: v.category || 'Other income',
      amount,
      date: new Date((v.date || todayKey()) + 'T12:00:00').toISOString(),
      note: String(v.note || '').trim(),
    });
    P.save();
    A.closeModal();
    A.refreshView();
    A.toast('Income recorded.', 'success');
  }

  /* ---------------- action map ---------------- */
  Object.assign(P.actions, {
    'customer-new': (target) => openCustomerForm(null, target.dataset.source === 'pos' ? 'pos' : ''),
    'customer-edit': (target) => openCustomerForm(target.dataset.id),
    'customer-view': (target) => openCustomerDetail(target.dataset.id),
    'customer-pay': (target) => openCustomerPayment(target.dataset.id),
    'customer-points': (target) => openCustomerPoints(target.dataset.id),
    'customer-delete': (target) => deleteCustomer(target.dataset.id),

    'supplier-new': () => openSupplierForm(null),
    'supplier-edit': (target) => openSupplierForm(target.dataset.id),
    'supplier-view': (target) => openSupplierDetail(target.dataset.id),
    'supplier-pay': (target) => openSupplierPayment(target.dataset.id),
    'supplier-purchase': (target) => openPurchaseForm(target.dataset.supplier || ''),
    'supplier-delete': (target) => deleteSupplier(target.dataset.id),

    'employee-new': () => openEmployeeForm(null),
    'employee-edit': (target) => openEmployeeForm(target.dataset.id),
    'employee-qr': (target) => openEmployeeQr(target.dataset.id),
    'employee-qr-print': (target) => printEmployeeQr(target.dataset.id),
    'employee-delete': (target) => deleteEmployee(target.dataset.id),
    'emp-tab': (target) => {
      P.app.ui.employeeTab = target.dataset.tab;
      A.renderView('employees');
    },
    'att-set': (target) => markAttendance(target.dataset.id, target.dataset.status),
    'att-scan-camera': () => openCameraScan(),

    'expense-new': () => openExpenseForm(null),
    'expense-edit': (target) => openExpenseForm(target.dataset.id),
    'expense-delete': async (target) => {
      const expense = db.expenses.find((x) => x.id === target.dataset.id);
      if (!expense) return;
      const ok = await A.askConfirm('Delete “' + expense.title + '” (' + money(expense.amount) + ')?', { title: 'Delete expense?' });
      if (!ok) return;
      db.expenses = db.expenses.filter((x) => x.id !== expense.id);
      P.save();
      A.refreshView();
      A.toast('Expense deleted.', 'success');
    },
    'income-new': () => openIncomeForm(),
    'income-delete': async (target) => {
      const income = db.incomes.find((x) => x.id === target.dataset.id);
      if (!income) return;
      const ok = await A.askConfirm('Delete “' + income.title + '” (' + money(income.amount) + ')?', { title: 'Delete income?' });
      if (!ok) return;
      db.incomes = db.incomes.filter((x) => x.id !== income.id);
      P.save();
      A.refreshView();
      A.toast('Income deleted.', 'success');
    },
    'exp-tab': (target) => {
      P.app.ui.expenseTab = target.dataset.tab;
      A.renderView('expenses');
    },

    'payment-pay': (target) => {
      if (target.dataset.kind === 'sale') P.app.openSalePayment(target.dataset.id);
      else openPurchasePayment(target.dataset.id);
    },
  });

  Object.assign(P.actions, {
    'form:customer': (form) => saveCustomer(form),
    'form:customer-points': (form) => saveCustomerPoints(form),
    'form:customer-payment': (form) => applyCustomerPayment(form),
    'form:supplier': (form) => saveSupplier(form),
    'form:purchase': (form) => savePurchase(form),
    'form:supplier-payment': (form) => applySupplierPayment(form),
    'form:purchase-payment': (form) => applyPurchasePayment(form),
    'form:employee': (form) => saveEmployee(form),
    'form:att-scan': (form) => {
      const codeInput = form.elements.code;
      const ok = processAttendanceCode(codeInput ? codeInput.value : '');
      if (!ok && codeInput) codeInput.select();
    },
    'form:expense': (form) => saveExpense(form),
    'form:income': (form) => saveIncome(form),
  });

  P.app.openCustomerForm = openCustomerForm;
  P.app.openSupplierForm = openSupplierForm;
  P.app.openEmployeeForm = openEmployeeForm;
  P.app.openPurchaseForm = openPurchaseForm;
  P.app.openCustomerPayment = openCustomerPayment;
  P.app.openSupplierPayment = openSupplierPayment;
  P.app.openPurchasePayment = openPurchasePayment;
  P.app.openExpenseForm = openExpenseForm;
  P.app.openEmployeeQr = openEmployeeQr;
  P.app.modal.addEventListener('close', stopCameraScan);
})();
