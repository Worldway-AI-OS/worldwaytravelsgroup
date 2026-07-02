import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { portal, type PortalUser } from "@/lib/portal-store";

export const Route = createFileRoute("/b2b")({
  head: () => ({
    meta: [
      { title: "Corporate Portal — Worldway Travels Group" },
      { name: "description", content: "Corporate travel management — teams, policies, wallet, reporting, and dedicated account manager." },
    ],
  }),
  component: B2BLayout,
});

const NAV = [
  { to: "/b2b", label: "Overview" },
  { to: "/b2b/team", label: "Team" },
  { to: "/b2b/policies", label: "Policies" },
  { to: "/b2b/reports", label: "Reports" },
  { to: "/wallet", label: "Wallet" },
] as const;

function B2BLayout() {
  const nav = useNavigate();
  const [me, setMe] = useState<PortalUser | null>(null);
  useEffect(() => {
    const s = portal.session();
    if (!s) { nav({ to: "/auth" }); return; }
    if (s.role !== "b2b" && s.role !== "admin" && s.role !== "super_admin") { nav({ to: "/b2c" }); return; }
    setMe(s);
  }, [nav]);
  if (!me) return null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/60 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/" className="font-serif tracking-widest text-primary">
            WORLDWAY <span className="text-foreground">TRAVELS GROUP</span> · CORPORATE
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-muted-foreground">{me.email}</span>
            <button onClick={() => { portal.signOut(); nav({ to: "/auth" }); }} className="rounded-full border border-border/60 px-3 py-1 text-xs uppercase tracking-widest text-muted-foreground hover:text-primary">Sign out</button>
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-7xl gap-6 px-6 py-8 md:grid-cols-[220px_1fr]">
        <aside className="space-y-1">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className="block rounded-lg px-3 py-2 text-sm text-muted-foreground hover:text-primary" activeProps={{ className: "block rounded-lg px-3 py-2 text-sm bg-primary/10 text-primary" }}>
              {n.label}
            </Link>
          ))}
        </aside>
        <main><Outlet /></main>
      </div>
    </div>
  );
}