import { DashboardLayout } from "@/components/layout";
import {
  useListMyAppointments,
  getListMyAppointmentsQueryKey,
  useCreateReview,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Star } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

function StarRating({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          onMouseEnter={() => setHovered(n)}
          onMouseLeave={() => setHovered(0)}
          className="transition-colors"
          data-testid={`star-${n}`}
        >
          <Star
            className={`w-6 h-6 ${
              n <= (hovered || value)
                ? "fill-yellow-400 text-yellow-400"
                : "text-muted-foreground"
            }`}
          />
        </button>
      ))}
    </div>
  );
}

export default function ClientReviews() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: appointments, isLoading } = useListMyAppointments(
    { status: "completed" },
    { query: { queryKey: getListMyAppointmentsQueryKey({ status: "completed" }) } },
  );
  const createReview = useCreateReview();

  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const handleSubmit = (appt: { id?: number | null; businessId?: number | null }) => {
    if (!appt.businessId) return;
    createReview.mutate(
      {
        businessId: appt.businessId,
        data: { rating, comment, appointmentId: appt.id ?? undefined },
      },
      {
        onSuccess: () => {
          toast({ title: "Review submitted", description: "Thank you for your feedback!" });
          setReviewingId(null);
          setRating(5);
          setComment("");
          queryClient.invalidateQueries({
            queryKey: getListMyAppointmentsQueryKey({ status: "completed" }),
          });
        },
      },
    );
  };

  return (
    <DashboardLayout role="client">
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reviews</h1>
          <p className="text-muted-foreground mt-1">
            Leave reviews for your completed appointments.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Completed Appointments</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-16 bg-muted animate-pulse rounded-md" />
                ))}
              </div>
            ) : !appointments?.length ? (
              <div className="text-center py-12 text-muted-foreground">
                <Star className="w-10 h-10 mx-auto mb-3 opacity-40" />
                <p>No completed appointments to review yet.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {appointments.map((appt) => (
                  <div
                    key={appt.id}
                    className="p-4 rounded-lg border bg-card"
                    data-testid={`card-review-${appt.id}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-semibold">{appt.serviceName}</p>
                        <p className="text-sm text-muted-foreground">
                          {appt.businessName} · {appt.date}
                        </p>
                      </div>
                      {reviewingId !== appt.id ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setReviewingId(appt.id!)}
                          data-testid={`button-review-${appt.id}`}
                        >
                          Leave Review
                        </Button>
                      ) : null}
                    </div>

                    {reviewingId === appt.id && (
                      <div className="mt-4 space-y-3 border-t pt-4">
                        <StarRating value={rating} onChange={setRating} />
                        <Textarea
                          placeholder="Write your review..."
                          value={comment}
                          onChange={(e) => setComment(e.target.value)}
                          rows={3}
                          data-testid="input-review-comment"
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleSubmit(appt)}
                            disabled={createReview.isPending}
                            data-testid="button-submit-review"
                          >
                            Submit Review
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setReviewingId(null)}
                            data-testid="button-cancel-review"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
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
