import { DashboardLayout } from "@/components/layout";
import { useGetMyProfile, getGetMyProfileQueryKey, useListBusinessAppointments, getListBusinessAppointmentsQueryKey, useUpdateAppointmentStatus } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";

export default function BusinessAppointments() {
  const { data: profile } = useGetMyProfile({ query: { queryKey: getGetMyProfileQueryKey() } });
  const businessId = profile?.businessId;
  const { data: appointments } = useListBusinessAppointments(businessId as number, { 
    query: { 
      enabled: !!businessId,
      queryKey: getListBusinessAppointmentsQueryKey(businessId as number) 
    } 
  });

  const queryClient = useQueryClient();
  const updateStatus = useUpdateAppointmentStatus();

  const handleUpdateStatus = (appointmentId: number, status: "pending" | "confirmed" | "completed" | "cancelled") => {
    updateStatus.mutate(
      { appointmentId, data: { status } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListBusinessAppointmentsQueryKey(businessId as number) });
        }
      }
    );
  };

  const statusColors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-500",
    confirmed: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-500",
    completed: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-500",
    cancelled: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-500",
  };

  return (
    <DashboardLayout role="business_owner">
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Appointments</h1>
          <p className="text-muted-foreground mt-1">Manage your bookings and schedule.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Appointments</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {appointments?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      No appointments found.
                    </TableCell>
                  </TableRow>
                ) : (
                  appointments?.map((apt) => (
                    <TableRow key={apt.id}>
                      <TableCell className="font-medium">
                        {format(new Date(apt.date), "MMM d, yyyy")} <br />
                        <span className="text-muted-foreground font-normal">{apt.startTime}</span>
                      </TableCell>
                      <TableCell>{apt.clientName || "Unknown Client"}</TableCell>
                      <TableCell>
                        {apt.serviceName}
                        <br />
                        <span className="text-muted-foreground font-normal">KES {apt.servicePrice}</span>
                      </TableCell>
                      <TableCell>
                        <Badge className={statusColors[apt.status] || ""} variant="outline">
                          {apt.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {apt.status === "pending" && (
                            <>
                              <Button size="sm" onClick={() => handleUpdateStatus(apt.id, "confirmed")} data-testid={`btn-confirm-${apt.id}`}>
                                Confirm
                              </Button>
                              <Button size="sm" variant="destructive" onClick={() => handleUpdateStatus(apt.id, "cancelled")} data-testid={`btn-cancel-${apt.id}`}>
                                Cancel
                              </Button>
                            </>
                          )}
                          {apt.status === "confirmed" && (
                            <Button size="sm" onClick={() => handleUpdateStatus(apt.id, "completed")} data-testid={`btn-complete-${apt.id}`}>
                              Complete
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
