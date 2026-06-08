import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface LeaveRow {
  id: string;
  fromDate: string;
  toDate: string;
  days: string;
  status: string;
  reason: string | null;
}

const tone: Record<string, "success" | "warning" | "danger" | "default"> = {
  approved: "success",
  pending: "warning",
  rejected: "danger",
  cancelled: "default",
};

export function LeavePage() {
  const mine = useQuery({
    queryKey: ["leave", "mine"],
    queryFn: () => apiClient.get<LeaveRow[]>("/leave/requests/mine"),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Leave</h1>
        <p className="text-sm text-muted-foreground">Your leave requests and balances.</p>
      </div>

      <Card>
        <CardHeader><CardTitle>My requests</CardTitle></CardHeader>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="px-6 py-3 font-medium">From</th>
                <th className="px-6 py-3 font-medium">To</th>
                <th className="px-6 py-3 font-medium">Days</th>
                <th className="px-6 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {mine.data?.length === 0 && (
                <tr><td colSpan={4} className="px-6 py-8 text-center text-muted-foreground">No leave requests.</td></tr>
              )}
              {mine.data?.map((r) => (
                <tr key={r.id} className="border-b last:border-0">
                  <td className="px-6 py-3">{r.fromDate}</td>
                  <td className="px-6 py-3">{r.toDate}</td>
                  <td className="px-6 py-3">{r.days}</td>
                  <td className="px-6 py-3"><Badge tone={tone[r.status] ?? "default"}>{r.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
