import { z } from "zod";

const Envelope = z.object({
  ok: z.boolean(),
  data: z.unknown().optional(),
  error: z.record(z.unknown()).nullable().optional(),
  metadata: z.record(z.unknown()).optional()
});

export class InfraiError extends Error {
  code: string;
  status: number;
  constructor(code: string, status: number) {
    super(code);
    this.code = code;
    this.status = status;
  }
}

export class InfraiClient {
  private key: string;
  private baseUrl = "https://api.infrai.cc";

  constructor(key: string) {
    this.key = key;
  }

  async call(path: string): Promise<unknown> {
    let delay = 250;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const response = await fetch(`${this.baseUrl}${path}`, {
        method: "GET",
        headers: { Authorization: `Bearer ${this.key}` }
      });
      const parsed = Envelope.safeParse(await response.json());
      if (!parsed.success) throw new InfraiError("INVALID_ARGUMENT", response.status);
      const envelope = parsed.data;
      if (!envelope.ok) {
        const code = typeof envelope.error?.code === "string" ? envelope.error.code : "REQUEST_REJECTED";
        if (response.status === 429 && attempt < 3) {
          const retryAfter = Number(response.headers.get("retry-after"));
          await new Promise((resolve) => setTimeout(resolve, Number.isFinite(retryAfter) ? retryAfter * 1000 : delay));
          delay *= 2;
          continue;
        }
        throw new InfraiError(code, response.status);
      }
      if (response.status >= 500) throw new InfraiError("UPSTREAM_RESPONSE", response.status);
      return envelope.data;
    }
    throw new InfraiError("REQUEST_REJECTED", 429);
  }

  getValue(flagKey: string, userId: string): Promise<unknown> {
    return this.call(`/v1/flags/get_value/${encodeURIComponent(flagKey)}?user_id=${encodeURIComponent(userId)}`);
  }

  getUser(userId: string): Promise<unknown> {
    return this.call(`/v1/auth/user/get/${encodeURIComponent(userId)}`);
  }
}
