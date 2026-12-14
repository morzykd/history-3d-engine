#!/usr/bin/env node
// Generates the importable n8n workflow template (soa-lead-engine.template.json).
// Tokens like __BUSINESS_NAME__ are filled per client by configure.js.
// Usage: node tools/build-workflow.js  (writes ../soa-lead-engine.template.json)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const nodes = [];
const connections = {};
const uid = () => crypto.randomUUID();
const TWILIO_CRED = { twilioApi: { id: '__TWILIO_CRED_ID__', name: 'Twilio (client subaccount)' } };
const SHEETS_CRED = { googleSheetsOAuth2Api: { id: '__SHEETS_CRED_ID__', name: 'Google Sheets (agency)' } };
const SMTP_CRED = { smtp: { id: '__SMTP_CRED_ID__', name: 'SMTP (client email)' } };

function add(name, type, typeVersion, position, parameters, extra = {}) {
  nodes.push({ id: uid(), name, type, typeVersion, position, parameters, ...extra });
  return name;
}
function link(from, to, outputIndex = 0) {
  connections[from] = connections[from] || { main: [] };
  while (connections[from].main.length <= outputIndex) connections[from].main.push([]);
  connections[from].main[outputIndex].push({ node: to, type: 'main', index: 0 });
}
const code = (src) => ({ mode: 'runOnceForAllItems', language: 'javaScript', jsCode: src.trim() });
const sticky = (name, content, position, width, height, color) =>
  add(name, 'n8n-nodes-base.stickyNote', 1, position, { content, width, height, color });

const sheet = (tab) => ({
  documentId: { __rl: true, value: '__GOOGLE_SHEET_ID__', mode: 'id' },
  sheetName: { __rl: true, value: tab, mode: 'name' },
});
const colSchema = (cols) =>
  cols.map((c) => ({ id: c, displayName: c, required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true }));
function upsert(name, pos, tab, matchCol, mapping) {
  return add(name, 'n8n-nodes-base.googleSheets', 4.5, pos, {
    operation: 'appendOrUpdate',
    ...sheet(tab),
    columns: mapping === 'auto'
      ? { mappingMode: 'autoMapInputData', value: {}, matchingColumns: [matchCol], schema: [] }
      : { mappingMode: 'defineBelow', value: mapping, matchingColumns: [matchCol], schema: colSchema(Object.keys(mapping)) },
    options: { cellFormat: 'RAW' },
  }, { credentials: SHEETS_CRED });
}
function readRows(name, pos, tab, filter) {
  const p = { operation: 'read', ...sheet(tab), options: {} };
  if (filter) p.filtersUI = { values: [filter] };
  return add(name, 'n8n-nodes-base.googleSheets', 4.5, pos, p, { credentials: SHEETS_CRED, alwaysOutputData: true });
}
function sms(name, pos, toExpr, bodyExpr) {
  return add(name, 'n8n-nodes-base.twilio', 1, pos, {
    from: '__TWILIO_NUMBER__', to: toExpr, message: bodyExpr, options: {},
  }, { credentials: TWILIO_CRED, onError: 'continueRegularOutput' });
}
function ifNotEmpty(name, pos, expr) {
  return add(name, 'n8n-nodes-base.if', 2, pos, {
    conditions: {
      options: { caseSensitive: true, leftValue: '', typeValidation: 'loose' },
      conditions: [{ id: uid(), leftValue: expr, rightValue: '', operator: { type: 'string', operation: 'notEmpty', singleValue: true } }],
      combinator: 'and',
    },
    options: {},
  });
}
function webhook(name, pos, pathName, method = 'POST', responseMode = 'onReceived') {
  return add(name, 'n8n-nodes-base.webhook', 2, pos, {
    httpMethod: method, path: pathName, responseMode, options: {},
  }, { webhookId: uid() });
}

// ---------- Shared config + copy library (embedded in each Code node) ----------
const CFG = `
const CFG = {
  business: "__BUSINESS_NAME__",
  owner: "__OWNER_FIRST_NAME__",
  ownerCell: "__OWNER_CELL__",            // E.164, e.g. +19045551212
  niche: "__NICHE__",                     // pool | marine | septic
  bookingLink: "__BOOKING_LINK__",        // Google Calendar appointment page or Cal.com
  photoLink: "__PHOTO_UPLOAD_LINK__",     // Tally/Jotform photo upload form
  reviewLink: "__GOOGLE_REVIEW_LINK__",   // https://g.page/r/XXXX/review
  replyEmail: "__REPLY_EMAIL__",
  reviewLinkToAll: "__REVIEW_LINK_TO_ALL__" !== "no", // keep "yes" to stay inside Google review policy
  stormCounties: ["Duval","St. Johns","Clay","Nassau","Baker"],
  approveToken: "__STORM_APPROVE_TOKEN__",
  n8nBase: "__N8N_BASE_URL__",            // e.g. https://agency.app.n8n.cloud
  vapiForward: "__VAPI_FORWARD_NUMBER__".startsWith("+"), // owner-first mode: unanswered calls roll to Sarah
};
const first = (n) => (String(n || "").trim().split(/\\s+/)[0] || "there");
const e164 = (p) => { const d = String(p || "").replace(/\\D/g, ""); if (!d) return ""; return d.length === 10 ? "+1" + d : (d.length === 11 && d[0] === "1" ? "+" + d : "+" + d); };
const now = () => new Date().toISOString();
`;

