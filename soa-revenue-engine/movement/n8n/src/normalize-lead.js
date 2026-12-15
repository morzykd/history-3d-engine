// Lane 1: missed call (Twilio Dial action), voice AI end-of-call (Vapi / Retell), or web form → text-back + log.
const out = [];
for (const item of $input.all()) {
  const b = item.json.body || item.json;
  let phone = "", name = "", source = "", notes = "", fields = {};
  if (b.CallSid && (b.DialCallStatus !== undefined || b.CallStatus)) {
    const st = String(b.DialCallStatus || b.CallStatus).toLowerCase();
    if (["completed", "answered"].includes(st)) continue;      // coach picked up
    if (CFG.vapiForward) continue;                            // call rolled to the voice agent; its webhook handles the text
    phone = b.From; name = b.CallerName || ""; source = "missed_call"; notes = "Missed call (" + st + ")";
  } else if (b.message && b.message.type === "end-of-call-report") {
    const m = b.message; fields = (m.analysis && m.analysis.structuredData) || {};
    phone = fields.phone || (m.call && m.call.customer && m.call.customer.number) || (m.customer && m.customer.number);
    name = fields.name || ""; source = "voice_ai"; notes = (m.analysis && m.analysis.summary) || "";
  } else if (b.event === "call_analyzed" && b.call) {
    const c = b.call; fields = (c.call_analysis && c.call_analysis.custom_analysis_data) || {};
    phone = fields.phone || c.from_number; name = fields.name || ""; source = "voice_ai";
    notes = (c.call_analysis && c.call_analysis.call_summary) || "";
  } else {
    phone = b.phone || b.Phone || b.phone_number;
    name = b.name || b.full_name || [b.first_name, b.last_name].filter(Boolean).join(" ");
    source = b.source || "web_form"; notes = b.message || b.notes || "";
  }
  phone = e164(phone);
  if (!phone || phone === CFG.ownerCell) continue;
  const booked = fields.booked === true;
  let smsBody;
  if (source === "voice_ai") smsBody = booked ? null : COPY.book(first(name));   // booked calls get the confirmation from the booking lane
  else smsBody = source === "missed_call" ? COPY.textBack(first(name)) : COPY.formBack(first(name));
  out.push({ json: {
    lead_key: phone, phone, name, source, notes: String(notes).slice(0, 500),
    goal: fields.goal || "", stage: booked ? "booked" : (source === "voice_ai" ? "booking_sent" : "qualifying"),
    smsBody: smsBody || "",
    ownerAlert: `New ${source.replace("_", " ")} lead: ${name || "Unknown"} ${phone}${fields.goal ? " · goal: " + fields.goal : ""}${fields.injury_area ? " · area: " + fields.injury_area : ""}\n${String(notes).slice(0, 280)}`,
    created_at: now(),
  }});
}
return out;
