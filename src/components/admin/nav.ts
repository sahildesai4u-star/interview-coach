export type Side = "interviews" | "websites";
export type NavItem = { href: string; label: string; badge?: string; super?: boolean; words?: string };
export type NavGroup = { label: string; items: NavItem[] };

const BOTH: NavGroup = {
  label: "Running Proveo",
  items: [
    { href: "/admin/ai", label: "AI cost", words: "budget claude spend tokens" },
    { href: "/admin/jobs", label: "Daily jobs", words: "cron run now background" },
    { href: "/admin/health", label: "Health and errors", badge: "errors", words: "problems fixed status" },
    { href: "/admin/privacy", label: "Privacy requests", badge: "privacy", words: "delete data copy dpdp" },
    { href: "/admin/team", label: "Team", words: "admins access" },
    { href: "/admin/activity", label: "Change log", words: "history audit activity who did" },
    { href: "/admin/security", label: "Security", words: "authenticator paper codes sign out" },
  ],
};
export const NAV: Record<Side, NavGroup[]> = {
  interviews: [
    { label: "Every day", items: [
      { href: "/admin", label: "Today", words: "home overview" },
      { href: "/admin/tickets", label: "Tickets", badge: "tickets", words: "inbox support help reply" },
    ] },
    { label: "People and money", items: [
      { href: "/admin/customers", label: "People", words: "users customers credits block" },
      { href: "/admin/interviews", label: "Interviews", words: "failed unfinished reports" },
      { href: "/admin/payments", label: "Payments", badge: "stuck", words: "refund razorpay deliver" },
      { href: "/admin/employers", label: "Employers", badge: "requests", words: "workspaces plans hr organisations requests" },
    ] },
    { label: "Numbers", items: [
      { href: "/admin/weekly", label: "Week by week", words: "report excel download picture" },
      { href: "/admin/traffic", label: "Visitors", words: "traffic source funnel gussa" },
    ] },
    { label: "Change the site", items: [
      { href: "/admin/settings", label: "Prices and offers", words: "discount launch offer" },
      { href: "/admin/switches", label: "Switches", words: "features turn off on" },
      { href: "/admin/notices", label: "Notice and maintenance", words: "banner pause site" },
      { href: "/admin/wording", label: "Wording", words: "emails text edit" },
      { href: "/admin/emails", label: "Emails sent", words: "log delivery" },
    ] },
    BOTH,
  ],
  websites: [
    { label: "Every day", items: [
      { href: "/admin/websites", label: "Today", words: "home overview street" },
      { href: "/admin/websites/approvals", label: "Approvals", badge: "approvals", words: "waiting review approve decline changes" },
      { href: "/admin/websites/sites", label: "Sites", words: "pause resume businesses clinics salons" },
      { href: "/admin/websites/interest", label: "Interest list", badge: "interest", words: "leads register" },
      { href: "/admin/websites/enquiries", label: "Studio enquiries", badge: "enquiries", words: "leads website studio form" },
    ] },
    { label: "Money and messages", items: [
      { href: "/admin/websites/money", label: "Free days and Autopay", words: "trials payments failed" },
      { href: "/admin/websites/whatsapp", label: "WhatsApp", words: "numbers messages" },
      { href: "/admin/websites/messages", label: "Emails sent", words: "log approval emails studio" },
      { href: "/admin/websites/weekly", label: "Week by week", words: "report excel numbers" },
    ] },
    { label: "Change the set-up", items: [
      { href: "/admin/websites/kinds", label: "Kinds of business", words: "templates designs salon coaching" },
      { href: "/admin/websites/settings", label: "Price and rules", words: "open applications holidays trial days" },
    ] },
    BOTH,
  ],
};
/** The four places under the thumb on a phone; the fifth is "More". */
export const THUMB: Record<Side, [string, string, string][]> = {
  interviews: [["/admin", "Today", "home"], ["/admin/tickets", "Tickets", "talk"], ["/admin/customers", "People", "people"], ["/admin/payments", "Payments", "rupee"]],
  websites: [["/admin/websites", "Today", "home"], ["/admin/websites/approvals", "Approvals", "tick"], ["/admin/websites/sites", "Sites", "shop"], ["/admin/websites/money", "Autopay", "rupee"]],
};
export const SHARED = BOTH.items.map((i) => i.href);
export const sideOf = (path: string): Side | null => (path.startsWith("/admin/websites") ? "websites" : SHARED.some((h) => path === h || path.startsWith(`${h}/`)) || path === "/admin/alerts" ? null : "interviews");
/** The menu line a page belongs to: the longest address that fits. */
export const bestOf = (path: string, side: Side) => NAV[side].flatMap((g) => g.items).filter((i) => (i.href === "/admin" || i.href === "/admin/websites" ? path === i.href : path === i.href || path.startsWith(`${i.href}/`))).sort((a, b) => b.href.length - a.href.length)[0]?.href;
