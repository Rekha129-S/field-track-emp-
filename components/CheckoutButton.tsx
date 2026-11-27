"use client";

import { usePortal } from "@/context/PortalContext";
import { Camera, ImagePlus, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_IMAGE_SIZE = 4 * 1024 * 1024;

export function CheckoutButton({
  children,
  className,
  disabled = false,
}: {
  children: ReactNode;
  className: string;
  disabled?: boolean;
}) {
  const { pending, checkOut } = usePortal();
  const [open, setOpen] = useState(false);
  const [photos, setPhotos] = useState<File[]>([]);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const previews = useMemo(() => photos.map((photo) => URL.createObjectURL(photo)), [photos]);
  const busy = pending === "check-out";

  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  function close() {
    if (busy) return;
    setOpen(false);
    setPhotos([]);
    setError("");
  }

  function addPhotos(files: FileList | null) {
    if (!files) return;
    const selected = Array.from(files);
    const invalid = selected.find((file) => !IMAGE_TYPES.has(file.type) || file.size > MAX_IMAGE_SIZE || file.size === 0);
    if (invalid) {
      setError(
        !IMAGE_TYPES.has(invalid.type)
          ? "Choose a JPEG, PNG, WebP, or GIF image."
          : "Each image must be between 1 byte and 4 MB.",
      );
    } else {
      setError("");
    }
    const accepted = selected.filter((file) => IMAGE_TYPES.has(file.type) && file.size > 0 && file.size <= MAX_IMAGE_SIZE);
    if (accepted.length > 0) setPhotos((current) => [...current, ...accepted]);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function submit() {
    if (photos.length === 0) {
      setError("Add at least one photo to check out.");
      return;
    }
    if (await checkOut(photos)) {
      setOpen(false);
      setPhotos([]);
      setError("");
    }
  }

  return (
    <>
      <button
        type="button"
        className={className}
        disabled={disabled || pending !== null}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {children}
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="checkout-photo-title"
            className="max-h-[90vh] w-full overflow-y-auto rounded-t-[28px] bg-white p-5 shadow-2xl sm:max-w-lg sm:rounded-[28px] sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-700">Shift wrap-up</p>
                <h2 id="checkout-photo-title" className="mt-1 text-xl font-bold text-ink">Add checkout photos</h2>
                <p className="mt-1 text-sm text-slate-500">At least one photo is required to finish your shift.</p>
              </div>
              <button
                type="button"
                onClick={close}
                disabled={busy}
                aria-label="Close photo upload"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              capture="environment"
              multiple
              className="sr-only"
              onChange={(event) => addPhotos(event.currentTarget.files)}
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
              className="mt-5 flex min-h-24 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/60 px-4 py-4 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50 disabled:opacity-60"
            >
              {photos.length ? <ImagePlus size={22} /> : <Camera size={22} />}
              {photos.length ? "Add more photos" : "Take a photo or choose from gallery"}
              <span className="text-[11px] font-medium text-slate-500">JPEG, PNG, WebP or GIF · up to 4 MB each</span>
            </button>

            {photos.length > 0 ? (
              <div className="mt-4">
                <p className="mb-2 text-xs font-semibold text-slate-600">{photos.length} photo{photos.length === 1 ? "" : "s"} selected</p>
                <div className="grid grid-cols-3 gap-2">
                  {photos.map((photo, index) => (
                    <div key={`${photo.name}-${photo.lastModified}-${index}`} className="relative aspect-square overflow-hidden rounded-xl bg-slate-100">
                      <img src={previews[index]} alt={photo.name} className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setPhotos((current) => current.filter((_, photoIndex) => photoIndex !== index))}
                        disabled={busy}
                        aria-label={`Remove ${photo.name}`}
                        className="absolute right-1.5 top-1.5 grid h-8 w-8 place-items-center rounded-full bg-slate-950/75 text-white shadow disabled:opacity-50"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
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
                disabled={photos.length === 0 || busy}
                className="rounded-xl bg-[#12a879] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0f956b] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? "Uploading…" : "Upload & check out"}
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </>
  );
}
