"use client";

import { usePortal } from "@/context/PortalContext";
import type { AttendanceInput } from "@/lib/types";
import { Camera, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_IMAGE_SIZE = 4 * 1024 * 1024;
const DEFAULT_ATTENDANCE_INPUT: AttendanceInput = {
  workType: "field_work",
  workingArea: "city",
  travelMode: "private",
  remarks: "",
};

type CaptureResult = { dataUrl: string | null; error: string | null };
type CameraBridgeWindow = Window & {
  ReactNativeWebView?: { postMessage: (message: string) => void };
  __fieldTrackSelfieResult?: (requestId: string, dataUrl: string | null, error: string | null) => void;
};

function fileFromDataUrl(dataUrl: string) {
  const match = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) throw new Error("The camera returned an unsupported image.");
  const binary = atob(match[2]);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new File([bytes], "check-in-selfie.jpg", { type: match[1] });
}

export function CheckInButton({
  children,
  className,
  disabled = false,
  attendanceInput = DEFAULT_ATTENDANCE_INPUT,
}: {
  children: ReactNode;
  className: string;
  disabled?: boolean;
  attendanceInput?: AttendanceInput;
}) {
  const { pending, toast, dismissToast, checkIn } = usePortal();
  const [open, setOpen] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [cameraState, setCameraState] = useState<"idle" | "starting" | "ready">("idle");
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nativeRequestId = useRef<string | null>(null);
  const nativeResponses = useRef(new Map<string, (result: CaptureResult) => void>());
  const preview = useMemo(() => (photo ? URL.createObjectURL(photo) : ""), [photo]);
  const busy = pending === "check-in";

  useEffect(() => {
    const bridgeWindow = window as CameraBridgeWindow;
    bridgeWindow.__fieldTrackSelfieResult = (requestId, dataUrl, captureError) => {
      const resolve = nativeResponses.current.get(requestId);
      if (!resolve) return;
      nativeResponses.current.delete(requestId);
      resolve({ dataUrl, error: captureError });
    };
    return () => {
      delete bridgeWindow.__fieldTrackSelfieResult;
      nativeResponses.current.forEach((resolve) => resolve({ dataUrl: null, error: null }));
      nativeResponses.current.clear();
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  useEffect(() => {
    if (!cameraStream || !videoRef.current) return;
    videoRef.current.srcObject = cameraStream;
    void videoRef.current.play().catch((cause: unknown) => {
      setError(cause instanceof Error ? cause.message : "Could not start the camera preview.");
    });
  }, [cameraStream]);

  useEffect(() => {
    if (open && toast?.kind === "err") setError(toast.text);
  }, [open, toast]);

  function stopWebCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraStream(null);
    setCameraState("idle");
  }

  function acceptPhoto(selected: File) {
    if (!IMAGE_TYPES.has(selected.type)) {
      setPhoto(null);
      setError("The camera must return a JPEG, PNG, WebP, or GIF image.");
    } else if (selected.size === 0 || selected.size > MAX_IMAGE_SIZE) {
      setPhoto(null);
      setError("The selfie must be between 1 byte and 4 MB.");
    } else {
      setPhoto(selected);
      setError("");
    }
  }

  function close() {
    if (busy) return;
    const requestId = nativeRequestId.current;
    const bridgeWindow = window as CameraBridgeWindow;
    if (requestId) {
      bridgeWindow.ReactNativeWebView?.postMessage(JSON.stringify({ type: "fieldtrack:selfie-cancel", requestId }));
      nativeResponses.current.get(requestId)?.({ dataUrl: null, error: null });
      nativeRequestId.current = null;
    }
    stopWebCamera();
    setOpen(false);
    setPhoto(null);
    setError("");
  }

  async function startCamera() {
    setError("");
    setCameraState("starting");
    const bridgeWindow = window as CameraBridgeWindow;

    if (bridgeWindow.ReactNativeWebView) {
      const requestId = `selfie-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      nativeRequestId.current = requestId;
      const response = new Promise<CaptureResult>((resolve) => {
        const timeout = window.setTimeout(
          () => resolve({ dataUrl: null, error: "The camera did not respond. Please try again." }),
          60_000,
        );
        nativeResponses.current.set(requestId, (result) => {
          window.clearTimeout(timeout);
          resolve(result);
        });
      });
      try {
        bridgeWindow.ReactNativeWebView.postMessage(JSON.stringify({ type: "fieldtrack:selfie-request", requestId }));
      } catch {
        nativeResponses.current.delete(requestId);
        nativeRequestId.current = null;
        setCameraState("idle");
        setError("Could not open the phone camera.");
        return;
      }
      const result = await response;
      nativeRequestId.current = null;
      setCameraState("idle");
      if (result.error) {
        setError(result.error);
      } else if (result.dataUrl) {
        try {
          acceptPhoto(fileFromDataUrl(result.dataUrl));
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : "Could not read the selfie.");
        }
      }
      return;
    }

    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setCameraState("idle");
      setError("Camera access requires HTTPS. On a phone, open FieldTrack in Expo Go; on this computer, use localhost.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { exact: "user" } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraStream(stream);
      setCameraState("ready");
    } catch (cause) {
      setCameraState("idle");
      setError(cause instanceof Error ? cause.message : "Could not open the front camera.");
    }
  }

  function captureWebSelfie() {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      setError("The camera is still starting. Try again in a moment.");
      return;
    }
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const context = canvas.getContext("2d");
    if (!context) {
      setError("Could not capture an image from the camera.");
      return;
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) {
        setError("Could not capture an image from the camera.");
        return;
      }
      acceptPhoto(new File([blob], "check-in-selfie.jpg", { type: "image/jpeg" }));
      stopWebCamera();
    }, "image/jpeg", 0.78);
  }

  async function submit() {
    if (!photo) {
      setError("Take a selfie before checking in.");
      return;
    }
    if (await checkIn(photo, attendanceInput)) {
      stopWebCamera();
      setOpen(false);
      setPhoto(null);
      setError("");
    } else {
      setError("Check-in failed. Review the error above and try again.");
    }
  }

  return (
    <>
      <button
        type="button"
        className={className}
        disabled={disabled || pending !== null}
        aria-haspopup="dialog"
        onClick={() => {
          dismissToast();
          setError("");
          setOpen(true);
          void startCamera();
        }}
      >
        {children}
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="checkin-selfie-title"
            className="max-h-[90vh] w-full overflow-y-auto rounded-t-[28px] bg-white p-5 shadow-2xl sm:max-w-lg sm:rounded-[28px] sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-700">Shift start</p>
                <h2 id="checkin-selfie-title" className="mt-1 text-xl font-bold text-ink">Take a check-in selfie</h2>
                <p className="mt-1 text-sm text-slate-500">A live front-camera selfie is required before checking in.</p>
              </div>
              <button
                type="button"
                onClick={close}
                disabled={busy}
                aria-label="Close selfie capture"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            {cameraStream ? (
              <div className="mt-4 overflow-hidden rounded-2xl bg-slate-950">
                <video ref={videoRef} autoPlay playsInline muted className="aspect-[3/4] max-h-[45vh] w-full object-cover" />
              </div>
            ) : null}
            <button
              type="button"
              onClick={() => void startCamera()}
              disabled={busy || cameraState !== "idle"}
              className="mt-5 flex min-h-24 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/60 px-4 py-4 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50 disabled:opacity-60"
            >
              <Camera size={22} />
              {cameraState === "starting" ? "Opening camera…" : cameraState === "ready" ? "Camera is ready" : photo ? "Retake selfie" : "Open front camera"}
              <span className="text-[11px] font-medium text-slate-500">Camera capture only · up to 4 MB</span>
            </button>
            {cameraStream ? (
              <button
                type="button"
                onClick={captureWebSelfie}
                disabled={busy}
                className="mt-3 w-full rounded-xl bg-emerald-100 px-4 py-3 text-sm font-semibold text-emerald-900 disabled:opacity-60"
              >
                Capture selfie
              </button>
            ) : null}

            {photo ? (
              <div className="relative mx-auto mt-4 aspect-square w-36 overflow-hidden rounded-xl bg-slate-100">
                <img src={preview} alt="Check-in selfie preview" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setPhoto(null)}
                  disabled={busy}
                  aria-label="Remove selfie"
                  className="absolute right-1.5 top-1.5 grid h-8 w-8 place-items-center rounded-full bg-slate-950/75 text-white shadow disabled:opacity-50"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ) : null}

            {error ? <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button type="button" onClick={close} disabled={busy} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 disabled:opacity-50">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void submit()}
                disabled={!photo || busy}
                className="rounded-xl bg-[#12a879] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0f956b] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? "Checking in…" : "Check In"}
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </>
  );
}
