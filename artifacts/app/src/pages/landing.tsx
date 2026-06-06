import { Link, useLocation } from "wouter";
import { useAuth } from "@workspace/replit-auth-web";
import { Button } from "@/components/ui/button";
import { useGetMyProfile, getGetMyProfileQueryKey } from "@workspace/api-client-react";
import { useEffect } from "react";

export default function Landing() {
  const { isAuthenticated, login, isLoading: isAuthLoading } = useAuth();
  const [, setLocation] = useLocation();

  const { data: profile, isLoading: isProfileLoading } = useGetMyProfile({
    query: { 
      enabled: isAuthenticated,
      queryKey: getGetMyProfileQueryKey()
    }
  });

  useEffect(() => {
    if (isAuthenticated && profile) {
      if (!profile.role) {
        setLocation("/onboarding");
      } else if (profile.role === "admin") {
        setLocation("/admin/dashboard");
      } else if (profile.role === "business_owner") {
        setLocation("/business/dashboard");
      } else {
        setLocation("/client/dashboard");
      }
    }
  }, [isAuthenticated, profile, setLocation]);

  if (isAuthLoading || (isAuthenticated && isProfileLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="px-6 py-4 flex items-center justify-between border-b">
        <div className="flex items-center gap-2 text-primary font-bold text-xl tracking-tight">
          <div className="w-6 h-6 rounded-md bg-primary flex items-center justify-center">
            <div className="w-3 h-3 bg-primary-foreground rounded-sm" />
          </div>
          BookFlow
        </div>
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={login} data-testid="button-login">Log in</Button>
          <Button onClick={login} data-testid="button-signup">Get Started</Button>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-6 py-24 text-center max-w-4xl mx-auto">
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-foreground mb-8">
          The digital backbone for <span className="text-primary">service businesses.</span>
        </h1>
        <p className="text-xl md:text-2xl text-muted-foreground mb-12 max-w-2xl leading-relaxed">
          Manage appointments, track revenue, and communicate with clients from one precise, fast, and trustworthy platform.
        </p>
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <Button size="lg" className="text-lg px-8 h-14" onClick={login} data-testid="button-hero-get-started">
            Get Started
          </Button>
          <Button size="lg" variant="outline" className="text-lg px-8 h-14" onClick={login} data-testid="button-hero-book">
            Book a Service
          </Button>
        </div>
        
        <div className="mt-24 w-full h-[400px] bg-card border rounded-2xl shadow-xl overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-primary/10" />
          <div className="absolute inset-x-0 top-0 h-12 border-b bg-muted/50 flex items-center px-4 gap-2">
            <div className="w-3 h-3 rounded-full bg-destructive/50" />
            <div className="w-3 h-3 rounded-full bg-chart-4/50" />
            <div className="w-3 h-3 rounded-full bg-chart-5/50" />
          </div>
        </div>
      </main>
    </div>
  );
}
