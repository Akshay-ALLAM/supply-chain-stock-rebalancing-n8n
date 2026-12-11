// ===== Node 3: Build Outputs =====
// n8n Code node. Language: JavaScript. Mode: Run Once for All Items.
// Needs: Find Transfers, Measure Demand, Read Settings, Read Products.
// Output items have a "kind": TRANSFER, PROMOTION, REORDER, RECOUNT, SUMMARY.

const get = name => $(name).all().map(i => i.json);
const n = v => Number(v);
const money = x => Math.round(x * 100) / 100;
const S = {}; get('Read Settings').forEach(r => { S[r.key] = r.value; });
const prod = Object.fromEntries(get('Read Products').map(p => [p.sku, p]));
const rows = get('Measure Demand');
const found = get('Find Transfers');
const lines = found.filter(x => x.kind === 'LINE'), reorders = found.filter(x => x.kind === 'REORDER');
const movedFrom = {};
for (const l of lines) movedFrom[l.from + '|' + l.sku] = (movedFrom[l.from + '|' + l.sku] || 0) + l.qty;

// 1. Lines of the same route share vans; drop lines/routes that do not pay
const routes = {};
for (const l of lines) (routes[l.from + '|' + l.to] = routes[l.from + '|' + l.to] || []).push(l);
const today = new Date().toISOString().slice(0, 10);
const out = []; let seq = 0, totalNet = 0, totalCost = 0, vans = 0;
for (const ls0 of Object.values(routes)) {
  let ls = ls0, vol, nv, cost, benefit; const dist = ls0[0].km;
  while (ls.length) {
    vol = ls.reduce((a, l) => a + l.volume, 0); nv = Math.ceil(vol / n(S.van_capacity_units));
    cost = nv * (n(S.van_fixed_cost_eur) + n(S.van_cost_per_km_eur) * dist);
    benefit = ls.reduce((a, l) => a + l.benefit, 0);
    if (benefit - cost <= 0) { ls = []; break; }
    const share = l => l.benefit - cost * l.volume / vol;
    const worst = ls.reduce((w, l) => (share(l) < share(w) ? l : w));
    if (share(worst) >= 0) break;
    ls = ls.filter(l => l !== worst);
  }
  for (const l of ls0) if (!ls.includes(l)) movedFrom[l.from + '|' + l.sku] -= l.qty;
  if (!ls.length) continue;
  totalNet += benefit - cost; totalCost += cost; vans += nv;
  for (const l of ls) {
    const c = cost * l.volume / vol; seq += 1;
    out.push({ json: { kind: 'TRANSFER', transfer_id: 'T-' + today + '-' + String(seq).padStart(3, '0'), created_date: today,
      sku: l.sku, product: l.product, from_store: l.from, to_store: l.to, qty: l.qty, km: l.km,
      benefit_eur: money(l.benefit), cost_eur: money(c), net_saving_eur: money(l.benefit - c),
      status: 'proposed', approved_by: '', approved_at: '' } });
  }
}

// 2. Surplus not moved -> promotion. Stock we cannot trust -> recount.
let promoCount = 0, recountCount = 0;
for (const r of rows) {
  const p = prod[r.sku];
  if (r.status === 'SURPLUS') {
    const left = Math.floor(r.qty - r.keep * r.avg) - (movedFrom[r.store_id + '|' + r.sku] || 0);
    if (left * n(p.unit_cost) < n(S.min_line_value_eur)) continue;
    const ratio = r.cover / r.high; promoCount += 1;
    out.push({ json: { kind: 'PROMOTION', store_id: r.store_id, sku: r.sku, product: p.name, excess_units: left,
      days_cover: money(r.cover), suggested_discount_pct: ratio > 4 ? 30 : ratio > 2 ? 20 : 10,
      excess_value_eur: money(left * n(p.unit_cost)) } });
  }
  if (r.status === 'GHOST_SUSPECT') { recountCount += 1;
    out.push({ json: { kind: 'RECOUNT', store_id: r.store_id, sku: r.sku, product: p.name, system_qty: r.qty,
      expected_sales: money(r.expected), last_count_date: r.last_count_date } }); }
}
reorders.forEach(x => out.push({ json: x }));
const count = s => rows.filter(r => r.status === s).length;
out.push({ json: { kind: 'SUMMARY', as_of_sales_date: rows[0].as_of, rows_checked: rows.length, shortage: count('SHORTAGE'),
  surplus: count('SURPLUS'), ghost_suspect: count('GHOST_SUSPECT'), transfers: seq, vans, transport_cost_eur: money(totalCost),
  net_saving_eur: money(totalNet), promotions: promoCount, reorders: reorders.length, recounts: recountCount } });
return out;
