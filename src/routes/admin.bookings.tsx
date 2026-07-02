import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/admin/bookings")({ component: BookingsPage });

const DEMO = [
  { ref: "WWL-10241", client: "L. Moreau", type: "Private Jet", route: "LON → NCE", total: "$42,800", status: "Confirmed" },
  { ref: "WWL-10240", client: "A. Chen",   type: "Hotel",       route: "Aman Tokyo · 4 nts", total: "$18,200", status: "On hold" },
  { ref: "WWL-10239", client: "R. Khoury", type: "Trip Builder",route: "Marrakech · 7 nts",  total: "$26,500", status: "Confirmed" },
];

function BookingsPage() {
  return (
    <div className="space-y-4">
      <h1 className="font-serif text-3xl text-primary">Bookings</h1>
      <div className="grid gap-3">
        {DEMO.map((b) => (
          <Card key={b.ref}>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">{b.ref} · {b.type}</CardTitle>
              <span className="text-xs uppercase tracking-widest text-primary">{b.status}</span>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <div>{b.client} · {b.route}</div>
              <div className="mt-1 font-serif text-lg text-foreground">{b.total}</div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}