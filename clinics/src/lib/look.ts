import "server-only";
import { same, sign } from "./keys";
// A look at an unpublished site without signing in here: made only for Proveo's admin, for one site and for half an hour.
const mark = (id: string, till: number) => sign(`look:${id}:${till}`).slice(0, 32);
export const lookFor = (id: string) => { const till = Date.now() + 30 * 60_000; return `${till.toString(36)}.${mark(id, till)}`; };
export function lookOk(id: string, v: unknown) {
  const [t = "", m = ""] = typeof v === "string" ? v.split(".") : [], till = parseInt(t, 36);
  return till > Date.now() && till < Date.now() + 31 * 60_000 && same(mark(id, till), m);
}
