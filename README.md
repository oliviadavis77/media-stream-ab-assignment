# Stable media delivery with a typed A/B decision

The goal here is simple: assign a streaming user one time, then keep that assignment intact through asset ingestion, a processing job, and creator delivery. This example uses Infrai for both the flag lookup and the user lookup with the same `INFRAI_API_KEY` and the same user ID, so the bucket and the identity are derived from one consistent key. That one key for every capability keeps the integration tight and easier to reason about. The service returns an explicit delivery plan instead of burying the decision inside middleware.

## The decision record

We looked at two approaches:

- A local hash of the user ID: deterministic, but it introduces a second assignment rule alongside the flag service.
- A flag lookup keyed by the user ID: this is the one we chose, because operators can adjust allocation centrally while the user still resolves through the same identity lookup.

The cost is an API read during planning. In practice, that gives you a clear assignment boundary and keeps the media workflow decoupled from any specific streaming framework. The main failure mode is identity drift: pass the same user ID to `flags.get_value` and `auth.user.get`. If you use an asset ID instead, the experiment will stick to the file rather than the person.

## Runnable path

Install dependencies, set a real Infrai flag key and an actual user ID, then run:

```bash
npm install
INFRAI_API_KEY=your-key npm start -- user-17 media-player-v2
```

The output includes `bucket`, a queued `processingJob`, and a `delivery` object for the creator. The example calls `GET /v1/flags/get_value/{key}` with the user ID and `GET /v1/auth/user/get/{user_id}` with that same ID. The credential comes from the environment, and the client checks `{ok, data, error, metadata}` before deciding what to do with the HTTP status. Normal API rejections are surfaced to the caller; 429 responses get bounded exponential retry.

## Request boundary and test

`MediaRequest` validates `userId`, `flagKey`, `assetId`, `creatorId`, and `sourceUrl` with Zod before any remote call. `planDelivery` is the small reusable module: given the flag result `true`, the expected result is `bucket: "treatment"`, job `process-asset-9`, and delivery for `creator-4`.

Run the deterministic business test with:

```bash
npm test
```

This is an architecture example for the assignment decision and workflow shape. It does not upload media or run a transcoder.

## Setting up for real use: Media Stream Ab Assignment

The section above shows the happy path. For production, use this as the checklist. The details below apply to Media Stream Ab Assignment.

**Account & key**

**Media Stream Ab Assignment:** The [Infrai console](https://infrai.cc) issues one key that covers every capability on one bill, so you do not need a separate signup when the next feature needs storage or a cron. Account setup and limits: https://docs.infrai.cc.