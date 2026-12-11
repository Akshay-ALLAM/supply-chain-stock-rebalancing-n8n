// ===== Node 2: Find Transfers =====
// n8n Code node. Language: JavaScript. Mode: Run Once for All Items.
// Needs: Measure Demand, Read Settings, Read Products, Read Distances.
// Output: possible moves (kind LINE) and shortages nobody can fill (kind REORDER).

const get = name => $(name).all().map(i => i.json);
const n = v => Number(v);
const money = x => Math.round(x * 100) / 100;
const S = {}; get('Read Settings').forEach(r => { S[r.key] = r.value; });
const prod = Object.fromEntries(get('Read Products').map(p => [p.sku, p]));
const km = {}; get('Read Distances').forEach(d => { km[d.from_store + '|' + d.to_store] = n(d.km); });
const rows = get('Measure Demand');

const out = [];
for (const sku of Object.keys(prod)) {
  const p = prod[sku], pack = n(p.pack_size), vol = n(p.volume), cost = n(p.unit_cost), margin = n(p.unit_price_ht) - cost;
  const items = rows.filter(r => r.sku === sku);
  // stores that can give: surplus, but always keep "keep_days" of stock
  const src = items.filter(r => r.status === 'SURPLUS').map(r => ({ ...r, movable: Math.floor(r.qty - r.keep * r.avg) })).filter(r => r.movable > 0);
  // stores that need stock: shortage, most urgent first
  const dst = items.filter(r => r.status === 'SHORTAGE').sort((a, b) => a.cover - b.cover);
  for (const d of dst) {
    const needRaw = Math.max(0, d.target * d.avg - d.qty);
    let need = Math.ceil(needRaw / pack) * pack, moved = 0;
    while (need > 0) {
      let best = null;
      for (const s of src) {
        let qty = Math.min(need, s.movable); qty = Math.floor(qty / pack) * pack;   // whole cartons only
        if (qty < pack || qty * cost < n(S.min_line_value_eur)) continue;
        const dist = km[s.store_id + '|' + d.store_id];
        const benefit = Math.min(qty, needRaw - moved) * margin * n(S.lost_sale_rate);
        const net = benefit - n(S.van_cost_per_km_eur) * dist * (qty * vol / n(S.van_capacity_units));
        if (net > 0 && (!best || net > best.net)) best = { s, qty, benefit, dist, net };
      }
      if (!best) break;
      out.push({ json: { kind: 'LINE', sku, product: p.name, from: best.s.store_id, to: d.store_id, qty: best.qty,
        km: best.dist, volume: best.qty * vol, benefit: best.benefit } });
      best.s.movable -= best.qty; need -= best.qty; moved += best.qty;
    }
    const left = needRaw - moved;
    if (left >= pack) out.push({ json: { kind: 'REORDER', store_id: d.store_id, sku, product: p.name,
      qty_needed: Math.ceil(left / pack) * pack, days_cover: money(d.cover) } });
  }
}
return out;
