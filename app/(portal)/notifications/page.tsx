"use client";

import { Card, PageTitle, PrimaryButton } from "@/components/ui";
import { usePortal } from "@/context/PortalContext";
import { formatDateTime, notificationAllowed } from "@/lib/format";

export default function NotificationsPage() {
  const { data, unread, pending, markNotification, markAllNotifications } = usePortal();
  if (!data) return null;
  const items = data.notifications.filter((item) => notificationAllowed(item.kind, data.profile));

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <PageTitle title="Notifications" subtitle={unread ? `${unread} unread` : "You are all caught up."} />
        <PrimaryButton type="button" onClick={() => void markAllNotifications()} disabled={unread === 0 || pending !== null}>
          Mark all read
        </PrimaryButton>
      </div>
      <div className="space-y-3">
        {items.length === 0 ? <Card><p className="text-sm text-slate-500">No notifications yet.</p></Card> : null}
        {items.map((item) => (
          <Card key={item.id} className={item.read ? "" : "bg-brand-soft"}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{item.kind}</p>
                <h3 className="font-semibold text-ink">{item.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{item.body}</p>
                <p className="mt-2 text-xs text-slate-500">{formatDateTime(item.createdAt)}</p>
              </div>
              {!item.read ? (
                <button type="button" className="shrink-0 text-sm font-semibold text-brand" onClick={() => void markNotification(item.id)} disabled={pending !== null}>
                  Mark read
                </button>
              ) : (
                <span className="text-xs font-medium text-slate-400">Read</span>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
