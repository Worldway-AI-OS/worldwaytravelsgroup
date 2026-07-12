import { Link, useNavigate } from "@tanstack/react-router";
import { useSyncExternalStore, useState, useRef, useEffect } from "react";
import logo from "@/assets/worldway-logo.jpeg.asset.json";
import { portal } from "@/lib/portal-store";

type NavItem =
  | { to: string; label: string }
  | { label: string; children: { to: string; label: string }[] };

const NAV: NavItem[] = [
  {
    label: "Flights",
    children: [
      { to: "/flights", label: "Flight Search" },
      { to: "/pre-purchased-flights", label: "Pre-Purchased Flights" },
      { to: "/fd-flights", label: "FD Flights" },
    ],
  },
  { to: "/hotels", label: "Hotels" },
  { to: "/activities", label: "Activities" },
  { to: "/transfers", label: "Transfers" },
  { to: "/trip-builder", label: "Trip Builder" },
  { to: "/buses", label: "Buses" },
  { to: "/private-jets", label: "Private Jets" },
  { to: "/private-aviation/empty-legs", label: "Empty Legs" },
  { to: "/concierge", label: "AI Concierge" },
  { to: "/membership", label: "Membership" },
];

const linkClass =
  "group relative whitespace-nowrap px-2 py-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground transition-colors duration-300 hover:text-primary after:pointer-events-none after:absolute after:bottom-0 after:left-2 after:right-2 after:h-px after:origin-center after:scale-x-0 after:bg-gradient-to-r after:from-transparent after:via-primary after:to-transparent after:opacity-0 after:transition-all after:duration-500 hover:after:scale-x-100 hover:after:opacity-100";

function FlightsDropdown({ item }: { item: Extract<NavItem, { children: unknown }> }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);
  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={linkClass + " inline-flex items-center gap-1"}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        {item.label}
        <svg width="7" height="7" viewBox="0 0 10 10" aria-hidden className="opacity-70">
          <path d="M1 3l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute left-1/2 top-full z-50 mt-1 min-w-[190px] -translate-x-1/2 rounded-md border border-border/60 bg-background/95 py-2 shadow-lg backdrop-blur-xl"
        >
          {item.children.map((c) => (
            <Link
              key={c.to}
              to={c.to}
              onClick={() => setOpen(false)}
              className="block px-4 py-2 text-[10px] uppercase tracking-[0.18em] text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
              activeProps={{ className: "text-primary" }}
            >
              {c.label}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}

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
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3">
        <Link to="/" aria-label="Worldway Travels Group home" className="flex shrink-0 items-center gap-2.5 font-serif text-primary">
          <img src={logo.url} alt="Worldway Travels Group logo" className="h-9 w-9 rounded-full object-cover ring-1 ring-primary/40 shadow-[0_0_18px_-6px_oklch(0.82_0.13_85/0.55)]" />
          <span className="flex flex-col leading-none whitespace-nowrap">
            <span className="font-serif text-[0.82rem] tracking-[0.22em]">WORLDWAY <span className="text-foreground">TRAVELS GROUP</span></span>
            <span className="mt-1 text-[0.5rem] uppercase tracking-[0.42em] text-muted-foreground">Luxury Journeys</span>
          </span>
        </Link>
        <nav className="hidden min-w-0 flex-1 items-center justify-center xl:flex">
          {NAV.map((item, i) => (
            <div key={"to" in item ? item.to : item.label} className="flex items-center">
              {i > 0 ? (
                <span aria-hidden className="mx-0.5 h-2.5 w-px bg-border/50" />
              ) : null}
              {"to" in item ? (
                <Link
                  to={item.to}
                  activeProps={{ className: "text-primary after:scale-x-100 after:opacity-100" }}
                  className={linkClass}
                >
                  {item.label}
                </Link>
              ) : (
                <FlightsDropdown item={item} />
              )}
            </div>
          ))}
        </nav>
        <div className="hidden shrink-0 items-center gap-2 md:flex">
          {session ? (
            <>
              <Link
                to={roleHome}
                className="max-w-[7rem] truncate rounded-full border border-primary/30 px-3 py-1.5 text-[9px] uppercase tracking-[0.2em] text-primary/90 transition-colors hover:bg-primary/10"
              >
                {session.name || session.email}
              </Link>
              <button
                onClick={async () => { await portal.signOut(); nav({ to: "/" }); }}
                className="whitespace-nowrap rounded-full px-2.5 py-1.5 text-[9px] uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-primary"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link
              to="/auth"
              className="rounded-full border border-primary/40 px-4 py-1.5 text-[9px] uppercase tracking-[0.24em] text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}