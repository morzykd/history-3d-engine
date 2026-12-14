# AI Revenue & Lead Engine: SOA Demo + Deployment Suite
Jacksonville, FL · Pool Cage/Lanai · Mobile Marine · Septic & Well · $1,500 setup + $1,000/mo

| # | Deliverable | Where |
|---|---|---|
| 1 | Voice AI receptionist prompts ("Sarah" × 3) for Vapi / Retell, with structured-data schemas | [`voice-agents/`](voice-agents/) |
| 2 | Importable n8n workflow (6 lanes) + word-for-word SMS/email copy + compliance notes | [`n8n/soa-lead-engine.template.json`](n8n/soa-lead-engine.template.json), [`n8n/MESSAGE-TEMPLATES.md`](n8n/MESSAGE-TEMPLATES.md) |
| 3 | Zoom closing dashboard (single file, open in Chrome) | [`dashboard/index.html`](dashboard/index.html) |
| 4 | 48-hour client deployment SOP | [`DEPLOYMENT-CHECKLIST.md`](DEPLOYMENT-CHECKLIST.md) |

## Quick start
**Demo on a Zoom call:** double-click `dashboard/index.html` (needs internet for the Tailwind CDN), share the Chrome tab, then:
- Click the company name and type the prospect's business name.
- `1` `2` `3` switch niche · `S` simulate missed call · `G` recover ghost quote · `V` review sniper · `W` storm alert · `R` reset.
- Open straight to a niche with `index.html#marine` or `#septic`.

**Deploy for a client:**
```bash
cd n8n
cp clients/example-pool.json clients/acme.json   # fill it in
node tools/configure.js clients/acme.json        # → out/acme.workflow.json, import into n8n
```
Then follow `DEPLOYMENT-CHECKLIST.md`.

**Change any message copy:** edit `n8n/tools/build-workflow.js`, run `node tools/build-workflow.js`, and update `MESSAGE-TEMPLATES.md` to match.

## n8n lanes
1. Speed-to-Lead & Missed-Call Text-Back (Twilio missed call, Vapi/Retell end-of-call, web forms)
2. Inbound SMS brain (qualifying → booking link, quote YES/NO, review ratings, reactivation/storm replies)
3. Job status webhook → 5-Star Review Sniper
4. 21-Day Ghost Quote Chaser (Days 2/5/10/21, SMS + email)
5. Past-Customer Reactivation (niche-seasonal, opted-in only)
6. Storm / Weather Surge (NWS alerts for Duval/St. Johns/Clay/Nassau/Baker → drafted blast → owner 1-tap approve)

Data store: one Google Sheet per client (`Leads`, `Customers`). Swap it for your CRM later without changing the message logic.
