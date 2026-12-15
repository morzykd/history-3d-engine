# Movement Front Desk · Walk-In Playbook (Jacksonville)

Outreach = walk-ins + warm Instagram DMs only. Every walk-in is preceded by a **secret-shopper audit**, so the pitch opens with *their* number, not a guess.

---

## 1 · Pilot slots (3) · picked for fastest yes + best testimonial
| Slot | Target | Why | Watch out |
|---|---|---|---|
| 1 | **Acro Fit** (calisthenics/handstands/mobility) | Your strongest domain match. Owner coaches all day; booking is manual form + DMs. | Verify the coach's name on IG before using it. |
| 2 | **Ken's Fitness & Nutrition Studio** (solo, 1-on-1 + mobile) | 9 min away, solo, no calendar widget. Fastest to install. | Sessions are $16–48: a $600+/mo retainer is a hard sell after the pilot. Treat it as a **testimonial slot**, and offer a lighter post-pilot rate or plan for no conversion. |
| 3 | **TEMPLE Gym** *or* **North Jax CrossFit** | Performance/plyo language match (TEMPLE) or 3 min away with a working intro funnel (NJ CrossFit). | NJ CrossFit already has a form → pitch only DM + midday missed-call coverage. |

**Not pilots:**
- Amazing Spine Care (multi-location, management layers) → regional tier later.
- Northside Chiropractic and Jacksonville Chiropractic & Rehab → clinical. If they bill insurance they are HIPAA covered entities, and the default stack (Twilio standard, Google Sheets, ManyChat) has no BAA. Come back with a HIPAA-eligible setup and case studies.

---

## 2 · Secret-shopper audit (do it 1–3 days before the walk-in)
Run all 3 channels on the **same day**, during their coaching hours.

| Test | How | Record |
|---|---|---|
| **Call** | Call the number on their Google profile during a class/session block (CrossFit: 11 AM–3 PM gap; 1-on-1 studios: on the hour). Don't leave a voicemail. | Answered live? Rings to voicemail? Did anyone call or text back, and how many minutes later? |
| **Instagram DM** | From your personal IG: "Hey, do you guys do intro sessions? What does it cost?" | Minutes to first reply. Did the reply include a way to book? |
| **Website** | Submit their contact/intro form with your real name + number. | Minutes to first response. Text, call or email? Is there a self-serve calendar? Does it work on a phone? |

**Ethics line:** use your real name and number. Never book a real slot you won't show up for. If a coach books you, cancel right away.

**The walk-in opener comes from the result:** *"I DM'd you Tuesday at 11:40 asking about an intro, and the reply came at 7:15 that night."* One real number beats any statistic.

Log every result in `targets/jax-targets.csv` (`status` column).

---

## 3 · Walk-in openers (3 sentences, then the phone demo)
Rules: walk in at the **end** of a session block, never mid-class. Phone already on the demo screen. If they're busy: "No worries, when's a better 5 minutes?" and leave.

**Acro Fit** (after a handstand/skills class)
1. "Hey, I'm Donald. I live up in North Jax and train calisthenics and fascia work myself. Love what you're doing with the handstand programming."
2. "I DM'd your page [day] at [time] asking about an intro, and it took [X hours] to hear back. That's not a knock, you were coaching. But a lot of people book whoever answers first."
3. "I set up a front desk that answers DMs and missed calls in seconds and books intro sessions straight onto your calendar. I'm doing it free for 30 days for three Jax studios, you just cover about $20 in texting costs, for a video testimonial if it works. Can I show you 30 seconds of it on my phone?"

**Ken's Fitness & Nutrition Studio** (between sessions)
1. "Hey Coach, I'm Donald. I live right up the road off Pleasant Creek."
2. "I called [day] around [time] while you were training someone, and it went to voicemail [and I didn't get a text back]. With 1-on-1s and mobile sessions all day, that has to happen a lot."
3. "I set up a system that texts people back in seconds when you can't pick up, answers the common questions, and books sessions on your calendar. Free for 30 days, you just cover about $20 in texting, for a short video testimonial if it puts sessions on your calendar. Can I show you on my phone?"

**North Jax CrossFit** (walk in ~9:45 AM as the morning class wraps)
1. "Hey, I'm Donald, I live a few minutes away. Your intro form on the site is solid."
2. "I DM'd the page at [11:30] on [day] asking about pricing and an intro, and the first reply was [X hours] later. That 10-to-4 gap is when a lot of people shop gyms on their lunch break."
3. "I set up an Instagram DM + missed-call text-back that answers in seconds and books people straight into your free intro. Free 30 days for about $20 in texting costs, in exchange for a testimonial if it books you extra intros. Want to see it on my phone?"

**TEMPLE Gym** (after an evening speed session)
1. "Hey, I'm Donald. I do a lot of plyo and speed work myself. An indoor 100-meter track in Jax is crazy."
2. "I called [day] at [time] during sessions and it [rang out / went to voicemail]. Parents shopping for speed training usually call 2–3 places and go with whoever calls back first."
3. "I set up a front desk that texts back in seconds, answers the parents' questions and books the athlete evaluation for you. Free 30 days, about $20 in texting costs, for a testimonial if it books you evals. Can I show you 30 seconds on my phone?"

### The 30-second demo
1. Hand them your phone with the **studio-named demo line** ready (see `voice/demo-agent.md`).
2. "Call this number like you're a new client and you saw their page."
3. Let the agent run. Don't talk over it.
4. When it ends, show the text that just landed on their phone with the booking link.
5. "That's it. It runs while you coach. Want me to set it up this week?"

### Objections (agree → redirect)
| They say | Move |
|---|---|
| "I answer my own DMs." | Agree, and that's the point → show your secret-shopper time → "this covers the hours you're coaching." |
| "People don't like bots." | "They hate phone trees. This answers like a person and gets them booked. You saw it." |
| "What's the catch with free?" | "I need 3 local case studies. You cover the ~$20 in texting, I get a testimonial if it works. If it doesn't, you lose nothing and I take it down." |
| "What happens after 30 days?" | "If it booked you sessions, it's $[600] a month to keep it. If not, I turn it off. No contract." |
| "I'm not techy." | "You don't touch anything. You get a text when someone books." |
| "Send me info." | "Easier: let me DM you the demo number. Call it tonight after your last session." Then follow up in 48h. |

---

## 4 · Warm Instagram DMs (to owners you've engaged with first)
Warm = you've liked/commented on their posts genuinely for a few days first. No mass DMs.

**DM 1 (after the secret shop):**
> "Hey [Name], Donald here, I live in North Jax and train mobility/plyo myself. Quick one: I DM'd your page Tuesday about an intro and heard back about 7 hours later. Totally get it, you were coaching. I'm setting up instant DM + missed-call booking for 3 Jax studios free for 30 days (about $20 in text costs) for testimonials. Want me to send you a demo line to call?"

**DM 2 (48h, no reply):**
> "No pressure, here's the demo line set up with [Studio]'s name: [number]. Call it like a new client. Takes 30 seconds."

**DM 3 (4–5 days, no reply):** walk in instead. Don't send a 4th DM.

---

## 5 · Pilot terms (put them in writing before install)
- 30 days free setup + management. The studio pays raw usage directly: Twilio number + texts + A2P 10DLC registration fees, typically **$20–40/mo** (registration fees are mostly one-time).
- You get: booking metrics (leads caught, assessments booked, shows) + a 60-second video testimonial **if** it booked them sessions.
- Day 30 review: show the numbers → standard retainer $600–1,000/mo single location, month to month, or switch off.
- Texting only goes out to people who contacted the studio first. STOP opt-out is on.
