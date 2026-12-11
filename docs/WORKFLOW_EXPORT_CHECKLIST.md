# Workflow Export Checklist

Before publishing any n8n workflow export, check that it does not expose private data.

## Replace These Values

| Private value | Public placeholder |
| --- | --- |
| Google Sheet ID | `YOUR_GOOGLE_SHEET_ID` |
| Google Sheet tab IDs (`gid`) | `YOUR_SHEET_TAB_ID` |
| Google Sheets credential ID and name | `YOUR_GOOGLE_SHEETS_CREDENTIAL_ID` |
| Gmail credential ID and name | `YOUR_GMAIL_CREDENTIAL_ID` |
| n8n workflow ID / version ID / instance ID | `YOUR_N8N_WORKFLOW_ID` |
| Public webhook address (domain or tunnel) | `YOUR_PUBLIC_N8N_URL` |
| Real email addresses | `manager@example.com` |

## Search Before Publishing

Search every exported JSON for:

```text
@gmail.com
docs.google.com/spreadsheets/d/
credentials
token
secret
```

If anything real appears, replace it before committing.
