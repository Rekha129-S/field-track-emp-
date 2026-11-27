"use client";

import { LocationMap } from "@/components/LocationMap";
import { Card, PageTitle, PrimaryButton } from "@/components/ui";
import { usePortal } from "@/context/PortalContext";
import { currentPoint, formatDateTime } from "@/lib/format";

export default function LocationPage() {
  const { data, pending, tracking, workingHoursOpen, shareLocation, saveProfile, today } = usePortal();
  if (!data) return null;
  const point = currentPoint(data.attendance, data.locations);
  const onShift = Boolean(today?.checkIn && !today.checkOut);
  const sharing = data.profile.locationSharing;
  const last = data.locations[0];

  return (
    <div>
      <PageTitle
        title="My Location"
        subtitle={
          !sharing
            ? "Location sharing is off. Start sharing to send GPS updates during your shift."
            : !onShift
            ? "Check in to start live tracking. Tracking runs from 09:30 to 18:30."
            : !workingHoursOpen
              ? "Live tracking pauses outside 09:30–18:30 and resumes during working hours."
              : tracking === "blocked"
                ? "You are checked in, but location is blocked. Allow it in your browser or phone settings to resume live tracking."
                : "Live tracking is on for this shift. Your position updates as you move."
        }
      />
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-semibold text-ink">{onShift && tracking === "live" ? "Live location" : point ? "Latest location" : "No location shared yet"}</p>
            <p className="text-sm text-slate-500">{point?.address || "Allow location access and share your position."}</p>
            <p className="mt-1 text-xs text-slate-400">
              {sharing ? "Sharing on" : "Sharing off"}
              {last ? ` · Last update ${formatDateTime(last.sharedAt)}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <PrimaryButton type="button" onClick={() => void saveProfile({ locationSharing: !sharing })} disabled={pending !== null}>
              {sharing ? "Stop sharing" : "Start sharing"}
            </PrimaryButton>
            <PrimaryButton
              type="button"
              onClick={() => void shareLocation()}
              disabled={pending !== null || !onShift || !workingHoursOpen || !sharing}
            >
              {pending === "share-location" ? "Sharing…" : "Share live location"}
            </PrimaryButton>
          </div>
        </div>
        <div className="h-[420px] overflow-hidden rounded-2xl">
          <LocationMap lat={point?.lat ?? 12.9716} lng={point?.lng ?? 77.5946} label={point ? "You are here" : "Set your location"} />
        </div>
      </Card>
      <Card className="mt-4">
        <h3 className="font-semibold text-ink">Location history</h3>
        <ul className="mt-3 divide-y divide-slate-100">
          {data.locations.length === 0 ? <li className="py-4 text-sm text-slate-500">No locations shared yet.</li> : null}
          {data.locations.map((location) => (
            <li key={location.id} className="py-3 text-sm">
              <p className="font-medium text-ink">{location.address}</p>
              <p className="text-slate-500">
                {formatDateTime(location.sharedAt)} · {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
              </p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
