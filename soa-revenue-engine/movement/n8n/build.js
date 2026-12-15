#!/usr/bin/env node
// Builds movement-frontdesk.template.json from src/*.js. Usage: node build.js
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const src = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const SHARED = src('shared.js');
const nodes = [], connections = {};
const uid = () => crypto.randomUUID();
const TWILIO = { twilioApi: { id: '__TWILIO_CRED_ID__', name: 'Twilio (studio subaccount)' } };
const SHEETS = { googleSheetsOAuth2Api: { id: '__SHEETS_CRED_ID__', name: 'Google Sheets (agency)' } };
const add = (name, type, typeVersion, position, parameters, extra = {}) => { nodes.push({ id: uid(), name, type, typeVersion, position, parameters, ...extra }); return name; };
const link = (from, to, out = 0) => { connections[from] = connections[from] || { main: [] }; while (connections[from].main.length <= out) connections[from].main.push([]); connections[from].main[out].push({ node: to, type: 'main', index: 0 }); };
const codeNode = (name, pos, files) => add(name, 'n8n-nodes-base.code', 2, pos, { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: [SHARED, ...[].concat(files).map(src)].join('\n') });
const sticky = (name, content, pos, w, h) => add(name, 'n8n-nodes-base.stickyNote', 1, pos, { content, width: w, height: h, color: 4 });
const sheet = (tab) => ({ documentId: { __rl: true, value: '__GOOGLE_SHEET_ID__', mode: 'id' }, sheetName: { __rl: true, value: tab, mode: 'name' } });
const upsert = (name, pos, tab, key, map) => add(name, 'n8n-nodes-base.googleSheets', 4.5, pos, {
  operation: 'appendOrUpdate', ...sheet(tab),
  columns: { mappingMode: 'defineBelow', value: map, matchingColumns: [key], schema: Object.keys(map).map((c) => ({ id: c, displayName: c, required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true })) },
  options: { cellFormat: 'RAW' } }, { credentials: SHEETS });
