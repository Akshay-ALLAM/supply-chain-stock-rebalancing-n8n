const rows = $input.all().map(i => i.json);
const round = n => Math.round(n * 100) / 100;
const sum = list => round(list.reduce((s, r) => s + Number(r.net_saving_eur || 0), 0));

const approved = rows.filter(r => r.status === 'approved');
const rejected = rows.filter(r => r.status === 'rejected');
const pending = rows.filter(r => r.status === 'proposed');

const td = 'style="padding:6px;border:1px solid #ddd;"';
const line = r => `<tr><td ${td}>${r.transfer_id}</td><td ${td}>${r.product}</td><td ${td}>${r.from_store} to ${r.to_store}</td><td ${td}>${r.qty}</td><td ${td}>${r.net_saving_eur} EUR</td><td ${td}>${r.status}</td></tr>`;

const today = new Date().toISOString().slice(0, 10);

const html = `
<h2>Multi-store - Weekly stock transfer report</h2>
<p>Report date: ${today}</p>
<ul>
<li>Transfers proposed: <b>${rows.length}</b></li>
<li>Approved: <b>${approved.length}</b> (saving ${sum(approved)} EUR)</li>
<li>Rejected: <b>${rejected.length}</b></li>
<li>Still waiting for a decision: <b>${pending.length}</b> (potential saving ${sum(pending)} EUR)</li>
</ul>
<table style="border-collapse:collapse;">
<tr><th ${td}>ID</th><th ${td}>Product</th><th ${td}>Route</th><th ${td}>Qty</th><th ${td}>Net saving</th><th ${td}>Status</th></tr>
${rows.map(line).join('')}
</table>`;

return [{ json: { to: 'manager@example.com', subject: `Weekly report - ${approved.length} approved, ${pending.length} waiting`, html } }];
