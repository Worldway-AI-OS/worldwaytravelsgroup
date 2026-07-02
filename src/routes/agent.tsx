import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { portal, type PortalUser } from "@/lib/portal-store";

export const Route = createFileRoute("/agent")({
  head: () => ({ meta: [{ title: "Agent Portal — Worldway Travels Group" }] }),
  component: AgentLayout,
});

function AgentLayout() {
  const nav = useNavigate();
  const [me, setMe] = useState<PortalUser | null>(null);
  useEffect(() => {
    const s = portal.session();
    if (!s) { nav({ to: "/auth" }); return; }
    if (s.role !== "agent" && s.role !== "admin" && s.role !== "super_admin") { nav({ to: "/account" }); return; }
    setMe(s);
  }, [nav]);
  if (!me) return null;
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/60">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/" className="font-serif tracking-widest text-primary">WORLDWAY <span className="text-foreground">TRAVELS GROUP</span> · AGENT</Link>
          <button onClick={() => { portal.signOut(); nav({ to: "/auth" }); }} className="text-xs uppercase tracking-widest text-muted-foreground">Sign out</button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-10"><Outlet /></main>
    </div>
  );
}