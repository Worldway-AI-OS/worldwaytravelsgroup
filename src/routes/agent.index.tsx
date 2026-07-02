import { createFileRoute, Link } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/agent/")({ component: AgentHome });

function AgentHome() {
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl text-primary">Agent dashboard</h1>
      <div className="grid gap-4 md:grid-cols-3">
        {[
          { title: "Quote a flight", to: "/flights" as const },
          { title: "Build a trip", to: "/trip-builder" as const },
          { title: "Private jets", to: "/private-jets" as const },
        ].map((c) => (
          <Card key={c.to}>
            <CardHeader><CardTitle>{c.title}</CardTitle></CardHeader>
            <CardContent><Link to={c.to} className="text-primary">Open →</Link></CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}