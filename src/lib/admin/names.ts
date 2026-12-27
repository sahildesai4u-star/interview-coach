/** Plain names for what the visit counter keeps as an address or a short code. */
const PAGE: Record<string, string> = {
  "/": "Home page", "/gussa": "The Gussa Test", "/try": "Free two-question try", "/pricing": "Prices", "/interview-questions": "All question pages", "/login": "Sign-in", "/start": "Make an account",
  "/employers": "For employers", "/hire": "For employers", "/hire/pricing": "Employer prices", "/colleges": "For colleges", "/team-leader-kit": "Team Leader kit", "/tests": "Free tests", "/support": "Help", "/cv": "CV Studio",
};
const SHORT = new Set(["kyc", "bpo", "hr", "it", "sql", "aml", "ui", "ux", "qa", "ai", "cv"]);
export function pageName(path: string): string {
  if (PAGE[path]) return PAGE[path];
  const q = /^\/interview-questions\/([^/]+)$/.exec(path);
  if (!q) return path;
  const words = q[1].split("-").map((w) => (SHORT.has(w) ? w.toUpperCase() : w)).join(" ");
  return `Questions: ${words[0].toUpperCase()}${words.slice(1)}`;
}
const FROM: Record<string, string> = {
  direct: "Typed or no link shown", google: "Google", meta: "Facebook or Instagram", facebook: "Facebook", instagram: "Instagram", linkedin: "LinkedIn", whatsapp: "WhatsApp", telegram: "Telegram", reddit: "Reddit",
  quora: "Quora", youtube: "YouTube", x: "X (Twitter)", "search-other": "Another search engine", "gussa-challenge": "A friend's Gussa challenge", unknown: "Not known",
};
/** Your own utm names stay as you wrote them. */
export const sourceName = (s: string | null | undefined): string => FROM[s || "unknown"] ?? s ?? "Not known";
