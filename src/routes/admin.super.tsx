import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { portal, type PortalUser } from "@/lib/portal-store";
import { Button } from "@/components/ui/button";
import { Activity, ShieldAlert } from "lucide-react";

export const Route = createFileRoute("/admin/super")({
  head: () => ({ meta: [{ title: "Super Admin — Worldway Travels Group" }] }),
  component: SuperAdmin,
});

function SuperAdmin() {
  const nav = useNavigate();
  const [me, setMe] = useState<PortalUser | null>(null);
  const [users, setUsers] = useState<PortalUser[]>([]);
  useEffect(() => {
    const s = portal.session();
    if (!s || s.role !== "super_admin") { nav({ to: "/auth" }); return; }
    setMe(s); setUsers(portal.users());
  }, [nav]);
  if (!me) return null;

  return (
    <div className="space-y-8">
      <div>
        <div className="text-[0.65rem] uppercase tracking-[0.3em] text-primary">Root access</div>
        <h1 className="mt-2 font-serif text-3xl text-primary">Super Admin</h1>
        <p className="text-sm text-muted-foreground">Global controls, role escalation, and audit.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-border/60 bg-card/60 p-6" style={{ boxShadow: "var(--shadow-portal)" }}>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-muted-foreground">
            <Activity className="h-4 w-4 text-primary" /> API health
          </div>
          <ul className="mt-4 space-y-2 text-sm">
            <li className="flex justify-between"><span className="text-muted-foreground">Partner API</span><span className="text-primary">Operational</span></li>
            <li className="flex justify-between"><span className="text-muted-foreground">Concierge model</span><span className="text-primary">Nominal</span></li>
            <li className="flex justify-between"><span className="text-muted-foreground">Region</span><span>eu-west-1</span></li>
          </ul>
        </div>
        <div className="rounded-2xl border border-destructive/40 bg-card/60 p-6">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-destructive">
            <ShieldAlert className="h-4 w-4" /> Danger zone
          </div>
          <p className="mt-3 text-sm text-muted-foreground">Wipes local users and session in this browser. Irreversible.</p>
          <Button variant="destructive" className="mt-4" onClick={() => { localStorage.removeItem("wwtg:users"); localStorage.removeItem("wwtg:session"); location.reload(); }}>
            Reset demo data
          </Button>
        </div>
      </div>
      <div className="rounded-2xl border border-border/60 bg-card/60 p-6" style={{ boxShadow: "var(--shadow-portal)" }}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-xl text-primary">All accounts</h2>
          <span className="text-[0.6rem] uppercase tracking-[0.3em] text-muted-foreground">{users.length} total</span>
        </div>
        <ul className="divide-y divide-border/40 text-sm">
          {users.map((u) => (
            <li key={u.id} className="flex items-center justify-between py-3">
              <div>{u.name} <span className="text-muted-foreground">· {u.email}</span></div>
              <span className="rounded-full border border-border/60 px-2 py-0.5 text-[0.6rem] uppercase tracking-[0.25em] text-primary">{u.role}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}