const COPY = `
const COPY = {
  pool: {
    job: "screen", jobPlural: "screens",
    textBack: (n) => \`Hey \${n}, it's Sarah with \${CFG.business}. Sorry we missed your call, we're out on a cage right now! Quick q so we can help fast: is this a full rescreen, a few torn panels, or storm damage? (Reply 1, 2, or 3)\`,
    formBack: (n) => \`Hey \${n}, Sarah here with \${CFG.business}. Got your request! Quick q: is this a full rescreen, a few torn panels, or storm damage? (Reply 1, 2, or 3)\`,
    qualified: (n) => \`Perfect, thanks \${n}! Grab any open estimate window here (takes 30 sec): \${CFG.bookingLink}\\nIf you can, snap 2–3 pics of the damage here so we bring the right screen: \${CFG.photoLink}\`,
    react: () => \`Hurricane season starts June 1 🌀 Is your pool cage ready? Brittle screens and dried-out spline are the first thing to blow out in a summer storm. We're doing free lanai checks this month. Want one? Reply YES and we'll text you a time.\`,
    storm: (ev) => \`\${CFG.business}: stay safe out there! With the \${ev} for our area, if your pool cage or lanai takes damage (blown panels, bent doors, debris), reply DAMAGE + a photo and we'll put you on the storm list first. Please stay out from under any bent or leaning cage.\`,
  },
  marine: {
    job: "boat", jobPlural: "boats",
    textBack: (n) => \`Hey \${n}, Sarah with \${CFG.business}. Sorry we missed you, we're probably on someone's boat! Is this urgent (won't start / taking on water / bilge running) or routine service? Reply URGENT or ROUTINE.\`,
    formBack: (n) => \`Hey \${n}, Sarah with \${CFG.business}. Got your service request! Is it urgent (won't start / bilge / taking on water) or routine? Reply URGENT or ROUTINE.\`,
    qualified: (n) => \`Got it \${n}. Pick a time for us to come to your slip here: \${CFG.bookingLink}\\nA quick pic of the engine + any warning lights helps us bring the right parts: \${CFG.photoLink}\`,
    react: () => \`Spring's here on the river 🚤 Has your outboard had its 100-hour service? Impellers, lower unit fluid, plugs, all done at your slip, no trailering. Reply YES and we'll text you open dates before the spring rush.\`,
    storm: (ev) => \`\${CFG.business}: with the \${ev} in effect, we're taking storm-prep and post-storm dockside calls now (bilge checks, won't-start, haul-out prep). Reply STORM with your marina + slip and we'll put you on the priority list.\`,
  },
  septic: {
    job: "system", jobPlural: "systems",
    textBack: (n) => \`Hi \${n}, it's Sarah with \${CFG.business}. Sorry we missed your call! Is this an EMERGENCY (backup, alarm, no water) or routine service like a pump-out? Reply EMERGENCY or ROUTINE.\`,
    formBack: (n) => \`Hi \${n}, Sarah with \${CFG.business}. Got your request! Is this an EMERGENCY (backup, alarm, no water) or routine service like a pump-out? Reply EMERGENCY or ROUTINE.\`,
    qualified: (n) => \`Thanks \${n}! Grab a service window here: \${CFG.bookingLink}\\nIf it's easy, a photo of the alarm box or tank lid helps the tech: \${CFG.photoLink}\`,
    react: () => \`It's been about 3 years since your last septic pump-out with us 🚛 Most Florida families need one every 3–5 years, and it's what saves you from a \$10k+ drain field. Want us to get you on the schedule? Reply YES.\`,
    storm: (ev) => \`\${CFG.business}: heavy rain from the \${ev} can flood drain fields and trip pump alarms. If your toilets are slow, your septic alarm is on, or your well has no water, reply HELP and we'll prioritize you. Hold off on laundry until the ground drains.\`,
  },
}[CFG.niche] || null;
`;

