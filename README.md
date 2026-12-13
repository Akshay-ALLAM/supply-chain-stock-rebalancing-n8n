# Supply Chain Stock Rebalancing Automation (n8n)

An n8n automation for a multi-store retail chain. Every morning it finds products that are about to run out in one store while sitting as surplus in another, works out whether moving them by van actually saves money, and emails a manager one-click **Approve / Reject** links. Decisions are written back to Google Sheets, and a weekly report summarises the results.

> **Supply-chain automation demo.** When a product runs out in one store, another branch that has too much of it can help. This workflow finds those cases, checks the move is worth the transport cost, and asks a manager to approve it. All stores, products, stock levels and sales are **invented sample data** (no real company). Workflow exports contain no credentials, IDs, emails or webhook URLs.

---

## Demo

![Demo of the full flow: run, email, one-click approval, sheet update](demo/stock-rebalancing-demo.gif)

*Real run on my local n8n: the workflow reads the sheet, finds 4 profitable transfers, emails the manager, and the Approve / Reject clicks update the sheet. Full video: [`demo/stock-rebalancing-demo.mp4`](demo/stock-rebalancing-demo.mp4).*

Narrated walkthrough (AI voice): [English](demo/walkthrough-en.mp4) | [Français, voix IA](demo/walkthrough-fr.mp4)

### Project Assets

| What | Where |
| --- | --- |
| Ready-to-import Excel / Google Sheet with all the dummy data | [`sample-data/Stock-Rebalancing-sample-data.xlsx`](sample-data/Stock-Rebalancing-sample-data.xlsx) |
| 3 n8n workflow exports | [`workflows/`](workflows) |
| Step-by-step setup | [`docs/SETUP.md`](docs/SETUP.md) |
| Architecture diagram | [`screenshots/workflow-architecture.svg`](screenshots/workflow-architecture.svg) |

### Screenshots (real, from the running project)

**1. Input data in Google Sheets** (stores, products, stock - 7 tabs in total)

![Google Sheet input data](screenshots/05-google-sheet-input-data.png)

**2. Workflow 1 - daily stock rebalancing**

![Main workflow](screenshots/01-main-workflow.png)

**3. The same workflow after a real run** (item counts on every connection, all nodes green)

![Successful run](screenshots/02-main-workflow-successful-run.png)

**4. Approval email received by the manager**

![Email summary](screenshots/06-approval-email-summary.png)
![Email transfers](screenshots/07-approval-email-transfers.png)

**5. Workflow 2 - approval webhook** and **Workflow 3 - weekly report**

![Approval webhook](screenshots/03-approval-webhook-workflow.png)
![Weekly report](screenshots/04-weekly-report-workflow.png)

**6. Transfers tab after clicking Approve / Reject** (001 approved, 002 rejected, 003 approved, 004 still waiting)

![Transfers after decisions](screenshots/08-transfers-after-decisions.png)

**Result of the run shown above (12 stores, 150 products, 1,800 stock lines). These figures come from invented sample data, so treat them as an estimate from a demo run, not a real client result:**

| Metric | Value |
| --- | --- |
| Shortages found | 17 |
| Surplus lines found | 33 |
| Suspected ghost stock (system says in stock, nothing sold) | 3 |
| Transfers proposed (profitable only) | 4 |
| Vans needed | 4 |
| Transport cost | 135.04 EUR |
| Net saving after transport | 56.33 EUR |
| Promotions suggested for unmovable surplus | 11 |
| Products to reorder | 13 |
| Recounts requested | 3 |

> Numbers depend on the day: slow-moving products are only checked on Mondays (`CHECK_ALL_CLASSES = false`), so a Monday run lists more shortages and surplus.

## How to Try It in 10 Minutes

1. Download [`Stock-Rebalancing-sample-data.xlsx`](sample-data/Stock-Rebalancing-sample-data.xlsx) and upload it to Google Drive (open with Google Sheets).
2. Import the 3 files from [`workflows/`](workflows) into n8n.
3. Connect your Google Sheets and Gmail credentials and select your sheet in each Google Sheets node.
4. Put your public n8n address in the `build email` node and your email in the `Settings` tab.
5. Click **Execute workflow** and check your inbox. Details: [`docs/SETUP.md`](docs/SETUP.md).

## How to Use This Automation (step by step)

