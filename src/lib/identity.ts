/**
 * Same-person rule: an account belongs to the person named on the first CV.
 * A new CV is accepted only if the name on it matches that person.
 * Matching is forgiving about initials, middle names, order and spacing
 * ("Sahil R. Desai" = "Desai Sahil" = "SAHIL DESAI"), strict about different people.
 */
function tokens(name: string) {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !["mr", "mrs", "ms", "dr", "miss", "shri", "smt"].includes(t));
}

export function namesMatch(a: string | null | undefined, b: string | null | undefined) {
  if (!a || !b) return false;
  const ta = tokens(a);
  const tb = tokens(b);
  if (!ta.length || !tb.length) return false;
  const setB = new Set(tb);
  const shared = ta.filter((t) => setB.has(t));
  const shorter = Math.min(ta.length, tb.length);
  // Single-word names must match exactly; otherwise need at least 2 shared parts (first + surname).
  if (shorter === 1) return shared.length >= 1 && (ta.length === 1 || tb.length === 1);
  return shared.length >= 2;
}
