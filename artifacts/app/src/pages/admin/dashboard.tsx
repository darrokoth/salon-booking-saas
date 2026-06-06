import { DashboardLayout } from "@/components/layout";
import { useGetAdminStats, getGetAdminStatsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2, Users, Calendar, TrendingUp, CheckCircle, Clock } from "lucide-react";

export default function AdminDashboard() {
  const { data: stats, isLoading } = useGetAdminStats({
    query: { queryKey: getGetAdminStatsQueryKey() },
  });

  const statCards = [
    {
      label: "Total Businesses",
      value: stats?.totalBusinesses ?? 0,
      icon: Building2,
      color: "text-blue-600",
    },
    {
      label: "Active Subscriptions",
      value: stats?.activeSubscriptions ?? 0,
      icon: CheckCircle,
      color: "text-green-600",
    },
    {
      label: "On Trial",
      value: stats?.trialBusinesses ?? 0,
      icon: Clock,
      color: "text-yellow-600",
    },
    {
      label: "Expired / Revoked",
      value: stats?.expiredSubscriptions ?? 0,
      icon: TrendingUp,
      color: "text-red-600",
    },
    {
      label: "Total Clients",
      value: stats?.totalClients ?? 0,
      icon: Users,
      color: "text-purple-600",
    },
    {
      label: "Total Appointments",
      value: stats?.totalAppointments ?? 0,
      icon: Calendar,
      color: "text-indigo-600",
    },
  ];

  return (
    <DashboardLayout role="admin">
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Platform-wide statistics and overview.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <Card key={card.label} data-testid={`card-stat-${card.label.toLowerCase().replace(/\s+/g, "-")}`}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {card.label}
                  </CardTitle>
                  <Icon className={`w-5 h-5 ${card.color}`} />
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <div className="h-8 w-16 bg-muted animate-pulse rounded" />
                  ) : (
                    <div className="text-3xl font-bold">{card.value.toLocaleString()}</div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {stats && (
          <Card>
            <CardHeader>
              <CardTitle>Platform Revenue</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-primary">
                KES {stats.platformRevenue?.toLocaleString() ?? 0}
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                Total revenue processed through the platform.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
