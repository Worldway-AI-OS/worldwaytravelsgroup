import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { portal, type PortalUser } from "@/lib/portal-store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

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
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl text-primary">Super Admin</h1>
        <p className="text-sm text-muted-foreground">Global controls, role escalation, and audit.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>API health</CardTitle></CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            <div>Partner API: <span className="text-primary">Operational</span></div>
            <div>Concierge model: <span className="text-primary">Nominal</span></div>
            <div>Region: eu-west-1</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Danger zone</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <Button variant="destructive" onClick={() => { localStorage.removeItem("wwtg:users"); localStorage.removeItem("wwtg:session"); location.reload(); }}>
              Reset demo data
            </Button>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader><CardTitle>All accounts ({users.length})</CardTitle></CardHeader>
        <CardContent>
          <ul className="divide-y divide-border/60 text-sm">
            {users.map((u) => (
              <li key={u.id} className="flex items-center justify-between py-2">
                <div>{u.name} <span className="text-muted-foreground">· {u.email}</span></div>
                <span className="text-xs uppercase tracking-widest text-primary">{u.role}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}