const read = (name, pos, tab, filter) => add(name, 'n8n-nodes-base.googleSheets', 4.5, pos, { operation: 'read', ...sheet(tab), ...(filter ? { filtersUI: { values: [filter] } } : {}), options: {} }, { credentials: SHEETS, alwaysOutputData: true });
const sms = (name, pos, to, body) => add(name, 'n8n-nodes-base.twilio', 1, pos, { from: '__TWILIO_NUMBER__', to, message: body, options: {} }, { credentials: TWILIO, onError: 'continueRegularOutput' });
const ifSet = (name, pos, expr) => add(name, 'n8n-nodes-base.if', 2, pos, { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose' }, conditions: [{ id: uid(), leftValue: expr, rightValue: '', operator: { type: 'string', operation: 'notEmpty', singleValue: true } }], combinator: 'and' }, options: {} });
const hook = (name, pos, p, mode = 'onReceived') => add(name, 'n8n-nodes-base.webhook', 2, pos, { httpMethod: 'POST', path: p, responseMode: mode, options: {} }, { webhookId: uid() });
const respond = (name, pos, withWhat, body, ctype) => add(name, 'n8n-nodes-base.respondToWebhook', 1.1, pos, { respondWith: withWhat, responseBody: body, options: ctype ? { responseHeaders: { entries: [{ name: 'Content-Type', value: ctype }] } } : {} });
const XML = '<?xml version="1.0" encoding="UTF-8"?>';
const LEAD_MAP = { lead_key: '={{ $json.lead_key }}', phone: '={{ $json.phone }}', stage: '={{ $json.stage }}', updated_at: '={{ $now.toISO() }}' };

// LANE 1 · Missed call / voice AI / web form → text-back
sticky('Lane 1', '## 1 · Missed-Call Text-Back\nTwilio Dial action → /mv-missed-call (returns TwiML).\nVapi/Retell end-of-call or any web form → /mv-lead.\nTexts the lead a 1/2/3 goal question, alerts the coach, logs to **Leads**.', [-480, -140], 400, 240);
hook('Missed Call (Twilio Dial Action)', [-40, -80], 'mv-missed-call', 'responseNode');
respond('Reply TwiML', [200, -220], 'text', `={{ ['completed','answered'].includes(($json.body.DialCallStatus || '').toLowerCase()) ? '${XML}<Response><Hangup/></Response>' : ('__VAPI_FORWARD_NUMBER__'.startsWith('+') ? '${XML}<Response><Dial>__VAPI_FORWARD_NUMBER__</Dial></Response>' : '${XML}<Response><Say voice="Polly.Joanna">Sorry we missed you, coach is on the floor. We just texted you.</Say><Hangup/></Response>') }}`, 'text/xml');
hook('Web Form / Voice AI', [-40, 120], 'mv-lead');
codeNode('Normalize Lead', [220, 0], 'normalize-lead.js');
ifSet('Has Text?', [460, -140], '={{ $json.smsBody }}');
sms('Text-Back Lead', [700, -140], '={{ $json.phone }}', '={{ $json.smsBody }}');
sms('Alert Coach (Lead)', [460, 20], '__OWNER_CELL__', '={{ $json.ownerAlert }}');
upsert('Log Lead', [460, 180], 'Leads', 'lead_key', { ...LEAD_MAP, name: '={{ $json.name }}', source: '={{ $json.source }}', goal: '={{ $json.goal }}', notes: '={{ $json.notes }}', created_at: '={{ $json.created_at }}' });
link('Missed Call (Twilio Dial Action)', 'Reply TwiML'); link('Missed Call (Twilio Dial Action)', 'Normalize Lead'); link('Web Form / Voice AI', 'Normalize Lead');
link('Normalize Lead', 'Has Text?'); link('Has Text?', 'Text-Back Lead'); link('Normalize Lead', 'Alert Coach (Lead)'); link('Normalize Lead', 'Log Lead');

// LANE 2 · Inbound SMS brain
const Y2 = 520;
sticky('Lane 2', '## 2 · Inbound SMS Brain\nTwilio number Messaging webhook → /mv-sms-inbound.\nGoal reply → assessment link · price/hours questions · confirm YES · post-assessment YES → 💰 alert.\nCoach texts the studio line: `NOSHOW 9045551212` or `SHOWED 9045551212`.', [-480, Y2 - 140], 400, 260);
hook('Inbound SMS (Twilio)', [-40, Y2], 'mv-sms-inbound', 'responseNode');
respond('Empty TwiML', [200, Y2 - 140], 'text', `${XML}<Response></Response>`, 'text/xml');
read('Find Lead', [200, Y2], 'Leads', { lookupColumn: 'lead_key', lookupValue: '={{ $json.body.From }}' });
codeNode('SMS Brain', [440, Y2], 'sms-brain.js');
ifSet('Has Reply?', [680, Y2 - 140], '={{ $json.reply }}');
sms('Send Reply', [920, Y2 - 140], '={{ $json.to }}', '={{ $json.reply }}');
ifSet('Alert Coach?', [680, Y2], '={{ $json.ownerAlert }}');
sms('Alert Coach (SMS)', [920, Y2], '__OWNER_CELL__', '={{ $json.ownerAlert }}');
ifSet('Has Update?', [680, Y2 + 160], '={{ $json.hasUpdate }}');
upsert('Update Lead', [920, Y2 + 160], 'Leads', 'lead_key', { ...LEAD_MAP, goal: '={{ $json.goal || "" }}', status: '={{ $json.status || "" }}' });
link('Inbound SMS (Twilio)', 'Empty TwiML'); link('Inbound SMS (Twilio)', 'Find Lead'); link('Find Lead', 'SMS Brain');
link('SMS Brain', 'Has Reply?'); link('Has Reply?', 'Send Reply'); link('SMS Brain', 'Alert Coach?'); link('Alert Coach?', 'Alert Coach (SMS)'); link('SMS Brain', 'Has Update?'); link('Has Update?', 'Update Lead');

// LANE 3 · Instagram DM setter (ManyChat External Request → Claude → reply)
const Y3 = 1060;
sticky('Lane 3', '## 3 · AI DM Setter (Instagram)\nManyChat (Instagram) Default Reply → **External Request** POST /mv-dm with body:\n`{"first_name":"{{first_name}}","ig_username":"{{ig_username}}","text":"{{last_input_text}}","subscriber_id":"{{user_id}}"}`\nMap the response as a **Dynamic Block**.\nAI_SETTER=on → Claude qualifies + books in the coach\'s voice (8s timeout). Off, timeout, refusal or bad JSON → rule-based reply. Thread memory = last 8 turns in Leads.thread.', [-480, Y3 - 160], 400, 300);
hook('Instagram DM (ManyChat)', [-40, Y3], 'mv-dm', 'responseNode');
read('Find DM Lead', [180, Y3], 'Leads', { lookupColumn: 'lead_key', lookupValue: "={{ 'ig:' + String($json.body.ig_username || '').replace('@', '') }}" });
codeNode('Setter Prep', [400, Y3], 'setter-prep.js');
ifSet('AI Setter On?', [620, Y3], '={{ $json.aiOn }}');
add('Claude Setter', 'n8n-nodes-base.httpRequest', 4.2, [840, Y3 - 100], {
  method: 'POST', url: 'https://api.anthropic.com/v1/messages',
  authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth',
  sendHeaders: true, headerParameters: { parameters: [
    { name: 'anthropic-version', value: '2026-10-21' },
    { name: 'anthropic-beta', value: 'server-side-fallback-2026-07-01' },
    { name: 'content-type', value: 'application/json' } ] },
  sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify($json.request) }}',
  options: { timeout: 8000 },
}, { credentials: { httpHeaderAuth: { id: '__ANTHROPIC_CRED_ID__', name: 'Anthropic API (x-api-key)' } }, onError: 'continueRegularOutput' });
codeNode('Setter Decide', [1060, Y3], ['dm-rules.js', 'setter-decide.js']);
respond('Reply to ManyChat', [1280, Y3 - 140], 'json', '={{ JSON.stringify($json.response) }}');
ifSet('Alert DM?', [1280, Y3], '={{ $json.ownerAlert }}');
sms('Alert Coach (DM)', [1500, Y3], '__OWNER_CELL__', '={{ $json.ownerAlert }}');
upsert('Log DM Lead', [1280, Y3 + 160], 'Leads', 'lead_key', { ...LEAD_MAP, name: '={{ $json.name }}', ig_username: '={{ $json.ig_username }}', source: 'instagram_dm', goal: '={{ $json.goal }}', notes: '={{ $json.notes }}', thread: '={{ $json.thread }}', created_at: '={{ $json.created_at }}' });
link('Instagram DM (ManyChat)', 'Find DM Lead'); link('Find DM Lead', 'Setter Prep'); link('Setter Prep', 'AI Setter On?');
link('AI Setter On?', 'Claude Setter', 0); link('AI Setter On?', 'Setter Decide', 1); link('Claude Setter', 'Setter Decide');
link('Setter Decide', 'Reply to ManyChat'); link('Setter Decide', 'Alert DM?'); link('Alert DM?', 'Alert Coach (DM)'); link('Setter Decide', 'Log DM Lead');

