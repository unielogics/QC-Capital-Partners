import assert from "node:assert/strict";
import test from "node:test";
import { capitalDestinations, searchDestinations } from "../src/lib/navigation.ts";

test("unapproved navigation search exposes only home and the member's account", () => {
  const pages = capitalDestinations({ cleared: false, preview: false });
  assert.deepEqual(pages.map(item => item.href), ["/", "/account"]);
  assert.deepEqual(searchDestinations(pages, "payments"), []);
  assert.deepEqual(searchDestinations(pages, "investments"), []);
});

test("operator preview navigation retains marketplace tabs but never personal loans", () => {
  const pages = capitalDestinations({ cleared: true, preview: true });
  assert.deepEqual(pages.map(item => item.href), ["/", "/marketplace", "/sold", "/secondary", "/portfolio", "/account"]);
  assert.deepEqual(searchDestinations(pages, "statements"), []);
});

test("approved members can find existing destinations by label and relevant terms", () => {
  const pages = capitalDestinations({ cleared: true, preview: false });
  assert.deepEqual(searchDestinations(pages, " PAYMENTS schedule ").map(item => item.href), ["/loans"]);
  assert.deepEqual(searchDestinations(pages, "sign in").map(item => item.href), ["/account"]);
  assert.deepEqual(searchDestinations(pages, "repaid").map(item => item.href), ["/sold"]);
  assert.deepEqual(searchDestinations(pages, "resale").map(item => item.href), ["/secondary"]);
  assert.deepEqual(searchDestinations(pages, "borrower name"), []);
  assert.equal(searchDestinations(pages, "  ").length, 7);
});
