// Lane 5: every 15 min. 24h + 2h reminders for booked assessments that haven't had them yet.
const out = [];
const nowMs = Date.now();
for (const { json: r } of $input.all()) {
  if (!r || r.status !== "booked" || !r.phone || !r.start_iso) continue;
  const mins = (new Date(r.start_iso).getTime() - nowMs) / 60000;
  if (isNaN(mins) || mins < 0) continue;
  const t = when(r.start_iso);
  if (mins <= 150 && !r.r2_sent) {
    out.push({ json: { booking_id: r.booking_id, phone: r.phone, body: COPY.r2(first(r.name), t), r24_sent: r.r24_sent || "skipped", r2_sent: now(), updated_at: now() } });
  } else if (mins <= 26 * 60 && mins > 150 && !r.r24_sent) {
    out.push({ json: { booking_id: r.booking_id, phone: r.phone, body: COPY.r24(first(r.name), t), r24_sent: now(), r2_sent: r.r2_sent || "", updated_at: now() } });
  }
}
return out;
