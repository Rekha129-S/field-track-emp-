"use client";

import { AreaField, GhostButton, PrimaryButton, TextField } from "@/components/ui";
import { uploadFile } from "@/lib/api";
import type { Distributor, DistributorInput } from "@/lib/types";
import { FormEvent, useState } from "react";

const EMPTY: DistributorInput = {
  code: "",
  name: "",
  profileImage: "",
  mobile: "",
  landline: "",
  address: "",
  city: "",
  email: "",
  additionalInfo: "",
};

export function DistributorForm({
  initial,
  pending,
  onSave,
  onCancel,
}: {
  initial?: Distributor;
  pending: boolean;
  onSave: (input: DistributorInput) => Promise<boolean>;
  onCancel?: () => void;
}) {
  const [values, setValues] = useState<DistributorInput>(initial ? {
    code: initial.code,
    name: initial.name,
    profileImage: initial.profileImage,
    mobile: initial.mobile,
    landline: initial.landline,
    address: initial.address,
    city: initial.city,
    email: initial.email,
    additionalInfo: initial.additionalInfo,
  } : EMPTY);
  const [image, setImage] = useState<File | null>(null);
  const [error, setError] = useState("");

  function update<K extends keyof DistributorInput>(key: K, value: DistributorInput[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    let profileImage = values.profileImage ?? "";
    if (image) {
      if (!image.type.startsWith("image/")) {
        setError("Choose an image for the distributor profile.");
        return;
      }
      if (image.size === 0 || image.size > 4 * 1024 * 1024) {
        setError("The profile image must be between 1 byte and 4 MB.");
        return;
      }
      try {
        profileImage = (await uploadFile(image)).url;
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not upload the profile image.");
        return;
      }
    }
    if (await onSave({ ...values, profileImage })) setImage(null);
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Distributor name" value={values.name} onChange={(event) => update("name", event.target.value)} required maxLength={120} />
        <TextField label="Unique distributor ID" value={values.code ?? ""} onChange={(event) => update("code", event.target.value)} placeholder="Generated if left blank" maxLength={32} />
        <TextField label="Mobile" type="tel" value={values.mobile} onChange={(event) => update("mobile", event.target.value)} required maxLength={30} />
        <TextField label="Landline" type="tel" value={values.landline} onChange={(event) => update("landline", event.target.value)} maxLength={30} />
        <TextField label="City" value={values.city} onChange={(event) => update("city", event.target.value)} required maxLength={80} />
        <TextField label="Email" type="email" value={values.email} onChange={(event) => update("email", event.target.value)} maxLength={160} />
      </div>
      <TextField label="Address" value={values.address} onChange={(event) => update("address", event.target.value)} required maxLength={240} />
      <AreaField label="Additional information" value={values.additionalInfo} onChange={(event) => update("additionalInfo", event.target.value)} maxLength={1000} />
      <label className="block text-sm">
        <span className="mb-1.5 block font-medium text-slate-600">Profile image</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={(event) => setImage(event.currentTarget.files?.[0] ?? null)}
          className="block w-full text-sm text-slate-600"
        />
        {values.profileImage ? <span className="mt-1 block text-xs text-slate-500">A profile image is already saved.</span> : null}
      </label>
      {error ? <p role="alert" className="text-sm text-rose-600">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <PrimaryButton type="submit" disabled={pending}>
          {pending ? "Saving…" : initial ? "Save changes" : "Add distributor"}
        </PrimaryButton>
        {onCancel ? <GhostButton type="button" onClick={onCancel} disabled={pending}>Cancel</GhostButton> : null}
      </div>
    </form>
  );
}
