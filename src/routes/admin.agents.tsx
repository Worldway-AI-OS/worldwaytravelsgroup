import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { portal, type PortalUser } from "@/lib/portal-store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/admin/agents")({ component: AgentsPage });

function AgentsPage() {
  const [agents, setAgents] = useState<PortalUser[]>([]);
  useEffect(() => { setAgents(portal.users().filter((u) => u.role === "agent")); }, []);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-3xl text-primary">Agents</h1>
        <Button asChild><Link to="/agent/signup">Invite agent</Link></Button>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {agents.map((a) => (
          <Card key={a.id}>
            <CardHeader><CardTitle>{a.name}</CardTitle></CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <div>{a.email}</div>
              <div className="mt-1 text-xs uppercase tracking-widest">Joined {new Date(a.createdAt).toLocaleDateString()}</div>
            </CardContent>
          </Card>
        ))}
        {agents.length === 0 && <p className="text-sm text-muted-foreground">No agents yet.</p>}
      </div>
    </div>
  );
}