// ======================================================================
// LANE 1: Speed-to-Lead & Missed-Call Text-Back
// ======================================================================
const Y1 = 0;
sticky('📌 Lane 1', '## 1 · Speed-to-Lead & Missed-Call Text-Back\nFires in ~2–5 sec on: Twilio missed call (Dial action URL), Vapi/Retell end-of-call webhook, or any web form POST.\nTexts the lead, logs to **Leads** tab, alerts the owner.', [-460, Y1 - 120], 380, 260, 4);
webhook('Missed Call (Twilio Dial Action)', [-60, Y1 - 80], 'soa-missed-call', 'POST', 'responseNode');
add('Reply TwiML', 'n8n-nodes-base.respondToWebhook', 1.1, [180, Y1 - 200], {
  respondWith: 'text',
  responseBody: `={{ ['completed','answered'].includes(($json.body.DialCallStatus || '').toLowerCase()) ? '<?xml version="1.0" encoding="UTF-8"?><Response><Hangup/></Response>' : ('__VAPI_FORWARD_NUMBER__'.startsWith('+') ? '<?xml version="1.0" encoding="UTF-8"?><Response><Dial>__VAPI_FORWARD_NUMBER__</Dial></Response>' : '<?xml version="1.0" encoding="UTF-8"?><Response><Say voice="Polly.Joanna">Sorry we missed you! We just sent you a text and will call you right back.</Say><Hangup/></Response>') }}`,
  options: { responseHeaders: { entries: [{ name: 'Content-Type', value: 'text/xml' }] } },
});
webhook('Web Form / Voice AI Webhook', [-60, Y1 + 120], 'soa-lead');
add('Normalize Lead', 'n8n-nodes-base.code', 2, [220, Y1], code(`
${CFG}
${COPY}
const out = [];
for (const item of $input.all()) {
  const b = item.json.body || item.json;
  let phone = "", name = "", source = "", notes = "", urgency = "", fields = {};

  if (b.CallSid && (b.DialCallStatus !== undefined || b.CallStatus)) {
    // Twilio Dial action: only text back if the owner did NOT answer
    const st = String(b.DialCallStatus || b.CallStatus).toLowerCase();
    if (["completed", "answered"].includes(st)) continue;
    if (CFG.vapiForward) continue; // call rolls to Sarah; her end-of-call webhook texts them instead
    phone = b.From; name = b.CallerName || ""; source = "missed_call"; notes = "Missed call (" + st + ")";
  } else if (b.message && b.message.type === "end-of-call-report") {
    // Vapi end-of-call report
    const m = b.message; fields = (m.analysis && m.analysis.structuredData) || {};
    phone = fields.phone || (m.call && m.call.customer && m.call.customer.number) || (m.customer && m.customer.number);
    name = fields.name || ""; source = "voice_ai"; notes = (m.analysis && m.analysis.summary) || "";
    urgency = fields.urgency || fields.emergency_status || "";
  } else if (b.event === "call_analyzed" && b.call) {
    // Retell call_analyzed
    const c = b.call; fields = (c.call_analysis && c.call_analysis.custom_analysis_data) || {};
    phone = fields.phone || c.from_number; name = fields.name || ""; source = "voice_ai";
    notes = (c.call_analysis && c.call_analysis.call_summary) || ""; urgency = fields.urgency || fields.emergency_status || "";
  } else {
    // Generic web form (Webflow, WordPress/Gravity Forms, Facebook Lead Ads via Zap, etc.)
    phone = b.phone || b.Phone || b.phone_number; name = b.name || b.full_name || [b.first_name, b.last_name].filter(Boolean).join(" ");
    source = b.source || "web_form"; notes = b.message || b.notes || "";
  }
  phone = e164(phone);
  if (!phone || phone === CFG.ownerCell) continue;

  const fromVoice = source === "voice_ai";
  const booked = fields.booked === true;
  const smsBody = fromVoice
    ? (booked
        ? \`Hey \${first(name)}, it's Sarah with \${CFG.business}. You're all set for \${fields.estimate_window || fields.service_window || "your appointment"} ✅ If you can, send a couple of photos here so we show up ready: \${CFG.photoLink}\`
        : (name ? COPY.qualified(first(name)) : COPY.textBack(first(name))))
    : (source === "missed_call" ? COPY.textBack(first(name)) : COPY.formBack(first(name)));

  const urgentFlag = /emergency|urgent|structural/i.test(urgency) ? "🚨 URGENT " : "";
  out.push({ json: {
    phone, name, source, notes, urgency,
    stage: fromVoice ? (booked ? "booked" : (name ? "booking_sent" : "qualifying")) : "qualifying",
    smsBody,
    ownerAlert: \`\${urgentFlag}New \${source.replace("_", " ")} lead: \${name || "Unknown"} \${phone}\${fields.neighborhood ? " · " + fields.neighborhood : ""}\${fields.address ? " · " + fields.address : ""}\${fields.location ? " · " + fields.location : ""}\\n\${String(notes).slice(0, 300)}\`,
    created_at: now(),
    details: JSON.stringify(fields),
  }});
}
return out;
`));
sms('Text-Back Lead', [520, Y1 - 120], '={{ $json.phone }}', '={{ $json.smsBody }}');
sms('Alert Owner (New Lead)', [520, Y1 + 40], '__OWNER_CELL__', '={{ $json.ownerAlert }}');
upsert('Log Lead', [520, Y1 + 200], 'Leads', 'phone', {
  phone: '={{ $json.phone }}', name: '={{ $json.name }}', source: '={{ $json.source }}', stage: '={{ $json.stage }}',
  urgency: '={{ $json.urgency }}', notes: '={{ $json.notes }}', details: '={{ $json.details }}',
  created_at: '={{ $json.created_at }}', updated_at: '={{ $json.created_at }}',
});
link('Missed Call (Twilio Dial Action)', 'Reply TwiML');
link('Missed Call (Twilio Dial Action)', 'Normalize Lead');
link('Web Form / Voice AI Webhook', 'Normalize Lead');
link('Normalize Lead', 'Text-Back Lead');
link('Normalize Lead', 'Alert Owner (New Lead)');
link('Normalize Lead', 'Log Lead');

