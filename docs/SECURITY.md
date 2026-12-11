# Security Notes

This repository is sanitized for public GitHub sharing.

## Removed or Redacted

- Google Sheets and Gmail credential IDs
- Google Sheet ID and tab IDs
- n8n workflow IDs, version IDs and instance ID
- The public n8n webhook address (replaced by `YOUR_PUBLIC_N8N_URL`)
- Real email addresses (replaced by `manager@example.com`)

## Public Data

All stores, products, stock levels, sales and costs are **invented**. The retail chain is fictional. No real company data is included.

## Public Workflows

Files in `workflows/` are scrubbed exports. They use `YOUR_*` placeholders for private IDs and credentials. After importing, connect your own Google credentials privately inside n8n.

## Approval Links

The Approve / Reject links in the manager email are plain GET links to an n8n webhook. This is fine for a demo. For production, use a confirmation page or signed, expiring links, because some email security scanners open links automatically.

## Before Publishing Future Updates

```bash
gitleaks detect --source . --redact --verbose
```

Do not commit `.env` files, exported credentials, API keys, OAuth tokens, `client_secret*.json` files, live webhook URLs or private Google Sheet IDs.

If a real secret is committed, rotate or revoke it first, then clean the repository history.
