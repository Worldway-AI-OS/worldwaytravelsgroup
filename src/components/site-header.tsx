import { Link } from "@tanstack/react-router";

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
  { to: "/membership", label: "Membership" },
] as const;

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Link to="/" className="flex items-center gap-2 font-serif text-xl tracking-widest text-primary">
          <span className="inline-block h-2 w-2 rounded-full bg-primary shadow-[0_0_20px_theme(colors.amber.400)]" />
          WORLDWAY <span className="text-foreground">TRAVELS GROUP</span>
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
          <Link
            to="/auth"
            className="rounded-full px-3 py-2 text-xs uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-primary"
          >
            Sign in
          </Link>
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