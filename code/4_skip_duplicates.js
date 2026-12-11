const newRows = $('Remove Kind').all().map(i => i.json);
const existing = new Set(
  $('Read Existing Transfers').all()
    .map(i => String(i.json.transfer_id || ''))
    .filter(Boolean)
);
return newRows
  .filter(r => !existing.has(String(r.transfer_id)))
  .map(r => ({ json: r }));
