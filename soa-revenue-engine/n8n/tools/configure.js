#!/usr/bin/env node
// Fills the template's __TOKENS__ with one client's settings and writes a ready-to-import workflow.
// Usage: node tools/configure.js clients/example-pool.json   →  out/<slug>.workflow.json
const fs = require('fs');
const path = require('path');
const [, , cfgPath] = process.argv;
if (!cfgPath) { console.error('Usage: node tools/configure.js <client.json>'); process.exit(1); }
const root = path.join(__dirname, '..');
const cfg = JSON.parse(fs.readFileSync(path.resolve(cfgPath), 'utf8'));
let tpl = fs.readFileSync(path.join(root, 'soa-lead-engine.template.json'), 'utf8');

if (!['pool', 'marine', 'septic'].includes(cfg.NICHE)) throw new Error('NICHE must be pool | marine | septic');
for (const k of ['OWNER_CELL', 'TWILIO_NUMBER']) if (!/^\+1\d{10}$/.test(cfg[k] || '')) throw new Error(`${k} must be E.164, e.g. +19045551212`);
if (!cfg.STORM_APPROVE_TOKEN) cfg.STORM_APPROVE_TOKEN = require('crypto').randomBytes(12).toString('hex');
if (!cfg.REVIEW_LINK_TO_ALL) cfg.REVIEW_LINK_TO_ALL = 'yes';
if (!cfg.VAPI_FORWARD_NUMBER) cfg.VAPI_FORWARD_NUMBER = 'none';

const esc = (v) => JSON.stringify(String(v)).slice(1, -1); // safe inside JSON strings
for (const [k, v] of Object.entries(cfg)) tpl = tpl.split(`__${k}__`).join(esc(v));

const left = [...new Set(tpl.match(/__[A-Z0-9_]+__/g) || [])].filter((t) => !t.endsWith('_CRED_ID__'));
if (left.length) console.warn('⚠️  Unfilled tokens:', left.join(', '));
JSON.parse(tpl); // must still be valid JSON
const slug = String(cfg.BUSINESS_NAME).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
fs.mkdirSync(path.join(root, 'out'), { recursive: true });
const out = path.join(root, 'out', `${slug}.workflow.json`);
fs.writeFileSync(out, tpl);
console.log('✅ Wrote', out, '\n   Storm approve token:', cfg.STORM_APPROVE_TOKEN);
