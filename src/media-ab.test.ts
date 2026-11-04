import assert from "node:assert/strict";
import test from "node:test";
import { planDelivery } from "./media-ab.ts";

test("the same flag result assigns the media user to a visible delivery plan", () => {
  const plan = planDelivery({
    userId: "user-17",
    flagKey: "media-player-v2",
    assetId: "asset-9",
    creatorId: "creator-4",
    sourceUrl: "https://cdn.example.test/asset-9.mp4"
  }, true);
  assert.equal(plan.bucket, "treatment");
  assert.deepEqual(plan.processingJob, { id: "process-asset-9", state: "queued" });
  assert.equal(plan.delivery.creatorId, "creator-4");
});
