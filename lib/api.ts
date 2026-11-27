export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const isFormData = typeof FormData !== "undefined" && init?.body instanceof FormData;
  const res = await fetch(path, {
    ...init,
    headers: {
      ...(init?.body && !isFormData ? { "Content-Type": "application/json" } : {}),
      ...(init?.headers || {}),
    },
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    const error = new Error(data.error || "Request failed") as Error & { status?: number };
    error.status = res.status;
    throw error;
  }
  return data as T;
}

export async function uploadFile(file: File) {
  const body = new FormData();
  body.set("file", file);
  const res = await fetch("/api/uploads", { method: "POST", body });
  const data = (await res.json().catch(() => ({}))) as { error?: string; url?: string; name?: string };
  if (!res.ok || !data.url || !data.name) throw new Error(data.error || "Upload failed.");
  return { url: data.url, name: data.name };
}

export type GeoPoint = { lat: number; lng: number };

type NativeLocationWindow = Window & {
  ReactNativeWebView?: { postMessage: (message: string) => void };
  __fieldTrackLocationResult?: (
    requestId: string,
    lat: number | null,
    lng: number | null,
    error: string | null,
  ) => void;
};

const nativeLocationResponses = new Map<
  string,
  { resolve: (position: GeoPoint) => void; reject: (error: Error) => void; timeout: number }
>();

const geoOptions: PositionOptions = { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 };

function geoError(error: GeolocationPositionError) {
  if (error.code === error.PERMISSION_DENIED) {
    return new Error("Location access is blocked in this browser. Allow Location for this site in its browser settings, then try again.");
  }
  if (error.code === error.TIMEOUT) {
    return new Error("Could not find your position. Turn on GPS and try again.");
  }
  return new Error("Turn on location services, then try again.");
}

function requestNativePosition() {
  const bridgeWindow = window as NativeLocationWindow;
  const bridge = bridgeWindow.ReactNativeWebView;
  if (!bridge) return Promise.reject(new Error("The phone location bridge is unavailable. Reopen FieldTrack in Expo Go."));

  const requestId = `location-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return new Promise<GeoPoint>((resolve, reject) => {
    bridgeWindow.__fieldTrackLocationResult = (responseId, lat, lng, error) => {
      const pending = nativeLocationResponses.get(responseId);
      if (!pending) return;
      window.clearTimeout(pending.timeout);
      nativeLocationResponses.delete(responseId);
      if (error) {
        pending.reject(new Error(error));
      } else if (typeof lat !== "number" || !Number.isFinite(lat) || typeof lng !== "number" || !Number.isFinite(lng)) {
        pending.reject(new Error("The phone returned an invalid location. Try again."));
      } else {
        pending.resolve({ lat, lng });
      }
    };

    const timeout = window.setTimeout(() => {
      nativeLocationResponses.delete(requestId);
      reject(new Error("Phone location did not respond. Keep FieldTrack open and try again."));
    }, 30000);
    nativeLocationResponses.set(requestId, { resolve, reject, timeout });
    try {
      bridge.postMessage(JSON.stringify({ type: "fieldtrack:location-request", requestId }));
    } catch (error) {
      window.clearTimeout(timeout);
      nativeLocationResponses.delete(requestId);
      reject(error instanceof Error ? error : new Error("Could not request phone location."));
    }
  });
}

export function hasNativeLocationBridge() {
  return typeof window !== "undefined" && Boolean((window as NativeLocationWindow).ReactNativeWebView);
}

export function requirePosition() {
  if (hasNativeLocationBridge()) {
    return requestNativePosition();
  }
  if (typeof window !== "undefined" && !window.isSecureContext) {
    return Promise.reject(
      new Error(
        "This HTTP address cannot access GPS. On this laptop, open http://localhost:3000 and allow Location; on a phone, open FieldTrack in Expo Go.",
      ),
    );
  }
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    return Promise.reject(new Error("This browser cannot access location. Open the portal in a browser with location support."));
  }
  return new Promise<GeoPoint>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({ lat: position.coords.latitude, lng: position.coords.longitude }),
      (error) => reject(geoError(error)),
      geoOptions,
    );
  });
}

export function getPosition() {
  return requirePosition().catch(() => null);
}
