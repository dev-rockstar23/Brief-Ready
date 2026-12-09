const SIGNALS = {
  timeline:
    /\b(deadline|timeline|launch|go[- ]?live|live by|ship|shipping|asap|by (the )?(end of|next|mid)|weeks?|months?|q[1-4]|january|february|march|april|may|june|july|august|september|october|november|december|demo day)\b/i,
  budget: /(budget|cost|price|pricing|rate|retainer|invoice|\$|€|£|₹|\busd\b|\beur\b|\binr\b|per hour|fixed fee|upfront)/i,
  audience: /\b(audience|users?|customers?|clients?|visitors?|readers?|b2b|b2c|students?|enterprise|smb|founders?|teams?|developers?)\b/i,
};

const LEVELS = [
  { max: 30, level: "low", label: "Low risk" },
  { max: 55, level: "moderate", label: "Moderate risk" },
  { max: 78, level: "high", label: "High risk" },
  { max: 100, level: "critical", label: "Critical risk" },
];

export function riskLevelMeta(score) {
  return LEVELS.find((l) => score <= l.max) ?? LEVELS[LEVELS.length - 1];
}

const factor = (label, points) => ({ label, points });

/**
 * Deterministic Risk Radar. Same rules run on the server when the brief is
 * analyzed and in the browser when the user edits a requirement's status.
 */
export function computeRisk(message = "", requirements = []) {
  const factors = [];
  let score = 10;

  const missing = requirements.filter((r) => r.status === "missing").length;
  const unclear = requirements.filter((r) => r.status === "unclear").length;
  const confirmed = requirements.filter((r) => r.status === "confirmed").length;
  const unsupported = requirements.filter(
    (r) => r.status !== "missing" && !(r.evidence || []).some((e) => e.verified),
  ).length;

  if (missing) {
    const pts = Math.min(36, missing * 8);
    score += pts;
    factors.push(factor(`${missing} essential detail${missing > 1 ? "s" : ""} missing`, pts));
  }
  if (unclear) {
    const pts = Math.min(25, unclear * 5);
    score += pts;
    factors.push(factor(`${unclear} requirement${unclear > 1 ? "s" : ""} left vague`, pts));
  }
  if (!confirmed) {
    score += 8;
    factors.push(factor("Nothing in the message is fully confirmed", 8));
  }
  if (!SIGNALS.timeline.test(message)) {
    score += 14;
    factors.push(factor("No deadline or timeline mentioned", 14));
  }
  if (!SIGNALS.budget.test(message)) {
    score += 12;
    factors.push(factor("Budget never comes up", 12));
  }
  if (!SIGNALS.audience.test(message)) {
    score += 6;
    factors.push(factor("Target audience is unclear", 6));
  }
  const words = message.trim().split(/\s+/).filter(Boolean).length;
  if (words < 60) {
    score += 12;
    factors.push(factor("The request is barely a paragraph", 12));
  }
  if (unsupported) {
    const pts = Math.min(9, unsupported * 3);
    score += pts;
    factors.push(factor(`${unsupported} claim${unsupported > 1 ? "s" : ""} without a verbatim quote`, pts));
  }

  score = Math.max(4, Math.min(100, Math.round(score)));
  const meta = riskLevelMeta(score);
  return { score, level: meta.level, label: meta.label, factors: factors.sort((a, b) => b.points - a.points) };
}