"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Plan = {
  plan_code: "free" | "pro" | "business";
  display_name: string;
  monthly_price_inr: number;
  yearly_price_inr: number;
  monthly_task_limit: number | null;
  monthly_ai_message_limit: number | null;
  max_spaces: number | null;
  max_specialists: number | null;
  features: Record<string, unknown>;
};
type Subscription = {
  plan_code: string;
  billing_cycle: string | null;
  status: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
};
const money = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export default function BillingPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [signedIn, setSignedIn] = useState(false);

  async function refresh() {
    if (!supabase) return;
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) { setSignedIn(false); setLoading(false); return; }
    setSignedIn(true);
    const [p, s] = await Promise.all([
      supabase.from("ceo_subscription_plans").select("plan_code,display_name,monthly_price_inr,yearly_price_inr,monthly_task_limit,monthly_ai_message_limit,max_spaces,max_specialists,features").eq("active", true).order("monthly_price_inr", { ascending: true }),
      supabase.from("ceo_subscriptions").select("plan_code,billing_cycle,status,current_period_end,cancel_at_period_end").in("status", ["active", "trialing", "past_due", "inactive"]).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    ]);
    if (p.error) setMessage("Could not load plans: " + p.error.message);
    else setPlans((p.data ?? []) as Plan[]);
    if (!s.error) setSubscription(s.data as Subscription | null);
    setLoading(false);
  }

  useEffect(() => {
    refresh();
    if (!supabase) return;
    const { data: { subscription: authSubscription } } = supabase.auth.onAuthStateChange(() => refresh());
    return () => authSubscription.unsubscribe();
  }, []);

  async function checkout(planCode: "pro" | "business") {
    if (!supabase) return;
    setBusy(planCode); setMessage("");
    const { data, error } = await supabase.functions.invoke("ceo-billing?action=checkout", { body: { planCode, billingCycle: cycle } });
    setBusy("");
    if (error || data?.error) { setMessage(data?.error ?? error?.message ?? "Checkout could not be started."); return; }
    if (data?.checkoutUrl) window.location.assign(data.checkoutUrl);
    else setMessage("Checkout link was not returned. Please try again.");
  }

  async function cancel() {
    if (!supabase || !window.confirm("Cancel renewal at the end of the current billing period?")) return;
    setBusy("cancel");
    const { data, error } = await supabase.functions.invoke("ceo-billing?action=cancel", { body: {} });
    setBusy("");
    setMessage(error?.message ?? data?.error ?? (data?.cancelAtPeriodEnd ? "Cancellation is scheduled for the end of your current billing period." : "Cancellation could not be confirmed."));
    await refresh();
  }

  if (loading) return <main style={styles.wrap}><p>Loading subscription…</p></main>;
  if (!signedIn) return <main style={styles.wrap}><section style={styles.panel}><h1 style={styles.h1}>8TheCEO plans</h1><p>Sign in to manage your subscription.</p><Link href="/" style={styles.link}>Go to sign in</Link></section></main>;
  const active = subscription?.status === "active" || subscription?.status === "trialing";

  return <main style={styles.wrap}>
    <header style={styles.header}><div><div style={styles.eyebrow}>8THECEO · ACCOUNT</div><h1 style={styles.h1}>Plans & billing</h1><p style={styles.sub}>Choose the operating capacity your company needs.</p></div><Link href="/" style={styles.link}>← Back to workspace</Link></header>
    {message && <div role="status" style={styles.notice}>{message}</div>}
    <section style={styles.current}><div><div style={styles.eyebrow}>CURRENT SUBSCRIPTION</div><h2 style={styles.h2}>{subscription ? subscription.plan_code.toUpperCase() : "FREE"} plan</h2><p style={styles.sub}>{subscription ? "Status: " + subscription.status.replace("_", " ") : "No paid subscription is active."}{subscription?.current_period_end ? " · Period ends " + new Date(subscription.current_period_end).toLocaleDateString() : ""}</p>{subscription?.cancel_at_period_end && <p style={styles.warn}>Renewal is scheduled to stop at period end.</p>}</div>{active && !subscription?.cancel_at_period_end && <button style={styles.secondary} disabled={busy === "cancel"} onClick={cancel}>{busy === "cancel" ? "Working…" : "Cancel renewal"}</button>}</section>
    <div style={styles.cycleRow}><span style={styles.sub}>Billing cycle</span><div style={styles.toggle}><button onClick={() => setCycle("monthly")} style={cycle === "monthly" ? styles.toggleActive : styles.toggleButton}>Monthly</button><button onClick={() => setCycle("yearly")} style={cycle === "yearly" ? styles.toggleActive : styles.toggleButton}>Yearly · Save 17%</button></div></div>
    <section style={styles.grid}>{plans.map(plan => {
      const price = cycle === "monthly" ? plan.monthly_price_inr : plan.yearly_price_inr;
      const current = subscription?.plan_code === plan.plan_code && active;
      return <article key={plan.plan_code} style={{ ...styles.card, ...(plan.plan_code === "pro" ? styles.featured : {}) }}>
        <div style={styles.eyebrow}>{plan.plan_code === "business" ? "FOR TEAMS" : plan.plan_code === "pro" ? "MOST POPULAR" : "GET STARTED"}</div>
        <h2 style={styles.h2}>{plan.display_name}</h2><div style={styles.price}>{money(price)}<span style={styles.per}>{plan.plan_code === "free" ? " forever" : cycle === "monthly" ? " / month" : " / year"}</span></div>
        <ul style={styles.list}><li>{plan.monthly_ai_message_limit == null ? "Flexible AI messages" : plan.monthly_ai_message_limit.toLocaleString("en-IN") + " AI messages / month"}</li><li>{plan.monthly_task_limit == null ? "Flexible scheduled tasks" : plan.monthly_task_limit.toLocaleString("en-IN") + " scheduled tasks / month"}</li><li>{plan.max_spaces == null ? "Unlimited spaces" : plan.max_spaces + " workspace spaces"}</li><li>{plan.max_specialists == null ? "All specialist executives" : plan.max_specialists + " specialist executives"}</li><li>{plan.features?.connectors ? "Connector access" : "Core workspace access"}</li><li>{plan.features?.scheduled_tasks ? "Background scheduled work" : "Manual task management"}</li></ul>
        {plan.plan_code === "free" ? <button style={styles.secondary} disabled>Included</button> : <button style={styles.primary} disabled={!!busy || current} onClick={() => checkout(plan.plan_code as "pro" | "business")}>{busy === plan.plan_code ? "Preparing checkout…" : current ? "Current plan" : "Choose " + plan.display_name}</button>}
      </article>;
    })}</section>
    <p style={styles.foot}>Payments are handled by Razorpay. Your plan changes only after a verified payment event. Prices are in INR. Taxes, if applicable, are shown by the payment provider.</p>
  </main>;
}

