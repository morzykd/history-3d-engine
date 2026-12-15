// Rule-based DM reply. Used when the AI setter is off, times out, refuses, or returns bad JSON.
function ruleReply(text, n) {
  const t = String(text || "").toLowerCase();
  const PAIN = /(pain|hurt|injur|sore|tight|stiff|knee|back|hip|shoulder|ankle|hamstring|achilles|acl|meniscus|surgery|rehab|plantar|sciatica)/;
  const PERF = /(vert|vertical|jump|dunk|speed|faster|sprint|40|combine|recruit|season|athlete|explosive|plyo)/;
  const SKILL = /(muscle.?up|handstand|planche|lever|pull.?up|calisthenics|skill|l.?sit|dips?)/;
  const PRICE = /(price|pricing|cost|how much|rates?|membership|\$)/;
  const INFO = /(where|address|location|hours|open)/;
  const RED = /(can'?t (walk|bear|put weight)|numb|tingl|severe|swollen|popped|just happened)/;
  let intent = "goal", reply;
  if (/^\s*[123]\s*$/.test(t)) { intent = "goal_" + t.trim(); reply = COPY.book(n); }
  else if (PRICE.test(t)) { intent = "price"; reply = COPY.price(n); }
  else if (INFO.test(t)) { intent = "info"; reply = COPY.info(); }
  else if (PAIN.test(t)) { intent = "pain"; reply = `That's exactly what we work on, ${n}. We won't guess over DM though. ` + COPY.book(n).replace(/^Got it[^.]*\. /, "") + (RED.test(t) ? "\n\n" + RED_FLAG : ""); }
  else if (PERF.test(t) || SKILL.test(t)) { intent = PERF.test(t) ? "performance" : "skill"; reply = COPY.book(n); }
  else reply = `Hey ${n}! What are you after: ${STYLE.goals.map((g, i) => `(${i + 1}) ${g}`).join(", ")}? Just reply with the number.`;
  const hot = intent !== "goal" && intent !== "info";
  return { reply, intent, stage: hot ? "booking_sent" : "qualifying", hot, handoff: false };
}