// ======================================================================
// LANE 2: Inbound SMS Router (qualify replies, ghost-quote yes/no, review ratings, reactivation)
// ======================================================================
const Y2 = 560;
sticky('📌 Lane 2', '## 2 · Inbound SMS Brain\nTwilio number → Messaging webhook → here.\nState machine on the lead\'s `stage`:\n- qualifying → send booking + photo link\n- quote_sent → YES/NO closes the ghost chase\n- review_pending → 4–5★ review link / 1–3★ private owner alert\n- reactivation_sent / storm → booking link\nAnything else → forwarded to the owner.', [-460, Y2 - 120], 380, 320, 4);
webhook('Inbound SMS (Twilio)', [-60, Y2], 'soa-sms-inbound', 'POST', 'responseNode');
add('Empty TwiML', 'n8n-nodes-base.respondToWebhook', 1.1, [180, Y2 - 160], {
  respondWith: 'text', responseBody: '<?xml version="1.0" encoding="UTF-8"?><Response></Response>',
  options: { responseHeaders: { entries: [{ name: 'Content-Type', value: 'text/xml' }] } },
});
readRows('Find Lead By Phone', [180, Y2], 'Leads', { lookupColumn: 'phone', lookupValue: '={{ $json.body.From }}' });
add('Decide Reply', 'n8n-nodes-base.code', 2, [420, Y2], code(`
${CFG}
${COPY}
const inbound = $('Inbound SMS (Twilio)').first().json.body;
const from = e164(inbound.From);
const text = String(inbound.Body || "").trim();
const t = text.toLowerCase();
const rows = $input.all().map(i => i.json).filter(r => r && r.phone);
const lead = rows[rows.length - 1] || { phone: from, name: "", stage: "unknown" };
const n = first(lead.name);
let reply = "", ownerAlert = "", stage = lead.stage, status = lead.status || "";

// Carrier-level STOP is handled by Twilio Advanced Opt-Out automatically. We just record it.
if (/^(stop|stopall|unsubscribe|cancel|end|quit)$/i.test(text)) {
  stage = "dnc"; status = "opted_out";
} else if (from === CFG.ownerCell) {
  // ignore owner texting the business line
} else if (lead.stage === "qualifying") {
  reply = COPY.qualified(n); stage = "booking_sent";
  const hot = /^(3|urgent|emergency)\\b/i.test(t) || /storm|water|sink|backup|alarm|no water/i.test(t);
  ownerAlert = \`\${hot ? "🚨 HOT " : ""}\${lead.name || from} replied: "\${text}". Booking link sent.\`;
} else if (lead.stage === "quote_sent" || lead.stage === "ghost_closed") {
  if (/^(y|yes|yeah|yep|sure|ok|okay|let'?s do it|go ahead|book)/i.test(t)) {
    reply = \`Awesome, \${n}! 🙌 \${CFG.owner} will call you today to lock in the date.\`;
    stage = "won_pending"; status = "recovered";
    ownerAlert = \`💰 GHOST QUOTE RECOVERED: \${lead.name || from} said YES to quote \${lead.quote_amount ? "$" + lead.quote_amount : ""}. Call them now: \${from}\`;
  } else if (/^(n|no|nope|not now|pass|went with|chose)/i.test(t)) {
    reply = \`No worries at all, \${n}. Thanks for letting us know! If anything changes, just text this number.\`;
    stage = "lost"; status = "closed_lost";
    ownerAlert = \`Quote closed-lost: \${lead.name || from}. Reason: "\${text}"\`;
  } else {
    ownerAlert = \`💬 Quote reply from \${lead.name || from}: "\${text}". Needs a human.\`;
  }
} else if (lead.stage === "review_pending") {
  const m = t.match(/[1-5]/); const stars = m ? Number(m[0]) : null;
  if (stars >= 4) {
    reply = \`That made our day, \${n}! 🙏 Would you mind sharing that on Google? It takes 30 seconds and helps a local business a ton: \${CFG.reviewLink}\`;
    stage = "review_link_sent"; status = stars + "_star";
  } else if (stars) {
    reply = \`I'm really sorry it wasn't a 5-star experience, \${n}. \${CFG.owner} is going to call you personally today to make it right. What could we have done better?\`
      + (CFG.reviewLinkToAll ? \`\\n(You're always welcome to leave a public review too: \${CFG.reviewLink})\` : "");
    stage = "feedback_pending"; status = stars + "_star";
    ownerAlert = \`⚠️ UNHAPPY CUSTOMER (\${stars}★): \${lead.name || from} \${from}. Call them TODAY before they post anywhere.\`;
  } else {
    ownerAlert = \`💬 Review-request reply from \${lead.name || from}: "\${text}"\`;
  }
} else if (lead.stage === "feedback_pending") {
  reply = \`Thank you for telling us, \${n}. \${CFG.owner} has your note and will reach out today.\`;
  stage = "feedback_received";
  ownerAlert = \`📝 Private feedback from \${lead.name || from}: "\${text}"\`;
} else if (lead.stage === "reactivation_sent" || lead.stage === "storm_sent") {
  if (/^(y|yes|yeah|sure|ok|damage|storm|help|emergency)/i.test(t)) {
    reply = COPY.qualified(n); stage = "booking_sent";
    ownerAlert = \`🔁 \${lead.stage === "storm_sent" ? "STORM" : "REACTIVATION"} reply from \${lead.name || from}: "\${text}". Booking link sent.\`;
  } else {
    ownerAlert = \`💬 Reply from \${lead.name || from}: "\${text}"\`;
  }
} else {
  ownerAlert = \`💬 Text to business line from \${lead.name || from}: "\${text}"\`;
  if (lead.stage === "unknown") { stage = "qualifying"; reply = COPY.formBack("there"); }
}
return [{ json: { phone: from, name: lead.name || "", reply, ownerAlert, stage, status, last_reply: text, updated_at: now() } }];
`));
ifNotEmpty('Has Reply?', [660, Y2 - 140], '={{ $json.reply }}');
sms('Send Reply', [900, Y2 - 140], '={{ $json.phone }}', '={{ $json.reply }}');
ifNotEmpty('Has Owner Alert?', [660, Y2 + 20], '={{ $json.ownerAlert }}');
sms('Alert Owner (Reply)', [900, Y2 + 20], '__OWNER_CELL__', '={{ $json.ownerAlert }}');
upsert('Update Lead Stage', [660, Y2 + 180], 'Leads', 'phone', {
  phone: '={{ $json.phone }}', stage: '={{ $json.stage }}', status: '={{ $json.status }}',
  last_reply: '={{ $json.last_reply }}', updated_at: '={{ $json.updated_at }}',
});
link('Inbound SMS (Twilio)', 'Empty TwiML');
link('Inbound SMS (Twilio)', 'Find Lead By Phone');
link('Find Lead By Phone', 'Decide Reply');
link('Decide Reply', 'Has Reply?');
link('Decide Reply', 'Has Owner Alert?');
link('Decide Reply', 'Update Lead Stage');
link('Has Reply?', 'Send Reply', 0);
link('Has Owner Alert?', 'Alert Owner (Reply)', 0);

