import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PAGES, PASSED, movedPasses, movedRedirects } from "../src/lib/moved.ts";

/** Every address an app answers at, read from its folders: "(app)/login/page.tsx" is "login". */
function addresses(dir: string, at: string[] = []): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.isDirectory()) return addresses(join(dir, e.name), /^\(.*\)$/.test(e.name) ? at : [...at, e.name]);
    return /^(page|route)\.tsx?$/.test(e.name) ? [at.join("/")] : [];
  });
}
/** "about", or "api/webhooks" for calls. */
const head = (a: string) => a.split("/").slice(0, a.startsWith("api/") ? 2 : 1).join("/");
const claimed = new Set([...PAGES, ...PASSED]);

test("no page or call of this site uses an old interview address", () => {
  const ours = [...new Set(addresses(join(import.meta.dirname, "../src/app")).map(head))];
  assert.deepEqual(ours.filter((a) => claimed.has(a)), []);
});

// Only where the interview site's code sits beside this folder.
const theirs = join(import.meta.dirname, "../../src/app");
test("every interview page still has a way in from its old address", { skip: !existsSync(join(theirs, "interview-questions")) }, () => {
  const shared = new Set(["", "login", "privacy", "terms", "llms.txt"]); // this site has its own
  const inside = new Set(["api/admin", "api/cron", "practice-phone"]); // called only by pages at the new address, by the scheduler, or on test copies
  const heads = [...new Set(addresses(theirs).map(head))];
  assert.deepEqual(heads.filter((a) => !claimed.has(a) && !shared.has(a) && !inside.has(a)), []);
});

test("payment and mail notices are answered, never redirected", () => {
  const passed = movedPasses().map((r) => r.source), sent = movedRedirects().map((r) => r.source);
  for (const a of ["/api/webhooks/:path*", "/api/inbound/:path*", "/api/studio-enquiry/:path*", "/p/:path*"]) {
    assert.ok(passed.includes(a), a);
    assert.ok(!sent.includes(a), a);
  }
});
