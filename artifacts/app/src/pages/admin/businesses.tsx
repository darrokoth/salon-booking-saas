import { DashboardLayout } from "@/components/layout";
import {
  useAdminListBusinesses,
  getAdminListBusinessesQueryKey,
  useAdminToggleSubscription,
  useAdminDeleteBusiness,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { Building2, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const statusColors: Record<string, string> = {
  trial: "bg-yellow-100 text-yellow-800",
  active: "bg-green-100 text-green-800",
  expired: "bg-red-100 text-red-800",
  revoked: "bg-gray-100 text-gray-700",
};

export default function AdminBusinesses() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: businesses, isLoading } = useAdminListBusinesses({
    query: { queryKey: getAdminListBusinessesQueryKey() },
  });
  const toggleSubscription = useAdminToggleSubscription();
  const deleteBusiness = useAdminDeleteBusiness();

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: getAdminListBusinessesQueryKey() });

  const handleToggle = (
    businessId: number,
    currentStatus: string | null | undefined,
  ) => {
    const newStatus = currentStatus === "revoked" ? "active" : "revoked";
    toggleSubscription.mutate(
      { businessId, data: { status: newStatus } },
      {
        onSuccess: () => {
          toast({ title: "Subscription updated" });
          invalidate();
        },
      },
    );
  };

  const handleDelete = (businessId: number, name: string) => {
    if (
      !confirm(
        `Permanently delete "${name}"? This cannot be undone.`,
      )
    )
      return;
    deleteBusiness.mutate(
      { businessId },
      {
        onSuccess: () => {
          toast({ title: "Business deleted" });
          invalidate();
        },
      },
    );
  };

  return (
    <DashboardLayout role="admin">
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">All Businesses</h1>
          <p className="text-muted-foreground mt-1">
            Manage subscriptions and business accounts.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Businesses ({businesses?.length ?? 0})</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-16 bg-muted animate-pulse rounded-md" />
                ))}
              </div>
            ) : !businesses?.length ? (
              <div className="text-center py-12 text-muted-foreground">
                <Building2 className="w-10 h-10 mx-auto mb-3 opacity-40" />
                <p>No businesses registered yet.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 px-3 font-medium text-muted-foreground">Business</th>
                      <th className="text-left py-2 px-3 font-medium text-muted-foreground">Owner</th>
                      <th className="text-left py-2 px-3 font-medium text-muted-foreground">Appointments</th>
                      <th className="text-left py-2 px-3 font-medium text-muted-foreground">Revenue</th>
                      <th className="text-left py-2 px-3 font-medium text-muted-foreground">Status</th>
                      <th className="text-left py-2 px-3 font-medium text-muted-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {businesses.map((biz) => (
                      <tr
                        key={biz.id}
                        className="border-b last:border-0 hover:bg-muted/30 transition-colors"
                        data-testid={`row-business-${biz.id}`}
                      >
                        <td className="py-3 px-3">
                          <div>
                            <p className="font-medium">{biz.name}</p>
                            <p className="text-xs text-muted-foreground capitalize">
                              {biz.category}
                            </p>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <p className="text-muted-foreground">{(biz as any).ownerName ?? "—"}</p>
                          <p className="text-xs text-muted-foreground">{(biz as any).ownerEmail ?? ""}</p>
                        </td>
                        <td className="py-3 px-3 text-muted-foreground">
                          {(biz as any).appointmentCount ?? 0}
                        </td>
                        <td className="py-3 px-3 font-medium">
                          KES {((biz as any).totalRevenue ?? 0).toLocaleString()}
                        </td>
                        <td className="py-3 px-3">
                          <Badge
                            className={statusColors[biz.subscriptionStatus ?? "trial"]}
                            data-testid={`status-business-${biz.id}`}
                          >
                            {biz.subscriptionStatus}
                          </Badge>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleToggle(biz.id!, biz.subscriptionStatus)}
                              disabled={toggleSubscription.isPending}
                              data-testid={`button-toggle-${biz.id}`}
                            >
                              {biz.subscriptionStatus === "revoked" ? "Restore" : "Revoke"}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-destructive border-destructive/30 hover:bg-destructive/10"
                              onClick={() => handleDelete(biz.id!, biz.name!)}
                              disabled={deleteBusiness.isPending}
                              data-testid={`button-delete-${biz.id}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
