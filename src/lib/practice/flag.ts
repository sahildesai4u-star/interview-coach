/**
 * The practice copy: the whole admin with made-up people, on a database of its own that is only a small file.
 * It exists so that a change can be tried, and every button pressed, without touching a real customer.
 * It is only ever on for the two preview branches below, or on a developer's own machine with ADMIN_PRACTICE=1.
 * On the live site VERCEL_ENV is "production", and then this is always false.
 */
const BRANCHES = ["admin-panel", "clinic-sites-preview"];
export const PRACTICE =
  process.env.VERCEL_ENV !== "production" &&
  ((process.env.VERCEL_ENV === "preview" && BRANCHES.includes(process.env.VERCEL_GIT_COMMIT_REF || "")) || (!process.env.VERCEL && process.env.ADMIN_PRACTICE === "1"));

export const PRACTICE_USER = { id: "00000000-0000-4000-8000-000000000001", email: "owner@example.com" };
