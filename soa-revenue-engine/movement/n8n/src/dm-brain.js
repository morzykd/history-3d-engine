// Lane 3: Instagram DM → ManyChat "External Request" → here. Returns a ManyChat v2 dynamic block.
// Rule-based on purpose: predictable, no medical advice, no made-up prices.
const b = $input.first().json.body || {};
const text = String(b.text || b.last_input_text || "").trim();
const t = text.toLowerCase();
const n = first(b.first_name || b.name);
const ig = String(b.ig_username || b.username || "").replace(/^@/, "");
const phone = e164(b.phone);
const key = phone || (ig ? "ig:" + ig : "ig:" + (b.subscriber_id || "unknown"));

const PAIN = /(pain|hurt|injur|sore|tight|stiff|knee|back|hip|shoulder|ankle|hamstring|achilles|acl|meniscus|surgery|rehab|plantar|sciatica)/;
const PERF = /(vert|vertical|jump|dunk|speed|faster|sprint|40|combine|recruit|season|athlete|explosive|plyo)/;
const SKILL = /(muscle.?up|handstand|planche|lever|pull.?up|calisthenics|skill|l.?sit|dips?)/;
const PRICE = /(price|pricing|cost|how much|rates?|membership|\$)/;
const INFO = /(where|address|location|hours|open)/;
const RED = /(can'?t (walk|bear|put weight)|numb|tingl|severe|swollen|popped|just happened)/;

let intent = "goal", msg;
if (PRICE.test(t)) { intent = "price"; msg = COPY.price(n); }
else if (INFO.test(t)) { intent = "info"; msg = COPY.info(); }
else if (PAIN.test(t)) {
  intent = "pain";
  msg = `That's exactly what we work on, ${n}. We won't guess over DM though. ${COPY.book(n).replace(/^Got it[^.]*\. /, "")}` + (RED.test(t) ? "\n\n" + RED_FLAG : "");
}
else if (PERF.test(t) || SKILL.test(t)) { intent = PERF.test(t) ? "performance" : "skill"; msg = COPY.book(n); }
else msg = `Hey ${n}! What are you after: ${STYLE.goals.map((g, i) => `(${i + 1}) ${g}`).join(", ")}? Just reply with the number.`;
if (/^\s*[123]\s*$/.test(t)) { intent = "goal_" + t.trim(); msg = COPY.book(n); }

const hot = ["price", "pain", "performance", "skill"].includes(intent) || intent.startsWith("goal_");
return [{ json: {
  response: { version: "v2", content: { type: "instagram", messages: [{ type: "text", text: msg }], actions: [], quick_replies: [] } },
  lead_key: key, phone: phone || "", name: b.first_name || b.name || "", ig_username: ig, source: "instagram_dm",
  stage: hot ? "booking_sent" : "qualifying", goal: intent, notes: text.slice(0, 300), created_at: now(), updated_at: now(),
  ownerAlert: hot ? `📩 IG DM from @${ig || "?"} (${intent}): "${text.slice(0, 160)}". Assessment link sent.` : "",
}}];
