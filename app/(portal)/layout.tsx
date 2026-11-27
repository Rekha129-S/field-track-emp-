"use client";

import { PortalShell } from "@/components/PortalShell";
import { PortalProvider } from "@/context/PortalContext";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <PortalProvider>
      <PortalShell>{children}</PortalShell>
    </PortalProvider>
  );
}
