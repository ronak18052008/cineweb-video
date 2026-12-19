# Provider Patterns & Next.js Proxy Templates

## 1. Multi-Provider Adapter Interface

Keep website UI decoupled from any single video vendor so you can swap Higgsfield, Kling, Veo, or Runway without rewriting frontend code:

```ts
export type VideoJobStatus = "queued" | "processing" | "completed" | "failed" | "cancelled";

export const VALID_ASPECT_RATIOS = ["16:9", "9:16", "1:1", "21:9"] as const;
export type AspectRatio = (typeof VALID_ASPECT_RATIOS)[number];

export interface VideoGenerationInput {
  prompt: string;
  imageUrl?: string;
  aspectRatio: AspectRatio;
  durationSec?: number;
  modelPath: string;
  extra?: Record<string, unknown>;
}

export interface VideoJobState {
  requestId: string;
  status: VideoJobStatus;
  videoUrl?: string;
  posterUrl?: string;
  error?: string;
}

export interface CancelResult {
  cancelled: boolean;
  status: number;
  error?: string;
}

export interface VideoProviderAdapter {
  submit(input: VideoGenerationInput): Promise<{ requestId: string }>;
  getStatus(requestId: string): Promise<VideoJobState>;
  cancel(requestId: string): Promise<CancelResult>;
}
```

## 2. Higgsfield REST Adapter (Server-Side)

Works in Node.js, Next.js App Router, and edge runtimes like Cloudflare Workers with zero Node-only deps:

```ts
const HF_BASE = "https://api.higgsfield.ai";
const SAFE_REQUEST_ID = /^[a-zA-Z0-9_-]{1,128}$/;

function hfHeaders(): HeadersInit {
  const creds = process.env.HF_CREDENTIALS || process.env.HF_KEY;
  if (!creds) {
    throw new Error("Missing HF_CREDENTIALS or HF_KEY environment variable.");
  }
  return {
    Authorization: `Key ${creds}`,
    "Content-Type": "application/json",
  };
}

function formatError(value: unknown, fallback: string): string {
  if (typeof value === "string" && value.trim()) return value;
  if (value && typeof value === "object") return JSON.stringify(value);
  return fallback;
}

function sanitizeModelPath(modelPath: string): string {
  const clean = modelPath.trim().replace(/^\/+/, "");
  if (!clean || clean.includes("..") || !/^[a-zA-Z0-9._/-]+$/.test(clean)) {
    throw new Error("Invalid modelPath format.");
  }
  return clean;
}

export function assertValidRequestId(requestId: string): string {
  const clean = requestId.trim();
  if (!SAFE_REQUEST_ID.test(clean)) {
    throw new Error("Invalid requestId format.");
  }
  return clean;
}

export const higgsfieldRestAdapter: VideoProviderAdapter = {
  async submit(input) {
    const modelPath = sanitizeModelPath(input.modelPath);
    const res = await fetch(`${HF_BASE}/v2/models/${modelPath}`, {
      method: "POST",
      headers: hfHeaders(),
      body: JSON.stringify({
        prompt: input.prompt,
        aspect_ratio: input.aspectRatio,
        ...(input.durationSec ? { duration: input.durationSec } : {}),
        ...(input.imageUrl ? { image_url: input.imageUrl } : {}),
        ...(input.extra ?? {}),
      }),
    });
    if (!res.ok) {
      throw new Error(`Higgsfield submit failed (${res.status}): ${await res.text()}`);
    }
    const data = await res.json();
    const requestId = data.request_id ?? data.id;
    if (!requestId) {
      throw new Error("Higgsfield response missing request_id.");
    }
    return { requestId: String(requestId) };
  },

  async getStatus(requestId) {
    const safeId = assertValidRequestId(requestId);
    const statusRes = await fetch(`${HF_BASE}/requests/${encodeURIComponent(safeId)}/status`, {
      headers: hfHeaders(),
      cache: "no-store",
    });
    if (!statusRes.ok) {
      throw new Error(`Higgsfield status failed (${statusRes.status}): ${await statusRes.text()}`);
    }
    const statusData = await statusRes.json();
    const rawStatus = String(statusData.status ?? "").toLowerCase();

    if (rawStatus === "completed" || rawStatus === "succeeded") {
      const resultRes = await fetch(`${HF_BASE}/requests/${encodeURIComponent(safeId)}/result`, {
        headers: hfHeaders(),
        cache: "no-store",
      });
      if (!resultRes.ok) {
        throw new Error(`Higgsfield result failed (${resultRes.status}): ${await resultRes.text()}`);
      }
      const resultData = await resultRes.json();
      const videoUrl =
        resultData.video?.url ??
        resultData.videos?.[0]?.url ??
        resultData.output?.video_url;
      return { requestId: safeId, status: "completed", videoUrl };
    }

    if (rawStatus === "failed" || rawStatus === "error" || rawStatus === "nsfw") {
      return {
        requestId: safeId,
        status: "failed",
        error: formatError(statusData.error ?? statusData.detail, `Generation ended with status '${rawStatus}'.`),
      };
    }
    if (rawStatus === "cancelled" || rawStatus === "canceled") {
      return { requestId: safeId, status: "cancelled" };
    }
    if (rawStatus === "queued" || rawStatus === "pending") {
      return { requestId: safeId, status: "queued" };
    }
    // Includes "in_progress" / "processing"
    return { requestId: safeId, status: "processing" };
  },

  async cancel(requestId) {
    const safeId = assertValidRequestId(requestId);
    const res = await fetch(`${HF_BASE}/requests/${encodeURIComponent(safeId)}/cancel`, {
      method: "POST",
      headers: hfHeaders(),
    });
    if (res.ok) {
      // Higgsfield returns 200 OK with an empty body on successful cancellation.
      return { cancelled: true, status: res.status };
    }
    let error = `Cancel failed (${res.status}).`;
    try {
      const body = await res.json();
      error = formatError(body.detail ?? body.error, error);
    } catch {
      const text = await res.text().catch(() => "");
      if (text) error = text;
    }
    return { cancelled: false, status: res.status, error };
  },
};
```

