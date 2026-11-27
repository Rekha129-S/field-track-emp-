"use client";

import { useEffect, useRef } from "react";
import type { Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => {
    const map: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return map[char];
  });
}

export function LocationMap({
  lat,
  lng,
  label = "You are here",
}: {
  lat: number;
  lng: number;
  label?: string;
}) {
  const nodeRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);

  useEffect(() => {
    let cancelled = false;
    const node = nodeRef.current;
    if (!node) return;

    (async () => {
      const imported = await import("leaflet");
      const leaflet = imported.default;
      if (cancelled || !nodeRef.current) return;
      mapRef.current?.remove();
      const map = leaflet.map(nodeRef.current, { zoomControl: false }).setView([lat, lng], 15);
      leaflet.control.zoom({ position: "topright" }).addTo(map);
      leaflet
        .tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap",
          maxZoom: 19,
        })
        .addTo(map);
      const icon = leaflet.divIcon({
        className: "ft-pin-wrap",
        html: `<div class="ft-pin"><div class="ft-pin-label">${escapeHtml(label)}</div><div class="ft-pin-dot"></div></div>`,
        iconSize: [120, 54],
        iconAnchor: [60, 50],
      });
      leaflet.marker([lat, lng], { icon }).addTo(map);
      mapRef.current = map;
      window.setTimeout(() => map.invalidateSize(), 200);
    })();

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [lat, lng, label]);

  return <div ref={nodeRef} className="h-full w-full" />;
}

export function TeamMap({ markers }: { markers: { lat: number; lng: number; label: string }[] }) {
  const nodeRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const signature = markers.map((marker) => `${marker.lat},${marker.lng},${marker.label}`).join("|");

  useEffect(() => {
    let cancelled = false;
    const node = nodeRef.current;
    if (!node) return;

    (async () => {
      const imported = await import("leaflet");
      const leaflet = imported.default;
      if (cancelled || !nodeRef.current) return;
      mapRef.current?.remove();
      const map = leaflet.map(nodeRef.current, { zoomControl: false }).setView([12.9716, 77.5946], 11);
      leaflet.control.zoom({ position: "topright" }).addTo(map);
      leaflet
        .tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap",
          maxZoom: 19,
        })
        .addTo(map);
      const pins = markers.map((marker) => {
        const icon = leaflet.divIcon({
          className: "ft-pin-wrap",
          html: `<div class="ft-pin"><div class="ft-pin-label">${escapeHtml(marker.label)}</div><div class="ft-pin-dot"></div></div>`,
          iconSize: [120, 54],
          iconAnchor: [60, 50],
        });
        return leaflet.marker([marker.lat, marker.lng], { icon });
      });
      if (pins.length > 0) {
        const group = leaflet.featureGroup(pins).addTo(map);
        map.fitBounds(group.getBounds().pad(0.3));
      }
      mapRef.current = map;
      window.setTimeout(() => map.invalidateSize(), 200);
    })();

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [signature]);

  return <div ref={nodeRef} className="h-full w-full" />;
}
