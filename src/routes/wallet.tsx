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
import { Wallet, ShieldCheck, Sparkles, CreditCard, Smartphone, Landmark, Globe2, WalletCards } from "lucide-react";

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

// Standard gateway pricing (published rates; GST/VAT extra where applicable).
type FeeRule = { key: string; label: string; icon: React.ReactNode; percent: number; flat?: number; note?: string };
const RAZORPAY_FEES: FeeRule[] = [
  { key: "upi", label: "UPI", icon: <Smartphone className="h-4 w-4" />, percent: 0, note: "Zero fees on Razorpay Standard" },
  { key: "rupay_debit", label: "RuPay Debit card", icon: <CreditCard className="h-4 w-4" />, percent: 0, note: "RBI mandate — no MDR" },
  { key: "debit_dom", label: "Debit card (Visa / Mastercard, domestic)", icon: <CreditCard className="h-4 w-4" />, percent: 2 },
  { key: "credit_dom", label: "Credit card (domestic)", icon: <CreditCard className="h-4 w-4" />, percent: 2 },
  { key: "wallet", label: "Wallets (Paytm, PhonePe, Mobikwik, Freecharge)", icon: <WalletCards className="h-4 w-4" />, percent: 2 },
  { key: "netbanking", label: "Net Banking (all major banks)", icon: <Landmark className="h-4 w-4" />, percent: 2 },
  { key: "emi", label: "EMI (Credit card / Cardless)", icon: <CreditCard className="h-4 w-4" />, percent: 3 },
  { key: "intl", label: "International cards", icon: <Globe2 className="h-4 w-4" />, percent: 3 },
  { key: "amex", label: "American Express (domestic)", icon: <CreditCard className="h-4 w-4" />, percent: 3 },
];
const PAYPAL_FEES: FeeRule[] = [
  { key: "paypal_balance", label: "PayPal balance (domestic)", icon: <WalletCards className="h-4 w-4" />, percent: 2.9, flat: 0.30 },
  { key: "paypal_card_dom", label: "Debit / Credit card (domestic)", icon: <CreditCard className="h-4 w-4" />, percent: 2.9, flat: 0.30 },
  { key: "paypal_intl_card", label: "International card", icon: <Globe2 className="h-4 w-4" />, percent: 4.4, flat: 0.30, note: "+ 3–4% currency conversion" },
  { key: "paypal_xborder", label: "Cross-border PayPal transfer", icon: <Globe2 className="h-4 w-4" />, percent: 4.4, flat: 0.30, note: "Cross-border fee applies" },
  { key: "paypal_amex", label: "American Express", icon: <CreditCard className="h-4 w-4" />, percent: 3.5, flat: 0.30 },
];
const GST_PERCENT = 18; // India GST on gateway fee

// Per-transaction gateway limits (published caps).
// Razorpay: INR 5,00,000 per transaction. PayPal: USD 25,000 per transaction.
const GATEWAY_MIN: Record<"razorpay" | "paypal", Record<string, number>> = {
  razorpay: { INR: 1, USD: 1, EUR: 1, GBP: 1, AED: 1, SGD: 1, AUD: 1 },
  paypal: { USD: 1, EUR: 1, GBP: 1, AED: 4, SGD: 2, AUD: 2, INR: 100 },
};
const GATEWAY_MAX: Record<"razorpay" | "paypal", Record<string, number>> = {
  razorpay: { INR: 500_000, USD: 6_000, EUR: 5_500, GBP: 4_700, AED: 22_000, SGD: 8_000, AUD: 9_000 },
  paypal: { USD: 25_000, EUR: 23_000, GBP: 20_000, AED: 91_000, SGD: 33_000, AUD: 37_000, INR: 2_075_000 },
};
const QUICK_AMOUNTS: Record<string, number[]> = {
  INR: [1000, 5000, 25000, 100000, 500000],
  USD: [50, 250, 1000, 5000, 25000],
  EUR: [50, 250, 1000, 5000, 23000],
  GBP: [50, 250, 1000, 5000, 20000],
  AED: [200, 1000, 5000, 25000, 90000],
  SGD: [50, 250, 1000, 5000, 30000],
  AUD: [75, 300, 1500, 7500, 35000],
};

function calcFee(rule: FeeRule, amount: number, currency: string) {
  const base = (rule.percent / 100) * amount + (rule.flat ?? 0);
  const tax = currency === "INR" ? base * (GST_PERCENT / 100) : 0;
  return { base, tax, total: base + tax };
}

