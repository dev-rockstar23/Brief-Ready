const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Locates a quote inside the message, tolerating whitespace differences. */
export function findSpan(message, quote) {
  if (!message || !quote) return null;
  const direct = message.toLowerCase().indexOf(quote.toLowerCase());
  if (direct !== -1) return [direct, direct + quote.length];
  const pattern = quote
    .trim()
    .split(/\s+/)
    .map(escape)
    .join("\\s+");
  if (!pattern) return null;
  const match = new RegExp(pattern, "i").exec(message);
  return match ? [match.index, match.index + match[0].length] : null;
}

export function buildSegments(message, requirements, selectedId) {
  const all = [];
  for (const req of requirements ?? []) {
    for (const item of req.evidence ?? []) {
      if (!item.verified) continue;
      const span = findSpan(message, item.quote);
      if (!span) continue;
      all.push({ start: span[0], end: span[1], selected: req.id === selectedId });
    }
  }
  const chosen = all.filter((range) => range.selected);
  const kept = all
    .filter((range) => range.selected || !chosen.some((c) => range.start < c.end && range.end > c.start))
    .sort((a, b) => a.start - b.start || b.end - a.end);

  const out = [];
  let cursor = 0;
  for (const range of kept) {
    const start = Math.max(range.start, cursor);
    if (start >= range.end) continue;
    if (start > cursor) out.push({ text: message.slice(cursor, start) });
    out.push({ text: message.slice(start, range.end), selected: range.selected, highlight: true });
    cursor = range.end;
  }
  if (cursor < message.length) out.push({ text: message.slice(cursor) });
  return out;
}