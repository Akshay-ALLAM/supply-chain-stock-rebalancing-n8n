const outputs = $('Build Outputs').all().map(i => i.json);
const settings = $('Read Settings').all().map(i => Object.values(i.json));

let to = 'manager@example.com';
for (const row of settings) {
  if (String(row[0]).trim() === 'manager_email' && row[1]) to = String(row[1]).trim();
}

const BASE = 'https://YOUR_PUBLIC_N8N_URL/webhook/transfer-decision';
const transfers = outputs.filter(o => o.kind === 'TRANSFER');
const promos = outputs.filter(o => o.kind === 'PROMOTION');
const reorders = outputs.filter(o => o.kind === 'REORDER');
const recounts = outputs.filter(o => o.kind === 'RECOUNT');
const summary = outputs.find(o => o.kind === 'SUMMARY') || {};

const td = 'style="padding:6px;border:1px solid #ddd;"';
const transferRows = transfers.map(t => {
  const approve = `${BASE}?id=${encodeURIComponent(t.transfer_id)}&action=approve`;
  const reject = `${BASE}?id=${encodeURIComponent(t.transfer_id)}&action=reject`;
  return `<tr>
    <td ${td}>${t.transfer_id}</td>
    <td ${td}>${t.product}</td>
    <td ${td}>${t.from_store} to ${t.to_store}</td>
    <td ${td}>${t.qty}</td>
    <td ${td}>${t.net_saving_eur} EUR</td>
    <td ${td}><a href="${approve}">Approve</a> | <a href="${reject}">Reject</a></td>
  </tr>`;
}).join('');

const summaryRows = Object.entries(summary)
  .filter(([k]) => k !== 'kind')
  .map(([k, v]) => `<li>${k}: <b>${v}</b></li>`).join('');

const html = `
<h2>Multi-store - Stock rebalancing proposal</h2>
<h3>Summary</h3><ul>${summaryRows}</ul>
<h3>Proposed transfers (${transfers.length})</h3>
<table style="border-collapse:collapse;">
<tr><th ${td}>ID</th><th ${td}>Product</th><th ${td}>Route</th><th ${td}>Qty</th><th ${td}>Net saving</th><th ${td}>Decision</th></tr>
${transferRows}
</table>
<h3>Other actions</h3>
<ul>
<li>Promotions suggested: <b>${promos.length}</b></li>
<li>Reorders needed: <b>${reorders.length}</b></li>
<li>Stock recounts requested: <b>${recounts.length}</b></li>
</ul>`;

return [{ json: { to, subject: `Stock rebalancing - ${transfers.length} transfers to approve`, html } }];
