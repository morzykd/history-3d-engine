#!/usr/bin/env node
// Usage: node configure.js clients/<studio>.json  →  out/<slug>.workflow.json
const fs = require('fs'), path = require('path');
const cfg = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const req = ['STUDIO_NAME','AGENT_NAME','COACH_FIRST_NAME','OWNER_CELL','STYLE','ASSESSMENT_NAME','PRICE_LINE','BOOKING_LINK','STUDIO_ADDRESS','HOURS_LINE','TWILIO_NUMBER','GOOGLE_SHEET_ID','TWILIO_CRED_ID','SHEETS_CRED_ID'];
for (const k of req) if (!cfg[k]) throw new Error('Missing ' + k);
if (!['movement','performance','calisthenics','rehab'].includes(cfg.STYLE)) throw new Error('STYLE must be movement | performance | calisthenics | rehab');
for (const k of ['OWNER_CELL','TWILIO_NUMBER']) if (!/^\+1\d{10}$/.test(cfg[k])) throw new Error(k + ' must be E.164 like +19045551212');
if (cfg.VAPI_FORWARD_NUMBER && !/^\+1\d{10}$/.test(cfg.VAPI_FORWARD_NUMBER)) throw new Error('VAPI_FORWARD_NUMBER must be E.164 or empty');
cfg.VAPI_FORWARD_NUMBER = cfg.VAPI_FORWARD_NUMBER || '';
cfg.AI_SETTER = cfg.AI_SETTER === 'on' ? 'on' : 'off';
cfg.SETTER_MODEL = cfg.SETTER_MODEL || 'claude-opus-5-5';
cfg.COACH_VOICE = cfg.COACH_VOICE || 'friendly, direct, encouraging';
if (cfg.AI_SETTER === 'on' && !cfg.ANTHROPIC_CRED_ID) throw new Error('AI_SETTER=on needs ANTHROPIC_CRED_ID (n8n Header Auth credential: x-api-key)');
cfg.ANTHROPIC_CRED_ID = cfg.ANTHROPIC_CRED_ID || 'none';
for (const [k, v] of Object.entries(cfg)) if (/["\\`]|\$\{/.test(String(v))) throw new Error(k + ' cannot contain double quotes, backslashes, backticks or ${');
let s = fs.readFileSync(path.join(__dirname, 'movement-frontdesk.template.json'), 'utf8');
const esc = (v) => String(v);
s = s.replace(/__([A-Z0-9_]+)__/g, (m, k) => (k in cfg ? esc(cfg[k]) : m));
const left = s.match(/__[A-Z0-9_]+__/g); if (left) throw new Error('Unfilled tokens: ' + [...new Set(left)].join(', '));
JSON.parse(s);
const slug = cfg.STUDIO_NAME.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
fs.mkdirSync(path.join(__dirname, 'out'), { recursive: true });
const outFile = path.join(__dirname, 'out', slug + '.workflow.json');
fs.writeFileSync(outFile, s); console.log('wrote', outFile);
