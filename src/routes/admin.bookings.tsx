import { createFileRoute } from "@tanstack/react-router";
import { PlaneTakeoff, Hotel, Route as RouteIcon } from "lucide-react";

export const Route = createFileRoute("/admin/bookings")({ component: BookingsPage });

const DEMO = [
  { ref: "WWL-10241", client: "L. Moreau", type: "Private Jet", route: "LON → NCE", total: "$42,800", status: "Confirmed", i: <PlaneTakeoff className="h-5 w-5" /> },
  { ref: "WWL-10240", client: "A. Chen",   type: "Hotel",       route: "Aman Tokyo · 4 nts", total: "$18,200", status: "On hold", i: <Hotel className="h-5 w-5" /> },
  { ref: "WWL-10239", client: "R. Khoury", type: "Trip Builder",route: "Marrakech · 7 nts",  total: "$26,500", status: "Confirmed", i: <RouteIcon className="h-5 w-5" /> },
];

function BookingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <div className="text-[0.65rem] uppercase tracking-[0.3em] text-primary">Operations</div>
        <h1 className="mt-2 font-serif text-3xl text-primary">Bookings · {DEMO.length}</h1>
      </div>
      <div className="space-y-3">
        {DEMO.map((b) => (
          <div key={b.ref} className="flex items-center gap-5 rounded-2xl border border-border/60 bg-card/60 p-5">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary">{b.i}</span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 text-xs uppercase tracking-[0.25em] text-muted-foreground">
                <span>{b.ref}</span><span>·</span><span>{b.type}</span>
              </div>
              <div className="mt-1 font-serif text-lg text-primary">{b.client}</div>
              <div className="text-sm text-muted-foreground">{b.route}</div>
            </div>
            <div className="text-right">
              <div className="font-serif text-xl text-primary">{b.total}</div>
              <span className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[0.6rem] uppercase tracking-[0.25em] ${b.status === "Confirmed" ? "border-primary/40 text-primary" : "border-border/60 text-muted-foreground"}`}>
                {b.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}