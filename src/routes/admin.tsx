import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { portal, type PortalUser } from "@/lib/portal-store";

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
  { to: "/admin", label: "Overview" },
  { to: "/admin/users", label: "Users" },
  { to: "/admin/agents", label: "Agents" },
  { to: "/admin/bookings", label: "Bookings" },
  { to: "/admin/super", label: "Super Admin" },
] as const;

function AdminLayout() {
  const nav = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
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
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/60 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/" className="font-serif text-lg tracking-widest text-primary">
            WORLDWAY <span className="text-foreground">TRAVELS GROUP</span> · ADMIN
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-muted-foreground">{user.email}</span>
            <button onClick={() => { portal.signOut(); nav({ to: "/auth" }); }} className="rounded-full border border-border/60 px-3 py-1 text-xs uppercase tracking-widest text-muted-foreground hover:text-primary">
              Sign out
            </button>
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-7xl gap-6 px-6 py-8 md:grid-cols-[220px_1fr]">
        <aside className="space-y-1">
          {NAV.map((n) => {
            const active = pathname === n.to;
            return (
              <Link key={n.to} to={n.to}
                className={`block rounded-lg px-3 py-2 text-sm ${active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-primary"}`}>
                {n.label}
              </Link>
            );
          })}
        </aside>
        <main><Outlet /></main>
      </div>
    </div>
  );
}