const styles: Record<string, React.CSSProperties> = {
  wrap: { minHeight: "100vh", background: "#0b0e13", color: "#f5f6f8", padding: "clamp(20px,5vw,64px)", fontFamily: "Inter,system-ui,sans-serif" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 20, flexWrap: "wrap", maxWidth: 1120, margin: "0 auto 28px" },
  eyebrow: { color: "#a5aab5", fontSize: 11, letterSpacing: "0.14em", fontWeight: 700 },
  h1: { fontSize: "clamp(30px,4vw,44px)", margin: "8px 0", letterSpacing: "-0.04em" },
  h2: { fontSize: 23, margin: "10px 0" },
  sub: { color: "#a5aab5", lineHeight: 1.6, margin: "6px 0" },
  link: { color: "#d5b77a", textDecoration: "none", fontWeight: 650 },
  panel: { maxWidth: 500, margin: "12vh auto", padding: 28, background: "#141922", border: "1px solid #2a303b", borderRadius: 18 },
  current: { maxWidth: 1120, margin: "0 auto 24px", padding: 22, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap", background: "#141922", border: "1px solid #2a303b", borderRadius: 16 },
  warn: { color: "#e8c17c", fontSize: 13 },
  cycleRow: { maxWidth: 1120, margin: "24px auto 16px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" },
  toggle: { display: "flex", padding: 4, background: "#171d27", borderRadius: 10, gap: 4 },
  toggleButton: { border: 0, background: "transparent", color: "#b8bfca", padding: "10px 14px", borderRadius: 8, cursor: "pointer" },
  toggleActive: { border: 0, background: "#303a49", color: "#fff", padding: "10px 14px", borderRadius: 8, cursor: "pointer" },
  grid: { maxWidth: 1120, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 16 },
  card: { background: "#141922", border: "1px solid #2a303b", borderRadius: 16, padding: 22, display: "flex", flexDirection: "column", minHeight: 390 },
  featured: { borderColor: "#a88a52", boxShadow: "0 0 0 1px #a88a5230" },
  price: { fontSize: 30, fontWeight: 750, margin: "14px 0" },
  per: { fontSize: 13, fontWeight: 500, color: "#a5aab5" },
  list: { paddingLeft: 18, color: "#c5cbd5", lineHeight: 2.1, fontSize: 14, flex: 1 },
  primary: { border: 0, borderRadius: 10, padding: "12px 16px", background: "#d4b577", color: "#17130c", fontWeight: 750, cursor: "pointer" },
  secondary: { border: "1px solid #3b4554", borderRadius: 10, padding: "12px 16px", background: "#1b222d", color: "#f2f4f7", fontWeight: 650, cursor: "pointer" },
  notice: { maxWidth: 1120, margin: "0 auto 18px", border: "1px solid #4b5668", background: "#171d27", color: "#e8c17c", padding: 14, borderRadius: 10 },
  foot: { maxWidth: 1120, margin: "24px auto", color: "#8993a2", fontSize: 12, lineHeight: 1.6 },
};
