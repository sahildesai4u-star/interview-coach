import test from "node:test";
import assert from "node:assert/strict";
import { wayFor } from "../src/lib/hosts.ts";
const live = { root: "proveo.in", app: "proveo.in", preview: false }, copy = { ...live, preview: true };
test("proveo.in is the front, and a name under it is one business", () => {
  assert.deepEqual(wayFor("proveo.in", "/register", "", live), { go: "next" });
  assert.deepEqual(wayFor("aarsa-salon.proveo.in", "/", "", live), { go: "show", path: "/site/aarsa-salon" });
  assert.deepEqual(wayFor("aarsa-salon.proveo.in", "/rates", "", live), { go: "show", path: "/site/aarsa-salon/rates" });
});
test("nothing of the builder opens on a customer's address", () => {
  for (const p of ["/login", "/my", "/desk", "/c/abc", "/api/apply", "/api/desk", "/register", "/api/sites/razorpay"]) assert.deepEqual(wayFor("aarsa-salon.proveo.in", p, "", live), { go: "show", path: "/site/aarsa-salon/missing" }, p);
});
test("each page has one address", () => {
  assert.deepEqual(wayFor("www.proveo.in", "/for/salons", "?a=1", live), { go: "away", to: "https://proveo.in/for/salons?a=1" });
  assert.deepEqual(wayFor("proveo.in", "/site/aarsa-salon/rates", "", live), { go: "away", to: "https://aarsa-salon.proveo.in/rates" });
  assert.deepEqual(wayFor("proveo.in", "/site/evil.com%2F/x", "", live), { go: "none" });
  assert.deepEqual(wayFor("proveo.in", "/site/aarsa-salon", "", copy), { go: "next" });
  assert.deepEqual(wayFor("a_b.proveo.in", "/", "", live), { go: "none" });
});
test("a page drawn by hand answers at its own address, with its fonts and nothing else", () => {
  const h = "teethandtots.proveo.in";
  assert.deepEqual(wayFor(h, "/", "", live), { go: "show", path: "/hand/teethandtots" });
  assert.deepEqual(wayFor(h, "/robots.txt", "", live), { go: "show", path: "/hand/teethandtots-robots" });
  assert.deepEqual(wayFor(h, "/hosted/teethandtots/mukta-deva-400.woff2", "", live), { go: "next" });
  for (const p of ["/my", "/register", "/api/apply", "/hosted/other/x"]) assert.deepEqual(wayFor(h, p, "", live), { go: "none" }, p);
  assert.deepEqual(wayFor("proveo.in", "/hand/teethandtots", "", live), { go: "away", to: "https://teethandtots.proveo.in/" });
  assert.deepEqual(wayFor("proveo.in", "/hand/other", "", live), { go: "none" });
});
