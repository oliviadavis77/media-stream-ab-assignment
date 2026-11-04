import { InfraiClient } from "./infrai-client.ts";
import { assignMedia } from "./media-ab.ts";

const key = process.env.INFRAI_API_KEY;
const userId = process.argv[2];
const flagKey = process.argv[3];
if (!key || !userId || !flagKey) {
  console.error("Usage: INFRAI_API_KEY=... npm start -- <user-id> <existing-flag-key>");
  process.exit(1);
}

const plan = await assignMedia(new InfraiClient(key), {
  userId,
  flagKey,
  assetId: "asset-demo-1",
  creatorId: "creator-demo-1",
  sourceUrl: "https://cdn.example.test/asset-demo-1.mp4"
});
console.log(JSON.stringify(plan, null, 2));
