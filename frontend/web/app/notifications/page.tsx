"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/Button";

export default function NotificationsPage() {
  const queryClient = useQueryClient();

  const { data: notifications, isLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api.getNotifications(30),
  });

  const markAllRead = useMutation({
    mutationFn: () => api.markAllNotificationsRead(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const markRead = useMutation({
    mutationFn: (id: string) => api.markNotificationRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });

  return (
    <div className="container-app py-6 md:py-10">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl md:text-3xl font-bold text-fg">اعلان‌ها</h1>
        {notifications && notifications.some((n) => !n.isRead) && (
          <Button size="sm" variant="secondary" onClick={() => markAllRead.mutate()}>
            خواندن همه
          </Button>
        )}
      </div>

      {isLoading ? (
        <p className="text-sm text-fg-muted">بارگذاری…</p>
      ) : notifications && notifications.length > 0 ? (
        <div className="flex flex-col gap-2">
          {notifications.map((n) => (
            <button
              key={n.id}
              onClick={() => !n.isRead && markRead.mutate(n.id)}
              className={`rounded-lg border p-4 text-right transition ${
                n.isRead
                  ? "border-border bg-bg"
                  : "border-accent/30 bg-accent/5 hover:bg-accent/10"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <p className="text-sm font-medium text-fg">{n.title}</p>
                  {n.body && <p className="mt-1 text-xs text-fg-muted">{n.body}</p>}
                  <p className="mt-2 text-xs text-fg-subtle">
                    {new Date(n.createdAt).toLocaleString("fa-IR")}
                  </p>
                </div>
                {!n.isRead && <span className="h-2 w-2 rounded-full bg-accent mt-1" />}
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="rounded-md border border-border bg-bg-elevated p-8 text-center">
          <p className="text-sm text-fg-muted">اعلانی موجود نیست.</p>
        </div>
      )}
    </div>
  );
}