// ======================================================================
// LANE 3: Job Status Webhook (quote sent / won / complete) → Review Sniper
// ======================================================================
const Y3 = 1120;
sticky('📌 Lane 3', '## 3 · Job Status → 5-Star Review Sniper\nPOST from Jobber / Housecall Pro / ServiceTitan (via Zapier/Make) or a Google Sheets button:\n`{ phone, name, email, status: "quote_sent" | "won" | "lost" | "complete", quote_amount }`\n**complete** → texts "rate us 1–5". The reply is handled by Lane 2.', [-460, Y3 - 120], 380, 280, 4);
webhook('Job Status Webhook', [-60, Y3], 'soa-job-status');
add('Route Job Event', 'n8n-nodes-base.code', 2, [180, Y3], code(`
${CFG}
${COPY}
const b = $input.first().json.body || $input.first().json;
const phone = e164(b.phone || b.customer_phone);
const status = String(b.status || "").toLowerCase();
if (!phone || !status) return [];
const n = first(b.name || b.customer_name);
let stage = status, sms = "";
if (status === "complete" || status === "completed" || status === "job_complete") {
  stage = "review_pending";
  sms = \`Hi \${n}, it's Sarah with \${CFG.business}. Thanks for trusting us with your \${COPY.job}! Quick favor: on a scale of 1–5, how did \${CFG.owner} and the crew do? Just reply with a number.\`;
} else if (status === "quote_sent") {
  stage = "quote_sent";
}
return [{ json: {
  phone, name: b.name || b.customer_name || "", email: b.email || "", stage,
  quote_amount: b.quote_amount || b.amount || "", quote_sent_at: status === "quote_sent" ? now() : "",
  chase_step: status === "quote_sent" ? "0" : "", sms, updated_at: now(),
}}];
`));
ifNotEmpty('Review Request?', [420, Y3 - 80], '={{ $json.sms }}');
sms('Send Rating Request', [660, Y3 - 80], '={{ $json.phone }}', '={{ $json.sms }}');
add('Upsert Job', 'n8n-nodes-base.code', 2, [420, Y3 + 100], code(`
// Drop blank fields so we never overwrite good data with ""
return $input.all().map(i => ({ json: Object.fromEntries(Object.entries(i.json).filter(([k, v]) => v !== "" && k !== "sms")) }));
`));
upsert('Write Job To Leads', [660, Y3 + 100], 'Leads', 'phone', 'auto'); // auto-map: only non-blank fields are written
link('Job Status Webhook', 'Route Job Event');
link('Route Job Event', 'Review Request?');
link('Route Job Event', 'Upsert Job');
link('Review Request?', 'Send Rating Request', 0);
link('Upsert Job', 'Write Job To Leads');

