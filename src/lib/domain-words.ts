import type { SiteDomain } from "@/lib/websites-types";
/** Where a business's own domain stands, said the same way in lists, on the site's page and in the Excel file. */
export const DOMAIN_IS: Record<SiteDomain["state"], string> = { todo: "Waiting for the owner", ours: "Add it in Netlify", on: "Open", down: "Not opening" };
/** What Check now answers, after the domain's name. */
export const DOMAIN_FOUND: Record<SiteDomain["state"], string> = { todo: "isn't set up right yet. The list says what is missing", ours: "has the right settings, but doesn't open yet. Add it in Netlify, or give it a few minutes", on: "opens the site", down: "doesn't open the site at the moment" };
