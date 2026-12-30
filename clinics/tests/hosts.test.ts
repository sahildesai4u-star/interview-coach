import test from "node:test";
import assert from "node:assert/strict";
import { domainIn, pathOf, wayFor } from "../src/lib/hosts.ts";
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
test("a business's own domain shows that business and nothing of the builder", () => {
  for (const o of [live, copy]) {
    assert.deepEqual(wayFor("rashmisalon.in", "/", "", o), { go: "show", path: "/site/rashmisalon_in" });
    assert.deepEqual(wayFor("RashmiSalon.in.:443", "/", "", o), { go: "show", path: "/site/rashmisalon_in" });
    assert.deepEqual(wayFor("shop.rashmi-salon.co.in", "/rates", "", o), { go: "show", path: "/site/shop_rashmi-salon_co_in/rates" });
    assert.deepEqual(wayFor("rashmisalon.in", "/robots.txt", "", o), { go: "show", path: "/site/rashmisalon_in/robots.txt" });
    assert.deepEqual(wayFor("www.rashmisalon.in", "/rates", "?a=1", o), { go: "away", to: "https://rashmisalon.in/rates?a=1" });
    for (const p of ["/photo/abc", "/api/enquiry"]) assert.deepEqual(wayFor("rashmisalon.in", p, "", o), { go: "next" }, p);
    for (const p of ["/login", "/my", "/my/security", "/desk", "/c/abc", "/c/abc/address", "/draft/abc", "/register", "/hand/teethandtots", "/hosted/teethandtots/x", "/site/aarsa-salon", "/site/other_in", "/api/apply", "/api/otp", "/api/google/back", "/api/admin", "/api/test", "/api/clinic/abc", "/api/cron/daily", "/api/sites/razorpay", "/api/sites/whatsapp", "/practice/google", "/terms", "/llms.txt"]) assert.deepEqual(wayFor("rashmisalon.in", p, "", o), { go: "show", path: "/site/rashmisalon_in/missing" }, p);
  }
});
test("odd host names lead nowhere, and names that only look like ours are not ours", () => {
  for (const h of ["proveo.in.evil.com", "evilproveo.in"]) assert.equal((wayFor(h, "/login", "", live) as { path: string }).path, `/site/${pathOf(h)}/missing`, h);
  for (const h of ["ra_shmi.in", "rashmi..in", "a/b.in", "rashmi.in%2f", "www.in", "x".repeat(200) + ".in"]) assert.deepEqual(wayFor(h, "/", "", live), { go: "none" }, h);
  // The builder still opens at its own address, at the host's and on a developer's machine.
  for (const h of ["proveo.in", "proveo.in.", "proveo-in.netlify.app", "abc--proveo-in.netlify.app", "localhost:4010", "127.0.0.1:4010"]) assert.deepEqual(wayFor(h, "/login", "", live), { go: "next" }, h);
  // Nobody can ask for a domain's page through our own address.
  assert.deepEqual(wayFor("proveo.in", "/site/rashmisalon_in", "", live), { go: "none" });
  assert.equal(domainIn("aarsa-salon"), ""); assert.equal(domainIn(pathOf("shop.rashmi-salon.co.in")), "shop.rashmi-salon.co.in");
});