// ======================================================================
// LANE 4: 21-Day Ghost Quote Chaser (daily sweep, Days 2/5/10/21)
// ======================================================================
const Y4 = 1600;
sticky('📌 Lane 4', '## 4 · 21-Day Ghost Quote Chaser\nRuns daily 10:15am ET. For every lead with `stage = quote_sent`, sends the next touch on Day 2, 5, 10, 21 (SMS + email when we have one).\nStops the moment they reply (Lane 2 flips the stage). After Day 21 → `ghost_closed`.', [-460, Y4 - 120], 380, 260, 4);
add('Daily 10:15am', 'n8n-nodes-base.scheduleTrigger', 1.2, [-60, Y4], {
  rule: { interval: [{ field: 'cronExpression', expression: '15 10 * * *' }] },
});
readRows('Read Open Quotes', [180, Y4], 'Leads', { lookupColumn: 'stage', lookupValue: 'quote_sent' });
add('Pick Due Follow-Ups', 'n8n-nodes-base.code', 2, [420, Y4], code(`
${CFG}
${COPY}
const SCHEDULE = [2, 5, 10, 21];
const amt = (r) => r.quote_amount ? " for $" + Number(String(r.quote_amount).replace(/[^0-9.]/g, "")).toLocaleString() : "";
const TOUCH = {
  2:  (r) => ({ sms: \`Hey \${first(r.name)}, it's Sarah with \${CFG.business}. Just making sure your estimate\${amt(r)} came through okay. Any questions I can answer?\`,
               subject: \`Your \${CFG.business} estimate\`,
               email: \`Hi \${first(r.name)},\\n\\nJust checking that your estimate\${amt(r)} came through okay. If you have any questions about materials, timing, or anything else, just reply to this email or text us.\\n\\nThanks,\\nSarah\\n\${CFG.business}\` }),
  5:  (r) => ({ sms: \`Hi \${first(r.name)}! Our schedule's filling up for the next couple weeks. Want me to hold a spot for your \${COPY.job} job? Just reply YES and \${CFG.owner} will lock it in.\`,
               subject: \`Holding a spot for you?\`,
               email: \`Hi \${first(r.name)},\\n\\nOur schedule is filling up for the next couple of weeks. If you'd like us to hold a spot for your project, just reply YES (here or by text) and \${CFG.owner} will lock in a date.\\n\\nSarah\\n\${CFG.business}\` }),
  10: (r) => ({ sms: \`Hey \${first(r.name)}, \${CFG.owner} asked me to check in. If price is the hang-up, he's happy to walk through options (phasing the work, different materials). Want a quick call? Reply YES or NO.\`,
               subject: \`A few options on your estimate\`,
               email: \`Hi \${first(r.name)},\\n\\n\${CFG.owner} asked me to reach out. If the number on your estimate is the hang-up, there are usually options: phasing the work, different materials, or tackling the most urgent part first. Happy to walk through it on a quick call.\\n\\nJust reply YES or NO so we know where you stand.\\n\\nSarah\\n\${CFG.business}\` }),
  21: (r) => ({ sms: \`Hi \${first(r.name)}, I don't want to keep bugging you, so this'll be my last text about your estimate. Should I close it out, or are you still thinking it over? A quick YES or NO either way is totally fine 🙂\`,
               subject: \`Should I close out your estimate?\`,
               email: \`Hi \${first(r.name)},\\n\\nI don't want to keep filling your inbox, so this is my last note about your estimate\${amt(r)}. Should I close it out, or are you still deciding? A quick YES or NO is totally fine.\\n\\nThanks either way,\\nSarah\\n\${CFG.business}\` }),
};
const out = [];
for (const r of $input.all().map(i => i.json)) {
  if (!r.phone || r.stage !== "quote_sent" || !r.quote_sent_at) continue;
  const days = Math.floor((Date.now() - new Date(r.quote_sent_at).getTime()) / 86400000);
  const step = Number(r.chase_step || 0);
  if (step >= 21) {
    if (days >= 24) out.push({ json: { phone: r.phone, stage: "ghost_closed", chase_step: "21", sms: "", email: "", subject: "", to_email: "" } });
    continue;
  }
  const next = SCHEDULE.find(d => d > step);
  if (!next || days < next) continue;
  const c = TOUCH[next](r);
  out.push({ json: { phone: r.phone, stage: "quote_sent", chase_step: String(next), sms: c.sms, subject: c.subject, email: c.email, to_email: r.email || "", updated_at: now() } });
}
return out;
`));
ifNotEmpty('Has SMS Touch?', [660, Y4 - 160], '={{ $json.sms }}');
sms('Send Chase SMS', [900, Y4 - 160], '={{ $json.phone }}', '={{ $json.sms }}');
ifNotEmpty('Has Email?', [660, Y4], '={{ $json.to_email }}');
add('Send Chase Email', 'n8n-nodes-base.emailSend', 2.1, [900, Y4], {
  fromEmail: '__REPLY_EMAIL__', toEmail: '={{ $json.to_email }}', subject: '={{ $json.subject }}',
  emailFormat: 'text', text: '={{ $json.email }}', options: { appendAttribution: false, replyTo: '__REPLY_EMAIL__' },
}, { credentials: SMTP_CRED, onError: 'continueRegularOutput' });
upsert('Save Chase Step', [660, Y4 + 160], 'Leads', 'phone', {
  phone: '={{ $json.phone }}', stage: '={{ $json.stage }}', chase_step: '={{ $json.chase_step }}', updated_at: '={{ $now.toISO() }}',
});
link('Daily 10:15am', 'Read Open Quotes');
link('Read Open Quotes', 'Pick Due Follow-Ups');
link('Pick Due Follow-Ups', 'Has SMS Touch?');
link('Pick Due Follow-Ups', 'Has Email?');
link('Pick Due Follow-Ups', 'Save Chase Step');
link('Has SMS Touch?', 'Send Chase SMS', 0);
link('Has Email?', 'Send Chase Email', 0);

