import { useLocation } from "wouter";
import { useAuth } from "@workspace/replit-auth-web";
import { useSetMyRole, useListBusinesses, getListBusinessesQueryKey, useGetMyProfile, getGetMyProfileQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2, User } from "lucide-react";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

export default function Onboarding() {
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const [, setLocation] = useLocation();
  const setRole = useSetMyRole();
  const queryClient = useQueryClient();

  const { data: profile, isLoading: isProfileLoading } = useGetMyProfile({
    query: { 
      enabled: isAuthenticated,
      queryKey: getGetMyProfileQueryKey()
    }
  });

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      setLocation("/");
    }
  }, [isAuthenticated, isAuthLoading, setLocation]);

  useEffect(() => {
    if (profile?.role) {
      if (profile.role === "admin") setLocation("/admin/dashboard");
      else if (profile.role === "business_owner") setLocation("/business/dashboard");
      else setLocation("/client/dashboard");
    }
  }, [profile, setLocation]);

  const handleSelectRole = (role: "business_owner" | "client") => {
    setRole.mutate(
      { data: { role } },
      {
        onSuccess: (updatedProfile) => {
          queryClient.setQueryData(getGetMyProfileQueryKey(), updatedProfile);
          if (role === "business_owner") {
            setLocation("/business/settings"); // Go setup business
          } else {
            setLocation("/client/dashboard");
          }
        }
      }
    );
  };

  if (isAuthLoading || isProfileLoading || profile?.role) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-6">
      <div className="max-w-4xl w-full">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold mb-4">Welcome to BookFlow</h1>
          <p className="text-muted-foreground text-lg">How will you be using the platform?</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Card 
            className="cursor-pointer hover:border-primary transition-colors hover:shadow-md"
            onClick={() => handleSelectRole("business_owner")}
            data-testid="card-role-business"
          >
            <CardHeader>
              <div className="w-12 h-12 bg-primary/10 text-primary rounded-xl flex items-center justify-center mb-4">
                <Building2 className="w-6 h-6" />
              </div>
              <CardTitle>I'm a Business Owner</CardTitle>
              <CardDescription>
                Manage your appointments, team, inventory, and interact with your clients.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" variant="outline" disabled={setRole.isPending}>
                Set up my business
              </Button>
            </CardContent>
          </Card>

          <Card 
            className="cursor-pointer hover:border-primary transition-colors hover:shadow-md"
            onClick={() => handleSelectRole("client")}
            data-testid="card-role-client"
          >
            <CardHeader>
              <div className="w-12 h-12 bg-primary/10 text-primary rounded-xl flex items-center justify-center mb-4">
                <User className="w-6 h-6" />
              </div>
              <CardTitle>I'm a Client</CardTitle>
              <CardDescription>
                Discover services, book appointments, and manage your bookings.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" variant="outline" disabled={setRole.isPending}>
                Start booking
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
