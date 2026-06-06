import { DashboardLayout } from "@/components/layout";
import {
  useListMyAppointments,
  getListMyAppointmentsQueryKey,
  useListBusinesses,
  getListBusinessesQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { Calendar, Clock, Building2 } from "lucide-react";

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-blue-100 text-blue-800",
  completed: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};

export default function ClientDashboard() {
  const [, setLocation] = useLocation();
  const { data: appointments, isLoading: apptLoading } = useListMyAppointments(
    undefined,
    { query: { queryKey: getListMyAppointmentsQueryKey() } },
  );
  const { data: businesses } = useListBusinesses(undefined, {
    query: { queryKey: getListBusinessesQueryKey() },
  });

  const upcoming = appointments?.filter(
    (a) => a.status === "pending" || a.status === "confirmed",
  ) ?? [];

  return (
    <DashboardLayout role="client">
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Your upcoming appointments and favourite businesses.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Upcoming</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{upcoming.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total Bookings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{appointments?.length ?? 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Completed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {appointments?.filter((a) => a.status === "completed").length ?? 0}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Upcoming Appointments</CardTitle>
            </CardHeader>
            <CardContent>
              {apptLoading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-16 bg-muted animate-pulse rounded-md" />
                  ))}
                </div>
              ) : upcoming.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Calendar className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">No upcoming appointments</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() => setLocation("/")}
                    data-testid="button-find-business"
                  >
                    Find a Business
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {upcoming.slice(0, 5).map((appt) => (
                    <div
                      key={appt.id}
                      className="flex items-center justify-between p-3 rounded-md border bg-card"
                      data-testid={`card-appointment-${appt.id}`}
                    >
                      <div className="flex flex-col gap-0.5">
                        <p className="font-medium text-sm">{appt.serviceName}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Building2 className="w-3 h-3" />
                          {appt.businessName}
                        </p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {appt.date} at {appt.startTime}
                        </p>
                      </div>
                      <Badge
                        className={statusColors[appt.status ?? "pending"]}
                        data-testid={`status-appointment-${appt.id}`}
                      >
                        {appt.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Discover Businesses</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {(businesses ?? []).slice(0, 5).map((biz) => (
                  <div
                    key={biz.id}
                    className="flex items-center justify-between p-3 rounded-md border bg-card"
                    data-testid={`card-business-${biz.id}`}
                  >
                    <div>
                      <p className="font-medium text-sm">{biz.name}</p>
                      <p className="text-xs text-muted-foreground capitalize">
                        {biz.category}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setLocation(`/book/${biz.id}`)}
                      data-testid={`button-book-${biz.id}`}
                    >
                      Book
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
