import { asCoord } from "../format";
import type { LatLng } from "../types";

export function readLatLng(body: Record<string, unknown>): LatLng | null {
  const lat = asCoord(body.lat);
  const lng = asCoord(body.lng);
  if (lat == null || lng == null) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    throw new Error("That location is not valid.");
  }
  return { lat, lng };
}

export async function reverseGeocode(lat: number, lng: number) {
  const fallback = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`;
    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "FieldTrackEmployeePortal/1.0 (employee location share)",
      },
    });
    if (!res.ok) return fallback;
    const data = (await res.json()) as { display_name?: string };
    return data.display_name || fallback;
  } catch {
    return fallback;
  }
}
