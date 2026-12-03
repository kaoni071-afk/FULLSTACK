/* ============================================================
   Ny Mart POS — data layer
   Local-first store (localStorage). No dependencies.
   ============================================================ */
(function () {
  'use strict';

  const STORE_KEY = 'kaony-pos-v1';
  const SESSION_KEY = 'kaony-pos-user';
  const THEME_KEY = 'kaony-pos-theme';

  const MODULES = [
    { key: 'dashboard', label: 'Dashboard', icon: 'dashboard', group: 'Overview', hint: 'Store performance at a glance' },
    { key: 'pos', label: 'Sales / POS', icon: 'pos', group: 'Store', hint: 'Ring up a sale' },
    { key: 'products', label: 'Products', icon: 'products', group: 'Store', hint: 'Catalogue, prices & barcodes' },
    { key: 'categories', label: 'Categories', icon: 'categories', group: 'Store', hint: 'Organise the catalogue' },
    { key: 'inventory', label: 'Inventory', icon: 'inventory', group: 'Store', hint: 'Stock in, stock out & movements' },
    { key: 'orders', label: 'Orders', icon: 'orders', group: 'Records', hint: 'Sales history & receipts' },
    { key: 'payments', label: 'Payments', icon: 'payments', group: 'Records', hint: 'Cash, QR, ABA & ACLEDA' },
    { key: 'expenses', label: 'Expenses', icon: 'expenses', group: 'Records', hint: 'Income, expenses & profit' },
    { key: 'customers', label: 'Customers', icon: 'customers', group: 'People', hint: 'Profiles, points & debts' },
    { key: 'suppliers', label: 'Suppliers', icon: 'suppliers', group: 'People', hint: 'Purchases & payables' },
    { key: 'employees', label: 'Employees', icon: 'employees', group: 'People', hint: 'Roles, salaries & attendance' },
    { key: 'reports', label: 'Reports', icon: 'reports', group: 'Insights', hint: 'Sales, stock & profit reports' },
    { key: 'settings', label: 'Settings', icon: 'settings', group: 'System', hint: 'Store, access & data' },
  ];

  const ICONS = {
    dashboard: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.8"/>',
    pos: '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h2.2l2.4 12.2h11.6L21 7H6"/>',
    products: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
    categories: '<path d="M3 11.5V4a1 1 0 0 1 1-1h7.5L21 12.5 12.5 21 3 11.5Z"/><circle cx="7.5" cy="7.5" r="1.3"/>',
    inventory: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/>',
    orders: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8h6M9 12h6"/>',
    customers: '<circle cx="9" cy="8" r="3.2"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.2 3.2 0 0 1 0 6M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>',
    suppliers: '<path d="M3 6h10v10H3zM13 9h4l4 4v3h-8"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
    employees: '<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="9" r="2.4"/><path d="M8.2 17a4.3 4.3 0 0 1 7.6 0"/>',
    payments: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6 15h4"/>',
    expenses: '<path d="M3 6.5A2.5 2.5 0 0 1 5.5 4H18a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H5.5A2.5 2.5 0 0 1 3 17.5v-11Z"/><path d="M21 10h-5a2 2 0 0 0 0 4h5"/>',
    reports: '<path d="M4 20V4M4 20h16"/><rect x="8" y="12" width="3" height="5" rx=".6"/><rect x="13" y="8" width="3" height="9" rx=".6"/><rect x="18" y="14" width="2.5" height="3" rx=".6"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
    bell: '<path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6Z"/><path d="M10 19a2 2 0 0 0 4 0"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    print: '<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="7" rx="1"/>',
    download: '<path d="M12 3v12m0 0 5-5m-5 5-5-5M5 21h14"/>',
    edit: '<path d="m14.7 5.3 4 4M4 20l4.1-1 10.6-10.6a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16"/>',
    camera: '<path d="M4 7h3l1.5-2h7L17 7h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.5"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3M19 14h2v2M14 19h2v2M19 19h2v2"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    moon: '<path d="M20.4 14.2A8.4 8.4 0 0 1 9.8 3.6 8.5 8.5 0 1 0 20.4 14.2Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  };

  /* ---------------- helpers ---------------- */
  const pad = (n) => String(n).padStart(2, '0');
  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = (p) => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const money = (n) => '$' + round2(n).toFixed(2);
  const shortMoney = (n) => {
    const v = Number(n) || 0;
    if (Math.abs(v) >= 1000) return '$' + (v / 1000).toFixed(v % 1000 === 0 ? 0 : 1) + 'k';
    return '$' + round2(v).toFixed(0);
  };
  const num = (n) => Number(n) || 0;
  const numFmt = (n) => (Number(n) || 0).toLocaleString('en-US');
  const initials = (name) =>
    String(name || '?')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase();

  function toDate(value) {
    if (value instanceof Date) return value;
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return new Date(value + 'T12:00:00');
    }
    return new Date(value);
  }
  function dateKeyOf(value) {
    const d = toDate(value);
    if (isNaN(d)) return '';
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  const todayKey = () => dateKeyOf(new Date());
  function monthKeyOf(value) {
    return dateKeyOf(value).slice(0, 7);
  }
  function isoAt(daysAgo, hour, minute) {
    const d = new Date();
    d.setDate(d.getDate() - (daysAgo || 0));
    d.setHours(hour == null ? 10 : hour, minute == null ? 0 : minute, 0, 0);
    return d.toISOString();
  }
  function fmtDate(value) {
    const d = toDate(value);
    if (isNaN(d)) return '—';
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  function fmtShort(value) {
    const d = toDate(value);
    if (isNaN(d)) return '—';
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
  }
  function fmtDateInput(value) {
    return dateKeyOf(value) || '';
  }
  function fmtDateTime(value) {
    const d = toDate(value);
    if (isNaN(d)) return '—';
    return (
      d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) +
      ' · ' +
      d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    );
  }
  function fmtTime(value) {
    const d = toDate(value);
    if (isNaN(d)) return '—';
    return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  }
  function nowLabel() {
    return new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  function shiftDayKey(key, delta) {
    const d = new Date(key + 'T12:00:00');
    d.setDate(d.getDate() + delta);
    return dateKeyOf(d);
  }
  function moneyInput(v) {
    return (Math.round((Number(v) || 0) * 100) / 100).toFixed(2);
  }

  function calcTotals(items, discountType, discountValue, taxRate) {
    const subtotal = round2((items || []).reduce((s, i) => s + num(i.price) * num(i.qty), 0));
    let discount = discountType === 'percent' ? subtotal * (num(discountValue) / 100) : num(discountValue);
    discount = round2(Math.min(subtotal, Math.max(0, discount)));
    const taxable = round2(subtotal - discount);
    const tax = round2(taxable * (num(taxRate) / 100));
    const total = round2(taxable + tax);
    const cogs = round2((items || []).reduce((s, i) => s + (num(i.cost) || 0) * num(i.qty), 0));
    return { subtotal, discount, tax, total, cogs, profit: round2(taxable - cogs) };
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }
  function weighted(arr) {
    return pick(arr);
  }

  /* ---------------- seed ---------------- */
  function buildSeed() {
    const settings = {
      storeName: 'Ny Mart',
      storeTagline: 'Mini mart & daily essentials',
      phone: '+855 97 849 2545',
      address: 'St. 315, Toul Kork, Phnom Penh',
      taxRate: 0,
      lowStockThreshold: 10,
      receiptFooter: 'Thank you for shopping with us. Please come again!',
      theme: 'dark',
    };

    const categories = [
      { id: 'c1', name: 'Beverages', emoji: '🥤', color: '#7ef0c1', description: 'Water, soft drinks, beer & coffee' },
      { id: 'c2', name: 'Snacks', emoji: '🍪', color: '#ffc857', description: 'Chips, biscuits & sweets' },
      { id: 'c3', name: 'Household', emoji: '🧴', color: '#7cc7ff', description: 'Cleaning & everyday home items' },
      { id: 'c4', name: 'Personal Care', emoji: '🧼', color: '#ff9ec7', description: 'Soap, dental & grooming' },
      { id: 'c5', name: 'Stationery', emoji: '✏️', color: '#c9f75a', description: 'School & office supplies' },
      { id: 'c6', name: 'Electronics', emoji: '🎧', color: '#b39dff', description: 'Cables, audio & batteries' },
    ];

    const suppliers = [
      { id: 's1', name: 'Angkor Beverage Co.', phone: '012 880 441', address: 'St. 271, Phnom Penh', note: 'Weekly beverage delivery, Monday' },
      { id: 's2', name: 'Khmer Snack Distributor', phone: '015 662 090', address: 'St. 163, Toul Kork', note: 'Snacks & biscuits' },
      { id: 's3', name: 'PP Household Supply', phone: '010 774 215', address: 'Orussey Market, Phnom Penh', note: 'Cleaning & household goods' },
      { id: 's4', name: 'Sok Beauty Import', phone: '096 540 118', address: 'St. 310, Boeung Keng Kang', note: 'Personal care items' },
      { id: 's5', name: 'TechLink Cambodia', phone: '078 219 903', address: 'St. 128, Daun Penh', note: 'Accessories & electronics' },
    ];

    const raw = [
      ['Angkor Purified Water 1.5L', 'c1', 0.35, 0.5, 120, 24, 'bottle', 's1', '💧'],
      ['Koh Kong Spring Water 500ml', 'c1', 0.25, 0.4, 90, 24, 'bottle', 's1', '💧'],
      ['Coca-Cola 330ml Can', 'c1', 0.5, 0.75, 64, 18, 'can', 's1', '🥤'],
      ['Sting Energy 330ml', 'c1', 0.45, 0.7, 48, 18, 'can', 's1', '⚡'],
      ['Cambodia Beer 330ml', 'c1', 0.6, 0.9, 36, 12, 'can', 's1', '🍺'],
      ['Nescafe 3in1 Box of 10', 'c1', 2.6, 3.5, 22, 8, 'box', 's1', '☕'],
      ['Dutch Mill Yogurt 180ml', 'c1', 0.55, 0.8, 30, 12, 'bottle', 's1', '🥛'],
      ["Lay's Classic 55g", 'c2', 0.65, 0.95, 45, 15, 'pack', 's2', '🍟'],
      ['Kinh Do Mooncake 1pc', 'c2', 0.8, 1.2, 18, 10, 'piece', 's2', '🥮'],
      ['Pocky Chocolate 45g', 'c2', 0.9, 1.35, 26, 10, 'pack', 's2', '🍫'],
      ['Oreo Original 97g', 'c2', 1.05, 1.5, 14, 10, 'pack', 's2', '🍪'],
      ['Sunlight Dish Soap 500ml', 'c3', 1.1, 1.6, 20, 8, 'bottle', 's3', '🧴'],
      ['Ariel Laundry Powder 1kg', 'c3', 2.8, 3.75, 12, 6, 'bag', 's3', '🧺'],
      ['Baygon Mosquito Spray', 'c3', 2.2, 3.0, 8, 10, 'can', 's3', '🦟'],
      ['Lifebuoy Soap 90g', 'c4', 0.55, 0.85, 40, 12, 'bar', 's4', '🧼'],
      ['Colgate Toothpaste 100g', 'c4', 1.4, 1.95, 16, 8, 'tube', 's4', '🪥'],
      ['Gillette Razor 2pcs', 'c4', 1.8, 2.5, 6, 8, 'pack', 's4', '🪒'],
      ['BIC Ballpoint Pen 10pcs', 'c5', 0.9, 1.35, 33, 10, 'pack', 's3', '🖊️'],
      ['A4 Notebook 200 pages', 'c5', 0.75, 1.1, 25, 10, 'book', 's3', '📒'],
      ['USB-C Cable 1m', 'c6', 1.6, 2.6, 9, 6, 'piece', 's5', '🔌'],
      ['Earphones Basic', 'c6', 2.4, 3.9, 5, 6, 'piece', 's5', '🎧'],
      ['AA Batteries 4pcs', 'c6', 1.2, 1.9, 24, 10, 'pack', 's5', '🔋'],
    ];

    const products = raw.map((r, i) => ({
      id: 'p' + (i + 1),
      sku: 'SKU-' + pad(i + 1),
      name: r[0],
      categoryId: r[1],
      cost: r[2],
      price: r[3],
      stock: r[4],
      reorderLevel: r[5],
      unit: r[6],
      supplierId: r[7],
      emoji: r[8],
      barcode: '88500010' + pad(i + 1) + '11',
      active: true,
      createdAt: isoAt(90 - i, 9, 0),
    }));

    const customers = [
      { id: 'cu1', name: 'Sokha Chan', phone: '012 345 678', address: 'St. 105, Toul Kork, Phnom Penh', points: 86, note: 'Regular morning coffee customer' },
      { id: 'cu2', name: 'Dara Vong', phone: '015 209 887', address: 'St. 271, Sen Sok, Phnom Penh', points: 34, note: '' },
      { id: 'cu3', name: 'Mealea Lim', phone: '096 441 2209', address: 'Boeung Keng Kang 2, Phnom Penh', points: 121, note: 'Buys office supplies monthly' },
      { id: 'cu4', name: 'Piseth Keo', phone: '010 662 331', address: 'St. 1986, Phnom Penh', points: 12, note: '' },
      { id: 'cu5', name: 'Chenda Mao', phone: '017 830 554', address: 'Toul Sangke, Phnom Penh', points: 58, note: 'Prefers ABA payment' },
      { id: 'cu6', name: 'Vibol Nhem', phone: '088 310 7721', address: 'St. 63, Chroy Changvar', points: 5, note: '' },
    ];

    const employees = [
      { id: 'e1', name: 'Kao Ny', phone: '097 849 2545', role: 'Owner', salary: 800, startDate: '2023-02-01', active: true, badge: 'NYM-1001' },
      { id: 'e2', name: 'Srey Mom', phone: '012 774 320', role: 'Manager', salary: 450, startDate: '2023-06-12', active: true, badge: 'NYM-1002' },
      { id: 'e3', name: 'Vuthy Sok', phone: '096 118 4420', role: 'Cashier', salary: 320, startDate: '2024-01-08', active: true, badge: 'NYM-1003' },
      { id: 'e4', name: 'Sreypov Heng', phone: '015 552 908', role: 'Cashier', salary: 300, startDate: '2024-09-02', active: true, badge: 'NYM-1004' },
      { id: 'e5', name: 'Rithy Chum', phone: '010 209 664', role: 'Stock keeper', salary: 350, startDate: '2024-03-18', active: true, badge: 'NYM-1005' },
    ];

    const users = [
      { id: 'u1', name: 'Kao Ny', username: 'admin', password: 'admin123', role: 'admin', active: true },
      { id: 'u2', name: 'Srey Mom', username: 'manager', password: 'manager123', role: 'manager', active: true },
      { id: 'u3', name: 'Vuthy Sok', username: 'cashier', password: 'cashier123', role: 'cashier', active: true },
    ];

    const rolePermissions = {
      admin: MODULES.map((m) => m.key),
      manager: MODULES.filter((m) => m.key !== 'settings').map((m) => m.key),
      cashier: ['dashboard', 'pos', 'orders', 'customers'],
    };

    const expenses = [
      { id: 'x1', title: 'Shop rent — current month', category: 'Rent', amount: 350, method: 'aba', date: isoAt(2, 9, 15), note: 'Paid to landlord via ABA' },
      { id: 'x2', title: 'Electricity bill', category: 'Utilities', amount: 86.4, method: 'cash', date: isoAt(4, 10, 30), note: '' },
      { id: 'x3', title: 'Internet & Wi-Fi', category: 'Utilities', amount: 25, method: 'acleda', date: isoAt(6, 14, 0), note: 'Fiber plan' },
      { id: 'x4', title: 'Cleaning supplies', category: 'Supplies', amount: 32.5, method: 'cash', date: isoAt(8, 11, 20), note: '' },
      { id: 'x5', title: 'Delivery fuel', category: 'Transport', amount: 18, method: 'cash', date: isoAt(11, 16, 40), note: '' },
      { id: 'x6', title: 'Facebook ads boost', category: 'Marketing', amount: 15, method: 'aba', date: isoAt(14, 13, 10), note: '' },
    ];

    const incomes = [
      { id: 'i1', title: 'Bottle deposit returns', category: 'Other income', amount: 12.5, date: isoAt(5, 9, 40), note: '' },
      { id: 'i2', title: 'Shelf placement fee', category: 'Supplier income', amount: 40, date: isoAt(12, 15, 0), note: 'Beverage brand display' },
    ];

    const attendance = [];
    const empStatuses = ['present', 'present', 'present', 'present', 'late', 'absent', 'leave'];
    const todayStatus = { e4: 'late', e5: 'leave' };
    employees.forEach((emp) => {
      for (let d = 0; d <= 9; d++) {
        attendance.push({
          id: uid('att'),
          employeeId: emp.id,
          date: shiftDayKey(todayKey(), -d),
          status: d === 0 ? todayStatus[emp.id] || 'present' : pick(empStatuses),
          hours: 8,
        });
      }
    });

    /* Sales over the last 30 days */
    const sales = [];
    const moves = [];
    let invoiceSeq = {};
    const methods = ['cash', 'cash', 'cash', 'cash', 'qr', 'aba', 'acleda'];

    for (let daysAgo = 29; daysAgo >= 0; daysAgo--) {
      const orders = 3 + Math.floor(Math.random() * 6);
      let seq = 0;
      for (let o = 0; o < orders; o++) {
        const itemCount = 1 + Math.floor(Math.random() * 3);
        const chosen = [];
        while (chosen.length < itemCount) {
          const prod = pick(products);
          if (!chosen.find((x) => x.id === prod.id)) chosen.push(prod);
        }
        const items = chosen.map((prod) => ({
          productId: prod.id,
          name: prod.name,
          qty: 1 + Math.floor(Math.random() * 3),
          price: prod.price,
          cost: prod.cost,
        }));
        const hasDiscount = Math.random() < 0.15;
        const discountType = hasDiscount ? (Math.random() < 0.6 ? 'percent' : 'amount') : 'amount';
        const discountValue = hasDiscount ? (discountType === 'percent' ? pick([5, 10]) : pick([0.25, 0.5])) : 0;
        const totals = calcTotals(items, discountType, discountValue, settings.taxRate);
        const createdAt = isoAt(daysAgo, 8 + Math.floor(Math.random() * 11), Math.floor(Math.random() * 60));
        const monthDay = dateKeyOf(createdAt).replace(/-/g, '');
        seq += 1;
        invoiceSeq[monthDay] = seq;
        const pending = Math.random() < 0.05;
        const customer = Math.random() < 0.45 ? pick(customers) : null;
        const employee = pick(employees);
        const sale = {
          id: uid('sale'),
          invoice: 'INV-' + monthDay + '-' + pad(seq),
          items,
          subtotal: totals.subtotal,
          discountType,
          discountValue,
          discount: totals.discount,
          tax: totals.tax,
          total: totals.total,
          cogs: totals.cogs,
          profit: totals.profit,
          method: pick(methods),
          status: pending ? 'pending' : 'paid',
          paid: pending ? 0 : totals.total,
          change: 0,
          customerId: customer ? customer.id : null,
          employeeId: employee.id,
          createdAt,
          note: '',
        };
        if (customer && !pending) customer.points += Math.floor(totals.total);
        sales.push(sale);
        items.forEach((item) => {
          moves.push({
            id: uid('mv'),
            productId: item.productId,
            type: 'sale',
            qty: -item.qty,
            unitCost: item.cost,
            note: sale.invoice,
            at: createdAt,
            userId: 'u3',
          });
        });
      }
    }

    /* Supplier purchases */
    const purchases = [];
    for (let k = 0; k < 7; k++) {
      const prod = pick(products);
      const qty = 10 + Math.floor(Math.random() * 30);
      const total = round2(prod.cost * qty);
      const paid = k < 4 ? total : k === 4 ? round2(total * 0.5) : 0;
      const date = isoAt(4 + k * 6, 9 + (k % 4), 20);
      const purchase = {
        id: uid('pur'),
        invoice: 'PO-' + dateKeyOf(date).replace(/-/g, '') + '-' + pad(k + 1),
        supplierId: prod.supplierId,
        productId: prod.id,
        qty,
        unitCost: prod.cost,
        total,
        paid,
        date,
        note: '',
      };
      purchases.push(purchase);
      moves.push({
        id: uid('mv'),
        productId: prod.id,
        type: 'in',
        qty,
        unitCost: prod.cost,
        note: purchase.invoice,
        at: date,
        userId: 'u1',
      });
    }

    moves.sort((a, b) => new Date(b.at) - new Date(a.at));
    sales.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return {
      version: 1,
      settings,
      categories,
      suppliers,
      products,
      customers,
      employees,
      users,
      rolePermissions,
      expenses,
      incomes,
      attendance,
      sales,
      purchases,
      moves,
      meta: { createdAt: new Date().toISOString() },
    };
  }

  /* ---------------- persistence ---------------- */
  function load() {
    let stored = null;
    try {
      stored = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    } catch (err) {
      stored = null;
    }
    const base = buildSeed();
    if (!stored || typeof stored !== 'object') return base;

    const merged = Object.assign({}, base, stored);
    [
      'categories',
      'suppliers',
      'products',
      'customers',
      'employees',
      'users',
      'expenses',
      'incomes',
      'attendance',
      'sales',
      'purchases',
      'moves',
    ].forEach((key) => {
      if (!Array.isArray(merged[key])) merged[key] = base[key];
    });
    merged.settings = Object.assign({}, base.settings, stored.settings || {});
    merged.rolePermissions = Object.assign({}, base.rolePermissions, stored.rolePermissions || {});
    ensureEmployeeBadges(merged.employees, base.employees);
    return merged;
  }

  const db = load();

  /* ---------------- employee badges ---------------- */
  function normalizeBadge(value) {
    return String(value == null ? '' : value)
      .trim()
      .toUpperCase()
      .replace(/\s+/g, '');
  }

  function ensureEmployeeBadges(employees, seedEmployees) {
    const list = Array.isArray(employees) ? employees : [];
    const seedById = new Map((seedEmployees || []).map((employee) => [employee.id, normalizeBadge(employee.badge)]));
    const used = new Set();

    list.forEach((employee) => {
      const badge = normalizeBadge(employee.badge);
      if (badge) {
        employee.badge = badge;
        used.add(badge);
      }
    });

    let seq = 1001;
    list.forEach((employee) => {
      if (employee.badge) return;
      let badge = seedById.get(employee.id) || '';
      while (!badge || used.has(badge)) badge = 'NYM-' + seq++;
      employee.badge = badge;
      used.add(badge);
    });
  }

  function nextBadge() {
    const used = new Set(db.employees.map((employee) => normalizeBadge(employee.badge)));
    let seq = 1001;
    while (used.has('NYM-' + seq)) seq++;
    return 'NYM-' + seq;
  }

  function findEmployeeByCode(value) {
    let code = String(value == null ? '' : value).trim();
    if (!code) return null;

    try {
      const parsed = JSON.parse(code);
      if (parsed && typeof parsed === 'object') {
        code = String(parsed.badge || parsed.code || parsed.employeeId || parsed.id || code).trim();
      }
    } catch (err) {
      /* Not JSON — treat the raw scan as a badge code. */
    }

    const badge = normalizeBadge(code);
    const lower = code.toLowerCase();
    const digits = code.replace(/\D/g, '');
    return (
      db.employees.find((employee) => {
        const employeeBadge = normalizeBadge(employee.badge);
        if (employeeBadge && employeeBadge === badge) return true;
        if (String(employee.id).toLowerCase() === lower) return true;
        return digits.length >= 6 && String(employee.phone || '').replace(/\D/g, '') === digits;
      }) || null
    );
  }

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(db));
      return true;
    } catch (err) {
      if (window.POS && window.POS.toast) {
        window.POS.toast('Storage is full. Remove a product image or reset the demo data.', 'error', 6000);
      }
      return false;
    }
  }

  /* ---------------- lookups ---------------- */
  const byId = (list, id) => (list || []).find((x) => x.id === id) || null;
  const productById = (id) => byId(db.products, id);
  const categoryById = (id) => byId(db.categories, id);
  const supplierById = (id) => byId(db.suppliers, id);
  const customerById = (id) => byId(db.customers, id);
  const employeeById = (id) => byId(db.employees, id);
  const userById = (id) => byId(db.users, id);
  const saleById = (id) => byId(db.sales, id);
  const purchaseById = (id) => byId(db.purchases, id);

  const activeProducts = () => db.products.filter((p) => p.active !== false);
  const lowStock = () => activeProducts().filter((p) => num(p.stock) <= num(p.reorderLevel));
  const outOfStock = () => activeProducts().filter((p) => num(p.stock) <= 0);

  function productMeta(p) {
    const cat = categoryById(p.categoryId);
    return {
      category: cat || { name: 'Uncategorised', emoji: '📦', color: '#93a5a1' },
      supplier: supplierById(p.supplierId),
      status: num(p.stock) <= 0 ? 'out' : num(p.stock) <= num(p.reorderLevel) ? 'low' : 'in',
    };
  }

  function stockValue() {
    return round2(db.products.reduce((s, p) => s + num(p.stock) * num(p.cost), 0));
  }

  function customerDebt(id) {
    return round2(
      db.sales
        .filter((s) => s.customerId === id && s.status !== 'refunded')
        .reduce((sum, s) => sum + Math.max(0, num(s.total) - num(s.paid)), 0)
    );
  }
  function supplierDebt(id) {
    return round2(db.purchases.filter((p) => p.supplierId === id).reduce((sum, p) => sum + Math.max(0, num(p.total) - num(p.paid)), 0));
  }
  function totalReceivables() {
    return round2(db.sales.filter((s) => s.status !== 'refunded').reduce((sum, s) => sum + Math.max(0, num(s.total) - num(s.paid)), 0));
  }
  function totalPayables() {
    return round2(db.purchases.reduce((sum, p) => sum + Math.max(0, num(p.total) - num(p.paid)), 0));
  }

  function saleStatus(s) {
    if (s.status === 'refunded') return 'refunded';
    if (s.status === 'paid') return 'paid';
    if (num(s.paid) > 0) return 'partial';
    return 'pending';
  }

  function paymentRows() {
    const rows = [];
    db.sales.forEach((s) => {
      const status = saleStatus(s);
      rows.push({
        key: 'sale:' + s.id,
        kind: 'sale',
        refId: s.id,
        label: s.invoice,
        party: s.customerId ? (customerById(s.customerId) || {}).name || 'Walk-in' : 'Walk-in customer',
        method: s.method,
        total: num(s.total),
        paid: num(s.paid),
        balance: Math.max(0, round2(num(s.total) - num(s.paid))),
        status,
        at: s.createdAt,
      });
    });
    db.purchases.forEach((p) => {
      const balance = Math.max(0, round2(num(p.total) - num(p.paid)));
      rows.push({
        key: 'purchase:' + p.id,
        kind: 'purchase',
        refId: p.id,
        label: p.invoice,
        party: (supplierById(p.supplierId) || {}).name || 'Supplier',
        method: p.method || 'cash',
        total: num(p.total),
        paid: num(p.paid),
        balance,
        status: balance <= 0 ? 'paid' : num(p.paid) > 0 ? 'partial' : 'pending',
        at: p.date,
      });
    });
    return rows.sort((a, b) => new Date(b.at) - new Date(a.at));
  }

  function salesInRange(from, to) {
    return db.sales.filter((s) => {
      const key = dateKeyOf(s.createdAt);
      return key >= from && key <= to && s.status !== 'refunded';
    });
  }

  function attendanceFor(empId, dateKey) {
    return db.attendance.find((a) => a.employeeId === empId && a.date === dateKey) || null;
  }

  function nextSku() {
    let max = 0;
    db.products.forEach((p) => {
      const m = /^SKU-(\d+)$/.exec(p.sku || '');
      if (m) max = Math.max(max, Number(m[1]));
    });
    return 'SKU-' + pad(max + 1);
  }
  function nextBarcode() {
    return '88500010' + String(10 + db.products.length + 1).padStart(2, '0') + '11';
  }
  function nextInvoice() {
    const stamp = todayKey().replace(/-/g, '');
    const count = db.sales.filter((s) => dateKeyOf(s.createdAt) === todayKey()).length;
    return 'INV-' + stamp + '-' + pad(count + 1);
  }
  function nextPurchaseInvoice() {
    const stamp = todayKey().replace(/-/g, '');
    const count = db.purchases.filter((p) => dateKeyOf(p.date) === todayKey()).length;
    return 'PO-' + stamp + '-' + pad(count + 1);
  }

  function addMove(productId, type, qty, note, userId, unitCost) {
    db.moves.unshift({
      id: uid('mv'),
      productId,
      type,
      qty,
      unitCost: num(unitCost),
      note: note || '',
      at: new Date().toISOString(),
      userId: userId || (auth.current() || {}).id || '',
    });
  }

  /* ---------------- auth / theme ---------------- */
  const auth = {
    current() {
      const id = sessionStorage.getItem(SESSION_KEY);
      if (!id) return null;
      const user = userById(id);
      if (!user || user.active === false) {
        sessionStorage.removeItem(SESSION_KEY);
        return null;
      }
      return user;
    },
    login(username, password) {
      const uname = String(username || '').trim().toLowerCase();
      const user = db.users.find((u) => String(u.username).toLowerCase() === uname && u.password === password);
      if (!user) return { ok: false, error: 'Incorrect username or password.' };
      if (user.active === false) return { ok: false, error: 'This account has been deactivated.' };
      sessionStorage.setItem(SESSION_KEY, user.id);
      return { ok: true, user };
    },
    logout() {
      sessionStorage.removeItem(SESSION_KEY);
    },
    can(user, moduleKey) {
      if (!user) return false;
      if (user.role === 'admin') return true;
      const perms = db.rolePermissions[user.role] || [];
      return perms.includes(moduleKey);
    },
    landing(user) {
      const first = MODULES.find((m) => auth.can(user, m.key));
      return first ? first.key : 'pos';
    },
  };

  const theme = {
    get() {
      return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    },
    apply(value, persist) {
      const next = value === 'light' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      if (persist !== false) {
        localStorage.setItem(THEME_KEY, next);
        db.settings.theme = next;
        save();
      }
      document.dispatchEvent(new CustomEvent('pos:theme', { detail: next }));
    },
    init() {
      let saved = null;
      try {
        saved = localStorage.getItem(THEME_KEY);
      } catch (err) {
        saved = null;
      }
      const value = saved || db.settings.theme || 'dark';
      document.documentElement.setAttribute('data-theme', value === 'light' ? 'light' : 'dark');
    },
    toggle() {
      theme.apply(theme.get() === 'dark' ? 'light' : 'dark');
    },
  };

  /* ---------------- misc ---------------- */
  function resizeImage(file, maxSize) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\//.test(file.type)) {
        reject(new Error('Please choose an image file.'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read that image.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Could not load that image.'));
        img.onload = () => {
          const limit = maxSize || 900;
          const scale = Math.min(1, limit / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function csvCell(value) {
    const s = String(value == null ? '' : value).replace(/"/g, '""');
    return '"' + s + '"';
  }
  function toCsv(headers, rows) {
    return [headers.map(csvCell).join(','), ...rows.map((r) => r.map(csvCell).join(','))].join('\r\n');
  }

  window.POS = {
    STORE_KEY,
    SESSION_KEY,
    THEME_KEY,
    MODULES,
    ICONS,
    db,
    save,
    buildSeed,
    helpers: {
      pad,
      esc,
      uid,
      round2,
      money,
      shortMoney,
      num,
      numFmt,
      initials,
      dateKeyOf,
      todayKey,
      monthKeyOf,
      isoAt,
      fmtDate,
      fmtShort,
      fmtDateInput,
      fmtDateTime,
      fmtTime,
      nowLabel,
      shiftDayKey,
      moneyInput,
      calcTotals,
      resizeImage,
      downloadFile,
      toCsv,
      pick,
    },
    esc,
    money,
    uid,
    numFmt,
    initials,
    round2,
    num,
    calcTotals,
    dateKeyOf,
    todayKey,
    fmtDate,
    fmtDateTime,
    fmtTime,
    productById,
    categoryById,
    supplierById,
    customerById,
    employeeById,
    findEmployeeByCode,
    normalizeBadge,
    nextBadge,
    userById,
    saleById,
    purchaseById,
    activeProducts,
    lowStock,
    outOfStock,
    productMeta,
    stockValue,
    customerDebt,
    supplierDebt,
    totalReceivables,
    totalPayables,
    saleStatus,
    paymentRows,
    salesInRange,
    attendanceFor,
    nextSku,
    nextBarcode,
    nextInvoice,
    nextPurchaseInvoice,
    addMove,
    auth,
    theme,
    icon(name, cls) {
      return '<svg class="icon ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
    },
  };
})();
