import { DashboardLayout } from "@/components/layout";
import {
  useListMyAppointments,
  getListMyAppointmentsQueryKey,
  useUpdateAppointmentStatus,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { Calendar, Clock, Building2 } from "lucide-react";

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-blue-100 text-blue-800",
  completed: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};

export default function ClientAppointments() {
  const queryClient = useQueryClient();
  const { data: appointments, isLoading } = useListMyAppointments(undefined, {
    query: { queryKey: getListMyAppointmentsQueryKey() },
  });
  const updateStatus = useUpdateAppointmentStatus();

  const handleCancel = (appointmentId: number) => {
    if (!confirm("Cancel this appointment?")) return;
    updateStatus.mutate(
      { appointmentId, data: { status: "cancelled" } },
      {
        onSuccess: () =>
          queryClient.invalidateQueries({
            queryKey: getListMyAppointmentsQueryKey(),
          }),
      },
    );
  };

  return (
    <DashboardLayout role="client">
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Appointments</h1>
          <p className="text-muted-foreground mt-1">
            All your booking history in one place.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Appointments</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-20 bg-muted animate-pulse rounded-md" />
                ))}
              </div>
            ) : !appointments?.length ? (
              <div className="text-center py-12 text-muted-foreground">
                <Calendar className="w-10 h-10 mx-auto mb-3 opacity-40" />
                <p>No appointments yet. Book a service to get started.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {appointments.map((appt) => (
                  <div
                    key={appt.id}
                    className="flex items-center justify-between p-4 rounded-lg border bg-card"
                    data-testid={`card-appointment-${appt.id}`}
                  >
                    <div className="flex flex-col gap-1">
                      <p className="font-semibold">{appt.serviceName}</p>
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5" />
                        {appt.businessName}
                      </p>
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {appt.date} at {appt.startTime}
                      </p>
                      {appt.servicePrice != null && (
                        <p className="text-sm font-medium text-primary">
                          KES {appt.servicePrice.toLocaleString()}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge
                        className={statusColors[appt.status ?? "pending"]}
                        data-testid={`status-appointment-${appt.id}`}
                      >
                        {appt.status}
                      </Badge>
                      {(appt.status === "pending" || appt.status === "confirmed") && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-destructive border-destructive/30 hover:bg-destructive/10"
                          onClick={() => handleCancel(appt.id!)}
                          data-testid={`button-cancel-${appt.id}`}
                        >
                          Cancel
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