1. **Copy the data.** Open `sample-data/Stock-Rebalancing-sample-data.xlsx`, upload it to Google Drive and open it as a Google Sheet (keep the 7 tab names).
2. **Import the 3 workflows.** In n8n: Workflows > Import from File, then pick each file in `workflows/`: `stock-rebalancing-main.json`, `approval-webhook.json`, `weekly-report.json`.
3. **Reconnect your accounts.** In each Google Sheets / Gmail node choose your own credential, and select your copy of the Sheet (the file contains only placeholders such as `YOUR_GOOGLE_SHEET_ID`).
4. **Set your public URL.** The approval links need your n8n to be reachable from the internet (your own domain or tunnel). Replace `https://YOUR_PUBLIC_N8N_URL` in the "build email" Code node and set n8n `WEBHOOK_URL` to it.
5. **Set the manager email.** Change `manager@example.com` in the `Settings` tab of the Sheet.
6. **Activate the approval workflow** (it must be on so the links work).
7. **Run the main workflow** with the Manual Trigger. Check the `Transfers` tab and the email.
8. **Click Approve or Reject** in the email. The row status changes in the Sheet.
9. **Switch the main and weekly workflows to Active.** They then run daily at 7:00 and Mondays at 8:00.

Full details: [`docs/SETUP.md`](docs/SETUP.md).

## Problem

A chain with many stores has the same problem every day: one store runs out of a product while another store holds weeks of unsold stock. Store managers rarely see each other's stock, and moving goods costs money (vans, kilometres, labour). Moving stock is only worth it when the sales saved are worth more than the transport.

## Solution

1. Read stores, products, stock, sales, distances and business rules from one Google Sheet.
2. Measure real demand per store and product, and classify each line as shortage, surplus or ghost stock.
3. Match shortages with nearby surplus, in full cartons, and **keep only transfers whose benefit is higher than the van cost**.
4. Save proposals to a `Transfers` tab and skip anything already proposed.
5. Email a manager a summary with Approve / Reject links.
6. A second workflow receives the click and updates the row.
7. A third workflow emails a weekly report every Monday.

## Use Case

The same logic fits any business that holds stock in several places.

| Sector | Example |
| --- | --- |
| Large multi-store chains (Action, Target, Carrefour-style networks) | Same logic, more stores and SKUs - only the Sheet data changes |
| Discount and variety retail | Moving seasonal items between neighbouring stores |
| Supermarkets and convenience stores | Balancing fast-moving drinks and groceries |
| Pharmacy and parapharmacy chains | Redistributing slow stock before expiry |
| Restaurants and franchises | Sharing ingredients between nearby sites |
| E-commerce warehouses | Rebalancing stock between depots |

## Workflow Export

Import the scrubbed exports from [`workflows/`](workflows):

| File | Purpose | Trigger |
| --- | --- | --- |
| [`stock-rebalancing-main.json`](workflows/stock-rebalancing-main.json) | Compute transfers and email the manager | Daily 07:00 (Europe/Paris) + manual |
| [`approval-webhook.json`](workflows/approval-webhook.json) | Record Approve / Reject clicks | Webhook (GET) |
| [`weekly-report.json`](workflows/weekly-report.json) | Weekly summary email | Monday 08:00 |

Private values use placeholders (`YOUR_GOOGLE_SHEET_ID`, `YOUR_PUBLIC_N8N_URL`, `YOUR_*_CREDENTIAL_ID`, `manager@example.com`). The JavaScript of every Code node is also readable in [`code/`](code).

## Workflow Logic

| Step | Node | Purpose |
| --- | --- | --- |
| 1 | Schedule Trigger / Manual Trigger | Daily run or manual test |
| 2 | Read Settings, Stores, Products, Stock, Sales, Distances | Load all data from Google Sheets |
| 3 | Measure Demand (Code) | Average daily sales over the last 14 days, days of stock, speed class |
| 4 | Find Transfers (Code) | Match shortages with surplus, round to cartons, compute van cost and net saving |
| 5 | Build Outputs (Code) | Create transfer, promotion, reorder, recount and summary records |
| 6 | Sort by Type (Switch) | Route each record type |
| 7 | Remove Kind (Edit Fields) | Drop the helper `kind` column |
| 8 | Read Existing Transfers + Skip Duplicates (Code) | Never save the same transfer ID twice |
| 9 | Append row in sheet | Save proposals with status `proposed` |
| 10 | build email (Code) + Send Approval Email (Gmail) | HTML email with Approve / Reject links |
| 11 | Webhook + Update Transfer Status + Respond to Webhook | Set status `approved` / `rejected`, who and when |
| 12 | Weekly Report (Schedule, Sheets, Code, Gmail) | Counts and savings per status |

