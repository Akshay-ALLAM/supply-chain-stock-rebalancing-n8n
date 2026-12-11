// ===== Node 1: Measure Demand =====
// n8n Code node. Language: JavaScript. Mode: Run Once for All Items.
// Needs: Read Settings, Read Stores, Read Products, Read Stock, Read Sales.
// Output: one item per store/product with days of stock and a status.

const CHECK_ALL_CLASSES = false; // true = ignore the "SLOW only on Monday" rule while testing

const get = name => $(name).all().map(i => i.json);
const n = v => Number(v);
const money = x => Math.round(x * 100) / 100;
const S = {}; get('Read Settings').forEach(r => { S[r.key] = r.value; });
const stores = get('Read Stores'), products = get('Read Products'), stock = get('Read Stock'), sales = get('Read Sales');
const size = Object.fromEntries(stores.map(s => [s.store_id, n(s.size_factor)]));
const prod = Object.fromEntries(products.map(p => [p.sku, p]));

// 1. Sales of the last window_days (ending at the latest sales date)
const asOf = sales.reduce((m, r) => (String(r.date).slice(0, 10) > m ? String(r.date).slice(0, 10) : m), '');
const start = new Date(asOf + 'T00:00:00Z'); start.setUTCDate(start.getUTCDate() - n(S.window_days) + 1);
const startStr = start.toISOString().slice(0, 10);
const sold = {};
for (const r of sales) {
  const d = String(r.date).slice(0, 10);
  if (d >= startStr && d <= asOf) { const k = r.store_id + '|' + r.sku; sold[k] = (sold[k] || 0) + n(r.qty); }
}

// 2. Rules per turnover class
const rule = c => { const k = c.toLowerCase();
  return { low: n(S[k + '_shortage_days']), high: n(S[k + '_surplus_days']), target: n(S[k + '_target_days']), keep: n(S[k + '_keep_days']) }; };
const weekday = new Date().toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'Europe/Paris' });
const checkedToday = c => CHECK_ALL_CLASSES || c !== 'SLOW' || weekday === S.check_slow_on_weekday;
const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const perSize = {};
for (const r of stock) (perSize[r.sku] = perSize[r.sku] || []).push((sold[r.store_id + '|' + r.sku] || 0) / size[r.store_id]);

// 3. Label every store/product: SHORTAGE, SURPLUS, OK, GHOST_SUSPECT or SKIPPED
return stock.map(r => {
  const p = prod[r.sku], ru = rule(p.turnover_class), qty = n(r.qty), units = sold[r.store_id + '|' + r.sku] || 0;
  const avg = units / n(S.window_days), cover = avg > 0 ? qty / avg : 9999;
  const expected = median(perSize[r.sku]) * size[r.store_id];
  let status = 'OK';
  if (!checkedToday(p.turnover_class)) status = 'SKIPPED';
  else if (units === 0 && qty > 0 && expected >= n(S.ghost_min_expected_units)) status = 'GHOST_SUSPECT';
  else if (avg > 0 && cover < ru.low) status = 'SHORTAGE';
  else if (cover > ru.high) status = 'SURPLUS';
  return { json: { store_id: r.store_id, sku: r.sku, qty, avg: avg, cover: cover, status,
    target: ru.target, keep: ru.keep, high: ru.high, last_count_date: r.last_count_date, expected: expected, as_of: asOf } };
});
