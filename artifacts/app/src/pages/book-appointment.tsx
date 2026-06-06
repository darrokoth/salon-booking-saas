import { useParams, useLocation } from "wouter";
import { useAuth } from "@workspace/replit-auth-web";
import {
  useGetBusinessById,
  getGetBusinessByIdQueryKey,
  useListBusinessServices,
  getListBusinessServicesQueryKey,
  useGetAvailableSlots,
  getGetAvailableSlotsQueryKey,
  useBookAppointment,
  getListMyAppointmentsQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Calendar, Clock, MapPin, Star } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function BookAppointment() {
  const { businessId: bizIdStr } = useParams<{ businessId: string }>();
  const businessId = parseInt(bizIdStr ?? "0", 10);
  const [, setLocation] = useLocation();
  const { isAuthenticated, login } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split("T")[0],
  );
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [step, setStep] = useState<"service" | "datetime" | "confirm">("service");

  const { data: business, isLoading: bizLoading } = useGetBusinessById(
    businessId,
    { query: { queryKey: getGetBusinessByIdQueryKey(businessId) } },
  );

  const { data: services } = useListBusinessServices(businessId, {
    query: { queryKey: getListBusinessServicesQueryKey(businessId) },
  });

  const { data: slots, isLoading: slotsLoading } = useGetAvailableSlots(
    { businessId, date: selectedDate, serviceId: selectedServiceId ?? undefined },
    {
      query: {
        enabled: !!selectedServiceId && !!selectedDate && step === "datetime",
        queryKey: getGetAvailableSlotsQueryKey({
          businessId,
          date: selectedDate,
          serviceId: selectedServiceId ?? undefined,
        }),
      },
    },
  );

  const bookAppointment = useBookAppointment();

  const selectedService = services?.find((s) => s.id === selectedServiceId);

  const handleBook = () => {
    if (!isAuthenticated) {
      login();
      return;
    }
    if (!selectedServiceId || !selectedDate || !selectedTime) return;

    bookAppointment.mutate(
      {
        data: {
          businessId,
          serviceId: selectedServiceId,
          date: selectedDate,
          startTime: selectedTime,
          notes: notes || undefined,
        },
      },
      {
        onSuccess: () => {
          toast({
            title: "Appointment booked!",
            description: "The business will confirm your booking shortly.",
          });
          queryClient.invalidateQueries({
            queryKey: getListMyAppointmentsQueryKey(),
          });
          setLocation("/client/appointments");
        },
      },
    );
  };

  if (bizLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!business) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Business not found.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <button
            onClick={() => setLocation("/")}
            className="flex items-center gap-2 text-primary font-bold text-lg"
          >
            <div className="w-5 h-5 rounded bg-primary flex items-center justify-center">
              <div className="w-2.5 h-2.5 bg-primary-foreground rounded-sm" />
            </div>
            BookFlow
          </button>
          {!isAuthenticated && (
            <Button variant="outline" onClick={login} data-testid="button-login">
              Log in to Book
            </Button>
          )}
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="md:col-span-1">
            <Card className="sticky top-24">
              <CardContent className="p-5">
                {business.imageUrl && (
                  <img
                    src={business.imageUrl}
                    alt={business.name ?? "Business"}
                    className="w-full h-32 object-cover rounded-md mb-4"
                  />
                )}
                <h2 className="font-bold text-xl">{business.name}</h2>
                <p className="text-sm text-muted-foreground capitalize mt-1">
                  {business.category}
                </p>
                {business.address && (
                  <p className="text-sm text-muted-foreground flex items-center gap-1 mt-2">
                    <MapPin className="w-3.5 h-3.5" />
                    {business.address}
                  </p>
                )}
                {business.openTime && (
                  <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                    <Clock className="w-3.5 h-3.5" />
                    {business.openTime} – {business.closeTime}
                  </p>
                )}
                {business.averageRating != null && (
                  <p className="text-sm flex items-center gap-1 mt-2">
                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    {Number(business.averageRating).toFixed(1)} ({business.totalReviews} reviews)
                  </p>
                )}
                {business.description && (
                  <p className="text-sm text-muted-foreground mt-3 leading-relaxed">
                    {business.description}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="md:col-span-2 space-y-4">
            {step === "service" && (
              <Card>
                <CardHeader>
                  <CardTitle>Choose a Service</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {(services ?? []).map((svc) => (
                    <button
                      key={svc.id}
                      onClick={() => setSelectedServiceId(svc.id!)}
                      className={`w-full text-left p-4 rounded-lg border transition-colors ${
                        selectedServiceId === svc.id
                          ? "border-primary bg-primary/5"
                          : "border-border hover:bg-muted/50"
                      }`}
                      data-testid={`button-service-${svc.id}`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{svc.name}</p>
                          {svc.description && (
                            <p className="text-sm text-muted-foreground mt-0.5">
                              {svc.description}
                            </p>
                          )}
                          <p className="text-sm text-muted-foreground mt-0.5">
                            {svc.durationMinutes} min
                          </p>
                        </div>
                        <Badge variant="outline" className="text-primary font-semibold shrink-0">
                          KES {Number(svc.price).toLocaleString()}
                        </Badge>
                      </div>
                    </button>
                  ))}
                  <Button
                    className="w-full mt-2"
                    disabled={!selectedServiceId}
                    onClick={() => setStep("datetime")}
                    data-testid="button-next-datetime"
                  >
                    Continue
                  </Button>
                </CardContent>
              </Card>
            )}

            {step === "datetime" && (
              <Card>
                <CardHeader>
                  <CardTitle>Pick a Date & Time</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="date">Date</Label>
                    <input
                      id="date"
                      type="date"
                      value={selectedDate}
                      min={new Date().toISOString().split("T")[0]}
                      onChange={(e) => {
                        setSelectedDate(e.target.value);
                        setSelectedTime(null);
                      }}
                      className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      data-testid="input-date"
                    />
                  </div>

                  <div>
                    <Label>Available Time Slots</Label>
                    {slotsLoading ? (
                      <div className="grid grid-cols-4 gap-2 mt-2">
                        {[...Array(8)].map((_, i) => (
                          <div key={i} className="h-9 bg-muted animate-pulse rounded-md" />
                        ))}
                      </div>
                    ) : !slots?.length ? (
                      <p className="text-sm text-muted-foreground mt-2">
                        No slots available for this date.
                      </p>
                    ) : (
                      <div className="grid grid-cols-4 gap-2 mt-2">
                        {slots.map((slot) => (
                          <button
                            key={slot.time}
                            disabled={!slot.available}
                            onClick={() => setSelectedTime(slot.time ?? null)}
                            className={`py-2 rounded-md text-sm font-medium border transition-colors ${
                              !slot.available
                                ? "opacity-40 cursor-not-allowed bg-muted"
                                : selectedTime === slot.time
                                  ? "bg-primary text-primary-foreground border-primary"
                                  : "hover:bg-muted/70 border-border"
                            }`}
                            data-testid={`button-slot-${slot.time}`}
                          >
                            {slot.time}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="notes">Notes (optional)</Label>
                    <Textarea
                      id="notes"
                      placeholder="Any special requests or notes..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={2}
                      className="mt-1"
                      data-testid="input-notes"
                    />
                  </div>

                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      onClick={() => setStep("service")}
                      data-testid="button-back"
                    >
                      Back
                    </Button>
                    <Button
                      className="flex-1"
                      disabled={!selectedTime}
                      onClick={() => setStep("confirm")}
                      data-testid="button-next-confirm"
                    >
                      Review Booking
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {step === "confirm" && (
              <Card>
                <CardHeader>
                  <CardTitle>Confirm Your Booking</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Business</span>
                      <span className="font-medium">{business.name}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Service</span>
                      <span className="font-medium">{selectedService?.name}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Date</span>
                      <span className="font-medium flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {selectedDate}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Time</span>
                      <span className="font-medium flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {selectedTime}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm border-t pt-2 mt-2">
                      <span className="text-muted-foreground font-medium">Total</span>
                      <span className="font-bold text-primary">
                        KES {Number(selectedService?.price ?? 0).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {!isAuthenticated && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-800">
                      You need to log in to complete your booking.
                    </div>
                  )}

                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      onClick={() => setStep("datetime")}
                      data-testid="button-back-datetime"
                    >
                      Back
                    </Button>
                    <Button
                      className="flex-1"
                      onClick={handleBook}
                      disabled={bookAppointment.isPending}
                      data-testid="button-confirm-booking"
                    >
                      {!isAuthenticated
                        ? "Log in to Book"
                        : bookAppointment.isPending
                          ? "Booking..."
                          : "Confirm Booking"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
