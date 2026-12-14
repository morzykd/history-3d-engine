# n8n Automation Blueprint: Wiring + Word-for-Word Copy

The workflow is `soa-lead-engine.template.json`: one importable n8n workflow with **6 lanes** and 54 nodes. All copy below is already embedded in its Code nodes. Edit it in `tools/build-workflow.js` and re-run `node tools/build-workflow.js` so the template and this doc stay in sync.

`{first}` = first name · `{business}` / `{owner}` = client config · `{booking}` / `{photo}` / `{review}` = links

---

## Endpoints (after you activate the workflow)

| Lane | Method + Path | Who calls it |
|---|---|---|
| 1 · Missed call | `POST /webhook/soa-missed-call` | Twilio `<Dial action="...">` (fires when the owner doesn't pick up) |
| 1 · Form / Voice AI | `POST /webhook/soa-lead` | Web forms, Vapi **Server URL** (end-of-call-report), Retell webhook (call_analyzed) |
| 2 · Inbound SMS | `POST /webhook/soa-sms-inbound` | Twilio number → Messaging → "A message comes in" |
| 3 · Job status | `POST /webhook/soa-job-status` | Jobber / Housecall Pro / ServiceTitan via Zapier or Make, or manual |
| 4 · Ghost chaser | Schedule, daily 10:15am ET | — |
| 5 · Reactivation | Schedule, Tue 11:20am ET + manual ▶ | — |
| 6 · Storm | Schedule, every 15 min → NWS API | — |
| 6 · Storm approve | `GET /webhook/soa-storm-approve?id=…&t=…` | Owner taps the link in a text |

**Job status payload:** `{"phone":"+19045551234","name":"Tom Baker","email":"tom@x.com","status":"quote_sent","quote_amount":4200}`. Status is one of `quote_sent | won | lost | complete`.

**Google Sheet:** tabs `Leads` and `Customers` with the headers in `sheet-template/*.csv`. **Format the `phone` column as Plain text** (Format → Number → Plain text). Otherwise Sheets turns `+19045551234` into a number and lookups miss.

---

## Lane 1: Instant Speed-to-Lead & Missed-Call Text-Back (fires in ~2–5 seconds)

**Missed call, Pool/Lanai**
> Hey {first}, it's Sarah with {business}. Sorry we missed your call, we're out on a cage right now! Quick q so we can help fast: is this a full rescreen, a few torn panels, or storm damage? (Reply 1, 2, or 3)

**Missed call, Marine**
> Hey {first}, Sarah with {business}. Sorry we missed you, we're probably on someone's boat! Is this urgent (won't start / taking on water / bilge running) or routine service? Reply URGENT or ROUTINE.

**Missed call, Septic & Well**
> Hi {first}, it's Sarah with {business}. Sorry we missed your call! Is this an EMERGENCY (backup, alarm, no water) or routine service like a pump-out? Reply EMERGENCY or ROUTINE.

**Web form, all niches** (same question, opener swapped):
> Hey {first}, Sarah here with {business}. Got your request! Quick q: …

**After they answer (qualified → booking link):**
- Pool: `Perfect, thanks {first}! Grab any open estimate window here (takes 30 sec): {booking}` + newline + `If you can, snap 2–3 pics of the damage here so we bring the right screen: {photo}`
- Marine: `Got it {first}. Pick a time for us to come to your slip here: {booking}` + newline + `A quick pic of the engine + any warning lights helps us bring the right parts: {photo}`
- Septic: `Thanks {first}! Grab a service window here: {booking}` + newline + `If it's easy, a photo of the alarm box or tank lid helps the tech: {photo}`

**Voice AI already booked them:**
> Hey {first}, it's Sarah with {business}. You're all set for {window} ✅ If you can, send a couple of photos here so we show up ready: {photo}

**Owner alert:**
> 🚨 URGENT New voice ai lead: Jen Ray +19045559999 · Mandarin
> Torn panels on the back of the cage…

*(The 🚨 prefix only appears for urgent, emergency, or structural calls.)*

---

## Lane 4: 21-Day "Ghost Quote" Chaser (Days 2 · 5 · 10 · 21)
The chase stops the moment the homeowner replies. YES → owner gets `💰 GHOST QUOTE RECOVERED` and the stage moves to `won_pending`. NO → a polite close and `lost`.

| Day | SMS | Email subject |
|---|---|---|
| 2 | Hey {first}, it's Sarah with {business}. Just making sure your estimate for ${amount} came through okay. Any questions I can answer? | Your {business} estimate |
| 5 | Hi {first}! Our schedule's filling up for the next couple weeks. Want me to hold a spot for your {screen/boat/system} job? Just reply YES and {owner} will lock it in. | Holding a spot for you? |
| 10 | Hey {first}, {owner} asked me to check in. If price is the hang-up, he's happy to walk through options (phasing the work, different materials). Want a quick call? Reply YES or NO. | A few options on your estimate |
| 21 | Hi {first}, I don't want to keep bugging you, so this'll be my last text about your estimate. Should I close it out, or are you still thinking it over? A quick YES or NO either way is totally fine 🙂 | Should I close out your estimate? |

**Email bodies** (plain text, signed "Sarah, {business}"):
- **Day 2:** Just checking that your estimate for ${amount} came through okay. If you have any questions about materials, timing, or anything else, just reply to this email or text us.
- **Day 5:** Our schedule is filling up for the next couple of weeks. If you'd like us to hold a spot for your project, just reply YES (here or by text) and {owner} will lock in a date.
- **Day 10:** {owner} asked me to reach out. If the number on your estimate is the hang-up, there are usually options: phasing the work, different materials, or tackling the most urgent part first. Happy to walk through it on a quick call. Just reply YES or NO so we know where you stand.
- **Day 21:** I don't want to keep filling your inbox, so this is my last note about your estimate for ${amount}. Should I close it out, or are you still deciding? A quick YES or NO is totally fine.

**Replies:**
- YES → `Awesome, {first}! 🙌 {owner} will call you today to lock in the date.`
- NO → `No worries at all, {first}. Thanks for letting us know! If anything changes, just text this number.`
- Anything else → forwarded to the owner as `💬 Quote reply from …: "…". Needs a human.`

---

## Lane 3 + 2: 5-Star Google Review Sniper
**On `status = complete`:**
> Hi {first}, it's Sarah with {business}. Thanks for trusting us with your {screen/boat/system}! Quick favor: on a scale of 1–5, how did {owner} and the crew do? Just reply with a number.

**4–5★:**
> That made our day, {first}! 🙏 Would you mind sharing that on Google? It takes 30 seconds and helps a local business a ton: {review}

**1–3★** (owner is alerted privately and immediately):
> I'm really sorry it wasn't a 5-star experience, {first}. {owner} is going to call you personally today to make it right. What could we have done better?
> (You're always welcome to leave a public review too: {review})

**Owner alert:** `⚠️ UNHAPPY CUSTOMER (2★): Tom B +1904…. Call them TODAY before they post anywhere.`
**Their follow-up text** is forwarded privately: `📝 Private feedback from Tom B: "…"`, and the customer gets `Thank you for telling us, {first}. {owner} has your note and will reach out today.`

> ⚖️ **Why the 1–3★ text still includes the review link:** Google's review policy bans "review gating," meaning only asking happy customers for reviews. Gated profiles can have reviews removed. The FTC's 2024 fake-review rule also targets review suppression. This setup still gets the owner on the phone with unhappy customers *first*, which is where most saves happen, and it keeps the client's Google profile safe. `REVIEW_LINK_TO_ALL = "no"` turns gating on. That's the client's call and their risk.

---

## Lane 5: Past-Customer Reactivation
Every message starts with `Hi {first}, it's Sarah with {business}!` and ends with `Reply STOP to opt out.` Only rows with `sms_opt_in = yes` are texted. The lane sends at most 150 per run and contacts each customer at most once every 10 months.

- **Pool/Lanai** (Apr 15 – Jun 15): `Hurricane season starts June 1 🌀 Is your pool cage ready? Brittle screens and dried-out spline are the first thing to blow out in a summer storm. We're doing free lanai checks this month. Want one? Reply YES and we'll text you a time.`
- **Marine** (Feb – Apr): `Spring's here on the river 🚤 Has your outboard had its 100-hour service? Impellers, lower unit fluid, plugs, all done at your slip, no trailering. Reply YES and we'll text you open dates before the spring rush.`
- **Septic** (rolling, 33+ months since last service): `It's been about 3 years since your last septic pump-out with us 🚛 Most Florida families need one every 3–5 years, and it's what saves you from a $10k+ drain field. Want us to get you on the schedule? Reply YES.`

YES → booking link (the same "qualified" text as Lane 1) + owner alert `🔁 REACTIVATION reply…`.

---

## Lane 6: Storm / Weather Surge Trigger
**Source:** `https://api.weather.gov/alerts/active?area=FL`. It's free and needs no API key; the NWS only asks for a `User-Agent` header. Alerts are filtered to the Duval, St. Johns, Clay, Nassau and Baker county areas. Watched events: Hurricane, Tropical Storm, Storm Surge, Tornado, Severe Thunderstorm, Flash Flood/Flood, High Wind, Coastal Flood, Extreme Wind.

**Text to the owner:**
> 🌀 Tropical Storm Warning for Coastal Duval; Inland Duval.
>
> DRAFT BLAST to opted-in customers:
> "…draft below…"
>
> Tap to SEND: https://…/webhook/soa-storm-approve?id=…&t=…
> (Ignore to skip.)

**Drafts** (each ends with `Reply STOP to opt out.`):
- **Pool:** `{business}: stay safe out there! With the {event} for our area, if your pool cage or lanai takes damage (blown panels, bent doors, debris), reply DAMAGE + a photo and we'll put you on the storm list first. Please stay out from under any bent or leaning cage.`
- **Marine:** `{business}: with the {event} in effect, we're taking storm-prep and post-storm dockside calls now (bilge checks, won't-start, haul-out prep). Reply STORM with your marina + slip and we'll put you on the priority list.`
- **Septic:** `{business}: heavy rain from the {event} can flood drain fields and trip pump alarms. If your toilets are slow, your septic alarm is on, or your well has no water, reply HELP and we'll prioritize you. Hold off on laundry until the ground drains.`

Nothing goes to customers until the owner taps the link. Each link works once.

---

## Compliance must-dos (read before the first send)
1. **A2P 10DLC:** every client's Twilio number must be registered (Brand + Campaign) before sending to US cell phones. Unregistered traffic gets filtered or blocked. Approval takes **days, not hours**, so start it on the day the contract is signed. See `../DEPLOYMENT-CHECKLIST.md`.
2. **Consent:** replying to someone who just called or filled out a form is conversational and generally fine. **Reactivation and storm blasts are marketing.** Only send them to customers with documented SMS opt-in (`sms_opt_in = yes`). The federal TCPA and Florida's Telephone Solicitation Act (FTSA) both apply, with statutory damages per message. Add an SMS consent checkbox to the client's invoices and web forms.
3. **Opt-out:** keep Twilio **Advanced Opt-Out** on. STOP is honored at the carrier level, and Lane 2 marks the lead `dnc`.
4. **Quiet hours:** the schedules run 10am–noon ET. Don't move marketing sends outside 8am–8pm local (FTSA).
5. **Call recording:** Florida requires all-party consent, so keep the recording notice in every voice agent greeting.

*This is operational guidance, not legal advice. Have each client's attorney sign off on consent language.*
