import { Link, useLocation } from "wouter";
import { useAuth } from "@workspace/replit-auth-web";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard,
  Calendar,
  Scissors,
  Box,
  MessageSquare,
  Settings,
  CreditCard,
  LogOut,
  Star,
  Building2,
} from "lucide-react";

export function DashboardLayout({
  children,
  role,
}: {
  children: React.ReactNode;
  role: "admin" | "business_owner" | "client";
}) {
  const { logout } = useAuth();
  const [location] = useLocation();

  const businessLinks = [
    { href: "/business/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/business/appointments", label: "Appointments", icon: Calendar },
    { href: "/business/services", label: "Services", icon: Scissors },
    { href: "/business/products", label: "Products", icon: Box },
    { href: "/business/chat", label: "Messages", icon: MessageSquare },
    { href: "/business/settings", label: "Settings", icon: Settings },
    { href: "/business/subscription", label: "Subscription", icon: CreditCard },
  ];

  const clientLinks = [
    { href: "/client/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/client/appointments", label: "My Appointments", icon: Calendar },
    { href: "/client/chat", label: "Messages", icon: MessageSquare },
    { href: "/client/reviews", label: "Reviews", icon: Star },
  ];

  const adminLinks = [
    { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/businesses", label: "Businesses", icon: Building2 },
  ];

  const links =
    role === "admin"
      ? adminLinks
      : role === "business_owner"
        ? businessLinks
        : clientLinks;

  return (
    <div className="min-h-screen bg-background flex">
      <aside className="w-64 border-r bg-sidebar flex-col hidden md:flex">
        <div className="h-16 border-b flex items-center px-6">
          <div className="flex items-center gap-2 text-primary font-bold text-lg tracking-tight">
            <div className="w-5 h-5 rounded bg-primary flex items-center justify-center">
              <div className="w-2.5 h-2.5 bg-primary-foreground rounded-sm" />
            </div>
            BookFlow {role === "admin" ? "Admin" : ""}
          </div>
        </div>

        <nav className="flex-1 py-4 px-3 flex flex-col gap-1 overflow-y-auto">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = location === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                }`}
                data-testid={`link-sidebar-${link.label.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <Icon className="w-4 h-4" />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t">
          <Button
            variant="ghost"
            className="w-full justify-start text-sidebar-foreground/70 hover:text-foreground"
            onClick={logout}
            data-testid="button-logout"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Log out
          </Button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b bg-background flex items-center px-6 md:hidden">
          <div className="flex items-center gap-2 text-primary font-bold text-lg tracking-tight">
            <div className="w-5 h-5 rounded bg-primary flex items-center justify-center">
              <div className="w-2.5 h-2.5 bg-primary-foreground rounded-sm" />
            </div>
            BookFlow
          </div>
        </header>
        <div className="flex-1 overflow-auto bg-muted/20">
          <div className="p-6 md:p-8 max-w-6xl mx-auto">{children}</div>
        </div>
      </main>
    </div>
  );
}
