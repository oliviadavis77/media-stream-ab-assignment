import { z } from "zod";
import { InfraiClient } from "./infrai-client.ts";

export const MediaRequest = z.object({
  userId: z.string().min(1),
  flagKey: z.string().min(1),
  assetId: z.string().min(1),
  creatorId: z.string().min(1),
  sourceUrl: z.string().url()
});
export type MediaRequest = z.infer<typeof MediaRequest>;

export type DeliveryPlan = MediaRequest & {
  bucket: "control" | "treatment";
  processingJob: { id: string; state: "queued" };
  delivery: { creatorId: string; assetId: string; sourceUrl: string };
};

export function planDelivery(input: MediaRequest, flagValue: unknown): DeliveryPlan {
  const bucket = flagValue === true || flagValue === "treatment" ? "treatment" : "control";
  return {
    ...input,
    bucket,
    processingJob: { id: `process-${input.assetId}`, state: "queued" },
    delivery: { creatorId: input.creatorId, assetId: input.assetId, sourceUrl: input.sourceUrl }
  };
}

export async function assignMedia(client: InfraiClient, raw: unknown): Promise<DeliveryPlan> {
  const input = MediaRequest.parse(raw);
  const [flagValue] = await Promise.all([client.getValue(input.flagKey, input.userId), client.getUser(input.userId)]);
  return planDelivery(input, flagValue);
}
