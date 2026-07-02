import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { portal, type PortalUser } from "@/lib/portal-store";
import { walletBalance, walletTransactions, createTopup, verifyTopup, WALLET_LIMITS, WALLET_CURRENCIES } from "@/lib/wwl.functions";

export const Route = createFileRoute("/wallet")({
  head: () => ({
    meta: [
      { title: "Wallet — Worldway Travels Group" },
      { name: "description", content: "Top up your Worldway wallet with Razorpay or PayPal — funds and transactions sync with your worldwayluxe.com account." },
    ],
  }),
  component: WalletPage,
});

const nf = (v: number, c: string) => new Intl.NumberFormat(undefined, { style: "currency", currency: c, maximumFractionDigits: 2 }).format(v);

type Txn = { id?: string; amount?: number; currency?: string; method?: string; status?: string; createdAt?: string; description?: string };

function WalletPage() {
  const nav = useNavigate();
  const [me, setMe] = useState<PortalUser | null>(null);
  const [currency, setCurrency] = useState("INR");
  const [balance, setBalance] = useState<{ amount: number; currency: string } | null>(null);
  const [txns, setTxns] = useState<Txn[]>([]);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<"razorpay" | "paypal">("razorpay");
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const s = portal.session();
    if (!s) { nav({ to: "/auth" }); return; }
    setMe(s);
  }, [nav]);

  const limit = WALLET_LIMITS[currency] ?? 0;
  const limitLabel = useMemo(() => nf(limit, currency), [limit, currency]);

  async function refresh(user: PortalUser) {
    try {
      const b = await walletBalance({ data: { clientEmail: user.email } });
      const bd = (b?.data ?? {}) as { amount?: number; currency?: string };
      if (b?.ok) setBalance({ amount: Number(bd.amount ?? 0), currency: String(bd.currency ?? currency) });
      const t = await walletTransactions({ data: { clientEmail: user.email, limit: 20 } });
      const td = (t?.data ?? {}) as { items?: Txn[] };
      setTxns(Array.isArray(td.items) ? td.items : []);
    } catch {
      // Partner API not reachable — leave demo state.
    }
  }

  useEffect(() => { if (me) refresh(me); }, [me]);

  async function topup(e: React.FormEvent) {
    e.preventDefault();
    setErr(null); setMsg(null);
    if (!me) return;
    const n = Number(amount);
    if (!Number.isFinite(n) || n <= 0) { setErr("Enter a valid amount."); return; }
    if (n > limit) { setErr(`Maximum top-up is ${limitLabel}.`); return; }
    setBusy(true);
    try {
      const r = await createTopup({ data: { amount: n, currency, method, clientEmail: me.email, clientName: me.name } });
      if (!r?.ok) { setErr(r?.error || "Could not initiate top-up."); return; }
      const d = (r.data ?? {}) as { checkoutUrl?: string; approveUrl?: string; reference?: string; orderId?: string };
      const url = d.checkoutUrl || d.approveUrl;
      const ref = d.reference || d.orderId;
      if (url) {
        window.open(url, "_blank", "noopener,noreferrer");
        setMsg(`Top-up started via ${method === "razorpay" ? "Razorpay" : "PayPal"}. Complete payment in the new tab.`);
      } else {
        setMsg("Top-up requested. It will appear once confirmed by worldwayluxe.com.");
      }
      if (ref) {
        // Best-effort verification poll (partner API confirms once payment settles).
        setTimeout(async () => {
          await verifyTopup({ data: { method, reference: ref, clientEmail: me.email } }).catch(() => null);
          refresh(me);
        }, 8000);
      } else {
        setTimeout(() => refresh(me), 5000);
      }
    } finally {
      setBusy(false);
    }
  }

  if (!me) return null;

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-6 py-16 space-y-8">
        <div>
          <h1 className="font-serif text-4xl text-primary">Wallet</h1>
          <p className="text-sm text-muted-foreground">Funds and transactions sync with your worldwayluxe.com account.</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader><CardTitle className="text-xs uppercase tracking-widest text-muted-foreground">Available balance</CardTitle></CardHeader>
            <CardContent>
              <div className="font-serif text-4xl text-primary">
                {balance ? nf(balance.amount, balance.currency) : "—"}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{me.email}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Top up</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={topup} className="space-y-3">
                <div className="grid grid-cols-[1fr_120px] gap-2">
                  <div>
                    <Label>Amount</Label>
                    <Input type="number" inputMode="decimal" min="1" max={limit} step="0.01"
                      value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" required />
                  </div>
                  <div>
                    <Label>Currency</Label>
                    <select value={currency} onChange={(e) => setCurrency(e.target.value)}
                      className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                      {WALLET_CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">Limit per top-up: {limitLabel}{currency === "INR" ? " (₹200 crore)" : ""}.</p>

                <div>
                  <Label>Payment method</Label>
                  <div className="mt-1 grid grid-cols-2 gap-2">
                    {(["razorpay", "paypal"] as const).map((m) => (
                      <button key={m} type="button" onClick={() => setMethod(m)}
                        className={`rounded-lg border px-3 py-2 text-sm capitalize ${method === m ? "border-primary text-primary" : "border-border/60 text-muted-foreground"}`}>
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                {err && <p className="text-sm text-destructive">{err}</p>}
                {msg && <p className="text-sm text-primary">{msg}</p>}

                <Button type="submit" disabled={busy} className="w-full">
                  {busy ? "Starting…" : `Top up with ${method === "razorpay" ? "Razorpay" : "PayPal"}`}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader><CardTitle>Recent transactions</CardTitle></CardHeader>
          <CardContent>
            {txns.length === 0 ? (
              <p className="text-sm text-muted-foreground">No transactions yet.</p>
            ) : (
              <ul className="divide-y divide-border/60 text-sm">
                {txns.map((t, i) => (
                  <li key={t.id ?? i} className="flex items-center justify-between py-2">
                    <div>
                      <div>{t.description || (t.method ? `${t.method} top-up` : "Transaction")}</div>
                      <div className="text-xs text-muted-foreground">{t.createdAt ? new Date(t.createdAt).toLocaleString() : ""}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium">{t.amount != null && t.currency ? nf(Number(t.amount), t.currency) : ""}</div>
                      <div className="text-xs uppercase tracking-widest text-muted-foreground">{t.status || ""}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}