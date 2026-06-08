import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCircle2, Clock, X, Loader2 } from "lucide-react";
import { apiClient } from "@/lib/api";
import { Dropdown } from "@/components/ui/dropdown";
import { Badge } from "@/components/ui/badge";

export interface NotificationRow {
  id: string;
  tenantId: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

export function NotificationPanel() {
  const qc = useQueryClient();

  const { data: notifications, isLoading } = useQuery<NotificationRow[]>({
    queryKey: ["notifications"],
    queryFn: () => apiClient.get<NotificationRow[]>("/notifications"),
    refetchInterval: 30000, // Poll every 30s as a fallback to realtime
  });

  const markRead = useMutation({
    mutationFn: (id: string) => apiClient.post(`/notifications/${id}/read`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const unreadCount = notifications?.filter((n) => !n.isRead).length ?? 0;

  return (
    <Dropdown
      trigger={
        <div
          className="relative grid h-9 w-9 place-items-center rounded-lg text-muted-foreground transition hover:bg-secondary hover:text-foreground cursor-pointer"
          aria-label="Notifications"
          role="button"
          tabIndex={0}
        >
          <Bell className="h-[18px] w-[18px]" />
          {unreadCount > 0 && (
            <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-primary" />
          )}
        </div>
      }
      align="end"
      className="w-80 p-0"
    >
      {() => (
        <div className="flex flex-col">
          <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
            <h3 className="font-semibold tracking-tight">Notifications</h3>
            {unreadCount > 0 && (
              <Badge tone="default" className="text-[10px]">{unreadCount} new</Badge>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {isLoading && (
              <div className="flex justify-center p-6 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            )}
            {!isLoading && (!notifications || notifications.length === 0) && (
              <div className="flex flex-col items-center justify-center p-8 text-center">
                <Bell className="mb-2 h-8 w-8 text-muted-foreground/30" />
                <p className="text-sm font-medium">All caught up!</p>
                <p className="text-xs text-muted-foreground">No new notifications right now.</p>
              </div>
            )}
            {!isLoading && notifications && notifications.length > 0 && (
              <div className="flex flex-col divide-y divide-border/50">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`relative flex gap-3 p-4 transition hover:bg-slate-50/50 ${!n.isRead ? "bg-indigo-50/30" : ""}`}
                  >
                    {!n.isRead && (
                      <span className="absolute left-1.5 top-5 h-1.5 w-1.5 rounded-full bg-indigo-600" />
                    )}
                    <div className="flex-1 space-y-1">
                      <p className="text-sm font-medium leading-none">{n.title}</p>
                      <p className="text-xs text-muted-foreground line-clamp-2">{n.message}</p>
                      <p className="text-[10px] text-muted-foreground/70">
                        {new Date(n.createdAt).toLocaleDateString("en-IN", {
                          month: "short", day: "numeric", hour: "2-digit", minute: "2-digit"
                        })}
                      </p>
                    </div>
                    {!n.isRead && (
                      <button
                        onClick={() => markRead.mutate(n.id)}
                        disabled={markRead.isPending}
                        className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-indigo-400 hover:bg-indigo-100 hover:text-indigo-700 transition"
                        title="Mark as read"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Dropdown>
  );
}
