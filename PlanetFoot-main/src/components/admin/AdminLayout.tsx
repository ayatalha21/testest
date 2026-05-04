import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import React, { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { 
  LayoutDashboard, 
  CalendarDays, 
  Users, 
  LogOut, 
  Settings,
  Calendar,
  MapPin,
  Banknote,
  Clock,
  Repeat
} from "lucide-react";
import { toast } from "sonner";

import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

export function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [adminName, setAdminName] = useState("Admin");

  const pathnames = location.pathname.split('/').filter((x) => x);
  
  const routeNames: Record<string, string> = {
    admin: "Admin",
    dashboard: "Tableau de bord",
    reservations: "Réservations",
    clients: "Clients",
    calendar: "Calendrier",
    terrains: "Terrains",
    subscriptions: "Abonnements",
    pricing: "Tarifs",
    schedule: "Horaires",
    profile: "Profil",
    settings: "Paramètres",
    new: "Nouveau",
    edit: "Modifier"
  };

  useEffect(() => {
    const loadUserData = () => {
      const token = localStorage.getItem("adminToken");
      const adminData = localStorage.getItem("adminData");
      if (!token) {
        toast.error("Session expirée. Veuillez vous reconnecter.");
        navigate("/admin/login");
      } else if (adminData) {
        try {
          const parsed = JSON.parse(adminData);
          setAdminName(parsed.fullName || "Admin");
        } catch(e) {}
      }
    };
    
    loadUserData();
    
    window.addEventListener("storage", loadUserData);
    return () => window.removeEventListener("storage", loadUserData);
  }, [navigate]);

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-muted/40">
        <AppSidebar />
        <SidebarInset className="flex flex-col flex-1">
          <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4 md:px-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger />
              <div className="h-4 w-[1px] bg-border hidden md:block" />
              <Breadcrumb className="hidden md:block">
                <BreadcrumbList>
                  {pathnames.map((value, index) => {
                    const last = index === pathnames.length - 1;
                    const to = `/${pathnames.slice(0, index + 1).join('/')}`;
                    let label = routeNames[value] || value;
                    
                    // General logic to handle technical IDs in breadcrumbs
                    if (value.length > 12 && !routeNames[value]) {
                      const parent = pathnames[index - 1];
                      if (parent === 'reservations') label = "Détail Réservation";
                      else if (parent === 'clients') label = "Détail Client";
                      else if (parent === 'terrains') label = "Détail Terrain";
                      else label = "Détails";
                    }

                    return (
                      <React.Fragment key={to}>
                        <BreadcrumbItem>
                          {last ? (
                            <BreadcrumbPage className="font-semibold text-foreground uppercase tracking-wider text-xs">
                              {label}
                            </BreadcrumbPage>
                          ) : (
                            <BreadcrumbLink asChild>
                              <Link to={to} className="uppercase tracking-wider text-xs font-medium">
                                {label}
                              </Link>
                            </BreadcrumbLink>
                          )}
                        </BreadcrumbItem>
                        {!last && <BreadcrumbSeparator />}
                      </React.Fragment>
                    );
                  })}
                </BreadcrumbList>
              </Breadcrumb>
            </div>
            

          </header>
          
          <main className="flex-1 overflow-y-auto p-4 md:p-8">
            <div className="mx-auto max-w-7xl w-full animate-in fade-in duration-500">
              <Outlet />
            </div>
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
