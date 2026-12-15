// Lane 3b: use the AI reply if valid, otherwise the rule-based fallback. Saves the thread.
const ctx = $('Setter Prep').first().json.ctx;
const res = $input.first().json || {};
const n = first(ctx.firstName);
let out = null, engine = "rules";
if (res && Array.isArray(res.content) && res.stop_reason !== "refusal") {
  const txt = res.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  try {
    const p = JSON.parse(txt);
    if (p && typeof p.reply === "string" && p.reply.trim()) {
      out = { reply: p.reply.trim().slice(0, 600), stage: p.stage || "qualifying", goal: p.goal || "", hot: !!p.hot, handoff: p.stage === "human_needed", handoff_reason: p.handoff_reason || "" };
      engine = "ai";
    }
  } catch (e) { /* fall through to rules */ }
}
if (!out) { const r = ruleReply(ctx.text, n); out = { ...r, goal: r.intent, handoff_reason: "" }; }

const thread = JSON.stringify([...ctx.thread, { u: ctx.text.slice(0, 500), a: out.reply }].slice(-8));
const ownerAlert = out.handoff
  ? `🙋 DM needs you: @${ctx.ig || "?"}: "${ctx.text.slice(0, 160)}" (${out.handoff_reason || "handoff"})`
  : (out.hot ? `📩 Hot DM @${ctx.ig || "?"} (${out.goal || "?"}): "${ctx.text.slice(0, 160)}". Link sent.` : "");
return [{ json: {
  response: { version: "v2", content: { type: "instagram", messages: [{ type: "text", text: out.reply }], actions: [], quick_replies: [] } },
  lead_key: ctx.key, phone: ctx.phone || "", name: ctx.firstName, ig_username: ctx.ig, source: "instagram_dm",
  stage: out.stage, goal: out.goal, notes: ctx.text.slice(0, 300), thread, engine,
  created_at: now(), ownerAlert,
}}];
