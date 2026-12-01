"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/i18n/client";
import {
  clampCropRect,
  cropImageForAI,
  FULL_CROP,
  loadImageBlob,
  nextQuarterTurn,
  renderRotatedPreview,
  type CropRect,
  type QuarterTurns,
} from "@/lib/downscale-image";

type Handle = "move" | "nw" | "ne" | "sw" | "se";

const MIN_SIZE = 0.12;

const PRESETS: { key: "full" | "upper" | "lower" | "shoes"; rect: CropRect }[] = [
  { key: "full", rect: FULL_CROP },
  { key: "upper", rect: { x: 0.08, y: 0.04, width: 0.84, height: 0.52 } },
  { key: "lower", rect: { x: 0.1, y: 0.44, width: 0.8, height: 0.52 } },
  { key: "shoes", rect: { x: 0.12, y: 0.72, width: 0.76, height: 0.26 } },
];

/**
 * Mobile-first touch/mouse image cropper & 90° rotator modal.
 * Supports free corner resizing, box dragging, 90° clockwise rotation, and 1-tap full-body presets.
 */
export function ImageCropperModal({
  src,
  sourceBlob,
  initialRect,
  onCancel,
  onConfirm,
}: {
  /** Preview URL (object URL or signed URL). */
  src: string;
  /** Optional local File/Blob to crop directly without re-fetching `src`. */
  sourceBlob?: Blob;
  /** Optional initial crop box (defaults to slight inset; pass `FULL_CROP` for newly replaced photos). */
  initialRect?: CropRect;
  onCancel: () => void;
  onConfirm: (croppedBlob: Blob) => void | Promise<void>;
}) {
  const t = useT();
  const C = t.cropper;
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    handle: Handle;
    startX: number;
    startY: number;
    startRect: CropRect;
    stageW: number;
    stageH: number;
  } | null>(null);

  const [rect, setRect] = useState<CropRect>(initialRect ?? { x: 0.05, y: 0.05, width: 0.9, height: 0.9 });
  const [turns, setTurns] = useState<QuarterTurns>(0);
  const [previewUrl, setPreviewUrl] = useState<string>(src);
  const [rotating, setRotating] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cachedBlobRef = useRef<Blob | null>(sourceBlob ?? null);

  async function resolveSourceBlob(): Promise<Blob> {
    if (cachedBlobRef.current) return cachedBlobRef.current;
    const blob = await loadImageBlob(src);
    cachedBlobRef.current = blob;
    return blob;
  }

  // Revoke any generated rotated preview URL on change or unmount.
  const previewUrlRef = useRef(previewUrl);
  useEffect(() => {
    const prev = previewUrlRef.current;
    previewUrlRef.current = previewUrl;
    if (prev !== src && prev !== previewUrl) {
      URL.revokeObjectURL(prev);
    }
  }, [previewUrl, src]);
  useEffect(
    () => () => {
      if (previewUrlRef.current !== src) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    },
    [src],
  );

  function startDrag(handle: Handle, e: React.PointerEvent) {
    e.preventDefault();
    e.stopPropagation();
    const box = stageRef.current?.getBoundingClientRect();
    if (!box || box.width === 0 || box.height === 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      handle,
      startX: e.clientX,
      startY: e.clientY,
      startRect: rect,
      stageW: box.width,
      stageH: box.height,
    };
  }

  function onDragMove(e: React.PointerEvent) {
    const d = dragRef.current;
    if (!d) return;
    const dx = (e.clientX - d.startX) / d.stageW;
    const dy = (e.clientY - d.startY) / d.stageH;
    const s = d.startRect;

    if (d.handle === "move") {
      setRect(clampCropRect({ x: s.x + dx, y: s.y + dy, width: s.width, height: s.height }, MIN_SIZE));
      return;
    }

    let left = s.x;
    let top = s.y;
    let right = s.x + s.width;
    let bottom = s.y + s.height;

    if (d.handle === "nw" || d.handle === "sw") {
      left = Math.min(right - MIN_SIZE, Math.max(0, s.x + dx));
    }
    if (d.handle === "ne" || d.handle === "se") {
      right = Math.max(left + MIN_SIZE, Math.min(1, s.x + s.width + dx));
    }
    if (d.handle === "nw" || d.handle === "ne") {
      top = Math.min(bottom - MIN_SIZE, Math.max(0, s.y + dy));
    }
    if (d.handle === "sw" || d.handle === "se") {
      bottom = Math.max(top + MIN_SIZE, Math.min(1, s.y + s.height + dy));
    }

    setRect({ x: left, y: top, width: right - left, height: bottom - top });
  }

  function endDrag() {
    dragRef.current = null;
  }

  async function handleRotate() {
    if (rotating || applying) return;
    setError(null);
    const next = nextQuarterTurn(turns);
    if (next === 0) {
      setTurns(0);
      setPreviewUrl(src);
      setRect(FULL_CROP);
      return;
    }
    setRotating(true);
    try {
      const source = await resolveSourceBlob();
      const blob = await renderRotatedPreview(source, next);
      const url = URL.createObjectURL(blob);
      setTurns(next);
      setPreviewUrl(url);
      // Reset to full frame so users who only want to fix orientation can tap Apply right away.
      setRect(FULL_CROP);
    } catch (err) {
      setError(err instanceof Error ? err.message : C.failed);
    } finally {
      setRotating(false);
    }
  }

  async function handleApply() {
    setError(null);
    setApplying(true);
    try {
      const source = await resolveSourceBlob();
      const blob = await cropImageForAI(source, rect, turns);
      await onConfirm(blob);
    } catch (err) {
      setError(err instanceof Error ? err.message : C.failed);
      setApplying(false);
    }
  }

  const busy = applying || rotating;
  const pct = (v: number) => `${(v * 100).toFixed(3)}%`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={C.title}
      className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className="min-h-10 rounded-lg px-2 text-sm text-white/80 active:text-white disabled:opacity-40"
        >
          {C.cancel}
        </button>
        <p className="text-sm font-semibold">{C.title}</p>
        <button
          type="button"
          disabled={busy}
          onClick={handleApply}
          className="min-h-10 rounded-xl bg-white px-3.5 text-sm font-semibold text-black active:opacity-80 disabled:opacity-40"
        >
          {applying ? C.applying : C.apply}
        </button>
      </div>

      {/* Quick full-body presets + 90° rotate */}
      <div className="flex flex-wrap items-center justify-center gap-2 px-4 pb-3">
        {PRESETS.map((p) => (
          <button
            key={p.key}
            type="button"
            disabled={busy}
            onClick={() => setRect(p.rect)}
            className="min-h-9 rounded-full border border-white/25 bg-white/10 px-3 text-xs font-medium text-white active:bg-white/20 disabled:opacity-40"
          >
            {C.presets[p.key]}
          </button>
        ))}
        <button
          type="button"
          disabled={busy}
          onClick={handleRotate}
          className="min-h-9 rounded-full border border-white/35 bg-white/15 px-3 text-xs font-semibold text-white active:bg-white/25 disabled:opacity-40"
        >
          ↻ {C.rotate}
        </button>
      </div>

      {/* Interactive crop stage */}
      <div className="flex flex-1 items-center justify-center overflow-hidden px-4 py-2">
        <div ref={stageRef} className="relative inline-block touch-none select-none">
          {/* eslint-disable-next-line @next/next/no-img-element -- interactive crop preview */}
          <img
            src={previewUrl}
            alt=""
            draggable={false}
            className="pointer-events-none block max-h-[60dvh] max-w-[90vw] select-none"
          />

          {/* Dimmed regions outside the crop box */}
          <div className="pointer-events-none absolute inset-x-0 top-0 bg-black/60" style={{ height: pct(rect.y) }} />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/60"
            style={{ top: pct(rect.y + rect.height) }}
          />
          <div
            className="pointer-events-none absolute left-0 bg-black/60"
            style={{ top: pct(rect.y), height: pct(rect.height), width: pct(rect.x) }}
          />
          <div
            className="pointer-events-none absolute right-0 bg-black/60"
            style={{ top: pct(rect.y), height: pct(rect.height), left: pct(rect.x + rect.width) }}
          />

          {/* Draggable crop window */}
          <div
            onPointerDown={(e) => startDrag("move", e)}
            onPointerMove={onDragMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className="absolute cursor-move border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.4)]"
            style={{
              left: pct(rect.x),
              top: pct(rect.y),
              width: pct(rect.width),
              height: pct(rect.height),
            }}
          >
            {/* Subtle 3x3 gridlines */}
            <div className="pointer-events-none absolute inset-y-0 left-1/3 w-px bg-white/30" />
            <div className="pointer-events-none absolute inset-y-0 left-2/3 w-px bg-white/30" />
            <div className="pointer-events-none absolute inset-x-0 top-1/3 h-px bg-white/30" />
            <div className="pointer-events-none absolute inset-x-0 top-2/3 h-px bg-white/30" />

            {/* 4 corner handles (generous 40px touch target) */}
            {(["nw", "ne", "sw", "se"] as const).map((corner) => (
              <div
                key={corner}
                onPointerDown={(e) => startDrag(corner, e)}
                onPointerMove={onDragMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                className={`absolute size-10 touch-none ${
                  corner === "nw"
                    ? "-top-5 -left-5 cursor-nwse-resize"
                    : corner === "ne"
                      ? "-top-5 -right-5 cursor-nesw-resize"
                      : corner === "sw"
                        ? "-bottom-5 -left-5 cursor-nesw-resize"
                        : "-right-5 -bottom-5 cursor-nwse-resize"
                }`}
              >
                <span
                  className={`pointer-events-none absolute block size-4 border-white ${
                    corner === "nw"
                      ? "top-4 left-4 border-t-4 border-l-4"
                      : corner === "ne"
                        ? "top-4 right-4 border-t-4 border-r-4"
                        : corner === "sw"
                          ? "bottom-4 left-4 border-b-4 border-l-4"
                          : "right-4 bottom-4 border-r-4 border-b-4"
                  }`}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer hint / error */}
      <div className="px-5 py-3 text-center">
        {error ? (
          <p role="alert" className="text-sm text-rose-300">
            {error}
          </p>
        ) : (
          <p className="text-xs text-white/70">{C.hint}</p>
        )}
      </div>
    </div>
  );
}
