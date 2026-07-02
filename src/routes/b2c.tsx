import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { portal, type PortalUser } from "@/lib/portal-store";

export const Route = createFileRoute("/b2c")({
  head: () => ({
    meta: [
      { title: "Guest Portal — Worldway Travels Group" },
      { name: "description", content: "Book flights, hotels, activities, transfers, and private jets — one wallet, one concierge, 24/7 white-glove support." },
    ],
  }),
  component: B2CPortal,
});

function B2CPortal() {
  const nav = useNavigate();
  const [me, setMe] = useState<PortalUser | null>(null);
  useEffect(() => {
    const s = portal.session();
    if (!s) { nav({ to: "/auth" }); return; }
    setMe(s);
  }, [nav]);
  if (!me) return null;

  const tiles = [
    { t: "Flights", d: "Business & first class fares.", to: "/flights" as const },
    { t: "Hotels", d: "Five-star & private residences.", to: "/hotels" as const },
    { t: "Activities", d: "Curated by locals.", to: "/activities" as const },
    { t: "Transfers", d: "Chauffeured arrivals.", to: "/transfers" as const },
    { t: "Trip Builder", d: "Design a full itinerary.", to: "/trip-builder" as const },
    { t: "Private Jets", d: "On-demand charter.", to: "/private-jets" as const },
    { t: "AI Concierge", d: "24/7 assistant.", to: "/concierge" as const },
    { t: "Wallet", d: "Balance & top-up.", to: "/wallet" as const },
  ];

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-6 py-16 space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-[0.25em] text-primary">Guest portal · B2C</div>
            <h1 className="font-serif text-4xl text-primary">Welcome, {me.name}</h1>
            <p className="text-sm text-muted-foreground">{me.email}</p>
          </div>
          <Button variant="outline" onClick={() => { portal.signOut(); nav({ to: "/auth" }); }}>Sign out</Button>
        </div>

        <section className="grid gap-4 md:grid-cols-4">
          {tiles.map((t) => (
            <Card key={t.to}>
              <CardHeader><CardTitle className="text-base">{t.t}</CardTitle></CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                {t.d}
                <div className="mt-3"><Link to={t.to} className="text-primary">Open →</Link></div>
              </CardContent>
            </Card>
          ))}
        </section>

        <section>
          <h2 className="font-serif text-2xl text-primary">All-inclusive membership</h2>
          <p className="mt-2 text-sm text-muted-foreground">Included with every Worldway account:</p>
          <ul className="mt-3 grid gap-2 text-sm text-muted-foreground md:grid-cols-2">
            <li>• 24/7 human + AI concierge</li>
            <li>• Free cancellations on refundable inventory</li>
            <li>• Airport fast-track & lounge access</li>
            <li>• Loyalty points on every booking</li>
            <li>• Multi-currency wallet with Razorpay & PayPal</li>
            <li>• Trip protection & emergency medical hotline</li>
          </ul>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}