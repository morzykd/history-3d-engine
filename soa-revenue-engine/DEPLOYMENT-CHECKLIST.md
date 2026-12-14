# 48-Hour Client Deployment SOP
**Goal:** connect a new client's Twilio number, Vapi voice agent and Google Calendar in **under 2 hours of hands-on work** once the $1,500 setup fee clears, then go fully live inside 48 hours.

> ⚠️ **The one thing that is not in your control: A2P 10DLC texting approval.** US carriers block business texts from unregistered local numbers. Registration (Brand + Campaign) usually takes a few business days and sometimes longer. **Submit it within an hour of the payment clearing (Step 2).** The voice agent goes live the same day; texting turns on the moment the campaign is approved. Promise clients **"voice live in 24 hours, texting live as soon as carriers approve, usually within a week."** If you need texting sooner, a **toll-free number + toll-free verification** is the usual alternative and is often faster.

---

## T-0: Payment clears (send automatically)
- [ ] Send the **Onboarding Form** (Tally/Typeform). Collect:
  - Legal business name, **EIN**, business address, website URL, owner name + cell, business email
  - Service area (neighborhoods/counties), hours, services offered, services they **don't** do
  - Ballpark price ranges they're comfortable with Sarah saying, financing yes/no, warranty terms
  - Emergency/after-hours policy + transfer number
  - Google account that owns the calendar, Google Business Profile access (for the review link)
  - Current main business number + carrier (to plan forwarding)
  - Past-customer list (CSV: name, phone, email, last service date, **whether they consented to texts**)
  - Job management software (Jobber / Housecall Pro / ServiceTitan / none)
- [ ] Book a 30-min **go-live call** for Day 2.

---

## Hands-on block 1 (≈ 60 min, Day 1)

### Step 1: Twilio (10 min)
- [ ] Twilio Console → **Create a Subaccount** named after the client. Each client gets isolated billing, numbers and a clean cancellation.
- [ ] Buy a **local 904 number** with Voice + SMS (or 386/352/912, whichever matches their area).
- [ ] Turn on **Advanced Opt-Out** (Messaging → Settings) so STOP/HELP are handled at the carrier level.
- [ ] Copy the subaccount **Account SID + Auth Token** into your password manager.

