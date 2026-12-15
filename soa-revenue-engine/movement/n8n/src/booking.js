// Lane 4: Cal.com webhook (BOOKING_CREATED / RESCHEDULED / CANCELLED) or a generic JSON booking.
const b = $input.first().json.body || {};
const p = b.payload || b;
const trig = String(b.triggerEvent || b.event || "BOOKING_CREATED").toUpperCase();
const att = (p.attendees && p.attendees[0]) || {};
const r = p.responses || {};
const val = (x) => (x && typeof x === "object" ? x.value : x);
const phone = e164(val(r.attendeePhoneNumber) || val(r.phone) || att.phoneNumber || p.phone || (typeof p.location === "string" && /^\+?\d[\d\s()-]{8,}$/.test(p.location) ? p.location : ""));
const name = att.name || val(r.name) || p.name || "";
const start = p.startTime || p.start || p.start_iso;
const id = String(p.uid || p.bookingId || p.id || (phone + "|" + start));
const cancelled = /CANCEL/.test(trig);
const t = start ? when(start) : "your time";
const minsOut = start ? (new Date(start).getTime() - Date.now()) / 60000 : 9e9;   // skip reminders the confirmation already covers
return [{ json: {
  booking_id: id, phone, name, start_iso: start || "", status: cancelled ? "cancelled" : "booked",
  r24_sent: minsOut <= 26 * 60 ? "skipped" : "", r2_sent: minsOut <= 150 ? "skipped" : "", updated_at: now(),
  smsBody: phone && !cancelled ? COPY.confirm(first(name), t) : "",
  ownerAlert: cancelled ? `❌ Cancelled: ${name || phone} · ${t}` : `📅 ${/RESCHED/.test(trig) ? "Rescheduled" : "New"} ${CFG.assessment}: ${name || "?"} ${phone || "(no phone)"} · ${t}`,
  lead_key: phone, stage: cancelled ? "cancelled" : "booked",
}}];
