import assert from "node:assert/strict";
import test from "node:test";
import { listingDaysLabel, offeringLabel, offeringStatus } from "../src/lib/format.ts";

test("offerings distinguish resale from initial funding with a legacy default", () => {
  assert.equal(offeringLabel({ offering_type: "resale" }), "Resale");
  assert.equal(offeringLabel({ offering_type: "initial_funding" }), "Initial funding");
  assert.equal(offeringLabel({}), "Initial funding");
});

test("allocation reservations are never labelled funded and review blocks hide closing countdown", () => {
  assert.equal(listingDaysLabel({ status: "fully_subscribed", days_left: null }), "Fully subscribed");
  assert.equal(listingDaysLabel({ status: "funded", days_left: null }), "Funded");
  assert.equal(listingDaysLabel({ status: "closing", days_left: 4 }), "Closes in 4 days");
  assert.equal(listingDaysLabel({ status: "open", days_left: 4, funding_review_required: true }), "Funding review required");
  assert.equal(offeringStatus({ status: "open", funding_review_required: true })[0], "Funding review required");
});