### Step 2: A2P 10DLC registration (15 min; submit NOW)
- [ ] Messaging → Regulatory Compliance → **Register a Brand** (Standard brand with their EIN; Sole Proprietor only if they truly have no EIN).
- [ ] Create a **Messaging Service** and attach the number.
- [ ] Register a **Campaign**: use case "Customer Care" or "Mixed" (customer care + marketing if you'll run reactivation/storm blasts).
  - Sample messages: copy from `n8n/MESSAGE-TEMPLATES.md`.
  - Opt-in description: "Customers opt in by calling or texting our business line, submitting our web form with an SMS consent checkbox, or agreeing on their service invoice."
  - Make sure the client's website has a **Privacy Policy** saying mobile numbers aren't shared or sold, plus **SMS Terms**. Missing pages are the #1 reason campaigns get rejected.
- [ ] Set a reminder to check status daily.

### Step 3: Vapi voice agent (20 min)
- [ ] Vapi → **Phone Numbers → Import → Twilio**. Paste the subaccount SID + token and pick the number.
- [ ] **Assistants → Create**: paste the niche prompt from `voice-agents/` (A, B or C). Replace every `{{variable}}` with the onboarding answers, or pass them as variable values.
- [ ] Voice: a warm female voice; turn on background denoising (marine especially).
- [ ] **Tools:**
  - [ ] Connect **Google Calendar** (Vapi integrations; sign in with the client's Google account) → add "check availability" + "create event" tools. Name them `check_availability` and `book_estimate`/`book_service` to match the prompt, or rename them in the prompt.
  - [ ] **Transfer Call** tool → owner/on-call cell.
  - [ ] (Optional) `send_sms_link` as a function tool pointing at `POST {n8n}/webhook/soa-lead` with `{"phone": "...", "source": "voice_ai_link"}`.
- [ ] **Analysis → Structured Data**: paste the JSON schema from the same prompt file.
- [ ] **Server URL** (assistant or org level) → `https://{n8n}/webhook/soa-lead`. Server messages: `end-of-call-report` only.
- [ ] Assign the assistant to the imported number.

### Step 4: Google Calendar booking link (5 min)
- [ ] In the client's Google Calendar → **Create → Appointment schedule**: "Free Estimate" (or "Service Call"), 2-hour windows, their hours, 1-hour minimum notice, buffer 30 min. Copy the **booking page link**. *(Cal.com connected to the same Google Calendar works too.)*
- [ ] Create the photo-upload form (Tally, free): name, phone, address, file upload (multiple), notes. Copy the link.
- [ ] Google Business Profile → **Ask for reviews** → copy the review link.

### Step 5: Google Sheet CRM (5 min)
- [ ] Copy your master sheet (tabs `Leads`, `Customers`, headers from `n8n/sheet-template/`).
- [ ] **Select the `phone` column on both tabs → Format → Number → Plain text.**
- [ ] Import their past-customer CSV into `Customers` (phones in +1XXXXXXXXXX format). Set `sms_opt_in = yes` **only** for customers with documented consent.
- [ ] Copy the Sheet ID from the URL.

---

## Hands-on block 2 (≈ 45 min, Day 1)

### Step 6: n8n workflow (20 min)
- [ ] `cp n8n/clients/example-pool.json n8n/clients/<client>.json`, then fill in every field (niche = `pool` | `marine` | `septic`).
- [ ] `cd n8n && node tools/configure.js clients/<client>.json` → `out/<client>.workflow.json` (save the storm approve token it prints).
- [ ] n8n → **Import from File**. Open any red node and select or create credentials:
  - Twilio API (the **subaccount** SID + token)
  - Google Sheets OAuth2 (your agency Google account; share the client sheet with it)
  - SMTP (client's Google Workspace app password, or your agency sending domain)
- [ ] **Activate** the workflow. The storm lane's de-dupe memory only persists in active (production) runs.

### Step 7: Wire the phone number (10 min)
Pick ONE call mode:
- **Mode A, "Sarah answers every call"** (best for owners who never pick up): the number is already on Vapi from Step 3. Done.
- **Mode B, "Owner first, Sarah backup"**: buy a **second** Twilio number, import it into Vapi instead, and put it in `VAPI_FORWARD_NUMBER`. On the **main** Twilio number → Voice → "A call comes in" → **TwiML Bin**:
  ```xml
  <Response>
    <Dial timeout="18" action="https://{n8n}/webhook/soa-missed-call" method="POST">
      <Number>+1OWNERCELL</Number>
    </Dial>
  </Response>
  ```
  Unanswered calls roll to Sarah, and her end-of-call webhook texts the caller. Without a Vapi number, n8n plays a short message and the missed-call text-back fires.
- [ ] **Messaging** on the main number (or its Messaging Service) → "A message comes in" → `POST https://{n8n}/webhook/soa-sms-inbound`.
- [ ] Keep their existing number: either **conditional call forwarding** from their current line to the Twilio number (no-answer/busy codes vary by carrier, so look up theirs) or start a **port** to Twilio (1–4 weeks; do it after launch).

### Step 8: Web forms + job status (15 min)
- [ ] Point their website form (or a Zapier/Make step) at `POST /webhook/soa-lead` with `name, phone, email, message, source`.
- [ ] Add an **SMS consent checkbox** to the form ("I agree to receive texts from {business} about my request. Msg & data rates may apply. Reply STOP to opt out.").
- [ ] Job software → Zapier/Make → `POST /webhook/soa-job-status` on *Quote sent* (`status: quote_sent` + amount), *Job completed* (`status: complete`), *Won/Lost*. No software? Show the owner how to text you, or give them a 2-button Google Sheet/Apps Script, and you post the status.

---

## Day 2: Test, train, launch (30 min go-live call)

### Step 9: Test script (run all of these, ~15 min)
- [ ] Call the number from your cell, don't answer (Mode B) → text-back arrives in under 10 seconds, owner gets an alert, the `Leads` row appears.
- [ ] Call and talk to Sarah, then book a slot → Google Calendar event created, confirmation text + photo link received.
- [ ] Ask Sarah "Are you a real person?" → she answers honestly. Throw a price objection → she gives a range and pivots to booking.
- [ ] Emergency test (septic: "sewage in my tub"; marine: "bilge won't stop") → safety line + transfer attempt.
- [ ] Reply "2" to the text-back → booking link arrives.
- [ ] POST `quote_sent` for your test number, set `quote_sent_at` back 3 days in the sheet, run the Ghost Chaser lane manually → Day 2 text. Reply YES → owner gets `💰 GHOST QUOTE RECOVERED`.
- [ ] POST `complete` → reply `5` → review link. Reset, reply `2` → apology text + owner alert.
- [ ] Run the storm lane manually during clear weather → nothing sent (expected). Optional: temporarily add "Heat Advisory" to the event list to see a draft, then remove it.
- [ ] Text STOP → lead marked `dnc`, and Twilio blocks further texts.

### Step 10: Owner training (10 min)
- [ ] Show the owner: the alerts they'll get (🚨 urgent, 💰 recovered, ⚠️ unhappy), how to read the Leads sheet, and "tap the storm link to send, ignore to skip."
- [ ] Agree on the rule: **owner calls every 🚨 and ⚠️ alert within 1 hour.**

### Step 11: Launch + handoff (5 min)
- [ ] Turn on the reactivation lane only if opted-in customers exist and the campaign is approved.
- [ ] Screenshot the first week's numbers into the ROI dashboard (`dashboard/index.html`) for the 30-day review call.
- [ ] Calendar a **Day 30 ROI review** (that's the call where you show the scoreboard and ask for referrals).

---

## Security & hygiene (do once per n8n instance)
- [ ] Add **Header Auth** to `/soa-lead` and `/soa-job-status` (Webhook node → Authentication) and send that header from forms and Zapier. Leave Twilio's two webhooks open but unguessable, or validate `X-Twilio-Signature` in a Code node.
- [ ] Never store client Twilio tokens in sheets or docs. Keep them in n8n credentials and your password manager only.
- [ ] Once a month, check Twilio → Monitor → Errors for opt-out or filtering spikes.
