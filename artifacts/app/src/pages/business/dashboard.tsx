import { DashboardLayout } from "@/components/layout";
import { useGetMyProfile, getGetMyProfileQueryKey, useGetMyAnalytics, getGetMyAnalyticsQueryKey, useGetMySubscription, getGetMySubscriptionQueryKey, useGetMyShareLink, getGetMyShareLinkQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, Copy, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export default function BusinessDashboard() {
  const { data: profile } = useGetMyProfile({ query: { queryKey: getGetMyProfileQueryKey() } });
  const { data: analytics } = useGetMyAnalytics({ period: "week" }, { query: { queryKey: getGetMyAnalyticsQueryKey({ period: "week" }) } });
  const { data: subscription } = useGetMySubscription({ query: { queryKey: getGetMySubscriptionQueryKey() } });
  const { data: shareLink } = useGetMyShareLink({ query: { queryKey: getGetMyShareLinkQueryKey() } });
  const { toast } = useToast();

  const handleCopyLink = () => {
    if (shareLink?.url) {
      navigator.clipboard.writeText(shareLink.url);
      toast({
        title: "Link copied",
        description: "Booking link copied to clipboard.",
      });
    }
  };

  const showSubWarning = subscription?.status === "expired" || subscription?.status === "revoked" || (subscription?.status === "trial" && (subscription.daysRemaining || 0) < 3);

  return (
    <DashboardLayout role="business_owner">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground mt-1">Overview of your business performance.</p>
          </div>
          {shareLink?.url && (
            <Button onClick={handleCopyLink} variant="outline" data-testid="button-copy-share-link">
              <Copy className="w-4 h-4 mr-2" />
              Copy Booking Link
            </Button>
          )}
        </div>

        {showSubWarning && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Subscription Attention Needed</AlertTitle>
            <AlertDescription>
              {subscription?.status === "trial" 
                ? `Your trial expires in ${subscription.daysRemaining} days. Please activate your subscription.` 
                : "Your subscription has expired or been revoked. Please renew to continue using all features."}
            </AlertDescription>
          </Alert>
        )}

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Today's Revenue</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">KES {analytics?.todayRevenue?.toLocaleString() || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Appointments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics?.totalAppointments || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Bookings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics?.pendingAppointments || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics?.completedAppointments || 0}</div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="col-span-4">
            <CardHeader>
              <CardTitle>Revenue (Last 7 Days)</CardTitle>
            </CardHeader>
            <CardContent className="pl-2">
              {/* Minimal bar chart representation */}
              <div className="h-[200px] flex items-end gap-2 px-4 pb-4 pt-8">
                {analytics?.dailyRevenue?.map((day, i) => {
                  const maxRev = Math.max(...(analytics.dailyRevenue?.map(d => d.revenue) || [1]));
                  const height = maxRev > 0 ? (day.revenue / maxRev) * 100 : 0;
                  return (
                    <div key={day.date} className="flex-1 flex flex-col items-center gap-2 group relative">
                      <div className="absolute -top-8 opacity-0 group-hover:opacity-100 transition-opacity bg-popover text-popover-foreground text-xs p-1 rounded shadow-sm">
                        KES {day.revenue}
                      </div>
                      <div 
                        className="w-full bg-primary/20 hover:bg-primary transition-colors rounded-t-sm"
                        style={{ height: `${Math.max(height, 2)}%` }}
                      />
                      <div className="text-xs text-muted-foreground truncate w-full text-center">
                        {new Date(day.date).toLocaleDateString(undefined, { weekday: 'short' })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
          
          <Card className="col-span-3">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">Manage your business operations efficiently.</p>
              {/* Add some quick action buttons if needed */}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
