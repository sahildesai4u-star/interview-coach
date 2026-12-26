/** Only our own pages may send changes. */
export function ownPage(req: Request) {
  const from = req.headers.get("origin"), host = req.headers.get("x-forwarded-host") || req.headers.get("host"), site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return false;
  try { return Boolean(from && host && new URL(from).host === host); } catch { return false; }
}
