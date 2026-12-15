// ---- Shared config + copy (prepended to every Code node by build.js) ----
const CFG = {
  studio: "__STUDIO_NAME__",
  agent: "__AGENT_NAME__",               // the front-desk name, e.g. Sarah
  coach: "__COACH_FIRST_NAME__",
  ownerCell: "__OWNER_CELL__",           // E.164
  style: "__STYLE__",                    // movement | performance | calisthenics | rehab
  assessment: "__ASSESSMENT_NAME__",     // e.g. "Movement Assessment"
  priceLine: "__PRICE_LINE__",           // e.g. "It's $75 and it comes off your first month if you join"
  bookingLink: "__BOOKING_LINK__",
  address: "__STUDIO_ADDRESS__",
  hours: "__HOURS_LINE__",               // e.g. "Mon–Fri 6am–8pm, Sat 8am–12pm"
  vapiForward: "__VAPI_FORWARD_NUMBER__".startsWith("+"),
  tz: "America/New_York",
  aiSetter: "__AI_SETTER__" === "on",     // on | off (needs an Anthropic credential in n8n)
  setterModel: "__SETTER_MODEL__",       // e.g. claude-opus-5-5
  voice: "__COACH_VOICE__",              // e.g. "laid back, encouraging, says 'let's get it'"
};
const first = (n) => (String(n || "").trim().split(/\s+/)[0] || "there");
const e164 = (p) => { const d = String(p || "").replace(/\D/g, ""); if (!d) return ""; return d.length === 10 ? "+1" + d : (d.length === 11 && d[0] === "1" ? "+" + d : "+" + d); };
const now = () => new Date().toISOString();
const when = (iso) => new Date(iso).toLocaleString("en-US", { timeZone: CFG.tz, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

// What the assessment actually is, in each style's own language.
const STYLE = {
  movement: {
    floor: "on the floor coaching",
    goals: ["pain or stiffness you want gone", "moving better and feeling more athletic", "just getting started"],
    look: "we watch how you move: your feet, hips, posture and how your fascia is loading, then build your plan from that",
  },
  performance: {
    floor: "on the turf with athletes",
    goals: ["more speed or a higher vertical", "getting ready for the season", "coming back from an injury"],
    look: "we test your sprint mechanics, your jump and landing, and where you're leaking force, then build your plan from that",
  },
  calisthenics: {
    floor: "coaching a class",
    goals: ["building your base (first pull-up, push-ups, core)", "skills like muscle-ups, handstands or levers", "joint prep and mobility"],
    look: "we check your pulling and pushing strength, your shoulder and wrist prep, and pick the right progressions for you",
  },
  rehab: {
    floor: "with a patient",
    goals: ["pain or an injury right now", "getting back to your sport after an injury or surgery", "staying healthy and performing"],
    look: "it's a full 1-on-1 evaluation with " + CFG.coach + ", no insurance runaround and no rushing between patients",
  },
}[CFG.style] || null;

const RED_FLAG = "If this is a brand-new injury with severe pain, numbness, or you can't put weight on it, please get checked by a doctor or urgent care first.";

const COPY = {
  textBack: (n) => `Hey ${n}, it's ${CFG.agent} with ${CFG.studio}. Sorry we missed you, ${CFG.coach} is ${STYLE.floor} right now. What's bringing you in: (1) ${STYLE.goals[0]}, (2) ${STYLE.goals[1]}, or (3) ${STYLE.goals[2]}? Reply 1, 2 or 3.`,
  formBack: (n) => `Hey ${n}, ${CFG.agent} here with ${CFG.studio}. Got your message! Quick q so we point you right: (1) ${STYLE.goals[0]}, (2) ${STYLE.goals[1]}, or (3) ${STYLE.goals[2]}? Reply 1, 2 or 3.`,
  book: (n) => `Got it${n === "there" ? "" : ", " + n}. Everyone starts with a 1-on-1 ${CFG.assessment} with ${CFG.coach}: ${STYLE.look}. ${CFG.priceLine}. Grab a time here: ${CFG.bookingLink}`,
  price: (n) => `Good question, ${n}. Programs depend on what you need, so ${CFG.coach} lays out options after your ${CFG.assessment}. ${CFG.priceLine}. Times are here: ${CFG.bookingLink}`,
  info: () => `We're at ${CFG.address}. Hours: ${CFG.hours}. The best first step is a ${CFG.assessment}: ${CFG.bookingLink}`,
  confirm: (n, t) => `You're booked, ${n} ✅ ${CFG.assessment} with ${CFG.coach} on ${t} at ${CFG.studio} (${CFG.address}). Wear clothes you can move in. Reply here if anything changes.`,
  r24: (n, t) => `Hey ${n}, reminder: your ${CFG.assessment} with ${CFG.coach} is coming up: ${t}. Reply YES to confirm, or reply here if you need to move it.`,
  r2: (n, t) => `See you soon, ${n}! ${CFG.assessment} at ${t}. ${CFG.address}. Show up 5 min early so you're not rushed.`,
  noShow: (n) => `Hey ${n}, we missed you today! No stress, life happens. Want to grab a new time? ${CFG.bookingLink}`,
  showed: (n) => `Hey ${n}, ${CFG.coach} here. How's your body feeling after the ${CFG.assessment}? Want me to hold your spot to start the plan we talked about? Reply YES and I'll set it up.`,
};
