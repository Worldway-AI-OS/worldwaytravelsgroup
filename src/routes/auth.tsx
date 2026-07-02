import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { portal, type Role } from "@/lib/portal-store";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — Worldway Travels Group" },
      { name: "description", content: "Sign in or create your Worldway Travels Group account — clients, agents, and admins." },
    ],
  }),
  component: AuthPage,
});

function SocialRow({ onPick }: { onPick: (p: "google" | "apple" | "facebook") => void }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {(["google", "apple", "facebook"] as const).map((p) => (
        <Button key={p} type="button" variant="outline" onClick={() => onPick(p)} className="capitalize">
          {p}
        </Button>
      ))}
    </div>
  );
}

function AuthPage() {
  const nav = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [role, setRole] = useState<Role>("b2c");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [err, setErr] = useState<string | null>(null);

  function routeFor(r: Role) {
    if (r === "super_admin") return "/admin/super";
    if (r === "admin") return "/admin";
    if (r === "agent") return "/agent";
    if (r === "b2b") return "/b2b";
    return "/b2c";
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (mode === "signin") {
      const u = portal.signIn(email);
      if (!u) { setErr("No account found. Try one of the demo emails or sign up."); return; }
      nav({ to: routeFor(u.role) });
    } else {
      const u = portal.signUp({ email, name: name || email.split("@")[0], role });
      nav({ to: routeFor(u.role) });
    }
  }

  function social(p: "google" | "apple" | "facebook") {
    const em = email || `${p}.demo@worldwaytravelsgroup.com`;
    const u = portal.signUp({ email: em, name: name || `${p} user`, role, provider: p });
    nav({ to: routeFor(u.role) });
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-md px-6 py-16">
        <h1 className="font-serif text-4xl text-primary">{mode === "signin" ? "Sign in" : "Create account"}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Demo portal — data persists in your browser only.
        </p>

        <div className="mt-6 flex gap-2 rounded-full border border-border/60 p-1">
          {(["signin", "signup"] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)}
              className={`flex-1 rounded-full px-4 py-2 text-sm capitalize ${mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
              {m === "signin" ? "Sign in" : "Sign up"}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === "signup" && (
            <>
              <div>
                <Label>Full name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ada Lovelace" />
              </div>
              <div>
                <Label>Account type</Label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  {(["b2c", "b2b", "agent"] as const).map((r) => (
                    <button type="button" key={r} onClick={() => setRole(r)}
                      className={`rounded-lg border px-3 py-2 text-sm capitalize ${role === r ? "border-primary text-primary" : "border-border/60 text-muted-foreground"}`}>
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
          <div>
            <Label>Email</Label>
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          <div>
            <Label>Password</Label>
            <Input type="password" placeholder="•••••••• (demo — any value)" />
          </div>
          {err && <p className="text-sm text-destructive">{err}</p>}
          <Button type="submit" className="w-full">{mode === "signin" ? "Sign in" : "Create account"}</Button>
        </form>

        <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-widest text-muted-foreground">
          <div className="h-px flex-1 bg-border/60" /> or continue with <div className="h-px flex-1 bg-border/60" />
        </div>
        <SocialRow onPick={social} />

        <div className="mt-8 rounded-lg border border-border/60 p-4 text-xs text-muted-foreground">
          <div className="font-medium text-foreground">Demo accounts</div>
          <ul className="mt-2 space-y-1">
            <li>super@worldwaytravelsgroup.com — Super admin</li>
            <li>admin@worldwaytravelsgroup.com — Admin</li>
            <li>agent@worldwaytravelsgroup.com — Agent</li>
            <li>corp@worldwaytravelsgroup.com — B2B Corporate</li>
            <li>client@worldwaytravelsgroup.com — B2C Guest</li>
          </ul>
          <Link to="/" className="mt-3 inline-block text-primary">← Back home</Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}