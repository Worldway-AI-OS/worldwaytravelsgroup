import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { portal, type PortalUser } from "@/lib/portal-store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/admin/")({
  component: AdminOverview,
});

function AdminOverview() {
  const [users, setUsers] = useState<PortalUser[]>([]);
  useEffect(() => { setUsers(portal.users()); }, []);
  const stats = [
    { label: "Total users", value: users.length },
    { label: "Agents", value: users.filter((u) => u.role === "agent").length },
    { label: "Clients", value: users.filter((u) => u.role === "b2c" || u.role === "b2b").length },
    { label: "Admins", value: users.filter((u) => u.role === "admin" || u.role === "super_admin").length },
  ];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl text-primary">Overview</h1>
        <p className="text-sm text-muted-foreground">Operational snapshot for Worldway Travels Group.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardHeader className="pb-2"><CardTitle className="text-xs uppercase tracking-widest text-muted-foreground">{s.label}</CardTitle></CardHeader>
            <CardContent className="font-serif text-3xl text-primary">{s.value}</CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader><CardTitle>Recent signups</CardTitle></CardHeader>
        <CardContent>
          <ul className="divide-y divide-border/60 text-sm">
            {users.slice(-8).reverse().map((u) => (
              <li key={u.id} className="flex items-center justify-between py-2">
                <div><div>{u.name}</div><div className="text-xs text-muted-foreground">{u.email}</div></div>
                <div className="text-xs uppercase tracking-widest text-muted-foreground">{u.role}</div>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}