How the numbers are computed: [`docs/HOW_THE_MATHS_WORKS.md`](docs/HOW_THE_MATHS_WORKS.md).

## Google Sheet Tabs

| Tab | Content |
| --- | --- |
| Stores | 12 stores with size factor and GPS position |
| Products | 150 products with price, cost, pack size, volume, speed class |
| Stock | Quantity per store and product, last count date |
| Sales | Daily sales per store and product |
| Distances | Kilometres between every pair of stores |
| Settings | Business rules (thresholds, van cost, capacity) and the manager email |
| Transfers | Proposals and decisions |

## Important Design Decisions

- **Only profitable moves.** A transfer is proposed only if `benefit - van cost > 0`. A shortage is not enough on its own.
- **Ghost stock is not moved.** If the system shows stock but nothing sold, the line gets a recount request instead of a transfer of goods that may not exist.
- **Human approval.** The workflow never moves stock by itself. A manager approves each transfer.
- **Idempotent runs.** Transfer IDs include the date and a counter, and duplicates are skipped, so re-running does not create double rows.
- **Business rules live in the sheet.** Thresholds and van costs are editable in `Settings` without touching code.
- **Code nodes for the maths.** Matching and cost optimisation are loops over thousands of rows, which are clearer and faster in code than in chains of no-code nodes.

## Sample Data

[`sample-data/`](sample-data) holds a complete Excel workbook (all 7 tabs, 38,881 sales rows) and fabricated CSVs matching the sheet tabs (`Stock-sample.csv` and `Sales-sample.csv` are shortened extracts) and `Transfers-example.csv`, an example of the output after approvals.

## Tech Stack

| Tool | Use |
| --- | --- |
| n8n (self-hosted, Docker) | Workflow automation |
| Google Sheets | Data store and audit trail |
| Gmail | Approval and report emails |
| JavaScript (n8n Code node) | Demand, matching and cost logic |
| Webhook | One-click approvals |

## Repository Structure

```text
.
├── README.md
├── LICENSE
├── .gitignore
├── workflows/
│   ├── stock-rebalancing-main.json
│   ├── approval-webhook.json
│   └── weekly-report.json
├── code/                      # readable copy of every Code node
├── sample-data/               # Excel workbook + CSV files (all fabricated)
├── demo/                      # demo GIF and MP4
├── screenshots/               # real screenshots and architecture diagram
└── docs/
    ├── SETUP.md
    ├── SECURITY.md
    ├── HOW_THE_MATHS_WORKS.md
    └── WORKFLOW_EXPORT_CHECKLIST.md
```

## Privacy & Security

- All data is fictional.
- No credentials, Sheet IDs, workflow IDs, real emails or live webhook URLs are committed.
- Approval links are plain GET links (fine for a demo, see limitations).
- See [`docs/SECURITY.md`](docs/SECURITY.md).

## Setup

Full steps in [`docs/SETUP.md`](docs/SETUP.md): create the sheet from the CSVs, import the three workflows, connect Google credentials, set your public webhook URL, test, publish.

## What This Project Demonstrates

- Multi-workflow n8n design that shares state through a sheet
- Business logic (cost-benefit, ghost stock, cartons) beyond simple app-to-app automation
- Human-in-the-loop approvals through webhooks
- Idempotent, re-runnable automation and duplicate protection
- Clear documentation and public-safe exports

## Limitations

- The webhook is served from a local n8n through a tunnel. A production setup needs a stable host.
- Approve / Reject links are GET requests and can be triggered by email scanners. A confirmation page or signed links would be safer.
- A transfer that was already decided can be decided again, and an unknown ID gets no error page.
- If no new transfer is found, no email is sent.
- The sample data is static, so each run proposes the same four transfers.

## Future Improvements

- Save the REORDER items to a `Purchase Orders` tab and link it to an invoice-automation workflow
- Confirmation page and signed, expiring approval links
- Reject already-decided transfers
- A small dashboard for managers
- Real stock feeds (POS or ERP) instead of a sheet

## Author

**Akshay Allam** - n8n and AI automation. Paris, France.

## License

MIT, see [LICENSE](LICENSE).
