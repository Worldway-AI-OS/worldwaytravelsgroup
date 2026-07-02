import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { portal, type PortalUser } from "@/lib/portal-store";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/account")({
  head: () => ({ meta: [{ title: "My Account — Worldway Travels Group" }] }),
  component: Account,
});

function Account() {
  const nav = useNavigate();
  const [me, setMe] = useState<PortalUser | null>(null);
  useEffect(() => {
    const s = portal.session();
    if (!s) { nav({ to: "/auth" }); return; }
    setMe(s);
  }, [nav]);
  if (!me) return null;
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-6 py-16 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-serif text-4xl text-primary">Welcome, {me.name}</h1>
            <p className="text-sm text-muted-foreground">{me.email} · {me.role}</p>
          </div>
          <Button variant="outline" onClick={() => { portal.signOut(); nav({ to: "/auth" }); }}>Sign out</Button>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { t: "Wallet", d: "Balance & top-up via Razorpay / PayPal.", to: "/wallet" as const },
            { t: "My trips", d: "View upcoming journeys.", to: "/trip-builder" as const },
            { t: "Concierge", d: "24/7 AI concierge.", to: "/concierge" as const },
          ].map((c) => (
            <Card key={c.to}>
              <CardHeader><CardTitle>{c.t}</CardTitle></CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                {c.d}
                <div className="mt-3"><Link to={c.to} className="text-primary">Open →</Link></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}