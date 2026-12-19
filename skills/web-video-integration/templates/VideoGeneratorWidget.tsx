"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

type JobStatus = "idle" | "submitting" | "queued" | "processing" | "completed" | "failed" | "cancelled";

const CAMERA_PRESETS = [
  { id: "slow-push-in", label: "Slow Push-In", phrase: "smooth motorized dolly push-in along the Z-axis, gentle ease-in-out curve" },
  { id: "orbital-arc", label: "Orbital Arc", phrase: "gimbal-stabilized orbital arc sweeping smoothly around centered subject, fixed radius" },
  { id: "crane-up", label: "Crane Up", phrase: "smooth vertical crane rise with subtle downward pitch keeping subject anchored" },
  { id: "fpv-drone-sweep", label: "FPV Drone Sweep", phrase: "agile cinematic FPV drone fly-through with banked curve, shallow horizon roll" },
  { id: "dolly-zoom", label: "Dolly Zoom", phrase: "cinematic dolly zoom (counter-zoom), subject scale stays locked while background expands" },
  { id: "macro-glide", label: "Macro Glide", phrase: "100mm macro lens gliding millimetres above surface texture, shallow depth of field" },
  { id: "static-living", label: "Static Living", phrase: "locked-off tripod shot, zero camera drift, subtle living subject motion only" },
] as const;

const ASPECT_RATIOS = ["16:9", "9:16", "1:1", "21:9"] as const;

export interface VideoGeneratorWidgetProps {
  /** Verified, server-allowlisted model path configured on your backend. */
  modelPath: string;
  generateEndpoint?: string;
  statusEndpointBase?: string;
  className?: string;
}

/**
 * Interactive website AI video widget talking strictly to your server-side proxy routes:
 * - POST /api/video/generate -> { requestId }
 * - GET /api/video/[requestId] -> { requestId, status, videoUrl?, error? }
 * - DELETE /api/video/[requestId] -> cancels queued jobs
 */
export function VideoGeneratorWidget({
  modelPath,
  generateEndpoint = "/api/video/generate",
  statusEndpointBase = "/api/video",
  className = "",
}: VideoGeneratorWidgetProps) {
  const [prompt, setPrompt] = useState("");
  const [cameraId, setCameraId] = useState<(typeof CAMERA_PRESETS)[number]["id"]>("slow-push-in");
  const [aspectRatio, setAspectRatio] = useState<(typeof ASPECT_RATIOS)[number]>("16:9");
  const [imageUrl, setImageUrl] = useState("");
  const [status, setStatus] = useState<JobStatus>("idle");
  const [requestId, setRequestId] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopPolling();
  }, [stopPolling]);

  const pollJob = useCallback(
    (id: string, delayMs = 2000) => {
      stopPolling();
      const controller = new AbortController();
      abortRef.current = controller;

      pollTimerRef.current = setTimeout(async () => {
        try {
          const res = await fetch(`${statusEndpointBase}/${encodeURIComponent(id)}`, {
            signal: controller.signal,
            cache: "no-store",
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error ?? `Status check failed (${res.status}).`);
          }

          if (data.status === "completed") {
            setVideoUrl(data.videoUrl ?? null);
            setStatus("completed");
            stopPolling();
            return;
          }
          if (data.status === "failed") {
            setError(data.error ?? "Video generation failed.");
            setStatus("failed");
            stopPolling();
            return;
          }
          if (data.status === "cancelled") {
            setStatus("cancelled");
            stopPolling();
            return;
          }

          setStatus(data.status === "queued" ? "queued" : "processing");
          pollJob(id, Math.min(delayMs + 1500, 6000));
        } catch (err) {
          if (controller.signal.aborted) return;
          setError(err instanceof Error ? err.message : "Unable to check job status.");
          setStatus("failed");
          stopPolling();
        }
      }, delayMs);
    },
    [statusEndpointBase, stopPolling]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed || status === "submitting" || status === "queued" || status === "processing") {
      return;
    }

    stopPolling();
    setError(null);
    setVideoUrl(null);
    setStatus("submitting");

    const preset = CAMERA_PRESETS.find((c) => c.id === cameraId);
    const compiledPrompt = preset ? `${trimmed}. Camera: ${preset.phrase}.` : trimmed;

    try {
      const res = await fetch(generateEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: compiledPrompt,
          modelPath,
          aspectRatio,
          ...(imageUrl.trim() ? { imageUrl: imageUrl.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.requestId) {
        throw new Error(data.error ?? `Generation request failed (${res.status}).`);
      }
      setRequestId(data.requestId);
      setStatus("queued");
      pollJob(data.requestId, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start generation.");
      setStatus("failed");
    }
  };

  const handleCancel = async () => {
    if (!requestId) return;
    stopPolling();
    try {
      const res = await fetch(`${statusEndpointBase}/${encodeURIComponent(requestId)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Job could not be cancelled (it may already be running).");
        return;
      }
      setStatus("cancelled");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cancel failed.");
    }
  };

  const busy = status === "submitting" || status === "queued" || status === "processing";

  return (
    <div className={`w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-950/90 p-6 text-slate-100 ${className}`}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-300">
            Subject &amp; Scene Action
          </label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={3}
            maxLength={1200}
            required
            placeholder="A matte black wireless headphone resting on dark slate, cool cyan rim light, subtle mist..."
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              Camera Motion Preset
            </label>
            <select
              value={cameraId}
              onChange={(e) => setCameraId(e.target.value as typeof cameraId)}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
            >
              {CAMERA_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              Aspect Ratio
            </label>
            <select
              value={aspectRatio}
              onChange={(e) => setAspectRatio(e.target.value as typeof aspectRatio)}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
            >
              {ASPECT_RATIOS.map((ratio) => (
                <option key={ratio} value={ratio}>
                  {ratio}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-300">
            Reference Image URL (optional, for image-to-video)
          </label>
          <input
            type="url"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://example.com/start-frame.jpg"
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={busy || !prompt.trim()}
            className="rounded-full bg-cyan-400 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Generating..." : "Generate Video"}
          </button>

          {busy && requestId && (
            <button
              type="button"
              onClick={handleCancel}
              className="rounded-full border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800"
            >
              Cancel
            </button>
          )}

          {status !== "idle" && (
            <span className="text-xs uppercase tracking-wider text-slate-400">
              Status: {status}
            </span>
          )}
        </div>
      </form>

      {error && (
        <p className="mt-4 rounded-xl border border-rose-800/60 bg-rose-950/40 px-3.5 py-2.5 text-sm text-rose-200">
          {error}
        </p>
      )}

      {videoUrl && status === "completed" && (
        <div className="mt-5 space-y-2">
          <video
            src={videoUrl}
            controls
            autoPlay
            muted
            loop
            playsInline
            className="w-full rounded-xl border border-slate-800 bg-black"
          />
          <a
            href={videoUrl}
            download
            target="_blank"
            rel="noreferrer"
            className="inline-block text-xs font-medium text-cyan-400 hover:underline"
          >
            Open / Download Video
          </a>
        </div>
      )}
    </div>
  );
}