type Txn = { id?: string; amount?: number; currency?: string; method?: string; status?: string; createdAt?: string; description?: string };

function WalletPage() {
  const nav = useNavigate();
  const [me, setMe] = useState<PortalUser | null>(null);
  const [currency, setCurrency] = useState("INR");
  const [balance, setBalance] = useState<{ amount: number; currency: string } | null>(null);
  const [txns, setTxns] = useState<Txn[]>([]);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<"razorpay" | "paypal">("razorpay");
  const [feeKey, setFeeKey] = useState<string>("upi");
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const s = portal.session();
    if (!s) { nav({ to: "/auth" }); return; }
    setMe(s);
  }, [nav]);

  const limit = WALLET_LIMITS[currency] ?? 0;
  const gwMin = GATEWAY_MIN[method][currency] ?? 1;
  const gwMax = Math.min(GATEWAY_MAX[method][currency] ?? limit, limit);
  const gwMinLabel = useMemo(() => nf(gwMin, currency), [gwMin, currency]);
  const gwMaxLabel = useMemo(() => nf(gwMax, currency), [gwMax, currency]);
  const quickAmounts = (QUICK_AMOUNTS[currency] ?? []).filter((v) => v >= gwMin && v <= gwMax);
  const activeFees = method === "razorpay" ? RAZORPAY_FEES : PAYPAL_FEES;
  const activeRule = activeFees.find((f) => f.key === feeKey) ?? activeFees[0];
  const amountNum = Number(amount) || 0;
  const feeCalc = calcFee(activeRule, amountNum, currency);
  const payable = amountNum + feeCalc.total;

  useEffect(() => { setFeeKey(method === "razorpay" ? "upi" : "paypal_dom"); }, [method]);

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
    if (n < gwMin) { setErr(`Minimum ${method === "razorpay" ? "Razorpay" : "PayPal"} top-up is ${gwMinLabel}.`); return; }
    if (n > gwMax) { setErr(`Maximum ${method === "razorpay" ? "Razorpay" : "PayPal"} top-up per transaction is ${gwMaxLabel}. Split into multiple top-ups for larger amounts.`); return; }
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
    <div className="min-h-screen" style={{ background: "var(--gradient-portal)" }}>
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-6 py-16 space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-[0.65rem] uppercase tracking-[0.3em] text-primary">
              <Sparkles className="h-3.5 w-3.5" /> Multi-currency wallet
            </div>
            <h1 className="mt-2 font-serif text-5xl text-primary">Wallet</h1>
            <p className="mt-2 text-sm text-muted-foreground">Top up with Razorpay or PayPal. Funds sync live with your worldwayluxe.com account.</p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-border/60 bg-background/60 px-4 py-2 text-xs uppercase tracking-widest text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" /> PCI-secure gateways
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div
            className="relative overflow-hidden rounded-3xl border border-primary/30 bg-card/70 p-8"
            style={{ boxShadow: "var(--shadow-glow)" }}
          >
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full opacity-30 blur-3xl" style={{ background: "var(--gradient-gold)" }} />
            <div className="relative flex items-center justify-between">
              <span className="text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground">Available balance</span>
              <Wallet className="h-5 w-5 text-primary" />
            </div>
            <div className="relative mt-6 font-serif text-5xl text-primary">
              {balance ? nf(balance.amount, balance.currency) : "—"}
            </div>
            <p className="relative mt-3 text-xs text-muted-foreground">{me.email}</p>
          </div>

          <Card>
            <CardHeader><CardTitle>Top up</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={topup} className="space-y-3">
                <div className="grid grid-cols-[1fr_120px] gap-2">
                  <div>
                    <Label>Amount</Label>
                    <Input type="number" inputMode="decimal" min={gwMin} max={gwMax} step="0.01"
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
                <p className="text-xs text-muted-foreground">
                  {method === "razorpay" ? "Razorpay" : "PayPal"} per-transaction: min {gwMinLabel} · max {gwMaxLabel}
                  {method === "razorpay" && currency === "INR" ? " (₹5,00,000)" : ""}
                  {method === "paypal" && currency === "USD" ? " ($25,000)" : ""}. For larger amounts, split into multiple top-ups.
                </p>
                {quickAmounts.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {quickAmounts.map((v) => (
                      <button key={v} type="button" onClick={() => setAmount(String(v))}
                        className={`rounded-full border px-3 py-1 text-xs transition ${Number(amount) === v ? "border-primary text-primary" : "border-border/60 text-muted-foreground hover:border-primary/50"}`}>
                        {nf(v, currency)}
                      </button>
                    ))}
                    <button type="button" onClick={() => setAmount(String(gwMax))}
                      className="rounded-full border border-primary/40 px-3 py-1 text-xs text-primary hover:border-primary">
                      Max
                    </button>
                  </div>
                )}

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

                <div>
                  <Label>Payment option</Label>
                  {method === "razorpay" ? (
                    <p className="mt-1 text-[11px] text-primary">💡 Pay via UPI for zero fees.</p>
                  ) : null}
                  <div className="mt-1 grid gap-2">
                    {activeFees.map((f) => {
                      const c = calcFee(f, amountNum, currency);
                      const selected = feeKey === f.key;
                      return (
                        <button key={f.key} type="button" onClick={() => setFeeKey(f.key)}
                          className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-sm transition ${selected ? "border-primary text-primary" : "border-border/60 text-muted-foreground hover:border-primary/50"}`}>
                          <span className="flex items-center gap-2">
                            {f.icon}
                            <span>
                              <span className="block">{f.label}</span>
                              <span className="block text-[10px] uppercase tracking-widest text-muted-foreground">
                                {f.percent}%{f.flat ? ` + ${nf(f.flat, currency === "INR" ? "USD" : currency)}` : ""}{f.note ? ` · ${f.note}` : ""}
                              </span>
                            </span>
                          </span>
                          <span className="text-xs">{amountNum > 0 ? nf(c.total, currency) : "—"}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-lg border border-border/60 bg-background/40 p-3 text-xs">
                  <div className="flex justify-between"><span className="text-muted-foreground">Top-up amount</span><span>{nf(amountNum, currency)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Gateway fee ({activeRule.percent}%{activeRule.flat ? ` + ${nf(activeRule.flat, currency === "INR" ? "USD" : currency)}` : ""})</span><span>{nf(feeCalc.base, currency)}</span></div>
                  {currency === "INR" ? (
                    <div className="flex justify-between"><span className="text-muted-foreground">GST ({GST_PERCENT}% on fee)</span><span>{nf(feeCalc.tax, currency)}</span></div>
                  ) : null}
                  <div className="mt-1 flex justify-between border-t border-border/60 pt-1 text-primary"><span>You pay</span><span>{nf(payable, currency)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Credited to wallet</span><span>{nf(amountNum, currency)}</span></div>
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

        <Card>
          <CardHeader>
            <CardTitle>Payment gateway charges</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">Standard published rates from Razorpay & PayPal. GST (18%) applies on the fee for INR transactions. Displayed for transparency — only the top-up amount is credited to your wallet.</p>
          </CardHeader>
          <CardContent className="space-y-6">
            {[
              { title: "Razorpay", rows: RAZORPAY_FEES },
              { title: "PayPal", rows: PAYPAL_FEES },
            ].map((g) => (
              <div key={g.title}>
                <div className="mb-2 text-[0.65rem] uppercase tracking-[0.3em] text-primary">{g.title}</div>
                <div className="overflow-hidden rounded-lg border border-border/60">
                  <table className="w-full text-sm">
                    <thead className="bg-background/40 text-[10px] uppercase tracking-widest text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 text-left">Method</th>
                        <th className="px-3 py-2 text-right">Rate</th>
                        <th className="px-3 py-2 text-right">Fee on {nf(amountNum || 1000, currency)}</th>
                        <th className="px-3 py-2 text-left">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {g.rows.map((f) => {
                        const sample = amountNum || 1000;
                        const c = calcFee(f, sample, currency);
                        return (
                          <tr key={f.key}>
                            <td className="px-3 py-2"><span className="flex items-center gap-2">{f.icon}{f.label}</span></td>
                            <td className="px-3 py-2 text-right">{f.percent}%{f.flat ? ` + ${nf(f.flat, currency === "INR" ? "USD" : currency)}` : ""}</td>
                            <td className="px-3 py-2 text-right">{nf(c.total, currency)}</td>
                            <td className="px-3 py-2 text-xs text-muted-foreground">{f.note || "—"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
            <p className="text-[11px] text-muted-foreground">Sources: razorpay.com/pricing · paypal.com/in/business/fees. Rates may vary based on merchant category and negotiated pricing.</p>
          </CardContent>
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}