// ======================================================================
// LANE 5: Past-Customer Reactivation
// ======================================================================
const Y5 = 2100;
sticky('📌 Lane 5', '## 5 · Past-Customer Reactivation\nWeekly Tue 11:20am ET (or click ▶ on the manual trigger).\n- **pool**: Apr 15–Jun 15 pre-hurricane lanai check\n- **marine**: Feb–Apr spring prep\n- **septic**: rolling, 33+ months since last pump-out\nOnly texts `sms_opt_in = yes`, never DNC, max once / 300 days.', [-460, Y5 - 120], 380, 280, 4);
add('Weekly Tue 11:20am', 'n8n-nodes-base.scheduleTrigger', 1.2, [-60, Y5 - 80], {
  rule: { interval: [{ field: 'cronExpression', expression: '20 11 * * 2' }] },
});
add('Run Blast Now (Manual)', 'n8n-nodes-base.manualTrigger', 1, [-60, Y5 + 80], {});
readRows('Read Past Customers', [180, Y5], 'Customers');
add('Pick Dormant Customers', 'n8n-nodes-base.code', 2, [420, Y5], code(`
${CFG}
${COPY}
const today = new Date(); const m = today.getMonth() + 1; const d = today.getDate();
const inWindow = {
  pool: (m === 4 && d >= 15) || m === 5 || (m === 6 && d <= 15),
  marine: m >= 2 && m <= 4,
  septic: true,
}[CFG.niche];
if (!inWindow) return [];
const MAX_PER_RUN = 150; // stays well under 10DLC daily caps; rest go next week
const monthsSince = (s) => s ? (today - new Date(s)) / (86400000 * 30.4) : 999;
const out = [];
for (const c of $input.all().map(i => i.json)) {
  if (!c.phone || String(c.sms_opt_in).toLowerCase() !== "yes" || String(c.status).toLowerCase() === "dnc") continue;
  if (monthsSince(c.last_reactivation_at) < 10) continue;
  if (CFG.niche === "septic" && monthsSince(c.last_service_date) < 33) continue;
  if (CFG.niche !== "septic" && monthsSince(c.last_service_date) < 6) continue;
  const body = \`Hi \${first(c.name)}, it's Sarah with \${CFG.business}! \` + COPY.react() + " Reply STOP to opt out.";
  out.push({ json: { phone: e164(c.phone), name: c.name || "", sms: body, stage: "reactivation_sent", last_reactivation_at: now() } });
  if (out.length >= MAX_PER_RUN) break;
}
return out;
`));
sms('Send Reactivation SMS', [660, Y5 - 120], '={{ $json.phone }}', '={{ $json.sms }}');
upsert('Mark Customer Contacted', [660, Y5 + 40], 'Customers', 'phone', {
  phone: '={{ $json.phone }}', last_reactivation_at: '={{ $json.last_reactivation_at }}',
});
upsert('Add To Leads (for replies)', [660, Y5 + 200], 'Leads', 'phone', {
  phone: '={{ $json.phone }}', name: '={{ $json.name }}', stage: '={{ $json.stage }}', source: 'reactivation', updated_at: '={{ $json.last_reactivation_at }}',
});
link('Weekly Tue 11:20am', 'Read Past Customers');
link('Run Blast Now (Manual)', 'Read Past Customers');
link('Read Past Customers', 'Pick Dormant Customers');
link('Pick Dormant Customers', 'Send Reactivation SMS');
link('Pick Dormant Customers', 'Mark Customer Contacted');
link('Pick Dormant Customers', 'Add To Leads (for replies)');

