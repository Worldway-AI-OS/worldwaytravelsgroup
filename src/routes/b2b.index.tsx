import { createFileRoute, Link } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/b2b/")({ component: B2BOverview });

function B2BOverview() {
  const stats = [
    { l: "Active travelers", v: "42" },
    { l: "MTD spend", v: "$186,420" },
    { l: "Open trips", v: "8" },
    { l: "Policy compliance", v: "97%" },
  ];
  const tiles = [
    { t: "Flights", to: "/flights" as const },
    { t: "Hotels", to: "/hotels" as const },
    { t: "Trip Builder", to: "/trip-builder" as const },
    { t: "Private Jets", to: "/private-jets" as const },
  ];
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl text-primary">Corporate overview</h1>
        <p className="text-sm text-muted-foreground">Company-wide travel at a glance.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.l}>
            <CardHeader className="pb-2"><CardTitle className="text-xs uppercase tracking-widest text-muted-foreground">{s.l}</CardTitle></CardHeader>
            <CardContent className="font-serif text-3xl text-primary">{s.v}</CardContent>
          </Card>
        ))}
      </div>
      <div>
        <h2 className="font-serif text-2xl text-primary">Book on behalf of</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-4">
          {tiles.map((t) => (
            <Card key={t.to}>
              <CardHeader><CardTitle className="text-base">{t.t}</CardTitle></CardHeader>
              <CardContent><Link to={t.to} className="text-primary">Open →</Link></CardContent>
            </Card>
          ))}
        </div>
      </div>
      <div>
        <h2 className="font-serif text-2xl text-primary">All-inclusive</h2>
        <ul className="mt-3 grid gap-2 text-sm text-muted-foreground md:grid-cols-2">
          <li>• Dedicated corporate account manager</li>
          <li>• Centralised billing & multi-currency wallet</li>
          <li>• Travel policy engine with approval workflow</li>
          <li>• Duty-of-care & traveller tracking</li>
          <li>• Consolidated invoices, GST/VAT-ready</li>
          <li>• Negotiated corporate hotel & airline rates</li>
        </ul>
      </div>
    </div>
  );
}