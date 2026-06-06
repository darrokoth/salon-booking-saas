import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import Landing from "@/pages/landing";
import Onboarding from "@/pages/onboarding";
import BusinessDashboard from "@/pages/business/dashboard";
import BusinessAppointments from "@/pages/business/appointments";
import BusinessServices from "@/pages/business/services";
import BusinessProducts from "@/pages/business/products";
import BusinessChat from "@/pages/business/chat";
import BusinessSettings from "@/pages/business/settings";
import BusinessSubscription from "@/pages/business/subscription";
import ClientDashboard from "@/pages/client/dashboard";
import ClientAppointments from "@/pages/client/appointments";
import ClientChat from "@/pages/client/chat";
import ClientReviews from "@/pages/client/reviews";
import AdminDashboard from "@/pages/admin/dashboard";
import AdminBusinesses from "@/pages/admin/businesses";
import BookAppointment from "@/pages/book-appointment";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/onboarding" component={Onboarding} />
      
      <Route path="/business/dashboard" component={BusinessDashboard} />
      <Route path="/business/appointments" component={BusinessAppointments} />
      <Route path="/business/services" component={BusinessServices} />
      <Route path="/business/products" component={BusinessProducts} />
      <Route path="/business/chat" component={BusinessChat} />
      <Route path="/business/settings" component={BusinessSettings} />
      <Route path="/business/subscription" component={BusinessSubscription} />
      
      <Route path="/book/:businessId" component={BookAppointment} />
      
      <Route path="/client/dashboard" component={ClientDashboard} />
      <Route path="/client/appointments" component={ClientAppointments} />
      <Route path="/client/chat" component={ClientChat} />
      <Route path="/client/reviews" component={ClientReviews} />
      
      <Route path="/admin/dashboard" component={AdminDashboard} />
      <Route path="/admin/businesses" component={AdminBusinesses} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
