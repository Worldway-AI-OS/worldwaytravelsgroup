import { Link, useNavigate } from "@tanstack/react-router";
import { useSyncExternalStore } from "react";
import logo from "@/assets/worldway-logo.jpeg.asset.json";
import { portal } from "@/lib/portal-store";

const NAV = [
  { to: "/flights", label: "Flights" },
  { to: "/hotels", label: "Hotels" },
  { to: "/activities", label: "Activities" },
  { to: "/transfers", label: "Transfers" },
  { to: "/trip-builder", label: "Trip Builder" },
  { to: "/buses", label: "Buses" },
  { to: "/private-jets", label: "Private Jets" },
  { to: "/private-aviation/empty-legs", label: "Empty Legs" },
  { to: "/concierge", label: "AI Concierge" },
  { to: "/products", label: "All Products" },
  { to: "/membership", label: "Membership" },
] as const;

export function SiteHeader() {
  const nav = useNavigate();
  const session = useSyncExternalStore(
    (cb) => portal.subscribe(cb),
    () => portal.session(),
    () => null,
  );
  const roleHome =
    session?.role === "super_admin" ? "/admin/super"
    : session?.role === "admin" ? "/admin"
    : session?.role === "agent" ? "/agent"
    : session?.role === "b2b" ? "/b2b"
    : "/b2c";
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Link to="/" aria-label="Worldway Travels Group home" className="flex items-center gap-3 font-serif text-xl tracking-widest text-primary">
          <img src={logo.url} alt="Worldway Travels Group logo" className="h-10 w-10 rounded-full object-cover shadow-[0_0_20px_theme(colors.amber.400)]" />
          <span className="flex flex-col leading-none">
            <span>WORLDWAY <span className="text-foreground">TRAVELS GROUP</span></span>
            <span className="mt-1 text-[0.55rem] uppercase tracking-[0.3em] text-muted-foreground">Luxury Journeys</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeProps={{ className: "text-primary" }}
              className="rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          {session ? (
            <>
              <Link
                to={roleHome}
                className="rounded-full px-3 py-2 text-xs uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-primary"
              >
                {session.name || session.email}
              </Link>
              <button
                onClick={async () => { await portal.signOut(); nav({ to: "/" }); }}
                className="rounded-full px-3 py-2 text-xs uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-primary"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link
              to="/auth"
              className="rounded-full px-3 py-2 text-xs uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-primary"
            >
              Sign in
            </Link>
          )}
          <Link
            to="/concierge"
            className="rounded-full border border-primary/40 px-4 py-2 text-xs uppercase tracking-[0.2em] text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
          >
            Concierge
          </Link>
        </div>
      </div>
    </header>
  );
}