// ======================================================================
// LANE 6: Storm / Weather Surge (NWS alerts → draft → owner 1-tap approve)
// ======================================================================
const Y6 = 2640;
sticky('📌 Lane 6', '## 6 · Storm / Weather Surge Trigger\nEvery 15 min: polls the free National Weather Service API for active alerts in Duval, St. Johns, Clay, Nassau, Baker.\nNew severe alert → drafts the niche-specific blast → texts the owner a **1-tap approve link**. Nothing goes to customers until the owner taps it.\n⚠️ Activate the workflow (production) so de-dupe memory persists.', [-460, Y6 - 120], 380, 300, 3);
add('Every 15 Min', 'n8n-nodes-base.scheduleTrigger', 1.2, [-60, Y6], {
  rule: { interval: [{ field: 'minutes', minutesInterval: 15 }] },
});
add('NWS Active Alerts (FL)', 'n8n-nodes-base.httpRequest', 4.2, [180, Y6], {
  url: 'https://api.weather.gov/alerts/active?area=FL',
  sendHeaders: true,
  headerParameters: { parameters: [
    { name: 'User-Agent', value: '(SOA Revenue Engine, __REPLY_EMAIL__)' },
    { name: 'Accept', value: 'application/geo+json' },
  ] },
  options: { timeout: 20000 },
}, { onError: 'continueRegularOutput' });
add('Filter NE Florida Severe', 'n8n-nodes-base.code', 2, [420, Y6], code(`
${CFG}
${COPY}
const EVENTS = ["Hurricane Warning","Hurricane Watch","Tropical Storm Warning","Tropical Storm Watch","Storm Surge Warning",
  "Tornado Warning","Severe Thunderstorm Warning","Flash Flood Warning","Flood Warning","High Wind Warning","Coastal Flood Warning","Extreme Wind Warning"];
const feats = ($input.first().json.features) || [];
const mem = $getWorkflowStaticData("global");
mem.seenAlerts = mem.seenAlerts || {}; mem.stormDrafts = mem.stormDrafts || {};
// forget alerts older than 7 days
for (const [k, v] of Object.entries(mem.seenAlerts)) if (Date.now() - v > 7 * 86400000) delete mem.seenAlerts[k];
const hits = feats.filter(f => {
  const p = f.properties || {};
  return EVENTS.includes(p.event) && CFG.stormCounties.some(c => (p.areaDesc || "").includes(c)) && !mem.seenAlerts[p.id];
});
if (!hits.length) return [];
// one draft per run, for the most severe new alert
const rank = (e) => EVENTS.indexOf(e);
hits.sort((a, b) => rank(a.properties.event) - rank(b.properties.event));
hits.forEach(h => mem.seenAlerts[h.properties.id] = Date.now());
const p = hits[0].properties;
const id = Date.now().toString(36);
const draft = COPY.storm(p.event) + " Reply STOP to opt out.";
mem.stormDrafts[id] = { draft, event: p.event, createdAt: Date.now() };
const approveUrl = \`\${CFG.n8nBase}/webhook/soa-storm-approve?id=\${id}&t=\${CFG.approveToken}\`;
return [{ json: {
  ownerSms: \`🌀 \${p.event} for \${(p.areaDesc || "").slice(0, 80)}.\\n\\nDRAFT BLAST to opted-in customers:\\n"\${draft}"\\n\\nTap to SEND: \${approveUrl}\\n(Ignore to skip.)\`,
}}];
`));
sms('Text Owner Storm Draft', [660, Y6], '__OWNER_CELL__', '={{ $json.ownerSms }}');
link('Every 15 Min', 'NWS Active Alerts (FL)');
link('NWS Active Alerts (FL)', 'Filter NE Florida Severe');
link('Filter NE Florida Severe', 'Text Owner Storm Draft');

// Approve path
webhook('Storm Blast Approve Link', [-60, Y6 + 240], 'soa-storm-approve', 'GET', 'lastNode');
readRows('Read Customers For Blast', [180, Y6 + 240], 'Customers');
add('Build Storm Blast', 'n8n-nodes-base.code', 2, [420, Y6 + 240], code(`
${CFG}
const q = $('Storm Blast Approve Link').first().json.query || {};
const mem = $getWorkflowStaticData("global");
const d = (mem.stormDrafts || {})[q.id];
if (q.t !== CFG.approveToken || !d) return [{ json: { result: "Link expired or invalid. Nothing was sent." } }];
if (d.sent) return [{ json: { result: "Already sent. Nothing re-sent." } }];
d.sent = Date.now();
const seen = new Set(); const out = [];
for (const c of $input.all().map(i => i.json)) {
  const ph = e164(c.phone);
  if (!ph || seen.has(ph) || String(c.sms_opt_in).toLowerCase() !== "yes" || String(c.status).toLowerCase() === "dnc") continue;
  seen.add(ph);
  out.push({ json: { phone: ph, name: c.name || "", sms: d.draft, stage: "storm_sent", updated_at: now() } });
}
return out.length ? out : [{ json: { result: "No opted-in customers found." } }];
`));
ifNotEmpty('Has Recipient?', [660, Y6 + 240], '={{ $json.phone }}');
sms('Send Storm Blast', [900, Y6 + 180], '={{ $json.phone }}', '={{ $json.sms }}');
upsert('Mark Storm Recipients', [900, Y6 + 340], 'Leads', 'phone', {
  phone: '={{ $json.phone }}', name: '={{ $json.name }}', stage: '={{ $json.stage }}', updated_at: '={{ $json.updated_at }}',
});
add('Confirm To Owner', 'n8n-nodes-base.code', 2, [1140, Y6 + 240], code(`
const n = $input.all().length;
return [{ json: { result: "✅ Storm blast queued to " + n + " customers. Replies will hit your phone." } }];
`));
link('Storm Blast Approve Link', 'Read Customers For Blast');
link('Read Customers For Blast', 'Build Storm Blast');
link('Build Storm Blast', 'Has Recipient?');
link('Has Recipient?', 'Send Storm Blast', 0);
link('Has Recipient?', 'Mark Storm Recipients', 0);
link('Send Storm Blast', 'Confirm To Owner');

const workflow = {
  name: 'SOA Revenue Engine · __BUSINESS_NAME__',
  nodes,
  connections,
  active: false,
  settings: { executionOrder: 'v1', timezone: 'America/New_York', saveManualExecutions: true },
  pinData: {},
  meta: { templateCredsSetupCompleted: false },
  tags: [],
};

// sanity check: every connection target exists
const names = new Set(nodes.map((n) => n.name));
for (const [from, c] of Object.entries(connections)) {
  if (!names.has(from)) throw new Error('missing source ' + from);
  c.main.flat().forEach((t) => { if (!names.has(t.node)) throw new Error('missing target ' + t.node); });
}
const outFile = path.join(__dirname, '..', 'soa-lead-engine.template.json');
fs.writeFileSync(outFile, JSON.stringify(workflow, null, 2));
console.log('Wrote', outFile, '-', nodes.length, 'nodes');