## 3. Next.js App Router Proxy Example

### `app/api/video/generate/route.ts`

Configure `HF_ALLOWED_MODELS` as a comma-separated list of exact verified model paths from `https://open.higgsfield.ai/` (for example, `HF_ALLOWED_MODELS="kling-video/v4.0/text-to-video,wan/v2.7/image-to-video"` — always verify current IDs in your console). It fails closed if unset.

```ts
import { NextRequest, NextResponse } from "next/server";
import {
  AspectRatio,
  higgsfieldRestAdapter,
  VALID_ASPECT_RATIOS,
} from "@/lib/video-provider";

const ALLOWED_MODELS = new Set(
  (process.env.HF_ALLOWED_MODELS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
);

function isSafeHttpsUrl(value: unknown): value is string {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const prompt = String(body.prompt ?? "").trim();
  const modelPath = String(body.modelPath ?? "").trim();
  const aspectRatio = String(body.aspectRatio ?? "16:9") as AspectRatio;

  if (!prompt || prompt.length > 1500) {
    return NextResponse.json({ error: "Invalid prompt (1–1500 chars required)." }, { status: 400 });
  }
  if (!ALLOWED_MODELS.has(modelPath)) {
    return NextResponse.json(
      { error: "Model path is not allowlisted. Set HF_ALLOWED_MODELS on the server." },
      { status: 400 }
    );
  }
  if (!VALID_ASPECT_RATIOS.includes(aspectRatio)) {
    return NextResponse.json({ error: "Unsupported aspect ratio." }, { status: 400 });
  }

  let durationSec: number | undefined;
  if (body.durationSec !== undefined) {
    const n = Number(body.durationSec);
    if (!Number.isInteger(n) || n < 1 || n > 30) {
      return NextResponse.json({ error: "durationSec must be an integer between 1 and 30." }, { status: 400 });
    }
    durationSec = n;
  }

  let imageUrl: string | undefined;
  if (body.imageUrl !== undefined && String(body.imageUrl).trim() !== "") {
    if (!isSafeHttpsUrl(body.imageUrl)) {
      return NextResponse.json({ error: "imageUrl must be a valid https:// URL." }, { status: 400 });
    }
    imageUrl = body.imageUrl.trim();
  }

  try {
    const job = await higgsfieldRestAdapter.submit({
      prompt,
      modelPath,
      aspectRatio,
      imageUrl,
      durationSec,
    });
    return NextResponse.json(job, { status: 202 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Submit failed." },
      { status: 502 }
    );
  }
}
```

### `app/api/video/[requestId]/route.ts`

```ts
import { NextRequest, NextResponse } from "next/server";
import { assertValidRequestId, higgsfieldRestAdapter } from "@/lib/video-provider";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ requestId: string }> }
) {
  try {
    const { requestId } = await context.params;
    const safeId = assertValidRequestId(requestId);
    const state = await higgsfieldRestAdapter.getStatus(safeId);
    return NextResponse.json(state);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Status lookup failed.";
    const status = msg.includes("Invalid requestId") ? 400 : 502;
    return NextResponse.json({ error: msg }, { status });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ requestId: string }> }
) {
  try {
    const { requestId } = await context.params;
    const safeId = assertValidRequestId(requestId);
    const result = await higgsfieldRestAdapter.cancel(safeId);
    if (!result.cancelled) {
      return NextResponse.json(
        { cancelled: false, error: result.error ?? "Job could not be cancelled." },
        { status: result.status >= 400 ? result.status : 409 }
      );
    }
    return NextResponse.json({ cancelled: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Cancel failed.";
    const status = msg.includes("Invalid requestId") ? 400 : 502;
    return NextResponse.json({ error: msg }, { status });
  }
}
```

## 4. Storage & Caching Checklist

- Add rate limiting and user authentication before exposing `/api/video/generate` publicly.
- Never hotlink ephemeral generation URLs forever on high-traffic pages. Copy completed assets to durable object storage (Cloudflare R2, S3, GCS, Vercel Blob) with immutable cache headers (`Cache-Control: public, max-age=31536000, immutable`).
- Run `encode-web-video` before promoting a generated clip to a homepage hero or scroll-scrubbed section.
