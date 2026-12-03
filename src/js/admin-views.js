/* ============================================================
   Ny Mart POS — views (HTML renderers)
   ============================================================ */
(function () {
  'use strict';

  const P = window.POS;
  const H = P.helpers;
  const V = (P.views = {});

  const {
    esc,
    money,
    round2,
    num,
    numFmt,
    initials,
    fmtDate,
    fmtDateTime,
    fmtTime,
    todayKey,
    dateKeyOf,
    productMeta,
    categoryById,
    productById,
    customerById,
    supplierById,
    employeeById,
    lowStock,
    outOfStock,
    stockValue,
    customerDebt,
    supplierDebt,
    totalReceivables,
    totalPayables,
    saleStatus,
    calcTotals,
    salesInRange,
    attendanceFor,
    icon,
  } = P;

  const db = P.db;
  const ui = () => P.ui || {};

  const METHOD = {
    cash: { label: 'Cash', color: '#c9f75a', icon: '💵' },
    qr: { label: 'QR Code', color: '#7ef0c1', icon: '🔳' },
    aba: { label: 'ABA Bank', color: '#7cc7ff', icon: '🏦' },
    acleda: { label: 'ACLEDA', color: '#ffc857', icon: '🏛️' },
  };
  const methodLabel = (m) => (METHOD[m] || { label: 'Cash' }).label;

  const STATUS = {
    paid: { label: 'Paid', tone: 'ok' },
    pending: { label: 'Pending', tone: 'warn' },
    partial: { label: 'Partial', tone: 'info' },
    refunded: { label: 'Refunded', tone: 'muted' },
    in: { label: 'In stock', tone: 'ok' },
    low: { label: 'Low stock', tone: 'warn' },
    out: { label: 'Out of stock', tone: 'bad' },
    present: { label: 'Present', tone: 'ok' },
    late: { label: 'Late', tone: 'warn' },
    absent: { label: 'Absent', tone: 'bad' },
    leave: { label: 'Leave', tone: 'info' },
  };

  function badge(kind, label) {
    const s = STATUS[kind] || { label: label || kind, tone: 'muted' };
    return '<span class="badge badge--' + s.tone + '">' + esc(label || s.label) + '</span>';
  }
  function statusBadge(status) {
    return badge(status);
  }
  function methodBadge(method) {
    const m = METHOD[method] || METHOD.cash;
    return (
      '<span class="method-pill"><span class="method-dot" style="background:' + m.color + '"></span>' + esc(m.label) + '</span>'
    );
  }

  function thumb(p, cls) {
    if (p && p.image) {
      return '<span class="thumb ' + (cls || '') + '"><img src="' + esc(p.image) + '" alt="" loading="lazy" /></span>';
    }
    const meta = p ? productMeta(p) : { category: { color: '#93a5a1' } };
    return (
      '<span class="thumb ' +
      (cls || '') +
      '" style="--tile:' +
      (meta.category.color || '#93a5a1') +
      '"><span>' +
      esc((p && p.emoji) || '📦') +
      '</span></span>'
    );
  }

  function avatar(name, cls) {
    return '<span class="avatar ' + (cls || '') + '">' + esc(initials(name)) + '</span>';
  }

  function empty(title, text, action) {
    return (
      '<div class="empty-state"><div class="empty-icon" aria-hidden="true">◇</div><h3>' +
      esc(title) +
      '</h3><p>' +
      esc(text) +
      '</p>' +
      (action || '') +
      '</div>'
    );
  }

  function viewHead(eyebrow, title, sub, actions, compact) {
    return (
      '<div class="view-head' +
      (compact ? ' view-head--compact' : '') +
      '"><div><p class="eyebrow">' +
      esc(eyebrow) +
      '</p><h1>' +
      title +
      '</h1>' +
      (sub ? '<p class="view-sub">' + esc(sub) + '</p>' : '') +
      '</div>' +
      (actions ? '<div class="view-actions">' + actions + '</div>' : '') +
      '</div>'
    );
  }

  function kpi(o) {
    const trend =
      o.trend == null
        ? ''
        : '<span class="kpi-trend ' +
          (o.trend >= 0 ? 'is-up' : 'is-down') +
          '">' +
          (o.trend >= 0 ? '↑' : '↓') +
          ' ' +
          Math.abs(o.trend).toFixed(0) +
          '%</span>';
    return (
      '<article class="kpi ' +
      (o.tone ? 'kpi--' + o.tone : '') +
      '">' +
      '<div class="kpi-top"><span class="kpi-icon">' +
      icon(o.icon || 'reports') +
      '</span>' +
      (trend || '<span class="kpi-kicker">' + esc(o.kicker || '') + '</span>') +
      '</div>' +
      '<p class="kpi-label">' +
      esc(o.label) +
      '</p>' +
      '<strong class="kpi-value">' +
      o.value +
      '</strong>' +
      (o.sub ? '<p class="kpi-sub">' + o.sub + '</p>' : '') +
      '</article>'
    );
  }

  /* ---------------- charts ---------------- */
  function barChart(data, opts) {
    opts = opts || {};
    const w = 720;
    const h = opts.height || 220;
    const pl = 52;
    const pr = 14;
    const pt = 16;
    const pb = 30;
    const max = Math.max(1, ...data.map((d) => d.value));
    const innerW = w - pl - pr;
    const innerH = h - pt - pb;
    const step = innerW / Math.max(1, data.length);
    const barW = Math.min(44, step * 0.52);
    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const t = i / 4;
      const y = pt + innerH * (1 - t);
      grid +=
        '<line x1="' +
        pl +
        '" x2="' +
        (w - pr) +
        '" y1="' +
        y +
        '" y2="' +
        y +
        '" class="chart-grid-line"/>' +
        '<text x="' +
        (pl - 9) +
        '" y="' +
        (y + 4) +
        '" text-anchor="end" class="chart-axis">' +
        esc(H.shortMoney(max * t)) +
        '</text>';
    }
    const bars = data
      .map((d, i) => {
        const bh = Math.max(d.value > 0 ? 3 : 0, (d.value / max) * innerH);
        const x = pl + step * i + (step - barW) / 2;
        const y = pt + innerH - bh;
        const show = data.length <= 10 || i % 2 === 0;
        return (
          '<g class="chart-col"><rect x="' +
          x +
          '" y="' +
          y +
          '" width="' +
          barW +
          '" height="' +
          bh +
          '" rx="4" class="chart-bar"><title>' +
          esc(d.label + ': ' + money(d.value)) +
          '</title></rect>' +
          (show
            ? '<text x="' + (x + barW / 2) + '" y="' + (h - 10) + '" text-anchor="middle" class="chart-axis">' + esc(d.label) + '</text>'
            : '') +
          '</g>'
        );
      })
      .join('');
    return (
      '<svg class="chart" viewBox="0 0 ' +
      w +
      ' ' +
      h +
      '" role="img" aria-label="' +
      esc(opts.label || 'Bar chart') +
      '">' +
      grid +
      bars +
      '</svg>'
    );
  }

  function donut(segments, centerValue, centerLabel) {
    const total = segments.reduce((s, x) => s + x.value, 0);
    const r = 54;
    const c = 2 * Math.PI * r;
    let offset = 0;
    let rings = '';
    segments.forEach((s) => {
      if (s.value <= 0) return;
      const len = (s.value / (total || 1)) * c;
      rings +=
        '<circle cx="70" cy="70" r="' +
        r +
        '" fill="none" stroke="' +
        s.color +
        '" stroke-width="16" stroke-dasharray="' +
        len +
        ' ' +
        (c - len) +
        '" stroke-dashoffset="' +
        -offset +
        '" transform="rotate(-90 70 70)"><title>' +
        esc(s.label + ': ' + money(s.value)) +
        '</title></circle>';
      offset += len;
    });
    return (
      '<svg class="donut" viewBox="0 0 140 140" role="img" aria-label="Payment method mix">' +
      '<circle cx="70" cy="70" r="' +
      r +
      '" fill="none" stroke="var(--line-soft)" stroke-width="16"/>' +
      rings +
      '<text x="70" y="66" text-anchor="middle" class="donut-value">' +
      esc(centerValue) +
      '</text><text x="70" y="84" text-anchor="middle" class="donut-label">' +
      esc(centerLabel) +
      '</text></svg>'
    );
  }

  function hbars(rows) {
    const max = Math.max(1, ...rows.map((r) => r.value));
    return (
      '<div class="hbars">' +
      rows
        .map(
          (r) =>
            '<div class="hbar"><div class="hbar-head"><span>' +
            esc(r.label) +
            '</span><strong>' +
            esc(r.display || money(r.value)) +
            '</strong></div><div class="hbar-track"><span style="width:' +
            Math.max(2, (r.value / max) * 100) +
            '%;background:' +
            (r.color || 'var(--accent)') +
            '"></span></div></div>'
        )
        .join('') +
      '</div>'
    );
  }

  /* ---------------- shared bits ---------------- */
  function productOptions(selected, includeAll) {
    return (
      (includeAll ? '<option value="">All products</option>' : '') +
      db.products
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(
          (p) =>
            '<option value="' +
            esc(p.id) +
            '"' +
            (p.id === selected ? ' selected' : '') +
            '>' +
            esc(p.name + ' · ' + num(p.stock) + ' in stock') +
            '</option>'
        )
        .join('')
    );
  }

  function categoryOptions(selected, includeAll) {
    return (
      (includeAll ? '<option value="">All categories</option>' : '') +
      db.categories
        .map(
          (c) =>
            '<option value="' + esc(c.id) + '"' + (c.id === selected ? ' selected' : '') + '>' + esc(c.name) + '</option>'
        )
        .join('')
    );
  }

  function customerOptions(selected) {
    return (
      '<option value="">Walk-in customer</option>' +
      db.customers
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(
          (c) =>
            '<option value="' + esc(c.id) + '"' + (c.id === selected ? ' selected' : '') + '>' + esc(c.name) + '</option>'
        )
        .join('')
    );
  }

  function supplierOptions(selected) {
    return (
      '<option value="">No supplier</option>' +
      db.suppliers
        .map(
          (s) =>
            '<option value="' + esc(s.id) + '"' + (s.id === selected ? ' selected' : '') + '>' + esc(s.name) + '</option>'
        )
        .join('')
    );
  }

  function userRoleLabel(role) {
    return { admin: 'Admin', manager: 'Manager', cashier: 'Cashier' }[role] || role;
  }

  /* ============================================================
     1. DASHBOARD
     ============================================================ */
  V.dashboard = function () {
    const today = todayKey();
    const yesterday = H.shiftDayKey(today, -1);
    const todaySales = db.sales.filter((s) => dateKeyOf(s.createdAt) === today && s.status !== 'refunded');
    const yesterdaySales = db.sales.filter((s) => dateKeyOf(s.createdAt) === yesterday && s.status !== 'refunded');
    const netToday = round2(todaySales.reduce((s, x) => s + num(x.total), 0));
    const netYesterday = round2(yesterdaySales.reduce((s, x) => s + num(x.total), 0));
    const profitToday = round2(todaySales.reduce((s, x) => s + num(x.profit), 0));
    const trend = netYesterday > 0 ? ((netToday - netYesterday) / netYesterday) * 100 : netToday > 0 ? 100 : 0;
    const low = lowStock();

    const days = [];
    for (let i = 6; i >= 0; i--) {
      const key = H.shiftDayKey(today, -i);
      const total = round2(
        db.sales
          .filter((s) => dateKeyOf(s.createdAt) === key && s.status !== 'refunded')
          .reduce((s, x) => s + num(x.total), 0)
      );
      days.push({ label: new Date(key + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short' }), value: total });
    }
    const weekTotal = round2(days.reduce((s, d) => s + d.value, 0));

    const mixMethods = ['cash', 'qr', 'aba', 'acleda'];
    const mix = mixMethods.map((m) => ({
      label: methodLabel(m),
      color: METHOD[m].color,
      value: round2(
        db.sales
          .filter((s) => s.status !== 'refunded' && s.method === m && dateKeyOf(s.createdAt) >= H.shiftDayKey(today, -29))
          .reduce((sum, s) => sum + num(s.total), 0)
      ),
    }));
    const mixTotal = round2(mix.reduce((s, m) => s + m.value, 0));

    const agg = new Map();
    db.sales
      .filter((s) => s.status !== 'refunded' && dateKeyOf(s.createdAt) >= H.shiftDayKey(today, -29))
      .forEach((s) =>
        s.items.forEach((it) => {
          const row = agg.get(it.productId) || { qty: 0, revenue: 0, name: it.name };
          row.qty += num(it.qty);
          row.revenue += num(it.price) * num(it.qty);
          agg.set(it.productId, row);
        })
      );
    const top = [...agg.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);

    const recent = db.sales.slice(0, 6);

    return (
      viewHead(
        H.nowLabel(),
        'Today at a glance',
        'Live numbers from this device — sales, stock and payments.',
        '<a class="btn btn--primary" href="#/pos">' +
          icon('pos') +
          ' New sale</a><a class="btn btn--outline" href="#/reports">' +
          icon('reports') +
          ' Reports</a>'
      ) +
      '<div class="kpi-grid">' +
      kpi({
        label: 'Net sales today',
        value: money(netToday),
        sub: todaySales.length + ' orders · ' + money(netYesterday) + ' yesterday',
        icon: 'pos',
        trend: trend,
        tone: 'accent',
      }) +
      kpi({
        label: 'Gross profit today',
        value: money(profitToday),
        sub: netToday > 0 ? Math.round((profitToday / netToday) * 100) + '% margin' : 'No sales yet',
        icon: 'reports',
        kicker: 'profit',
      }) +
      kpi({
        label: 'Orders today',
        value: numFmt(todaySales.length),
        sub: round2(todaySales.reduce((s, x) => s + num(x.total), 0) / Math.max(1, todaySales.length)) + ' avg. basket',
        icon: 'orders',
        kicker: 'orders',
      }) +
      kpi({
        label: 'Low-stock items',
        value: numFmt(low.length),
        sub: low.length ? low.map((p) => p.name.split(' ')[0]).slice(0, 3).join(', ') : 'Everything looks stocked',
        icon: 'bell',
        tone: low.length ? 'warn' : '',
      }) +
      '</div>' +
      '<div class="grid-2">' +
      '<article class="panel panel--chart"><div class="panel-head"><div><p class="eyebrow">Sales trend</p><h2>Last 7 days</h2></div><div class="panel-meta"><strong>' +
      money(weekTotal) +
      '</strong><span>this week</span></div></div>' +
      barChart(days, { label: 'Sales over the last seven days' }) +
      '</article>' +
      '<article class="panel"><div class="panel-head"><div><p class="eyebrow">Payments</p><h2>Method mix</h2></div><span class="muted-xs">Last 30 days</span></div>' +
      '<div class="donut-wrap">' +
      donut(mix, H.shortMoney(mixTotal), 'collected') +
      '<ul class="legend">' +
      mix
        .map(
          (m) =>
            '<li><span class="legend-dot" style="background:' +
            m.color +
            '"></span><span class="legend-label">' +
            esc(m.label) +
            '</span><strong>' +
            money(m.value) +
            '</strong><small>' +
            (mixTotal ? Math.round((m.value / mixTotal) * 100) : 0) +
            '%</small></li>'
        )
        .join('') +
      '</ul></div></article>' +
      '</div>' +
      '<div class="grid-2">' +
      '<article class="panel"><div class="panel-head"><div><p class="eyebrow">Last 30 days</p><h2>Best sellers</h2></div><a class="link" href="#/reports">Full report ↗</a></div>' +
      (top.length ? hbars(top.map((t) => ({ label: t.name, value: t.qty, display: t.qty + ' sold · ' + money(t.revenue) }))) : empty('No sales yet', 'Ring up a sale in the POS to populate this list.')) +
      '</article>' +
      '<article class="panel"><div class="panel-head"><div><p class="eyebrow">Inventory watch</p><h2>Low stock</h2></div><span class="badge badge--warn">' +
      low.length +
      ' items</span></div>' +
      (low.length
        ? '<ul class="mini-list">' +
          low
            .slice(0, 5)
            .map(
              (p) =>
                '<li><span class="mini-main">' +
                thumb(p, 'thumb--sm') +
                '<span><strong>' +
                esc(p.name) +
                '</strong><small>' +
                esc((categoryById(p.categoryId) || {}).name || '—') +
                '</small></span></span><span class="mini-side"><strong class="text-warn">' +
                num(p.stock) +
                ' left</strong><a class="link" href="#/inventory">Restock</a></span></li>'
            )
            .join('') +
          '</ul>'
        : empty('All stocked up', 'No product is at or below its reorder level.')) +
      '</article></div>' +
      '<article class="panel"><div class="panel-head"><div><p class="eyebrow">Latest activity</p><h2>Recent sales</h2></div><a class="link" href="#/orders">View all ↗</a></div>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>Invoice</th><th>Date</th><th>Customer</th><th>Method</th><th class="ta-right">Total</th><th>Status</th><th></th></tr></thead><tbody>' +
      recent
        .map(
          (s) =>
            '<tr><td><strong class="mono">' +
            esc(s.invoice) +
            '</strong></td><td class="muted">' +
            esc(fmtDateTime(s.createdAt)) +
            '</td><td>' +
            esc(s.customerId ? (customerById(s.customerId) || {}).name || 'Walk-in' : 'Walk-in') +
            '</td><td>' +
            methodBadge(s.method) +
            '</td><td class="ta-right mono">' +
            money(s.total) +
            '</td><td>' +
            statusBadge(saleStatus(s)) +
            '</td><td class="ta-right"><button class="icon-btn" type="button" data-action="order-view" data-id="' +
            esc(s.id) +
            '" aria-label="View invoice ' +
            esc(s.invoice) +
            '" title="View receipt">' +
            icon('eye') +
            '</button></td></tr>'
        )
        .join('') +
      '</tbody></table></div></article>'
    );
  };

  /* ============================================================
     2. POS
     ============================================================ */
  V.posProductsHTML = function () {
    const pos = ui().pos || { query: '', category: '' };
    const q = String(pos.query || '').trim().toLowerCase();
    const cat = pos.category || '';
    const list = db.products.filter((p) => {
      if (p.active === false) return false;
      if (cat && p.categoryId !== cat) return false;
      if (!q) return true;
      return (p.name + ' ' + p.sku + ' ' + p.barcode).toLowerCase().includes(q);
    });
    if (!list.length) {
      return '<div class="pos-empty"><span aria-hidden="true">🔍</span><p>No products match “' + esc(pos.query || '') + '”.</p></div>';
    }
    return list
      .map((p) => {
        const meta = productMeta(p);
        const out = num(p.stock) <= 0;
        return (
          '<button type="button" class="pos-card' +
          (out ? ' is-out' : '') +
          '" data-action="pos-add" data-id="' +
          esc(p.id) +
          '"' +
          (out ? ' disabled aria-disabled="true"' : '') +
          ' aria-label="Add ' +
          esc(p.name) +
          ' to cart">' +
          thumb(p) +
          '<span class="pos-card-body"><span class="pos-card-name">' +
          esc(p.name) +
          '</span><span class="pos-card-meta"><strong>' +
          money(p.price) +
          '</strong><span class="' +
          (out ? 'text-bad' : meta.status === 'low' ? 'text-warn' : 'muted') +
          '">' +
          (out ? 'Out of stock' : num(p.stock) + ' left') +
          '</span></span></span>' +
          '</button>'
        );
      })
      .join('');
  };

  V.pos = function () {
    const pos = ui().pos || { query: '', category: '' };
    return (
      '<div class="pos-head"><div><p class="eyebrow">Register</p><h1>New sale</h1></div><div class="pos-head-meta"><span class="live-dot" aria-hidden="true"></span><span>' +
      esc(H.nowLabel()) +
      '</span><span class="divider-dot">·</span><span class="muted">Cashier: ' +
      esc((P.auth.current() || {}).name || 'Demo') +
      '</span></div></div>' +
      '<div class="pos-layout">' +
      '<section class="pos-catalog panel">' +
      '<div class="pos-search-row"><label class="search-field">' +
      icon('search') +
      '<input type="search" id="pos-search" data-pos-search placeholder="Search name, SKU, or scan a barcode…" autocomplete="off" value="' +
      esc(pos.query || '') +
      '" aria-label="Search products or scan barcode" /><kbd>Enter</kbd></label>' +
      '<span class="pos-hint">Scan barcode then press Enter</span></div>' +
      '<div class="chips chips--scroll" id="pos-categories" role="group" aria-label="Filter by category">' +
      '<button class="chip' +
      (!pos.category ? ' is-active' : '') +
      '" type="button" data-pos-category="">All items</button>' +
      db.categories
        .map(
          (c) =>
            '<button class="chip' +
            (pos.category === c.id ? ' is-active' : '') +
            '" type="button" data-pos-category="' +
            esc(c.id) +
            '">' +
            esc(c.emoji + ' ' + c.name) +
            '</button>'
        )
        .join('') +
      '</div>' +
      '<div class="pos-products" id="pos-products">' +
      V.posProductsHTML() +
      '</div></section>' +
      '<aside class="pos-cart panel" aria-label="Current sale">' +
      '<header class="pos-cart-head"><div><p class="eyebrow">Current sale</p><h2>Cart <span class="count-badge" id="pos-cart-count">0</span></h2></div><button class="btn btn--ghost btn--sm" type="button" data-action="pos-clear">Clear</button></header>' +
      '<div class="pos-customer"><label class="field field--tight"><span>Customer</span><select id="pos-customer" data-pos-customer>' +
      customerOptions(pos.customerId) +
      '</select></label><button class="btn btn--outline btn--sm" type="button" data-action="customer-new" data-source="pos" title="Add customer">＋</button></div>' +
      '<div class="pos-cart-items" id="pos-cart-items"></div>' +
      '<div class="pos-summary" id="pos-summary"></div>' +
      '</aside></div>'
    );
  };

  /* ============================================================
     3. PRODUCTS
     ============================================================ */
  V.products = function () {
    const f = ui().productFilter || {};
    const low = lowStock().length;
    const out = outOfStock().length;
    return (
      viewHead('Catalogue', 'Products', db.products.length + ' products across ' + db.categories.length + ' categories.', '<button class="btn btn--primary" type="button" data-action="product-new">' + icon('plus') + ' Add product</button>') +
      '<div class="stat-strip">' +
      '<div class="stat"><span>Stock at cost</span><strong>' + money(stockValue()) + '</strong></div>' +
      '<div class="stat"><span>Retail value</span><strong>' + money(db.products.reduce((s, p) => s + num(p.stock) * num(p.price), 0)) + '</strong></div>' +
      '<div class="stat"><span>Low stock</span><strong class="text-warn">' + low + '</strong></div>' +
      '<div class="stat"><span>Out of stock</span><strong class="text-bad">' + out + '</strong></div>' +
      '</div>' +
      '<article class="panel"><div class="table-toolbar">' +
      '<label class="search-field">' + icon('search') + '<input type="search" data-filter-for="products" data-filter-key="q" placeholder="Search name, SKU or barcode…" value="' + esc(f.q || '') + '" /></label>' +
      '<select data-filter-for="products" data-filter-key="category" aria-label="Filter by category">' + categoryOptions(f.category || '', true) + '</select>' +
      '<select data-filter-for="products" data-filter-key="status" aria-label="Filter by stock status"><option value="">All stock</option><option value="in">In stock</option><option value="low">Low stock</option><option value="out">Out of stock</option></select>' +
      '</div>' +
      '<div class="table-wrap"><table class="data-table" data-filter-table="products"><thead><tr><th>Product</th><th>Category</th><th class="ta-right">Cost</th><th class="ta-right">Price</th><th class="ta-right">Stock</th><th>Status</th><th class="ta-right">Actions</th></tr></thead><tbody>' +
      db.products
        .map((p) => {
          const meta = productMeta(p);
          return (
            '<tr data-search="' + esc((p.name + ' ' + p.sku + ' ' + p.barcode).toLowerCase()) + '" data-category="' + esc(p.categoryId) + '" data-status="' + meta.status + '">' +
            '<td><div class="cell-product">' + thumb(p, 'thumb--sm') + '<div><strong>' + esc(p.name) + '</strong><small class="mono">' + esc(p.sku) + ' · ' + esc(p.barcode) + '</small></div></div></td>' +
            '<td><span class="cat-pill" style="--tile:' + meta.category.color + '">' + esc(meta.category.emoji + ' ' + meta.category.name) + '</span></td>' +
            '<td class="ta-right mono muted">' + money(p.cost) + '</td>' +
            '<td class="ta-right mono"><strong>' + money(p.price) + '</strong></td>' +
            '<td class="ta-right"><span class="' + (meta.status === 'out' ? 'text-bad' : meta.status === 'low' ? 'text-warn' : '') + '">' + num(p.stock) + '</span> <small class="muted">' + esc(p.unit || '') + '</small></td>' +
            '<td>' + statusBadge(meta.status) + '</td>' +
            '<td class="ta-right"><div class="row-actions">' +
            '<button class="icon-btn" type="button" data-action="product-edit" data-id="' + esc(p.id) + '" aria-label="Edit ' + esc(p.name) + '" title="Edit">' + icon('edit') + '</button>' +
            '<button class="icon-btn icon-btn--danger" type="button" data-action="product-delete" data-id="' + esc(p.id) + '" aria-label="Delete ' + esc(p.name) + '" title="Delete">' + icon('trash') + '</button>' +
            '</div></td></tr>'
          );
        })
        .join('') +
      '</tbody></table><p class="filter-empty" data-filter-empty="products" hidden>No products match those filters.</p></div></article>'
    );
  };

  /* ============================================================
     4. CATEGORIES
     ============================================================ */
  V.categories = function () {
    return (
      viewHead('Catalogue', 'Categories', 'Group products so the register stays quick to use.', '<button class="btn btn--primary" type="button" data-action="category-new">' + icon('plus') + ' New category</button>') +
      '<div class="category-grid">' +
      db.categories
        .map((c) => {
          const products = db.products.filter((p) => p.categoryId === c.id);
          const units = products.reduce((s, p) => s + num(p.stock), 0);
          return (
            '<article class="category-card panel" style="--tile:' + esc(c.color) + '">' +
            '<div class="category-top"><span class="category-emoji">' + esc(c.emoji || '📦') + '</span><div class="row-actions">' +
            '<button class="icon-btn" type="button" data-action="category-edit" data-id="' + esc(c.id) + '" aria-label="Edit ' + esc(c.name) + '" title="Edit">' + icon('edit') + '</button>' +
            '<button class="icon-btn icon-btn--danger" type="button" data-action="category-delete" data-id="' + esc(c.id) + '" aria-label="Delete ' + esc(c.name) + '" title="Delete">' + icon('trash') + '</button>' +
            '</div></div><h3>' + esc(c.name) + '</h3><p>' + esc(c.description || 'No description yet.') + '</p>' +
            '<div class="category-stats"><span><strong>' + products.length + '</strong> products</span><span><strong>' + numFmt(units) + '</strong> units</span></div></article>'
          );
        })
        .join('') +
      '<button class="category-card category-add" type="button" data-action="category-new"><span>' + icon('plus') + '</span><strong>Add category</strong><small>Create a new product group</small></button>' +
      '</div>'
    );
  };

  /* ============================================================
     5. INVENTORY
     ============================================================ */
  V.inventory = function () {
    const tab = (ui().inventoryTab || 'in').toLowerCase();
    const tabBtn = (key, label) =>
      '<button class="tab' + (tab === key ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (tab === key) + '" data-action="inv-tab" data-tab="' + key + '">' + label + '</button>';

    let body = '';
    if (tab === 'in') {
      body =
        '<div class="split-2"><article class="panel"><div class="panel-head"><div><p class="eyebrow">Restock</p><h2>Stock in</h2></div></div>' +
        '<form class="form-grid" data-form="stock-in" novalidate>' +
        '<label class="field field--full"><span>Product</span><select name="productId" required>' + productOptions('') + '</select></label>' +
        '<label class="field"><span>Quantity</span><input type="number" name="qty" min="1" step="1" value="10" required /></label>' +
        '<label class="field"><span>Unit cost (USD)</span><input type="number" name="unitCost" min="0" step="0.01" placeholder="0.00" /></label>' +
        '<label class="field"><span>Supplier</span><select name="supplierId">' + supplierOptions('') + '</select></label>' +
        '<label class="field"><span>Reference / note</span><input type="text" name="note" placeholder="Delivery note, invoice…" /></label>' +
        '<label class="check field--full"><input type="checkbox" name="paid" checked /> <span>Paid in full now (otherwise recorded as payable)</span></label>' +
        '<div class="form-actions field--full"><button class="btn btn--primary" type="submit">' + icon('plus') + ' Add to stock</button></div>' +
        '</form></article>' +
        '<aside class="panel hint-panel"><h3>Good to know</h3><ul class="hint-list"><li>Stock in increases available quantity and logs a movement.</li><li>Choosing a supplier creates a purchase record for history and payables.</li><li>The unit cost updates the product cost used for profit reports.</li></ul></aside></div>';
    } else if (tab === 'out') {
      body =
        '<div class="split-2"><article class="panel"><div class="panel-head"><div><p class="eyebrow">Adjust</p><h2>Stock out</h2></div></div>' +
        '<form class="form-grid" data-form="stock-out" novalidate>' +
        '<label class="field field--full"><span>Product</span><select name="productId" required>' + productOptions('') + '</select></label>' +
        '<label class="field"><span>Quantity</span><input type="number" name="qty" min="1" step="1" value="1" required /></label>' +
        '<label class="field"><span>Reason</span><select name="reason"><option>Damaged</option><option>Expired</option><option>Internal use</option><option>Transfer</option><option>Other</option></select></label>' +
        '<label class="field field--full"><span>Note</span><input type="text" name="note" placeholder="Optional details…" /></label>' +
        '<div class="form-actions field--full"><button class="btn btn--danger" type="submit">Remove stock</button></div>' +
        '</form></article>' +
        '<aside class="panel hint-panel"><h3>Use stock out for</h3><ul class="hint-list"><li>Damaged, expired, or missing units.</li><li>Items used inside the shop.</li><li>Transfers to another location.</li></ul><p class="muted-sm">Sales reduce stock automatically — don’t log them here.</p></aside></div>';
    } else if (tab === 'history') {
      const rows = db.moves.slice(0, 150);
      body =
        '<article class="panel"><div class="table-toolbar"><label class="search-field">' + icon('search') + '<input type="search" data-filter-for="moves" data-filter-key="q" placeholder="Search product or reference…" /></label>' +
        '<select data-filter-for="moves" data-filter-key="type" aria-label="Filter by movement"><option value="">All movements</option><option value="in">Stock in</option><option value="out">Stock out</option><option value="sale">Sales</option></select></div>' +
        '<div class="table-wrap table-wrap--tall"><table class="data-table" data-filter-table="moves"><thead><tr><th>Date</th><th>Product</th><th>Type</th><th class="ta-right">Qty</th><th>Note</th><th>By</th></tr></thead><tbody>' +
        rows
          .map((m) => {
            const p = productById(m.productId);
            const typeLabel = { in: 'Stock in', out: 'Stock out', sale: 'Sale', adjust: 'Adjustment' }[m.type] || m.type;
            const typeTone = m.type === 'in' ? 'ok' : m.type === 'sale' ? 'info' : 'bad';
            return (
              '<tr data-search="' + esc(((p ? p.name : '') + ' ' + (m.note || '')).toLowerCase()) + '" data-type="' + esc(m.type) + '">' +
              '<td class="muted nowrap">' + esc(fmtDateTime(m.at)) + '</td>' +
              '<td>' + (p ? '<div class="cell-product">' + thumb(p, 'thumb--sm') + '<div><strong>' + esc(p.name) + '</strong><small class="mono">' + esc(p.sku) + '</small></div></div>' : '<span class="muted">Deleted product</span>') + '</td>' +
              '<td><span class="badge badge--' + typeTone + '">' + esc(typeLabel) + '</span></td>' +
              '<td class="ta-right mono ' + (num(m.qty) >= 0 ? 'text-ok' : 'text-bad') + '">' + (num(m.qty) > 0 ? '+' : '') + numFmt(m.qty) + '</td>' +
              '<td class="muted">' + esc(m.note || '—') + '</td>' +
              '<td class="muted">' + esc((P.userById(m.userId) || {}).name || 'System') + '</td></tr>'
            );
          })
          .join('') +
        '</tbody></table><p class="filter-empty" data-filter-empty="moves" hidden>No movements match.</p></div></article>';
    } else {
      body =
        '<article class="panel"><div class="panel-head"><div><p class="eyebrow">Alerts</p><h2>Low &amp; out of stock</h2></div><span class="badge badge--warn">' + lowStock().length + ' items</span></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Product</th><th>Supplier</th><th class="ta-right">On hand</th><th class="ta-right">Reorder at</th><th>Status</th><th class="ta-right">Suggested</th></tr></thead><tbody>' +
        (lowStock().length
          ? lowStock()
              .map((p) => {
                const meta = productMeta(p);
                return '<tr><td><div class="cell-product">' + thumb(p, 'thumb--sm') + '<div><strong>' + esc(p.name) + '</strong><small class="mono">' + esc(p.sku) + '</small></div></div></td><td>' + esc((meta.supplier || {}).name || '—') + '</td><td class="ta-right mono">' + num(p.stock) + '</td><td class="ta-right muted">' + num(p.reorderLevel) + '</td><td>' + statusBadge(meta.status) + '</td><td class="ta-right mono">' + Math.max(1, num(p.reorderLevel) * 2 - num(p.stock)) + '</td></tr>';
              })
              .join('')
          : '<tr><td colspan="6"><div class="table-empty">Everything is above its reorder level.</div></td></tr>') +
        '</tbody></table></div></article>';
    }

    return (
      viewHead('Stock control', 'Inventory', 'Track available quantities, restock, and audit every movement.', '<button class="btn btn--primary" type="button" data-action="inv-in">' + icon('plus') + ' Stock in</button>') +
      '<div class="stat-strip">' +
      '<div class="stat"><span>Stock value (cost)</span><strong>' + money(stockValue()) + '</strong></div>' +
      '<div class="stat"><span>Total units</span><strong>' + numFmt(db.products.reduce((s, p) => s + num(p.stock), 0)) + '</strong></div>' +
      '<div class="stat"><span>Low stock</span><strong class="text-warn">' + lowStock().length + '</strong></div>' +
      '<div class="stat"><span>Out of stock</span><strong class="text-bad">' + outOfStock().length + '</strong></div>' +
      '</div>' +
      '<div class="tabs" role="tablist" aria-label="Inventory sections">' + tabBtn('in', 'Stock in') + tabBtn('out', 'Stock out') + tabBtn('history', 'Movement history') + tabBtn('low', 'Low stock') + '</div>' +
      body
    );
  };

  /* ============================================================
     6. ORDERS
     ============================================================ */
  V.orders = function () {
    const orders = db.sales;
    const revenue = round2(orders.filter((s) => s.status !== 'refunded').reduce((s, x) => s + num(x.total), 0));
    return (
      viewHead('Records', 'Orders', 'Every completed sale, invoice, and payment status in one place.', '<button class="btn btn--outline" type="button" data-action="orders-export">' + icon('download') + ' Export CSV</button><a class="btn btn--primary" href="#/pos">' + icon('pos') + ' New sale</a>') +
      '<div class="stat-strip">' +
      '<div class="stat"><span>Total orders</span><strong>' + numFmt(orders.length) + '</strong></div>' +
      '<div class="stat"><span>Revenue</span><strong>' + money(revenue) + '</strong></div>' +
      '<div class="stat"><span>Unpaid</span><strong class="text-warn">' + money(totalReceivables()) + '</strong></div>' +
      '<div class="stat"><span>Refunded</span><strong>' + orders.filter((s) => s.status === 'refunded').length + '</strong></div>' +
      '</div>' +
      '<article class="panel"><div class="table-toolbar"><label class="search-field">' + icon('search') + '<input type="search" data-filter-for="orders" data-filter-key="q" placeholder="Search invoice or customer…" /></label>' +
      '<select data-filter-for="orders" data-filter-key="status" aria-label="Filter orders by status"><option value="">All statuses</option><option value="paid">Paid</option><option value="pending">Pending</option><option value="partial">Partial</option><option value="refunded">Refunded</option></select>' +
      '<select data-filter-for="orders" data-filter-key="method" aria-label="Filter orders by payment method"><option value="">All methods</option><option value="cash">Cash</option><option value="qr">QR Code</option><option value="aba">ABA Bank</option><option value="acleda">ACLEDA</option></select></div>' +
      '<div class="table-wrap table-wrap--tall"><table class="data-table" data-filter-table="orders"><thead><tr><th>Invoice</th><th>When</th><th>Customer</th><th>Items</th><th>Payment</th><th class="ta-right">Total</th><th>Status</th><th class="ta-right">Actions</th></tr></thead><tbody>' +
      orders
        .map((s) => {
          const st = saleStatus(s);
          const items = s.items.reduce((n, it) => n + num(it.qty), 0);
          return (
            '<tr data-search="' + esc((s.invoice + ' ' + (s.customerId ? (customerById(s.customerId) || {}).name || '' : 'walk-in')).toLowerCase()) + '" data-status="' + st + '" data-method="' + esc(s.method) + '">' +
            '<td><strong class="mono">' + esc(s.invoice) + '</strong></td>' +
            '<td class="muted nowrap">' + esc(fmtDateTime(s.createdAt)) + '</td>' +
            '<td>' + esc(s.customerId ? (customerById(s.customerId) || {}).name || 'Walk-in' : 'Walk-in') + '</td>' +
            '<td class="muted">' + items + ' items</td>' +
            '<td>' + methodBadge(s.method) + '</td>' +
            '<td class="ta-right mono"><strong>' + money(s.total) + '</strong>' + (num(s.paid) > 0 && num(s.paid) < num(s.total) ? '<small class="block text-warn">' + money(s.paid) + ' paid</small>' : '') + '</td>' +
            '<td>' + statusBadge(st) + '</td>' +
            '<td class="ta-right"><div class="row-actions">' +
            '<button class="icon-btn" type="button" data-action="order-view" data-id="' + esc(s.id) + '" aria-label="View invoice ' + esc(s.invoice) + '" title="View receipt">' + icon('eye') + '</button>' +
            (st !== 'paid' && st !== 'refunded' ? '<button class="btn btn--outline btn--xs" type="button" data-action="order-pay" data-id="' + esc(s.id) + '">Collect</button>' : '') +
            (st === 'paid' ? '<button class="icon-btn icon-btn--danger" type="button" data-action="order-refund" data-id="' + esc(s.id) + '" aria-label="Refund ' + esc(s.invoice) + '" title="Refund">↩</button>' : '') +
            '</div></td></tr>'
          );
        })
        .join('') +
      '</tbody></table><p class="filter-empty" data-filter-empty="orders" hidden>No orders match those filters.</p></div></article>'
    );
  };

  /* ============================================================
     7. CUSTOMERS
     ============================================================ */
  V.customers = function () {
    const topPoints = db.customers.slice().sort((a, b) => num(b.points) - num(a.points))[0];
    return (
      viewHead('People', 'Customers', 'Profiles, purchase history, membership points, and outstanding balances.', '<button class="btn btn--primary" type="button" data-action="customer-new">' + icon('plus') + ' Add customer</button>') +
      '<div class="stat-strip">' +
      '<div class="stat"><span>Customers</span><strong>' + db.customers.length + '</strong></div>' +
      '<div class="stat"><span>Points issued</span><strong>' + numFmt(db.customers.reduce((s, c) => s + num(c.points), 0)) + '</strong></div>' +
      '<div class="stat"><span>Receivables</span><strong class="text-warn">' + money(totalReceivables()) + '</strong></div>' +
      '<div class="stat"><span>Top member</span><strong>' + esc(topPoints ? topPoints.name : '—') + '</strong></div>' +
      '</div>' +
      '<article class="panel"><div class="table-toolbar"><label class="search-field">' + icon('search') + '<input type="search" data-filter-for="customers" data-filter-key="q" placeholder="Search name, phone or address…" /></label>' +
      '<select data-filter-for="customers" data-filter-key="debt" aria-label="Filter customers by balance"><option value="">Everyone</option><option value="yes">Has balance</option><option value="no">No balance</option></select></div>' +
      '<div class="table-wrap table-wrap--tall"><table class="data-table" data-filter-table="customers"><thead><tr><th>Customer</th><th>Phone</th><th>Address</th><th class="ta-right">Points</th><th class="ta-right">Balance</th><th class="ta-right">Actions</th></tr></thead><tbody>' +
      db.customers
        .map((c) => {
          const debt = customerDebt(c.id);
          return (
            '<tr data-search="' + esc((c.name + ' ' + c.phone + ' ' + c.address).toLowerCase()) + '" data-debt="' + (debt > 0 ? 'yes' : 'no') + '">' +
            '<td><div class="cell-person">' + avatar(c.name) + '<div><strong>' + esc(c.name) + '</strong><small>' + esc(c.note || 'Member') + '</small></div></div></td>' +
            '<td class="mono">' + esc(c.phone || '—') + '</td><td class="muted">' + esc(c.address || '—') + '</td>' +
            '<td class="ta-right"><span class="points-pill">' + numFmt(c.points) + ' pts</span></td>' +
            '<td class="ta-right mono ' + (debt > 0 ? 'text-warn' : 'muted') + '">' + money(debt) + '</td>' +
            '<td class="ta-right"><div class="row-actions">' +
            '<button class="icon-btn" type="button" data-action="customer-view" data-id="' + esc(c.id) + '" aria-label="View ' + esc(c.name) + '" title="History">' + icon('eye') + '</button>' +
            (debt > 0 ? '<button class="btn btn--outline btn--xs" type="button" data-action="customer-pay" data-id="' + esc(c.id) + '">Collect</button>' : '') +
            '<button class="icon-btn" type="button" data-action="customer-edit" data-id="' + esc(c.id) + '" aria-label="Edit ' + esc(c.name) + '" title="Edit">' + icon('edit') + '</button>' +
            '<button class="icon-btn icon-btn--danger" type="button" data-action="customer-delete" data-id="' + esc(c.id) + '" aria-label="Delete ' + esc(c.name) + '" title="Delete">' + icon('trash') + '</button>' +
            '</div></td></tr>'
          );
        })
        .join('') +
      '</tbody></table><p class="filter-empty" data-filter-empty="customers" hidden>No customers match.</p></div></article>'
    );
  };

  /* ============================================================
     8. SUPPLIERS
     ============================================================ */
  V.suppliers = function () {
    return (
      viewHead('People', 'Suppliers', 'Purchase history, contact details, and outstanding payables.', '<button class="btn btn--outline" type="button" data-action="supplier-purchase">' + icon('inventory') + ' Record purchase</button><button class="btn btn--primary" type="button" data-action="supplier-new">' + icon('plus') + ' Add supplier</button>') +
      '<div class="stat-strip">' +
      '<div class="stat"><span>Suppliers</span><strong>' + db.suppliers.length + '</strong></div>' +
      '<div class="stat"><span>Purchases</span><strong>' + db.purchases.length + '</strong></div>' +
      '<div class="stat"><span>Payables</span><strong class="text-warn">' + money(totalPayables()) + '</strong></div>' +
      '<div class="stat"><span>Paid to suppliers</span><strong>' + money(db.purchases.reduce((s, p) => s + num(p.paid), 0)) + '</strong></div>' +
      '</div>' +
      '<article class="panel"><div class="table-toolbar"><label class="search-field">' + icon('search') + '<input type="search" data-filter-for="suppliers" data-filter-key="q" placeholder="Search supplier, phone or address…" /></label></div>' +
      '<div class="table-wrap"><table class="data-table" data-filter-table="suppliers"><thead><tr><th>Supplier</th><th>Phone</th><th>Address</th><th>Products</th><th class="ta-right">Owed</th><th class="ta-right">Actions</th></tr></thead><tbody>' +
      db.suppliers
        .map((s) => {
          const debt = supplierDebt(s.id);
          const count = db.products.filter((p) => p.supplierId === s.id).length;
          return (
            '<tr data-search="' + esc((s.name + ' ' + s.phone + ' ' + s.address).toLowerCase()) + '">' +
            '<td><div class="cell-person">' + avatar(s.name, 'avatar--square') + '<div><strong>' + esc(s.name) + '</strong><small>' + esc(s.note || 'Supplier') + '</small></div></div></td>' +
            '<td class="mono">' + esc(s.phone || '—') + '</td><td class="muted">' + esc(s.address || '—') + '</td>' +
            '<td class="muted">' + count + ' items</td>' +
            '<td class="ta-right mono ' + (debt > 0 ? 'text-warn' : 'muted') + '">' + money(debt) + '</td>' +
            '<td class="ta-right"><div class="row-actions">' +
            '<button class="icon-btn" type="button" data-action="supplier-view" data-id="' + esc(s.id) + '" aria-label="View ' + esc(s.name) + '" title="Purchases">' + icon('eye') + '</button>' +
            (debt > 0 ? '<button class="btn btn--outline btn--xs" type="button" data-action="supplier-pay" data-id="' + esc(s.id) + '">Pay</button>' : '') +
            '<button class="icon-btn" type="button" data-action="supplier-edit" data-id="' + esc(s.id) + '" aria-label="Edit ' + esc(s.name) + '" title="Edit">' + icon('edit') + '</button>' +
            '<button class="icon-btn icon-btn--danger" type="button" data-action="supplier-delete" data-id="' + esc(s.id) + '" aria-label="Delete ' + esc(s.name) + '" title="Delete">' + icon('trash') + '</button>' +
            '</div></td></tr>'
          );
        })
        .join('') +
      '</tbody></table><p class="filter-empty" data-filter-empty="suppliers" hidden>No suppliers match.</p></div></article>'
    );
  };

  /* ============================================================
     9. EMPLOYEES
     ============================================================ */
  V.employees = function () {
    const tab = ui().employeeTab || 'team';
    const attDate = ui().attDate || todayKey();
    const month = attDate.slice(0, 7);
    const monthName = new Date(attDate + 'T12:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    let body = '';

    if (tab === 'team') {
      body =
        '<article class="panel"><div class="table-toolbar"><label class="search-field">' + icon('search') + '<input type="search" data-filter-for="employees" data-filter-key="q" placeholder="Search employee or role…" /></label><span class="muted-xs">' + db.employees.filter((e) => e.active !== false).length + ' active staff</span></div>' +
        '<div class="table-wrap"><table class="data-table" data-filter-table="employees"><thead><tr><th>Employee</th><th>Role</th><th>Badge</th><th>Phone</th><th class="ta-right">Salary</th><th>Started</th><th>Status</th><th class="ta-right">Actions</th></tr></thead><tbody>' +
        db.employees
          .map(
            (e) =>
              '<tr data-search="' + esc((e.name + ' ' + e.role + ' ' + e.phone + ' ' + (e.badge || '')).toLowerCase()) + '">' +
              '<td><div class="cell-person">' + avatar(e.name) + '<div><strong>' + esc(e.name) + '</strong><small class="mono">' + esc(e.phone) + '</small></div></div></td>' +
              '<td><span class="role-pill">' + esc(e.role) + '</span></td>' +
              '<td class="mono">' + esc(e.badge || '—') + '</td>' +
              '<td class="mono">' + esc(e.phone || '—') + '</td>' +
              '<td class="ta-right mono">' + money(e.salary) + '<small class="block muted">/ month</small></td>' +
              '<td class="muted">' + esc(fmtDate(e.startDate)) + '</td>' +
              '<td>' + (e.active === false ? badge('muted', 'Inactive') : badge('ok', 'Active')) + '</td>' +
              '<td class="ta-right"><div class="row-actions">' +
              '<button class="icon-btn" type="button" data-action="employee-qr" data-id="' + esc(e.id) + '" aria-label="Show QR badge for ' + esc(e.name) + '" title="QR badge">' + icon('qr') + '</button>' +
              '<button class="icon-btn" type="button" data-action="employee-edit" data-id="' + esc(e.id) + '" aria-label="Edit ' + esc(e.name) + '" title="Edit">' + icon('edit') + '</button>' +
              '<button class="icon-btn icon-btn--danger" type="button" data-action="employee-delete" data-id="' + esc(e.id) + '" aria-label="Delete ' + esc(e.name) + '" title="Delete">' + icon('trash') + '</button>' +
              '</div></td></tr>'
          )
          .join('') +
        '</tbody></table><p class="filter-empty" data-filter-empty="employees" hidden>No employees match.</p></div></article>';
    } else {
      const todayRec = (empId) => attendanceFor(empId, attDate);
      const lastScan = ui().attLastScan;
      const lastEmployee = lastScan && lastScan.date === attDate ? employeeById(lastScan.employeeId) : null;
      const scanNote =
        lastScan && lastEmployee
          ? 'Last scan: <strong>' +
            esc(lastEmployee.name) +
            '</strong> ' +
            (lastScan.action === 'out' ? 'checked out' : 'checked in') +
            ' at ' +
            esc(fmtTime(lastScan.at)) +
            (lastScan.action === 'out' ? '. Attendance complete for this date.' : '. Scan again to check out.')
          : 'Use a USB/Bluetooth scanner or the camera. Arrivals after 09:00 are marked late.';
      const counts = { present: 0, late: 0, absent: 0, leave: 0 };
      db.employees.forEach((e) => {
        const rec = todayRec(e.id);
        if (rec && counts[rec.status] != null) counts[rec.status] += 1;
      });
      body =
        '<div class="split-2 split-2--wide">' +
        '<article class="panel"><div class="panel-head"><div><p class="eyebrow">Daily roster</p><h2>Attendance</h2></div><label class="field field--tight date-field"><span>Date</span><input type="date" data-att-date value="' + esc(attDate) + '" /></label></div>' +
        '<div class="att-scan-card">' +
        '<div class="att-scan-copy"><span class="att-scan-icon">' + icon('scan') + '</span><div><strong>Scan to attendance</strong><span class="muted-xs">Scan a staff QR badge or type the badge code, then press Enter.</span></div></div>' +
        '<form class="att-scan-form" data-form="att-scan" novalidate>' +
        '<label class="field field--tight"><span>Badge code</span><input name="code" type="text" autocomplete="off" spellcheck="false" placeholder="e.g. NYM-1003" data-att-scan aria-describedby="att-scan-help" /></label>' +
        '<button class="btn btn--primary btn--sm" type="submit">' + icon('scan') + 'Mark attendance</button>' +
        '<button class="btn btn--outline btn--sm" type="button" data-action="att-scan-camera">' + icon('camera') + 'Camera</button>' +
        '</form>' +
        '<p class="att-scan-help" id="att-scan-help">' + scanNote + '</p>' +
        '</div>' +
        '<div class="att-summary"><span class="att-chip att-chip--ok">' + counts.present + ' present</span><span class="att-chip att-chip--warn">' + counts.late + ' late</span><span class="att-chip att-chip--bad">' + counts.absent + ' absent</span><span class="att-chip att-chip--info">' + counts.leave + ' leave</span></div>' +
        '<div class="roster">' +
        db.employees
          .filter((e) => e.active !== false)
          .map((e) => {
            const rec = todayRec(e.id);
            const status = rec ? rec.status : '';
            const times = rec && rec.checkIn ? 'In ' + fmtTime(rec.checkIn) + (rec.checkOut ? ' · Out ' + fmtTime(rec.checkOut) : '') : '';
            return (
              '<div class="roster-row"><div class="cell-person">' + avatar(e.name) + '<div><strong>' + esc(e.name) + '</strong><small>' + esc(e.role) + ' · ' + esc(e.badge || '—') + '</small>' +
              (times ? '<small class="att-time">' + esc(times) + '</small>' : '') +
              '</div></div>' +
              '<div class="roster-actions"><div class="segmented segmented--sm">' +
              ['present', 'late', 'absent', 'leave']
                .map(
                  (s) =>
                    '<button type="button" class="seg ' + (status === s ? 'is-active seg--' + s : '') + '" data-action="att-set" data-id="' + esc(e.id) + '" data-status="' + s + '">' +
                    s.charAt(0).toUpperCase() + s.slice(1) +
                    '</button>'
                )
                .join('') +
              '</div>' +
              '<button class="icon-btn att-qr-btn" type="button" data-action="employee-qr" data-id="' + esc(e.id) + '" aria-label="Show QR badge for ' + esc(e.name) + '" title="QR badge">' + icon('qr') + '</button>' +
              '</div></div>'
            );
          })
          .join('') +
        '</div></article>' +
        '<article class="panel"><div class="panel-head"><div><p class="eyebrow">Payroll preview</p><h2>' + esc(monthName) + '</h2></div></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Employee</th><th class="ta-right">Base</th><th class="ta-right">P / L / A</th><th class="ta-right">Payable</th></tr></thead><tbody>' +
        db.employees
          .map((e) => {
            const recs = db.attendance.filter((a) => a.employeeId === e.id && a.date.slice(0, 7) === month);
            const present = recs.filter((a) => a.status === 'present').length;
            const late = recs.filter((a) => a.status === 'late').length;
            const absent = recs.filter((a) => a.status === 'absent').length;
            const dayRate = num(e.salary) / 26;
            const payable = Math.max(0, round2(num(e.salary) - absent * dayRate - late * dayRate * 0.5));
            return (
              '<tr><td><strong>' + esc(e.name) + '</strong><small class="block muted">' + esc(e.role) + '</small></td><td class="ta-right mono">' + money(e.salary) + '</td><td class="ta-right"><span class="text-ok">' + present + '</span> / <span class="text-warn">' + late + '</span> / <span class="text-bad">' + absent + '</span></td><td class="ta-right mono"><strong>' + money(payable) + '</strong></td></tr>'
            );
          })
          .join('') +
        '</tbody></table></div><p class="panel-note">Payable estimate uses 26 working days, half-day deduction for late arrivals, and a full day for absences.</p></article></div>';
    }

    return (
      viewHead('Team', 'Employees', 'Roles, salaries, attendance, and payroll at a glance.', '<button class="btn btn--primary" type="button" data-action="employee-new">' + icon('plus') + ' Add employee</button>') +
      '<div class="tabs" role="tablist" aria-label="Employee sections"><button class="tab ' + (tab === 'team' ? 'is-active' : '') + '" type="button" role="tab" aria-selected="' + (tab === 'team') + '" data-action="emp-tab" data-tab="team">Team &amp; roles</button><button class="tab ' + (tab === 'attendance' ? 'is-active' : '') + '" type="button" role="tab" aria-selected="' + (tab === 'attendance') + '" data-action="emp-tab" data-tab="attendance">Attendance &amp; payroll</button></div>' +
      body
    );
  };

  /* ============================================================
     10. PAYMENTS
     ============================================================ */
  V.payments = function () {
    const rows = P.paymentRows();
    const thisMonth = todayKey().slice(0, 7);
    const received = round2(
      rows.filter((r) => r.kind === 'sale' && r.at.slice(0, 7) === thisMonth).reduce((s, r) => s + num(r.paid), 0)
    );
    return (
      viewHead('Records', 'Payments', 'Cash, QR code, ABA, and ACLEDA — with live payment statuses.', '<a class="btn btn--outline" href="#/expenses">' + icon('expenses') + ' Expenses</a>') +
      '<div class="stat-strip">' +
      '<div class="stat"><span>Collected this month</span><strong>' + money(received) + '</strong></div>' +
      '<div class="stat"><span>Receivables</span><strong class="text-warn">' + money(totalReceivables()) + '</strong></div>' +
      '<div class="stat"><span>Supplier payables</span><strong class="text-warn">' + money(totalPayables()) + '</strong></div>' +
      '<div class="stat"><span>Transactions</span><strong>' + rows.length + '</strong></div>' +
      '</div>' +
      '<div class="grid-2 grid-2--tight">' +
      '<article class="panel pay-method-panel"><div class="panel-head"><div><p class="eyebrow">Last 30 days</p><h2>Collected by method</h2></div></div><div class="method-grid">' +
      ['cash', 'qr', 'aba', 'acleda']
        .map((m) => {
          const total = round2(
            db.sales
              .filter((s) => s.method === m && dateKeyOf(s.createdAt) >= H.shiftDayKey(todayKey(), -29))
              .reduce((sum, s) => sum + num(s.paid), 0)
          );
          return '<div class="method-card" style="--tile:' + METHOD[m].color + '"><span class="method-icon">' + METHOD[m].icon + '</span><span><small>' + METHOD[m].label + '</small><strong>' + money(total) + '</strong></span></div>';
        })
        .join('') +
      '</div></article>' +
      '<article class="panel"><div class="panel-head"><div><p class="eyebrow">Outstanding</p><h2>Debts to settle</h2></div><a class="link" href="#/customers">Customers ↗</a></div>' +
      '<div class="debt-grid"><div class="debt-box"><span>Customer receivables</span><strong class="text-warn">' + money(totalReceivables()) + '</strong><small>Owed by customers on credit sales</small></div><div class="debt-box"><span>Supplier payables</span><strong class="text-warn">' + money(totalPayables()) + '</strong><small>Owed to suppliers on purchases</small></div></div></article>' +
      '</div>' +
      '<article class="panel"><div class="table-toolbar"><label class="search-field">' + icon('search') + '<input type="search" data-filter-for="payments" data-filter-key="q" placeholder="Search reference or party…" /></label>' +
      '<select data-filter-for="payments" data-filter-key="status" aria-label="Filter payments by status"><option value="">All statuses</option><option value="paid">Paid</option><option value="pending">Pending</option><option value="partial">Partial</option><option value="refunded">Refunded</option></select>' +
      '<select data-filter-for="payments" data-filter-key="method" aria-label="Filter payments by method"><option value="">All methods</option><option value="cash">Cash</option><option value="qr">QR Code</option><option value="aba">ABA Bank</option><option value="acleda">ACLEDA</option></select></div>' +
      '<div class="table-wrap table-wrap--tall"><table class="data-table" data-filter-table="payments"><thead><tr><th>Reference</th><th>Party</th><th>Method</th><th class="ta-right">Total</th><th class="ta-right">Paid</th><th class="ta-right">Balance</th><th>Status</th><th class="ta-right">Actions</th></tr></thead><tbody>' +
      rows
        .map(
          (r) =>
            '<tr data-search="' + esc((r.label + ' ' + r.party).toLowerCase()) + '" data-status="' + esc(r.status) + '" data-method="' + esc(r.method) + '">' +
            '<td><strong class="mono">' + esc(r.label) + '</strong><small class="block muted">' + esc(r.kind === 'sale' ? 'Sale' : 'Purchase') + ' · ' + esc(fmtDate(r.at)) + '</small></td>' +
            '<td>' + esc(r.party) + '</td><td>' + methodBadge(r.method) + '</td>' +
            '<td class="ta-right mono">' + money(r.total) + '</td><td class="ta-right mono">' + money(r.paid) + '</td>' +
            '<td class="ta-right mono ' + (num(r.balance) > 0 ? 'text-warn' : 'muted') + '">' + money(r.balance) + '</td>' +
            '<td>' + statusBadge(r.status) + '</td>' +
            '<td class="ta-right">' + (num(r.balance) > 0 ? '<button class="btn btn--outline btn--xs" type="button" data-action="payment-pay" data-kind="' + esc(r.kind) + '" data-id="' + esc(r.refId) + '">Record payment</button>' : '<span class="muted">Settled</span>') + '</td></tr>'
        )
        .join('') +
      '</tbody></table><p class="filter-empty" data-filter-empty="payments" hidden>No payments match.</p></div></article>'
    );
  };

  /* ============================================================
     11. EXPENSES
     ============================================================ */
  V.expenses = function () {
    const tab = ui().expenseTab || 'overview';
    const month = todayKey().slice(0, 7);
    const monthSales = db.sales.filter((s) => s.status !== 'refunded' && dateKeyOf(s.createdAt).slice(0, 7) === month);
    const salesIncome = round2(monthSales.reduce((s, x) => s + num(x.total), 0));
    const otherIncome = round2(db.incomes.filter((i) => dateKeyOf(i.date).slice(0, 7) === month).reduce((s, i) => s + num(i.amount), 0));
    const otherExpenses = round2(db.expenses.filter((x) => dateKeyOf(x.date).slice(0, 7) === month).reduce((s, x) => s + num(x.amount), 0));
    const cogs = round2(monthSales.reduce((s, x) => s + num(x.cogs), 0));
    const netProfit = round2(salesIncome + otherIncome - cogs - otherExpenses);
    const tabBtn = (key, label) =>
      '<button class="tab' + (tab === key ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (tab === key) + '" data-action="exp-tab" data-tab="' + key + '">' + label + '</button>';

    let body = '';
    if (tab === 'overview') {
      const byCat = new Map();
      db.expenses
        .filter((x) => dateKeyOf(x.date).slice(0, 7) === month)
        .forEach((x) => byCat.set(x.category, round2((byCat.get(x.category) || 0) + num(x.amount))));
      const catRows = [...byCat.entries()].sort((a, b) => b[1] - a[1]);
      body =
        '<div class="kpi-grid kpi-grid--3">' +
        kpi({ label: 'Income this month', value: money(salesIncome + otherIncome), sub: money(salesIncome) + ' sales · ' + money(otherIncome) + ' other', icon: 'reports', tone: 'accent' }) +
        kpi({ label: 'Expenses', value: money(otherExpenses + cogs), sub: money(cogs) + ' cost of goods + ' + money(otherExpenses) + ' operating', icon: 'expenses' }) +
        kpi({ label: 'Net profit', value: money(netProfit), sub: salesIncome + otherIncome > 0 ? Math.round((netProfit / (salesIncome + otherIncome)) * 100) + '% margin' : 'No income yet', icon: 'reports', tone: netProfit >= 0 ? '' : 'warn' }) +
        '</div>' +
        '<div class="grid-2"><article class="panel"><div class="panel-head"><div><p class="eyebrow">This month</p><h2>Expense breakdown</h2></div><a class="link" href="#/reports">Reports ↗</a></div>' +
        (catRows.length ? hbars(catRows.map(([label, value], i) => ({ label, value, color: ['#c9f75a', '#7ef0c1', '#7cc7ff', '#ffc857', '#ff9ec7', '#b39dff'][i % 6] }))) : empty('No expenses logged', 'Add an expense to start tracking spending.')) +
        '</article>' +
        '<article class="panel"><div class="panel-head"><div><p class="eyebrow">Ledger</p><h2>Latest expenses</h2></div><button class="btn btn--outline btn--xs" type="button" data-action="expense-new">' + icon('plus') + ' Add</button></div>' +
        '<ul class="mini-list">' +
        db.expenses
          .slice()
          .sort((a, b) => new Date(b.date) - new Date(a.date))
          .slice(0, 6)
          .map(
            (x) =>
              '<li><span class="mini-main"><span class="ledger-icon">' + icon('expenses') + '</span><span><strong>' + esc(x.title) + '</strong><small>' + esc(x.category + ' · ' + fmtDate(x.date)) + '</small></span></span><span class="mini-side"><strong class="mono">−' + money(x.amount) + '</strong><span class="muted-xs">' + esc(methodLabel(x.method)) + '</span></span></li>'
          )
          .join('') +
        '</ul></article></div>';
    } else if (tab === 'expenses') {
      body =
        '<article class="panel"><div class="table-toolbar"><label class="search-field">' + icon('search') + '<input type="search" data-filter-for="expenses" data-filter-key="q" placeholder="Search expense or category…" /></label><button class="btn btn--primary btn--sm" type="button" data-action="expense-new">' + icon('plus') + ' Add expense</button></div>' +
        '<div class="table-wrap"><table class="data-table" data-filter-table="expenses"><thead><tr><th>Expense</th><th>Category</th><th>Date</th><th>Method</th><th class="ta-right">Amount</th><th class="ta-right">Actions</th></tr></thead><tbody>' +
        db.expenses
          .slice()
          .sort((a, b) => new Date(b.date) - new Date(a.date))
          .map(
            (x) =>
              '<tr data-search="' + esc((x.title + ' ' + x.category).toLowerCase()) + '"><td><strong>' + esc(x.title) + '</strong>' + (x.note ? '<small class="block muted">' + esc(x.note) + '</small>' : '') + '</td><td><span class="cat-pill cat-pill--plain">' + esc(x.category) + '</span></td><td class="muted">' + esc(fmtDate(x.date)) + '</td><td>' + methodBadge(x.method) + '</td><td class="ta-right mono">−' + money(x.amount) + '</td>' +
              '<td class="ta-right"><div class="row-actions"><button class="icon-btn" type="button" data-action="expense-edit" data-id="' + esc(x.id) + '" aria-label="Edit expense" title="Edit">' + icon('edit') + '</button><button class="icon-btn icon-btn--danger" type="button" data-action="expense-delete" data-id="' + esc(x.id) + '" aria-label="Delete expense" title="Delete">' + icon('trash') + '</button></div></td></tr>'
          )
          .join('') +
        '</tbody></table><p class="filter-empty" data-filter-empty="expenses" hidden>No expenses match.</p></div><p class="panel-note">Total operating expenses this month: <strong>' + money(otherExpenses) + '</strong></p></article>';
    } else {
      body =
        '<article class="panel"><div class="table-toolbar"><label class="search-field">' + icon('search') + '<input type="search" data-filter-for="incomes" data-filter-key="q" placeholder="Search income…" /></label><button class="btn btn--primary btn--sm" type="button" data-action="income-new">' + icon('plus') + ' Record income</button></div>' +
        '<div class="table-wrap"><table class="data-table" data-filter-table="incomes"><thead><tr><th>Income</th><th>Category</th><th>Date</th><th class="ta-right">Amount</th><th class="ta-right">Actions</th></tr></thead><tbody>' +
        db.incomes
          .slice()
          .sort((a, b) => new Date(b.date) - new Date(a.date))
          .map(
            (x) =>
              '<tr data-search="' + esc((x.title + ' ' + x.category).toLowerCase()) + '"><td><strong>' + esc(x.title) + '</strong>' + (x.note ? '<small class="block muted">' + esc(x.note) + '</small>' : '') + '</td><td><span class="cat-pill cat-pill--plain">' + esc(x.category) + '</span></td><td class="muted">' + esc(fmtDate(x.date)) + '</td><td class="ta-right mono text-ok">+' + money(x.amount) + '</td><td class="ta-right"><button class="icon-btn icon-btn--danger" type="button" data-action="income-delete" data-id="' + esc(x.id) + '" aria-label="Delete income" title="Delete">' + icon('trash') + '</button></td></tr>'
          )
          .join('') +
        '</tbody></table><p class="filter-empty" data-filter-empty="incomes" hidden>No income records match.</p></div><p class="panel-note">Other income this month: <strong>' + money(otherIncome) + '</strong> · Sales income is tracked automatically.</p></article>';
    }

    return (
      viewHead('Money', 'Income &amp; expenses', 'Record costs, other income, and see profit as it happens.', '<button class="btn btn--outline" type="button" data-action="income-new">' + icon('plus') + ' Income</button><button class="btn btn--primary" type="button" data-action="expense-new">' + icon('plus') + ' Add expense</button>') +
      '<div class="tabs" role="tablist" aria-label="Expense sections">' + tabBtn('overview', 'Overview') + tabBtn('expenses', 'Expenses') + tabBtn('income', 'Other income') + '</div>' +
      body
    );
  };

  /* ============================================================
     12. REPORTS
     ============================================================ */
  V.reports = function () {
    const r = ui().report || { tab: 'daily', from: todayKey().slice(0, 7) + '-01', to: todayKey() };
    const tab = r.tab || 'daily';
    const from = r.from || todayKey().slice(0, 7) + '-01';
    const to = r.to || todayKey();
    const sales = salesInRange(from, to);
    const tabBtn = (key, label) =>
      '<button class="tab' + (tab === key ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (tab === key) + '" data-action="report-tab" data-tab="' + key + '">' + label + '</button>';

    let title = '';
    let head = '';
    let rows = '';
    let summary = '';
    let csvName = 'report';

    if (tab === 'daily' || tab === 'monthly') {
      const monthly = tab === 'monthly';
      const map = new Map();
      sales.forEach((s) => {
        const key = monthly ? dateKeyOf(s.createdAt).slice(0, 7) : dateKeyOf(s.createdAt);
        const row = map.get(key) || { orders: 0, gross: 0, discount: 0, tax: 0, net: 0, profit: 0 };
        row.orders += 1;
        row.gross += num(s.subtotal);
        row.discount += num(s.discount);
        row.tax += num(s.tax);
        row.net += num(s.total);
        row.profit += num(s.profit);
        map.set(key, row);
      });
      const list = [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
      title = monthly ? 'Monthly sales' : 'Daily sales';
      head = '<tr><th>' + (monthly ? 'Month' : 'Date') + '</th><th class="ta-right">Orders</th><th class="ta-right">Gross</th><th class="ta-right">Discounts</th><th class="ta-right">Tax</th><th class="ta-right">Net sales</th><th class="ta-right">Profit</th></tr>';
      rows = list.length
        ? list
            .map(
              ([key, x]) =>
                '<tr><td><strong>' +
                esc(monthly ? new Date(key + '-02T12:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : fmtDate(key)) +
                '</strong></td><td class="ta-right">' +
                x.orders +
                '</td><td class="ta-right mono">' +
                money(x.gross) +
                '</td><td class="ta-right mono muted">−' +
                money(x.discount) +
                '</td><td class="ta-right mono muted">' +
                money(x.tax) +
                '</td><td class="ta-right mono"><strong>' +
                money(x.net) +
                '</strong></td><td class="ta-right mono text-ok">' +
                money(x.profit) +
                '</td></tr>'
            )
            .join('')
        : '<tr><td colspan="7"><div class="table-empty">No sales between those dates.</div></td></tr>';
      summary =
        '<div class="stat-strip stat-strip--panel"><div class="stat"><span>Orders</span><strong>' +
        sales.length +
        '</strong></div><div class="stat"><span>Net sales</span><strong>' +
        money(sales.reduce((s, x) => s + num(x.total), 0)) +
        '</strong></div><div class="stat"><span>Discounts</span><strong>−' +
        money(sales.reduce((s, x) => s + num(x.discount), 0)) +
        '</strong></div><div class="stat"><span>Profit</span><strong class="text-ok">' +
        money(sales.reduce((s, x) => s + num(x.profit), 0)) +
        '</strong></div></div>';
      csvName = monthly ? 'monthly-sales' : 'daily-sales';
    } else if (tab === 'best') {
      const map = new Map();
      sales.forEach((s) =>
        s.items.forEach((it) => {
          const row = map.get(it.productId) || { name: it.name, qty: 0, revenue: 0, profit: 0 };
          row.qty += num(it.qty);
          row.revenue += num(it.price) * num(it.qty);
          row.profit += (num(it.price) - num(it.cost)) * num(it.qty);
          map.set(it.productId, row);
        })
      );
      const list = [...map.values()].sort((a, b) => b.qty - a.qty);
      title = 'Best-selling products';
      head = '<tr><th>#</th><th>Product</th><th class="ta-right">Units sold</th><th class="ta-right">Revenue</th><th class="ta-right">Profit</th><th>Share</th></tr>';
      const max = Math.max(1, ...list.map((x) => x.qty));
      rows = list.length
        ? list
            .map(
              (x, i) =>
                '<tr><td class="muted">' +
                (i + 1) +
                '</td><td><strong>' +
                esc(x.name) +
                '</strong></td><td class="ta-right mono">' +
                numFmt(x.qty) +
                '</td><td class="ta-right mono">' +
                money(x.revenue) +
                '</td><td class="ta-right mono text-ok">' +
                money(x.profit) +
                '</td><td><div class="inline-bar"><span style="width:' +
                Math.max(3, (x.qty / max) * 100) +
                '%"></span></div></td></tr>'
            )
            .join('')
        : '<tr><td colspan="6"><div class="table-empty">No sales in that range.</div></td></tr>';
      summary = '<p class="panel-note">Ranked by units sold between ' + esc(fmtDate(from)) + ' and ' + esc(fmtDate(to)) + '.</p>';
      csvName = 'best-sellers';
    } else if (tab === 'stock') {
      title = 'Remaining stock';
      head = '<tr><th>Product</th><th>Category</th><th class="ta-right">On hand</th><th class="ta-right">Cost value</th><th class="ta-right">Retail value</th><th>Status</th></tr>';
      const list = db.products.slice().sort((a, b) => num(a.stock) - num(b.stock));
      rows = list
        .map((p) => {
          const meta = productMeta(p);
          return '<tr><td><div class="cell-product">' + thumb(p, 'thumb--sm') + '<div><strong>' + esc(p.name) + '</strong><small class="mono">' + esc(p.sku) + '</small></div></div></td><td class="muted">' + esc(meta.category.name) + '</td><td class="ta-right mono">' + numFmt(p.stock) + '</td><td class="ta-right mono">' + money(num(p.stock) * num(p.cost)) + '</td><td class="ta-right mono">' + money(num(p.stock) * num(p.price)) + '</td><td>' + statusBadge(meta.status) + '</td></tr>';
        })
        .join('');
      summary =
        '<div class="stat-strip stat-strip--panel"><div class="stat"><span>Units</span><strong>' +
        numFmt(db.products.reduce((s, p) => s + num(p.stock), 0)) +
        '</strong></div><div class="stat"><span>Cost value</span><strong>' +
        money(stockValue()) +
        '</strong></div><div class="stat"><span>Retail value</span><strong>' +
        money(db.products.reduce((s, p) => s + num(p.stock) * num(p.price), 0)) +
        '</strong></div><div class="stat"><span>Low stock</span><strong class="text-warn">' +
        lowStock().length +
        '</strong></div></div>';
      csvName = 'remaining-stock';
    } else {
      const netSales = round2(sales.reduce((s, x) => s + num(x.total), 0));
      const cogs = round2(sales.reduce((s, x) => s + num(x.cogs), 0));
      const gross = round2(netSales - cogs);
      const otherInc = round2(db.incomes.filter((i) => dateKeyOf(i.date) >= from && dateKeyOf(i.date) <= to).reduce((s, i) => s + num(i.amount), 0));
      const expenseRows = db.expenses.filter((x) => dateKeyOf(x.date) >= from && dateKeyOf(x.date) <= to);
      const expenses = round2(expenseRows.reduce((s, x) => s + num(x.amount), 0));
      const net = round2(gross + otherInc - expenses);
      const byCat = new Map();
      expenseRows.forEach((x) => byCat.set(x.category, round2((byCat.get(x.category) || 0) + num(x.amount))));
      title = 'Profit & loss';
      head = '<tr><th>Category</th><th class="ta-right">Amount</th><th class="ta-right">Share</th></tr>';
      rows =
        '<tr class="row-strong"><td>Net sales</td><td class="ta-right mono">' +
        money(netSales) +
        '</td><td class="ta-right muted">100%</td></tr>' +
        '<tr><td class="muted">Cost of goods sold</td><td class="ta-right mono">−' +
        money(cogs) +
        '</td><td class="ta-right muted">' +
        (netSales ? Math.round((cogs / netSales) * 100) : 0) +
        '%</td></tr>' +
        '<tr class="row-strong"><td>Gross profit</td><td class="ta-right mono text-ok">' +
        money(gross) +
        '</td><td class="ta-right muted">' +
        (netSales ? Math.round((gross / netSales) * 100) : 0) +
        '%</td></tr>' +
        '<tr><td class="muted">Other income</td><td class="ta-right mono">' +
        money(otherInc) +
        '</td><td class="ta-right muted">—</td></tr>' +
        [...byCat.entries()]
          .sort((a, b) => b[1] - a[1])
          .map(
            ([cat, amt]) =>
              '<tr><td class="muted">' + esc(cat) + '</td><td class="ta-right mono">−' + money(amt) + '</td><td class="ta-right muted">' + (netSales ? Math.round((amt / netSales) * 100) : 0) + '%</td></tr>'
          )
          .join('') +
        '<tr class="row-strong"><td>Net profit</td><td class="ta-right mono ' +
        (net >= 0 ? 'text-ok' : 'text-bad') +
        '">' +
        money(net) +
        '</td><td class="ta-right muted">' +
        (netSales ? Math.round((net / netSales) * 100) : 0) +
        '%</td></tr>';
      summary =
        '<div class="stat-strip stat-strip--panel"><div class="stat"><span>Net sales</span><strong>' +
        money(netSales) +
        '</strong></div><div class="stat"><span>Gross profit</span><strong class="text-ok">' +
        money(gross) +
        '</strong></div><div class="stat"><span>Operating expenses</span><strong>−' +
        money(expenses) +
        '</strong></div><div class="stat"><span>Net profit</span><strong class="' +
        (net >= 0 ? 'text-ok' : 'text-bad') +
        '">' +
        money(net) +
        '</strong></div></div>';
      csvName = 'profit-and-loss';
    }

    return (
      viewHead('Insights', 'Reports &amp; analytics', 'Daily and monthly sales, best sellers, stock, and profit — ready to print.', '<button class="btn btn--outline" type="button" data-action="report-export">' + icon('download') + ' CSV</button><button class="btn btn--outline" type="button" data-action="report-print">' + icon('print') + ' Print</button>') +
      '<div class="report-toolbar panel"><div class="date-range"><label class="field field--tight"><span>From</span><input type="date" data-report-from value="' + esc(from) + '" /></label><label class="field field--tight"><span>To</span><input type="date" data-report-to value="' + esc(to) + '" /></label><button class="btn btn--primary btn--sm" type="button" data-action="report-apply">Apply</button></div>' +
      '<div class="quick-ranges"><button class="chip" type="button" data-action="report-range" data-range="7">Last 7 days</button><button class="chip" type="button" data-action="report-range" data-range="30">Last 30 days</button><button class="chip" type="button" data-action="report-range" data-range="month">This month</button></div></div>' +
      '<div class="tabs" role="tablist" aria-label="Report sections">' + tabBtn('daily', 'Daily sales') + tabBtn('monthly', 'Monthly sales') + tabBtn('best', 'Best sellers') + tabBtn('stock', 'Remaining stock') + tabBtn('pnl', 'Profit &amp; loss') + '</div>' +
      summary +
      '<article class="panel" id="report-panel"><div class="panel-head"><div><p class="eyebrow">' + esc(fmtDate(from) + ' — ' + fmtDate(to)) + '</p><h2>' + title + '</h2></div><span class="muted-xs">' + esc(csvName.replace(/-/g, ' ')) + '</span></div>' +
      '<div class="table-wrap table-wrap--tall"><table class="data-table" id="report-table"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div></article>'
    );
  };

  /* ============================================================
     13. SETTINGS
     ============================================================ */
  V.settings = function () {
    const s = db.settings;
    const roles = [
      { key: 'admin', label: 'Admin' },
      { key: 'manager', label: 'Manager' },
      { key: 'cashier', label: 'Cashier' },
    ];
    return (
      viewHead('System', 'Settings', 'Store profile, receipt details, team access, and local data.', '') +
      '<div class="grid-2 grid-2--wide-left">' +
      '<article class="panel"><div class="panel-head"><div><p class="eyebrow">Store profile</p><h2>Shop details</h2></div></div>' +
      '<form class="form-grid" data-form="settings" novalidate>' +
      '<label class="field field--full"><span>Store name</span><input type="text" name="storeName" value="' + esc(s.storeName) + '" required /></label>' +
      '<label class="field field--full"><span>Tagline</span><input type="text" name="storeTagline" value="' + esc(s.storeTagline) + '" /></label>' +
      '<label class="field"><span>Phone</span><input type="text" name="phone" value="' + esc(s.phone) + '" /></label>' +
      '<label class="field"><span>Tax rate (%)</span><input type="number" name="taxRate" min="0" max="50" step="0.5" value="' + esc(s.taxRate) + '" /></label>' +
      '<label class="field field--full"><span>Address</span><input type="text" name="address" value="' + esc(s.address) + '" /></label>' +
      '<label class="field"><span>Low-stock threshold</span><input type="number" name="lowStockThreshold" min="0" step="1" value="' + esc(s.lowStockThreshold) + '" /></label>' +
      '<label class="field field--full"><span>Receipt footer</span><textarea name="receiptFooter" rows="2">' + esc(s.receiptFooter) + '</textarea></label>' +
      '<div class="form-actions field--full"><button class="btn btn--primary" type="submit">Save settings</button></div>' +
      '</form></article>' +
      '<div class="stack">' +
      '<article class="panel"><div class="panel-head"><div><p class="eyebrow">Appearance</p><h2>Theme</h2></div></div><div class="theme-choice"><button class="theme-option ' + (P.theme.get() === 'dark' ? 'is-active' : '') + '" type="button" data-action="theme-set" data-theme="dark"><span class="theme-swatch theme-swatch--dark"></span><strong>Dark</strong><small>Low-light friendly</small></button><button class="theme-option ' + (P.theme.get() === 'light' ? 'is-active' : '') + '" type="button" data-action="theme-set" data-theme="light"><span class="theme-swatch theme-swatch--light"></span><strong>Light</strong><small>Bright &amp; clean</small></button></div></article>' +
      '<article class="panel"><div class="panel-head"><div><p class="eyebrow">Backup</p><h2>Local data</h2></div></div><p class="muted-sm">Everything is stored in this browser. Export a JSON backup before clearing site data.</p><div class="form-actions"><button class="btn btn--outline btn--sm" type="button" data-action="backup-export">' + icon('download') + ' Export backup</button><button class="btn btn--outline btn--sm" type="button" data-action="backup-import">Import</button><button class="btn btn--danger btn--sm" type="button" data-action="data-reset">Reset demo</button><input type="file" id="backup-file" accept="application/json" hidden /></div></article>' +
      '</div></div>' +
      '<article class="panel"><div class="panel-head"><div><p class="eyebrow">Team</p><h2>User accounts</h2></div><button class="btn btn--primary btn--sm" type="button" data-action="user-new">' + icon('plus') + ' Add user</button></div>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Status</th><th class="ta-right">Actions</th></tr></thead><tbody>' +
      db.users
        .map(
          (u) =>
            '<tr><td><div class="cell-person">' + avatar(u.name) + '<div><strong>' + esc(u.name) + '</strong><small>' + esc(u.role) + '</small></div></div></td><td class="mono">' + esc(u.username) + '</td><td><span class="role-pill">' + esc(userRoleLabel(u.role)) + '</span></td><td>' + (u.active === false ? badge('muted', 'Disabled') : badge('ok', 'Active')) + '</td><td class="ta-right"><div class="row-actions"><button class="icon-btn" type="button" data-action="user-edit" data-id="' + esc(u.id) + '" aria-label="Edit user" title="Edit">' + icon('edit') + '</button>' + (u.username === 'admin' ? '' : '<button class="icon-btn icon-btn--danger" type="button" data-action="user-delete" data-id="' + esc(u.id) + '" aria-label="Delete user" title="Delete">' + icon('trash') + '</button>') + '</div></td></tr>'
        )
        .join('') +
      '</tbody></table></div></article>' +
      '<article class="panel"><div class="panel-head"><div><p class="eyebrow">Permissions</p><h2>Access levels</h2></div><span class="muted-xs">Admin always has full access</span></div>' +
      '<div class="table-wrap"><table class="data-table perm-table"><thead><tr><th>Module</th>' +
      roles.map((r) => '<th class="ta-center">' + r.label + '</th>').join('') +
      '</tr></thead><tbody>' +
      P.MODULES.map(
        (m) =>
          '<tr><td><span class="perm-module">' + icon(m.icon) + ' ' + esc(m.label) + '</span></td>' +
          roles
            .map((r) => {
              const checked = r.key === 'admin' || (db.rolePermissions[r.key] || []).includes(m.key);
              return '<td class="ta-center"><label class="check check--center"><input type="checkbox" data-perm-role="' + r.key + '" data-perm-module="' + m.key + '"' + (checked ? ' checked' : '') + (r.key === 'admin' ? ' disabled' : '') + ' aria-label="' + esc(r.label + ' can access ' + m.label) + '" /></label></td>';
            })
            .join('') +
          '</tr>'
      ).join('') +
      '</tbody></table></div><p class="panel-note">Changes apply the next time a user signs in. The demo admin account cannot be locked out.</p></article>'
    );
  };

  V.customerDetail = function (id) {
    const c = customerById(id);
    if (!c) return empty('Customer not found', 'That record may have been deleted.');
    const sales = db.sales.filter((s) => s.customerId === id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const debt = customerDebt(id);
    return (
      '<div class="detail-head"><div class="cell-person">' + avatar(c.name, 'avatar--lg') + '<div><h3>' + esc(c.name) + '</h3><p class="muted-sm">' + esc(c.phone || 'No phone') + ' · ' + esc(c.address || 'No address') + '</p></div></div><div class="detail-actions"><button class="btn btn--outline btn--sm" type="button" data-action="customer-edit" data-id="' + esc(id) + '">' + icon('edit') + ' Edit</button>' + (debt > 0 ? '<button class="btn btn--primary btn--sm" type="button" data-action="customer-pay" data-id="' + esc(id) + '">Collect ' + money(debt) + '</button>' : '') + '</div></div>' +
      '<div class="stat-strip stat-strip--panel"><div class="stat"><span>Orders</span><strong>' + sales.length + '</strong></div><div class="stat"><span>Total spent</span><strong>' + money(sales.reduce((s, x) => s + num(x.total), 0)) + '</strong></div><div class="stat"><span>Points</span><strong>' + numFmt(c.points) + '</strong></div><div class="stat"><span>Balance</span><strong class="' + (debt > 0 ? 'text-warn' : '') + '">' + money(debt) + '</strong></div></div>' +
      (c.note ? '<p class="detail-note">' + esc(c.note) + '</p>' : '') +
      '<h4 class="detail-title">Purchase history</h4>' +
      '<div class="table-wrap table-wrap--tall"><table class="data-table"><thead><tr><th>Invoice</th><th>Date</th><th>Method</th><th class="ta-right">Total</th><th>Status</th><th></th></tr></thead><tbody>' +
      (sales.length
        ? sales
            .map(
              (s) =>
                '<tr><td class="mono">' + esc(s.invoice) + '</td><td class="muted">' + esc(fmtDate(s.createdAt)) + '</td><td>' + methodBadge(s.method) + '</td><td class="ta-right mono">' + money(s.total) + '</td><td>' + statusBadge(saleStatus(s)) + '</td><td class="ta-right"><button class="icon-btn" type="button" data-action="order-view" data-id="' + esc(s.id) + '" aria-label="View receipt">' + icon('eye') + '</button></td></tr>'
            )
            .join('')
        : '<tr><td colspan="6"><div class="table-empty">No purchases yet.</div></td></tr>') +
      '</tbody></table></div>' +
      '<div class="detail-foot"><button class="btn btn--outline btn--sm" type="button" data-action="customer-points" data-id="' + esc(id) + '">Adjust points</button></div>'
    );
  };

  V.supplierDetail = function (id) {
    const s = supplierById(id);
    if (!s) return empty('Supplier not found', 'That record may have been deleted.');
    const purchases = db.purchases.filter((p) => p.supplierId === id).sort((a, b) => new Date(b.date) - new Date(a.date));
    const debt = supplierDebt(id);
    return (
      '<div class="detail-head"><div class="cell-person">' + avatar(s.name, 'avatar--lg avatar--square') + '<div><h3>' + esc(s.name) + '</h3><p class="muted-sm">' + esc(s.phone || 'No phone') + ' · ' + esc(s.address || 'No address') + '</p></div></div><div class="detail-actions"><button class="btn btn--outline btn--sm" type="button" data-action="supplier-edit" data-id="' + esc(id) + '">' + icon('edit') + ' Edit</button><button class="btn btn--outline btn--sm" type="button" data-action="supplier-purchase" data-supplier="' + esc(id) + '">' + icon('plus') + ' Purchase</button>' + (debt > 0 ? '<button class="btn btn--primary btn--sm" type="button" data-action="supplier-pay" data-id="' + esc(id) + '">Pay ' + money(debt) + '</button>' : '') + '</div></div>' +
      '<div class="stat-strip stat-strip--panel"><div class="stat"><span>Purchases</span><strong>' + purchases.length + '</strong></div><div class="stat"><span>Total bought</span><strong>' + money(purchases.reduce((a, x) => a + num(x.total), 0)) + '</strong></div><div class="stat"><span>Paid</span><strong>' + money(purchases.reduce((a, x) => a + num(x.paid), 0)) + '</strong></div><div class="stat"><span>Payable</span><strong class="' + (debt > 0 ? 'text-warn' : '') + '">' + money(debt) + '</strong></div></div>' +
      (s.note ? '<p class="detail-note">' + esc(s.note) + '</p>' : '') +
      '<h4 class="detail-title">Purchase history</h4>' +
      '<div class="table-wrap table-wrap--tall"><table class="data-table"><thead><tr><th>Purchase</th><th>Date</th><th>Product</th><th class="ta-right">Qty</th><th class="ta-right">Total</th><th class="ta-right">Paid</th><th>Status</th></tr></thead><tbody>' +
      (purchases.length
        ? purchases
            .map((p) => {
              const prod = productById(p.productId);
              const balance = num(p.total) - num(p.paid);
              return (
                '<tr><td class="mono">' + esc(p.invoice) + '</td><td class="muted">' + esc(fmtDate(p.date)) + '</td><td>' + esc(prod ? prod.name : '—') + '</td><td class="ta-right mono">' + numFmt(p.qty) + '</td><td class="ta-right mono">' + money(p.total) + '</td><td class="ta-right mono">' + money(p.paid) + '</td><td>' + statusBadge(balance <= 0 ? 'paid' : num(p.paid) > 0 ? 'partial' : 'pending') + '</td></tr>'
              );
            })
            .join('')
        : '<tr><td colspan="7"><div class="table-empty">No purchases recorded.</div></td></tr>') +
      '</tbody></table></div>'
    );
  };

  V.receiptHTML = function (sale, forPrint) {
    const settings = db.settings;
    const customer = sale.customerId ? customerById(sale.customerId) : null;
    const cashier = employeeById(sale.employeeId);
    const points = Math.floor(num(sale.total));
    return (
      '<div class="receipt ' + (forPrint ? 'receipt--print' : '') + '">' +
      '<div class="receipt-head"><p class="receipt-store">' + esc(settings.storeName) + '</p><p class="receipt-tag">' + esc(settings.storeTagline) + '</p><p>' + esc(settings.address) + '</p><p>' + esc(settings.phone) + '</p></div>' +
      '<div class="receipt-meta"><span>' + esc(sale.invoice) + '</span><span>' + esc(fmtDateTime(sale.createdAt)) + '</span><span>Cashier: ' + esc(cashier ? cashier.name : '—') + '</span><span>Customer: ' + esc(customer ? customer.name : 'Walk-in') + '</span></div>' +
      '<table class="receipt-table"><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Amount</th></tr></thead><tbody>' +
      sale.items
        .map(
          (it) =>
            '<tr><td>' + esc(it.name) + '</td><td>' + num(it.qty) + '</td><td>' + money(it.price) + '</td><td>' + money(num(it.qty) * num(it.price)) + '</td></tr>'
        )
        .join('') +
      '</tbody></table>' +
      '<div class="receipt-totals"><div><span>Subtotal</span><span>' + money(sale.subtotal) + '</span></div>' +
      (num(sale.discount) > 0 ? '<div><span>Discount</span><span>−' + money(sale.discount) + '</span></div>' : '') +
      (num(sale.tax) > 0 ? '<div><span>Tax</span><span>' + money(sale.tax) + '</span></div>' : '') +
      '<div class="receipt-total"><span>Total</span><span>' + money(sale.total) + '</span></div>' +
      '<div><span>Paid (' + esc(methodLabel(sale.method)) + ')</span><span>' + money(sale.paid) + '</span></div>' +
      (num(sale.change) > 0 ? '<div><span>Change</span><span>' + money(sale.change) + '</span></div>' : '') +
      (num(sale.total) - num(sale.paid) > 0.009 ? '<div class="receipt-due"><span>Balance due</span><span>' + money(num(sale.total) - num(sale.paid)) + '</span></div>' : '') +
      '</div>' +
      '<div class="receipt-foot"><p>' + esc(settings.receiptFooter) + '</p>' + (customer ? '<p>' + esc(customer.name) + ' earns ' + points + ' points with this purchase.</p>' : '') + '<p class="receipt-thanks">★ Thank you ★</p></div>' +
      '</div>'
    );
  };

  P.views = V;
  P.posProductsHTML = V.posProductsHTML;
  P.receiptHTML = V.receiptHTML;
  P.customerDetailHTML = V.customerDetail;
  P.supplierDetailHTML = V.supplierDetail;
})();
