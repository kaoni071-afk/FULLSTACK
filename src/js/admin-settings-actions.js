/* ============================================================
   Ny Mart POS — reports, settings, users & backups
   ============================================================ */
(function () {
  'use strict';

  const P = window.POS;
  const H = P.helpers;
  const db = P.db;
  const { esc, money, num, todayKey, uid } = P;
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

  /* ---------------- reports ---------------- */
  function reportExport() {
    const table = A.el('report-table');
    if (!table) return;
    const headers = Array.from(table.tHead ? table.tHead.rows[0].cells : []).map((c) => c.innerText.trim());
    const rows = Array.from(table.tBodies[0] ? table.tBodies[0].rows : []).map((row) =>
      Array.from(row.cells).map((cell) => cell.innerText.trim().replace(/\s+/g, ' '))
    );
    if (!headers.length) return;
    const tab = (A.ui.report && A.ui.report.tab) || 'report';
    const name = { daily: 'daily-sales', monthly: 'monthly-sales', best: 'best-sellers', stock: 'remaining-stock', pnl: 'profit-and-loss' }[tab] || tab;
    H.downloadFile(name + '-' + todayKey() + '.csv', H.toCsv(headers, rows), 'text/csv;charset=utf-8');
    A.toast('Report exported as CSV.', 'success');
  }

  function reportPrint() {
    const panel = A.el('report-panel');
    const table = A.el('report-table');
    if (!panel || !table) return;
    const title = A.qs('h2', panel) ? A.qs('h2', panel).textContent : 'Report';
    const range = A.qs('.eyebrow', panel) ? A.qs('.eyebrow', panel).textContent : '';
    A.printHTML(
      '<div class="print-title"><h1>' +
        esc(db.settings.storeName) +
        '</h1><h2>' +
        esc(title) +
        '</h2><p>' +
        esc(range) +
        '</p></div>' +
        table.outerHTML
    );
  }

  function applyReportRange() {
    const fromEl = A.qs('[data-report-from]');
    const toEl = A.qs('[data-report-to]');
    let from = fromEl ? fromEl.value : A.ui.report.from;
    let to = toEl ? toEl.value : A.ui.report.to;
    if (!from || !to) return A.toast('Choose both dates.', 'error');
    if (from > to) {
      const swap = from;
      from = to;
      to = swap;
    }
    A.ui.report.from = from;
    A.ui.report.to = to;
    A.renderView('reports');
  }

  /* ---------------- users ---------------- */
  function openUserForm(id) {
    const u = id ? P.userById(id) : null;
    const v = u || { name: '', username: '', password: '', role: 'cashier', active: true };
    A.openModal({
      eyebrow: u ? 'Edit user' : 'New user',
      title: u ? u.name : 'Add a login',
      small: true,
      body:
        '<form class="form-grid" data-form="user" data-id="' + esc(u ? u.id : '') + '" novalidate>' +
        input('Full name', 'name', v.name, { required: true, full: true }) +
        input('Username', 'username', v.username, { required: true, placeholder: 'e.g. cashier' }) +
        input(u ? 'New password (optional)' : 'Password', 'password', '', { type: 'password', required: !u, full: true, placeholder: u ? 'Leave blank to keep current' : 'At least 4 characters' }) +
        select('Access role', 'role', v.role, [['admin', 'Admin — full access'], ['manager', 'Manager — everything except settings'], ['cashier', 'Cashier — POS, orders & customers']]) +
        '<label class="check field--full"><input type="checkbox" name="active"' + (v.active !== false ? ' checked' : '') + ' /> <span>Account is active</span></label>' +
        formActions(u ? 'Save user' : 'Add user') +
        '</form>',
    });
  }

  function saveUser(form) {
    const id = form.dataset.id || '';
    const v = A.formValues(form);
    const name = String(v.name || '').trim();
    const username = String(v.username || '').trim().toLowerCase();
    if (!name) return A.toast('Name is required.', 'error');
    if (!/^[a-z0-9._-]{3,}$/.test(username)) return A.toast('Username must be at least 3 characters (letters, numbers, dot, dash).', 'error');
    const duplicate = db.users.find((u) => u.id !== id && String(u.username).toLowerCase() === username);
    if (duplicate) return A.toast('That username is already taken.', 'error');
    if (!id && String(v.password || '').length < 4) return A.toast('Password must be at least 4 characters.', 'error');
    const activeAdmins = db.users.filter((u) => u.role === 'admin' && u.active !== false).length;
    if (id) {
      const existing = P.userById(id);
      if (!existing) return;
      if (existing.role === 'admin' && (v.role !== 'admin' || !v.active) && activeAdmins <= 1) {
        return A.toast('You need at least one active admin account.', 'error');
      }
      existing.name = name;
      existing.username = username;
      existing.role = v.role;
      existing.active = !!v.active;
      if (v.password) existing.password = v.password;
    } else {
      db.users.push({ id: uid('u'), name, username, password: v.password, role: v.role, active: !!v.active });
    }
    P.save();
    A.closeModal();
    A.renderApp();
    A.toast(id ? 'User updated.' : 'User account created.', 'success');
  }

  async function deleteUser(id) {
    const user = P.userById(id);
    if (!user) return;
    const current = P.auth.current();
    if (current && current.id === id) return A.toast('You cannot delete your own account.', 'error');
    if (user.username === 'admin') return A.toast('The demo admin account cannot be deleted.', 'error');
    if (user.role === 'admin' && db.users.filter((u) => u.role === 'admin' && u.active !== false).length <= 1) {
      return A.toast('At least one admin must remain.', 'error');
    }
    const ok = await A.askConfirm('Delete the login for “' + user.name + '”?', { title: 'Delete user?' });
    if (!ok) return;
    db.users = db.users.filter((u) => u.id !== id);
    P.save();
    A.renderApp();
    A.toast('User deleted.', 'success');
  }

  function togglePermission(inputEl) {
    const role = inputEl.dataset.permRole;
    const moduleKey = inputEl.dataset.permModule;
    if (!role || !moduleKey || role === 'admin') return;
    const list = new Set(db.rolePermissions[role] || []);
    if (inputEl.checked) list.add(moduleKey);
    else list.delete(moduleKey);
    db.rolePermissions[role] = P.MODULES.map((m) => m.key).filter((key) => list.has(key));
    P.save();
  }

  /* ---------------- settings & data ---------------- */
  function saveSettings(form) {
    const v = A.formValues(form);
    const storeName = String(v.storeName || '').trim();
    if (!storeName) return A.toast('Store name is required.', 'error');
    const taxRate = Math.min(50, Math.max(0, num(v.taxRate)));
    const threshold = Math.max(0, Math.round(num(v.lowStockThreshold)));
    db.settings.storeName = storeName;
    db.settings.storeTagline = String(v.storeTagline || '').trim();
    db.settings.phone = String(v.phone || '').trim();
    db.settings.address = String(v.address || '').trim();
    db.settings.taxRate = taxRate;
    db.settings.lowStockThreshold = threshold;
    db.settings.receiptFooter = String(v.receiptFooter || '').trim();
    P.save();
    A.renderApp();
    A.toast('Store settings saved.', 'success');
  }

  function exportBackup() {
    H.downloadFile(
      'ny-mart-backup-' + todayKey() + '.json',
      JSON.stringify(db, null, 2),
      'application/json'
    );
    A.toast('Backup downloaded.', 'success');
  }

  async function importBackup(fileInput) {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (!data || !Array.isArray(data.products) || !Array.isArray(data.sales) || !data.settings) {
        throw new Error('That file is not a valid Ny Mart backup.');
      }
      const ok = await A.askConfirm('Replace all data on this device with the backup? This cannot be undone.', {
        title: 'Import backup',
        confirmLabel: 'Replace data',
        danger: false,
      });
      if (!ok) {
        fileInput.value = '';
        return;
      }
      Object.keys(db).forEach((key) => delete db[key]);
      Object.assign(db, data);
      P.save();
      A.toast('Backup restored. Reloading…', 'success');
      setTimeout(() => location.reload(), 800);
    } catch (error) {
      A.toast(error.message || 'Could not read that backup file.', 'error', 5000);
    }
    fileInput.value = '';
  }

  async function resetDemo() {
    const ok = await A.askConfirm('Delete every local change and restore the demo data? This cannot be undone.', {
      title: 'Reset the demo',
      confirmLabel: 'Reset everything',
    });
    if (!ok) return;
    try {
      localStorage.removeItem(P.STORE_KEY);
      sessionStorage.removeItem(P.SESSION_KEY);
    } catch (error) {
      /* storage may be unavailable */
    }
    location.reload();
  }

  /* ---------------- action map ---------------- */
  Object.assign(P.actions, {
    'report-tab': (target) => {
      A.ui.report.tab = target.dataset.tab;
      A.renderView('reports');
    },
    'report-apply': () => applyReportRange(),
    'report-range': (target) => {
      const range = target.dataset.range;
      const now = new Date();
      let from = new Date(now);
      if (range === 'month') from = new Date(now.getFullYear(), now.getMonth(), 1);
      else from.setDate(from.getDate() - (Number(range) - 1));
      A.ui.report.from = H.dateKeyOf(from);
      A.ui.report.to = todayKey();
      A.renderView('reports');
    },
    'report-export': () => reportExport(),
    'report-print': () => reportPrint(),

    'theme-set': (target) => {
      P.theme.apply(target.dataset.theme);
      A.renderApp();
    },
    'user-new': () => openUserForm(null),
    'user-edit': (target) => openUserForm(target.dataset.id),
    'user-delete': (target) => deleteUser(target.dataset.id),
    'perm:toggle': (inputEl) => togglePermission(inputEl),

    'backup-export': () => exportBackup(),
    'backup-import': () => {
      const fileInput = A.el('backup-file');
      if (fileInput) fileInput.click();
    },
    'backup:file': (fileInput) => importBackup(fileInput),
    'data-reset': () => resetDemo(),
  });

  Object.assign(P.actions, {
    'form:settings': (form) => saveSettings(form),
    'form:user': (form) => saveUser(form),
  });
})();
