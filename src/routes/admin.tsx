import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { portal, type PortalUser } from "@/lib/portal-store";
import { PortalShell } from "@/components/portal-shell";
import { LayoutDashboard, Users, Briefcase, ClipboardList, ShieldAlert } from "lucide-react";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin — Worldway Travels Group" },
      { name: "description", content: "Admin portal for Worldway Travels Group operations." },
    ],
  }),
  component: AdminLayout,
});

const NAV = [
  { to: "/admin", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: "/admin/users", label: "Users", icon: <Users className="h-4 w-4" /> },
  { to: "/admin/agents", label: "Agents", icon: <Briefcase className="h-4 w-4" /> },
  { to: "/admin/bookings", label: "Bookings", icon: <ClipboardList className="h-4 w-4" /> },
  { to: "/admin/super", label: "Super Admin", icon: <ShieldAlert className="h-4 w-4" /> },
];

function AdminLayout() {
  const nav = useNavigate();
  const [user, setUser] = useState<PortalUser | null>(null);

  useEffect(() => {
    const s = portal.session();
    if (!s || (s.role !== "admin" && s.role !== "super_admin")) {
      nav({ to: "/auth" });
      return;
    }
    setUser(s);
  }, [nav]);

  if (!user) return null;

  return (
    <PortalShell user={user} label="Admin" nav={NAV} compact>
      <Outlet />
    </PortalShell>
  );
}