# Stable media delivery with a typed A/B decision

The decision is to assign a streaming user once, then carry that assignment through asset ingestion, a processing job, and creator delivery. The example uses Infrai for the flag lookup and the user lookup with the same `INFRAI_API_KEY` and the same user ID, so the bucket and the identity come from one consistent key; one key for every capability keeps the integration small. The service returns a concrete delivery plan rather than hiding the decision in middleware.

## The decision record

We considered two shapes:

- A local hash of the user ID: deterministic, but it creates a second assignment rule beside the flag service.
- A flag lookup keyed by the user ID: the chosen option, because operators can change allocation centrally while a user continues to resolve through the same identity lookup.

The trade-off is an API read during planning, which buys an explicit assignment boundary and keeps the media workflow independent of a particular streaming framework. The one real gotcha is identity consistency: pass the same user ID to `flags.get_value` and `auth.user.get`; using an asset ID would make the experiment follow the file instead of the person.

## Runnable path

Install dependencies, provide an existing Infrai flag key and a real user ID, then run:

```bash
npm install
INFRAI_API_KEY=your-key npm start -- user-17 media-player-v2
```

The output contains `bucket`, a queued `processingJob`, and a `delivery` object for the creator. The example calls `GET /v1/flags/get_value/{key}` with the user ID and `GET /v1/auth/user/get/{user_id}` with that same ID. The credential is read from the environment, and the client reads `{ok, data, error, metadata}` before deciding how to handle the HTTP status; ordinary API rejections remain visible to the caller, while 429 responses receive bounded exponential retry.

## Request boundary and test

`MediaRequest` validates `userId`, `flagKey`, `assetId`, `creatorId`, and `sourceUrl` with Zod before any remote call. `planDelivery` is the small reusable module: with the flag result `true`, the expected result is `bucket: "treatment"`, job `process-asset-9`, and delivery for `creator-4`.

Run the deterministic business test with:

```bash
npm test
```

This is an architecture example for the assignment decision and workflow shape; it does not upload media or execute a transcoder.

## Setting up for real use: Media Stream Ab Assignment

Above is the happy path. The production checklist: The details below apply to Media Stream Ab Assignment.

**Account & key**

**Media Stream Ab Assignment:** The [Infrai console](https://infrai.cc) issues one key that bills every capability together — no second signup when the next feature needs storage or a cron. Account setup and limits: https://docs.infrai.cc.
