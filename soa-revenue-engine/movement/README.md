# Movement Front Desk (main offer)

A 24/7 front desk for independent movement gyms, performance facilities, calisthenics studios and cash-based rehab: missed-call text-back, Instagram DM → assessment booking, confirmations and reminders.

| Path | What |
|---|---|
| `PLAYBOOK.md` | Pilot picks, secret-shopper audit, walk-in openers, demo flow, DM scripts, pilot terms |
| `voice/demo-agent.md` | 60-second studio-specific demo agent for walk-ins |
| `targets/jax-targets.csv` | Ranked Jacksonville targets with status column |
| `n8n/` | Workflow generator, per-studio configure script, sheet templates |

## Stack per studio (pilot)
| Piece | Cost | Paid by |
|---|---|---|
| n8n (your instance, one workflow per studio) | your plan | you |
| Twilio subaccount + local number + A2P 10DLC | ~$20–40/mo usage; registration ~$20 one-time | studio |
| Cal.com (free) event type "[Assessment]" with **phone required** | $0 | studio account |
| ManyChat Pro on the studio's Instagram | ~$15/mo | studio (or you during pilot) |
| Google Sheet (tabs **Leads**, **Bookings** from `n8n/sheet-template/`) | $0 | you |
| Optional voice agent (Vapi/Retell) | usage | studio |

## Build + install
```bash
cd movement/n8n
node build.js                                   # regenerates movement-frontdesk.template.json from src/
cp clients/example-performance.json clients/<studio>.json   # fill it in
node configure.js clients/<studio>.json         # → out/<studio>.workflow.json (gitignored)
```
`STYLE` is `movement | performance | calisthenics | rehab`. It switches the goal menu, the assessment description and the "coach is on the floor" wording.

Then:
1. **n8n:** import `out/<studio>.workflow.json`, attach Twilio + Google Sheets credentials, and activate it.
2. **Twilio number:**
   - Voice: forward to the coach's cell with `<Dial action="https://<n8n>/webhook/mv-missed-call" timeout="20">`, using a TwiML Bin.
   - Messaging webhook: `https://<n8n>/webhook/mv-sms-inbound`.
   - Turn on **Advanced Opt-Out**.
   - Register A2P 10DLC (brand + "Customer Care / Account Notifications" campaign) before texting goes live.
3. **Cal.com:** Settings → Webhooks → `https://<n8n>/webhook/mv-booking` with Booking Created / Rescheduled / Cancelled. Use that event type's link as `BOOKING_LINK`.
4. **ManyChat (Instagram):** connect the studio's IG professional account. In a Default Reply flow, add an **External Request** action: POST `https://<n8n>/webhook/mv-dm` with the JSON body shown in the Lane 3 sticky note, and map the response as a **Dynamic Block**. Meta only allows automated replies within 24 hours of the person's last message. This flow only ever replies to inbound DMs.
5. **Coach commands:** from the coach's cell, text the studio number `NOSHOW 9045551234` (rebook text) or `SHOWED 9045551234` (post-assessment "ready to start?" text).
6. **Test:** call and let it ring out, then reply `1` → assessment link. DM "how much" → price reply. Book on Cal.com → confirmation. Text STOP → logged as dnc.

## Lanes (42 nodes)
1. Missed call / voice AI / web form → goal question text → coach alert → Leads
2. Inbound SMS brain → assessment link, price/hours answers, YES confirmations, coach NOSHOW/SHOWED commands
3. Instagram DM (ManyChat) → intent (pain / performance / skill / price / info) → reply + link → coach alert on hot DMs
4. Cal.com booking → confirmation text + coach alert + Bookings row
5. Every 15 min → 24h and 2h reminders (skips any that the confirmation already covered)

## Guardrails
- Replies are rule-based on purpose: no diagnosis, no invented prices, and a red-flag line (severe pain / numbness / can't bear weight → see a doctor).
- **Clinics that bill insurance are HIPAA covered entities.** Standard Twilio, Google Sheets and ManyChat aren't under a BAA, so don't run this stack for them as-is. Cash-only coaching studios are fine.
- With athletes under 18, texts go to the parent's number.
