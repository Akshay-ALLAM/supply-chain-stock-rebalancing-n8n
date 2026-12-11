# Setup Guide

How to rebuild the stock rebalancing automation.

## 1. Requirements

- n8n (self-hosted or cloud)
- A Google account (Google Sheets and Gmail)
- A public HTTPS address for your n8n webhooks (your own domain or a tunnel)

## 2. Create the Google Sheet

Fastest way: upload `sample-data/Stock-Rebalancing-sample-data.xlsx` to Google Drive and open it with Google Sheets. It already contains all tabs below. Or create the tabs yourself and import the CSV files from `sample-data/`:

| Tab | Source file | Purpose |
| --- | --- | --- |
| Stores | `Stores.csv` | 12 stores |
| Products | `Products.csv` | 150 products with pack size, volume, speed class |
| Stock | `Stock-sample.csv` (full data: 1,800 rows) | Quantity per store and product |
| Sales | `Sales-sample.csv` (full data: 4 weeks) | Daily sales per store and product |
| Distances | `Distances.csv` | Kilometres between stores |
| Settings | `Settings.csv` | Business rules and manager email |
| Transfers | headers only | Proposals and decisions |

`Transfers` header row:

```text
transfer_id | created_date | sku | product | from_store | to_store | qty | km | benefit_eur | cost_eur | net_saving_eur | status | approved_by | approved_at
```

## 3. Import the workflows

Import the three files from `workflows/` into n8n:

1. `stock-rebalancing-main.json` - daily run (07:00 Europe/Paris)
2. `approval-webhook.json` - receives Approve / Reject clicks
3. `weekly-report.json` - Monday 08:00 report

## 4. Connect credentials

- Create a Google Sheets OAuth2 credential and select it in every Google Sheets node.
- Create a Gmail OAuth2 credential and select it in the Gmail nodes.
- In each Google Sheets node, select your own document and tab.

## 5. Set the public webhook address

In the `Build Email` node, replace `https://YOUR_PUBLIC_N8N_URL/webhook/transfer-decision` with your real public n8n address.

## 6. Settings and timezone

- Set `manager_email` in the `Settings` tab.
- Set each workflow's timezone to `Europe/Paris` (workflow menu, Settings).
- In `Measure Demand`, keep `CHECK_ALL_CLASSES = false` for normal runs (slow products are then only checked on Mondays).

## 7. Test and publish

1. Run the main workflow manually. Check that 4 sample transfers appear in `Transfers` with status `proposed`.
2. Check the approval email. Click Approve on one transfer (the approval workflow must be published).
3. Run the main workflow again. No duplicate rows should appear.
4. Publish the three workflows.

## Troubleshooting

- "Document / Sheet is required": re-select the sheet in the node.
- Approve link shows 404: the approval workflow is not published, or the public address is wrong.
- Approve link changes nothing: the `transfer_id` in the link does not exist in the `Transfers` tab.
- Duplicate rows: check that `Read Existing Transfers` has "Always Output Data" ON and `Skip Duplicates` is before the append node.
