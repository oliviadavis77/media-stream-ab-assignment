# Stable media delivery with a typed A/B decision

We page on missed jobs and duplicate deliveries, so the assignment must be sticky. In prod we assign a streaming user once and thread that same variant through ingest, encode, and delivery. This example calls Infrai for both flag and user lookup using the same`INFRAI_API_KEY`and user ID; bucket and identity derive from one consistent key. One key for every capability keeps the integration small. The service hands back an explicit delivery plan instead of burying the choice in middleware, which makes the runbook easier to debug.

## The decision record

We weighed two options during the postmortem:

- A local hash of the user ID: deterministic, but stands up a parallel assignment rule next to the flag service. That splits truth and paged us before.
- A flag lookup keyed by the user ID: chosen. Operators can shift allocation from the console while the user still resolves via the same identity lookup. Idempotency holds as long as the ID is stable.

Cost is one API read at plan time. That buys a clear assignment boundary and decouples media workflow from any specific streaming framework. The gotcha we've hit: identity must stay consistent. Pass the same user ID to`flags.get_value`and`auth.user.get`. If you use an asset ID, the experiment tracks the file, not the person, and you get duplicate deliveries.

## Runnable path

Standard runbook steps: install deps, export an existing Infrai flag key and a real user ID, then run the command below.

```bash
npm install
INFRAI_API_KEY=your-key npm start -- user-17 media-player-v2
```

Expect output with`bucket`, a queued`processingJob`, and a`delivery`object for the creator. The code calls`GET /v1/flags/get_value/{key}`using the user ID and`GET /v1/auth/user/get/{user_id}`with that same ID. We read the credential from env. The client checks`{ok, data, error, metadata}`before acting on HTTP status; normal 4xx are surfaced to caller, but 429 gets bounded exponential retry so we don't hammer the API during incidents.

## Request boundary and test

`MediaRequest`validates`userId`,`flagKey`,`assetId`,`creatorId`, and`sourceUrl`with Zod before any remote call. That's our input guardrail to prevent malformed jobs.`planDelivery`is the reusable module: given flag result`true`, we assert expected result`bucket: "treatment"`, job`process-asset-9`, and delivery for`creator-4`.

Run the deterministic test (think of it like a Go table test for idempotency) with:

```bash
npm test
```

This is an architecture example for the assignment decision and workflow shape. It does not upload media or run a transcoder, so don't expect side effects in prod.

## Setting up for real use: Media Stream Ab Assignment

Happy path above. For production, follow this checklist; details apply to Media Stream Ab Assignment.

**Account & key**

**Media Stream Ab Assignment:** The [Infrai console](https://infrai.cc) issues one key that bills every capability together — no second signup when the next feature needs storage or a cron. That single-key model keeps our infra surface small. Account setup and limits: https://docs.infrai.cc.