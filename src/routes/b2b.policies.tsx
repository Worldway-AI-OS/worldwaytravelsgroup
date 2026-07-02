import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/b2b/policies")({ component: Policies });

function Policies() {
  const policies = [
    { t: "Flights", d: "Economy up to 6h · Business over 6h · First on approval." },
    { t: "Hotels", d: "Up to $450/night in Tier-1 cities · $250 elsewhere." },
    { t: "Ground", d: "Chauffeured transfer allowed on international arrivals." },
    { t: "Approval", d: "Trips over $5,000 require line manager approval." },
  ];
  return (
    <div className="space-y-4">
      <h1 className="font-serif text-3xl text-primary">Travel policy</h1>
      <div className="grid gap-3 md:grid-cols-2">
        {policies.map((p) => (
          <Card key={p.t}>
            <CardHeader><CardTitle>{p.t}</CardTitle></CardHeader>
            <CardContent className="text-sm text-muted-foreground">{p.d}</CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}