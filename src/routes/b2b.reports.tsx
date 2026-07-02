import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/b2b/reports")({ component: Reports });

function Reports() {
  const rows = [
    { m: "Air",     v: "$92,400", s: "+8%" },
    { m: "Hotel",   v: "$61,220", s: "+3%" },
    { m: "Ground",  v: "$14,800", s: "-2%" },
    { m: "Other",   v: "$18,000", s: "+11%" },
  ];
  return (
    <div className="space-y-4">
      <h1 className="font-serif text-3xl text-primary">Reports</h1>
      <div className="grid gap-3 md:grid-cols-4">
        {rows.map((r) => (
          <Card key={r.m}>
            <CardHeader className="pb-1"><CardTitle className="text-xs uppercase tracking-widest text-muted-foreground">{r.m}</CardTitle></CardHeader>
            <CardContent>
              <div className="font-serif text-2xl text-primary">{r.v}</div>
              <div className="text-xs text-muted-foreground">{r.s} vs last month</div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}