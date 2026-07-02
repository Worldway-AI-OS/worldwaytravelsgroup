import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { portal, type PortalUser } from "@/lib/portal-store";
import { PortalShell, PortalCard } from "@/components/portal-shell";
import { Wallet, MapPin, Sparkles } from "lucide-react";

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
  const tiles = [
    { t: "Wallet", d: "Balance & top-up via Razorpay / PayPal.", to: "/wallet", i: <Wallet className="h-5 w-5" /> },
    { t: "My trips", d: "View upcoming journeys.", to: "/trip-builder", i: <MapPin className="h-5 w-5" /> },
    { t: "Concierge", d: "24/7 AI concierge.", to: "/concierge", i: <Sparkles className="h-5 w-5" /> },
  ];
  return (
    <PortalShell
      user={me}
      label={me.role.toUpperCase()}
      hero={{
        kicker: "My account",
        title: `Welcome, ${me.name.split(" ")[0]}.`,
        subtitle: `${me.email} · signed in as ${me.role}`,
        actions: (
          <Link
            to={me.role === "b2b" ? "/b2b" : "/b2c"}
            className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-primary-foreground"
            style={{ background: "var(--gradient-gold)", boxShadow: "var(--shadow-glow)" }}
          >
            Open my portal
          </Link>
        ),
      }}
    >
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tiles.map((c) => <PortalCard key={c.to} title={c.t} description={c.d} to={c.to} icon={c.i} />)}
      </section>
    </PortalShell>
  );
}