// LANE 4 · Booking webhook
const Y4 = 1560;
sticky('Lane 4', '## 4 · Assessment Booked\nCal.com webhook (Booking Created / Rescheduled / Cancelled) → /mv-booking.\nRequire the phone field on the Cal.com event type.\nConfirmation text + coach alert + **Bookings** row + lead stage = booked.', [-480, Y4 - 140], 400, 240);
hook('Booking (Cal.com)', [-40, Y4], 'mv-booking');
codeNode('Booking Brain', [200, Y4], 'booking.js');
ifSet('Confirm?', [440, Y4 - 140], '={{ $json.smsBody }}');
sms('Send Confirmation', [680, Y4 - 140], '={{ $json.phone }}', '={{ $json.smsBody }}');
sms('Alert Coach (Booking)', [440, Y4], '__OWNER_CELL__', '={{ $json.ownerAlert }}');
upsert('Save Booking', [440, Y4 + 160], 'Bookings', 'booking_id', { booking_id: '={{ $json.booking_id }}', phone: '={{ $json.phone }}', name: '={{ $json.name }}', start_iso: '={{ $json.start_iso }}', status: '={{ $json.status }}', r24_sent: '={{ $json.r24_sent }}', r2_sent: '={{ $json.r2_sent }}', updated_at: '={{ $json.updated_at }}' });
ifSet('Has Phone?', [440, Y4 + 320], '={{ $json.phone }}');
upsert('Mark Lead Booked', [680, Y4 + 320], 'Leads', 'lead_key', { ...LEAD_MAP, name: '={{ $json.name }}' });
link('Booking (Cal.com)', 'Booking Brain'); link('Booking Brain', 'Confirm?'); link('Confirm?', 'Send Confirmation'); link('Booking Brain', 'Alert Coach (Booking)'); link('Booking Brain', 'Save Booking'); link('Booking Brain', 'Has Phone?'); link('Has Phone?', 'Mark Lead Booked');

// LANE 5 · Reminders
const Y5 = 2140;
sticky('Lane 5', '## 5 · Reminders\nEvery 15 min: 24h reminder (reply YES to confirm) and 2h reminder.\nSkips reminders the confirmation already covered.', [-480, Y5 - 120], 400, 200);
add('Every 15 Min', 'n8n-nodes-base.scheduleTrigger', 1.2, [-40, Y5], { rule: { interval: [{ field: 'minutes', minutesInterval: 15 }] } });
read('Read Bookings', [200, Y5], 'Bookings', { lookupColumn: 'status', lookupValue: 'booked' });
codeNode('Plan Reminders', [440, Y5], 'reminders.js');
sms('Send Reminder', [680, Y5 - 80], '={{ $json.phone }}', '={{ $json.body }}');
upsert('Mark Reminder Sent', [680, Y5 + 80], 'Bookings', 'booking_id', { booking_id: '={{ $json.booking_id }}', r24_sent: '={{ $json.r24_sent }}', r2_sent: '={{ $json.r2_sent }}', updated_at: '={{ $json.updated_at }}' });
link('Every 15 Min', 'Read Bookings'); link('Read Bookings', 'Plan Reminders'); link('Plan Reminders', 'Send Reminder'); link('Plan Reminders', 'Mark Reminder Sent');

const wf = { name: '__STUDIO_NAME__ · Movement Front Desk', nodes, connections, settings: { executionOrder: 'v1', timezone: 'America/New_York' }, pinData: {}, active: false };
fs.writeFileSync(path.join(__dirname, 'movement-frontdesk.template.json'), JSON.stringify(wf, null, 2));
console.log(`built ${nodes.length} nodes`);
