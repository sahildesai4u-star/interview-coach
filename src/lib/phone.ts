// On its own, because the form that opens a new site checks a number while someone types.
export const western = (s: string) => s.replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d)));
/** An Indian phone number as 10 digits with a leading +91, or a landline as typed. Empty when it isn't one. */
export function phoneNumber(v: unknown): string {
  const d = western(String(v ?? "")).replace(/\D/g, "").replace(/^(0091|91(?=\d{10}$)|0(?=\d{10}$))/, "");
  return d.length === 10 ? `+91${d}` : "";
}
