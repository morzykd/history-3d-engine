# The AI Operating System: Offer Map

**What to call it:** an **AI Operating System** ("AI OS"): one connected set of AI agents and automations that runs the phones, sales follow-up, back office and reporting for a business. Each piece inside it is an **AI agent** (Sarah is one) or an **automation**.
- **Customer-facing name:** "the [Company] AI Operating System"
- **Entry module:** the **Revenue Engine** (what's already built)

Avoid selling "AI brain" or "automations" on their own. Owners buy outcomes: *more booked jobs, faster cash, less admin.*

---

## Modules
✅ = built in this repo · 🟡 = easy n8n add (days) · 🔴 = custom project (weeks, scope carefully)

| Module | What it does for a trade owner | Status | Maps to |
|---|---|---|---|
| **AI Receptionist** | Answers 24/7, triages emergencies, books on Google Calendar | ✅ `voice-agents/` | AI Receptionists |
| **Speed-to-Lead** | Missed-call/form text-back in under 10s, qualifies, sends booking link | ✅ n8n Lane 1–2 | Sales & Marketing |
| **Ghost Quote Chaser** | 21-day follow-up on open estimates | ✅ Lane 4 | Sales & Marketing |
| **Review Engine** | Rating request → Google review link, private alert on bad ones | ✅ Lane 3 | Sales & Marketing |
| **Reactivation + Storm Surge** | Seasonal past-customer texts, NWS-triggered blasts | ✅ Lane 5–6 | Sales & Marketing |
| **ROI Dashboard** | Live scoreboard of calls caught, jobs booked, revenue | ✅ `dashboard/` (demo; wire to real data) | Ongoing Support |
| **Cash Collector** | Texts/emails unpaid invoices on Day 1/7/14/30 with a pay link, alerts owner | 🟡 | Back-Office Automation |
| **Photo-to-Estimate Drafter** | Homeowner photos + notes → AI drafts a line-item estimate for the owner to approve | 🟡 | Custom AI Software |
| **Software Connector** | Syncs Jobber / Housecall Pro / QuickBooks ↔ lead sheet so status updates are automatic | 🟡 | Connecting Your Software |
| **Owner's AI Assistant** | Owner texts "how many jobs booked this week?" or "who owes us money?" and gets answers from their data | 🟡 | AI Implementation |
| **Google Profile Autopilot** | Weekly Google Business posts from job photos, AI replies to every review | 🟡 | Sales & Marketing |
| **Local Services Ads Manager** | Runs Google Local Services Ads (the "Google Guaranteed" pay-per-lead ads) and disputes junk leads | 🟡 (service, not software) | Sales & Marketing |
| **Crew Dispatch Texts** | Tomorrow's jobs texted to each tech at 6pm with address, photos, notes | 🟡 | Back-Office Automation |
| **Permit & Compliance Tracker** | Septic: Health Dept permits/inspections; Pool: HOA approvals; reminders on deadlines | 🟡 | Back-Office Automation |
| **Custom CRM / Client Portal** | Replace the Google Sheet with a real CRM: white-label GoHighLevel, or a custom build | 🔴 (GHL = 🟡) | Custom CRM Systems |
| **AI Audit** | Paid 60–90 min teardown of calls, quotes and admin, with a written plan | 🟡 (service) | AI Consulting |
| **Crew AI Training** | 2-hr session: ChatGPT for estimates, customer texts, and safety docs | 🟡 (service) | AI Training for Staff |
| **Data & Compliance Pack** | A2P registration, TCPA/FTSA consent capture, call-recording notices, access control | ✅ in SOP | AI Security |

**Skip for now:** fully custom business software. It's a big build, the scope is hard to pin down, and trades owners won't pay software-company prices. Say yes only when it's a clear $10k+ fixed-scope project.

---

## Offer ladder: land with the AI Receptionist, then expand

| Tier | Includes | Price (suggested) |
|---|---|---|
| **AI Audit** (optional door-opener) | Audit + written plan; fee credited toward setup if they buy within 14 days | $497 |
| **0 · AI Receptionist** (what you sell to locals first) | "Sarah" answers 24/7, triages emergencies, books on Google Calendar, texts the owner every lead, plus a simple monthly call report | $750 setup + $500/mo |
| **1 · Revenue Engine** | Tier 0 + missed-call text-back, Ghost Quote Chaser, Review Engine, Reactivation, Storm Surge, ROI Dashboard | $1,500 setup + $1,000/mo |
| **2 · Revenue + Back Office** | Tier 1 + Cash Collector, Software Connector, Crew Dispatch, Google Profile Autopilot | $3,000 setup + $1,750/mo |
| **3 · Full AI Operating System** | Tier 2 + Owner's AI Assistant, Photo-to-Estimate, CRM/portal, Crew Training, quarterly strategy | $6,000 setup + $2,500/mo |

**Why start with the receptionist:** it's one sentence to explain ("nobody hits voicemail again"), it goes live in 24 hours with no text-carrier approval wait, and it creates its own upgrade data. After 30 days you can show the owner exactly how many callers got quotes but never booked.

**The Day 30 upgrade pitch (Tier 0 → 1):**
> "Sarah answered [47] calls this month and booked [22]. But [11] people got a quote and went quiet, and nobody followed up. The Revenue Engine chases every one of those for 21 days automatically. At your average ticket that's about [$X] a month. Want it on?"

**The Day 90 upgrade (Tier 1 → 2):**
> "You're catching the calls and closing the quotes. Now [$X] is sitting in unpaid invoices. Want the Cash Collector on?"

Upgrades credit the setup already paid: a Tier 0 → 1 upgrade costs $750 more in setup, not $1,500.

**Reinvest the cash flow** (Tim Chao's point in both reels): split every setup fee into taxes, tools and tokens, ads or outreach, and paying for help where you're weak. Don't spend it on lifestyle until the snowball is rolling.

## Build order (highest $ per hour of work)
1. **Cash Collector**: every trade has unpaid invoices, so it's the easiest upsell ever.
2. **Software Connector (Jobber/HCP)**: removes manual status updates and makes the Review Engine fully automatic.
3. **Google Profile Autopilot**: more reviews and posts lead to more calls, which the Revenue Engine already catches.
4. **Owner's AI Assistant**: the "wow" demo for closing Tier 3.
