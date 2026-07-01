export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border/60 bg-background">
      <div className="mx-auto grid max-w-7xl gap-8 px-6 py-14 md:grid-cols-4">
        <div>
          <div className="font-serif text-lg tracking-widest text-primary">WORLDWAY TRAVELS GROUP</div>
          <p className="mt-3 text-sm text-muted-foreground">
            Discreet, bespoke luxury travel — curated flights, residences, and experiences on six continents.
          </p>
        </div>
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-primary">Journeys</div>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>Private Jets</li><li>Yacht & Rail</li><li>Villa Residences</li><li>Expedition</li>
          </ul>
        </div>
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-primary">Atelier</div>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>AI Concierge</li><li>Trip Builder</li><li>Membership</li><li>Press</li>
          </ul>
        </div>
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-primary">Contact</div>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>concierge@worldwaytravelsgroup.com</li>
            <li>+1 (800) 000-0000</li>
            <li>Available 24 / 7 / 365</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border/60 py-6 text-center text-xs tracking-widest text-muted-foreground">
        © {new Date().getFullYear()} WORLDWAY TRAVELS GROUP · ALL RIGHTS RESERVED
      </div>
    </footer>
  );
}