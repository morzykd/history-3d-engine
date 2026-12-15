// Lane 2: every inbound text to the studio number. Owner commands: "NOSHOW 9045551212" / "SHOWED 9045551212".
const inbound = $('Inbound SMS (Twilio)').first().json.body || {};
const from = e164(inbound.From);
const text = String(inbound.Body || "").trim();
const t = text.toLowerCase();
const rows = $input.all().map((i) => i.json).filter((r) => r && r.lead_key);
const lead = rows[rows.length - 1] || { lead_key: from, phone: from, name: "", stage: "unknown" };
const n = first(lead.name);
let to = from, reply = "", ownerAlert = "", update = null;
const set = (key, stage, extra = {}) => { update = { lead_key: key, phone: key, stage, updated_at: now(), ...extra }; };

const PRICE = /\b(price|pricing|cost|how much|rates?|\$|membership|per month|monthly)\b/;
const INFO = /\b(where|address|location|hours|open|parking)\b/;
const RED = /(can'?t (walk|bear|put weight)|numb|tingl|severe|swollen|popped|broke|fracture|just happened|emergency)/;

if (/^(stop|stopall|unsubscribe|cancel|end|quit)$/i.test(text)) {
  set(from, "dnc", { status: "opted_out" });                 // Twilio Advanced Opt-Out sends the carrier reply
} else if (from === CFG.ownerCell) {
  const m = text.match(/^(noshow|no show|showed)\s+(.+)$/i);
  if (m) {
    const target = e164(m[2]);
    const isNoShow = /no/i.test(m[1]);
    to = target; reply = isNoShow ? COPY.noShow("there") : COPY.showed("there");
    set(target, isNoShow ? "no_show_rebook" : "showed_followup");
    ownerAlert = `✓ Sent ${isNoShow ? "rebook" : "post-assessment"} text to ${target}`;
  }
} else if (PRICE.test(t) && !["dnc"].includes(lead.stage)) {
  reply = COPY.price(n); set(from, lead.stage === "booked" ? "booked" : "booking_sent");
} else if (INFO.test(t)) {
  reply = COPY.info();
} else if (lead.stage === "unknown") {
  reply = COPY.formBack(n); set(from, "qualifying");
  ownerAlert = `💬 New text from ${from}: "${text}". Goal question sent.`;
} else if (lead.stage === "qualifying") {
  const g = (t.match(/^\s*([123])\b/) || [])[1];
  const goal = g ? STYLE.goals[Number(g) - 1] : text.slice(0, 120);
  reply = COPY.book(n) + (RED.test(t) ? "\n\n" + RED_FLAG : "");
  set(from, "booking_sent", { goal });
  ownerAlert = `${RED.test(t) ? "⚠️ " : ""}${lead.name || from} replied: "${text}". Assessment link sent.`;
} else if (lead.stage === "booked" && /^(y|yes|yep|yeah|confirm)/i.test(t)) {
  reply = `Locked in, ${n} 👊 See you then.`; set(from, "booked", { status: "confirmed" });
} else if (lead.stage === "booked" && /^(n|no|nope|can'?t|cant|reschedule|move it|change)/i.test(t)) {
  reply = `No problem, ${n}. Pick a new time here and we'll clear the old one: ${CFG.bookingLink}`;
  set(from, "rescheduling");
  ownerAlert = `🔁 ${lead.name || from} can't make their ${CFG.assessment}: "${text}". Reschedule link sent. Cancel their old slot in Cal.com.`;
} else if (lead.stage === "showed_followup" && /^(y|yes|yep|yeah|let'?s go|ready|i'?m in)/i.test(t)) {
  reply = `Let's go, ${n}! ${CFG.coach} will text you today to lock in your start date.`;
  set(from, "ready_to_start", { status: "hot" });
  ownerAlert = `💰 READY TO START: ${lead.name || from} said YES after the assessment. Text/call now: ${from}`;
} else if (lead.stage === "no_show_rebook") {
  reply = `No worries, ${n}. Here's the schedule, pick whatever works: ${CFG.bookingLink}`;
} else {
  ownerAlert = `💬 ${lead.name || from} (${lead.stage}): "${text}". Needs a human reply.`;
}
return [{ json: { to, reply, ownerAlert, hasUpdate: update ? "y" : "", ...(update || {}) } }];
