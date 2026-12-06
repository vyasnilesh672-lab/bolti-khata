import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  BellRing,
  Compass,
  Mic,
  Package,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatIndianDate, formatINR, getDemoTodayIso } from "@/lib/khata-format";
import { useKhata } from "@/lib/khata-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Overview — Vernacular AI Khata" },
      {
        name: "description",
        content: "Today's collections, outstanding udhaar, due commitments, and instant voice ledger entry.",
      },
      { property: "og:title", content: "Vernacular AI Khata — Conversational Ledger Demo" },
      {
        property: "og:description",
        content: "A zero-typing, conversational ledger for local Indian vendors, powered by WhatsApp and voice AI.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OverviewPage,
});

function CollectionArc({ collected, total }: { collected: number; total: number }) {
  const pct = total > 0 ? Math.min(100, Math.round((collected / total) * 100)) : 0;
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="relative h-16 w-16 shrink-0 flex items-center justify-center">
      <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r={radius} fill="none" stroke="var(--border)" strokeWidth="6" />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500"
        />
      </svg>
      <span className="absolute font-mono text-xs font-semibold text-primary tabular-inr">{pct}%</span>
    </div>
  );
}

function OverviewPage() {
  const {
    state,
    todayCollections,
    totalOutstandingUdhaar,
    dueTodayAmount,
    dueTodayCount,
    customerSummaries,
    setDemoGuideOpen,
  } = useKhata();

  const today = getDemoTodayIso();
  const recentEntries = state.entries.slice(0, 6);
  const openReminders = state.reminders.filter((r) => r.amountDue > 0 && r.replyStatus !== "paid").slice(0, 3);
  const promisedCount = state.reminders.filter((r) => r.replyStatus === "pay_friday").length;
  const overdueCount = state.reminders.filter((r) => r.overdueDays > 0 && r.amountDue > 0).length;
  const rawGarlic = state.inventory.find((i) => i.id === "inv-raw-garlic");
  const topUdhaar = [...customerSummaries].sort((a, b) => b.netUdhaar - a.netUdhaar)[0];

  return (
    <div className="space-y-6">
      {/* Masthead */}
      <section className="khata-rule py-6 border-b border-border khata-rise">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-wider text-primary font-medium">
              Homingo Hack Days · Sample day: {formatIndianDate(today)}
            </p>
            <h1 className="text-3xl sm:text-4xl font-semibold text-foreground leading-tight">
              Vernacular AI Khata
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              A zero-typing, conversational ledger for local Indian vendors, powered by WhatsApp and voice AI.
            </p>
            <p className="text-xs font-medium text-primary">Local demo · rule-based voice parsing · simulated WhatsApp</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button asChild variant="coral" size="lg" className="gap-2">
              <Link to="/voice">
                <Mic className="h-4 w-4" />
                Add by Voice
              </Link>
            </Button>
            <Button variant="outline" size="lg" onClick={() => setDemoGuideOpen(true)}>
              <Compass className="h-4 w-4" />
              Try the demo
            </Button>
          </div>
        </div>
      </section>

      {/* KPI Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Shop summary">
        <div className="khata-card p-4 sm:p-5 khata-rise" style={{ animationDelay: "40ms" }}>
          <p className="text-xs font-medium text-muted-foreground">Today&apos;s Collections (Jama)</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-success tabular-inr">
            {formatINR(todayCollections)}
          </p>
          <p className="mt-1.5 text-xs text-muted-foreground">Confirmed cash &amp; UPI entries today</p>
        </div>

        <div className="khata-card p-4 sm:p-5 khata-rise" style={{ animationDelay: "80ms" }}>
          <p className="text-xs font-medium text-muted-foreground">Outstanding Udhaar</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-coral tabular-inr">
            {formatINR(totalOutstandingUdhaar)}
          </p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Across {customerSummaries.filter((c) => c.netUdhaar > 0).length} active customer khatas
          </p>
        </div>

        <div className="khata-card p-4 sm:p-5 khata-rise" style={{ animationDelay: "120ms" }}>
          <p className="text-xs font-medium text-muted-foreground">Due Today &amp; Overdue</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-foreground tabular-inr">
            {formatINR(dueTodayAmount)}
          </p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {dueTodayCount} bills pending · {overdueCount} overdue
          </p>
        </div>

        <div
          className="khata-card p-4 sm:p-5 flex items-center justify-between gap-3 khata-rise"
          style={{ animationDelay: "160ms" }}
        >
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">Today&apos;s Recovery</p>
            <p className="mt-1.5 text-sm font-semibold text-foreground">
              {promisedCount} promised reply
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Collections vs open due</p>
          </div>
          <CollectionArc collected={todayCollections} total={todayCollections + dueTodayAmount} />
        </div>
      </section>

      {/* Main Two-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <section className="lg:col-span-2 py-5 khata-rise" style={{ animationDelay: "180ms" }}>
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-border">
            <div>
              <h2 className="text-xl font-semibold text-foreground">Recent Khata Activity</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Every entry is recorded only after explicit vendor confirmation.
              </p>
            </div>
            <Button asChild variant="ghost" size="sm" className="text-primary">
              <Link to="/ledger">
                View full ledger
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>

          <div className="divide-y divide-border">
            {recentEntries.map((entry) => {
              const isJama = entry.type === "jama";
              return (
                <div key={entry.id} className="py-3.5 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={
                        isJama
                          ? "mt-0.5 h-8 w-8 rounded-md bg-success-soft text-success flex items-center justify-center shrink-0"
                          : "mt-0.5 h-8 w-8 rounded-md bg-coral-soft text-coral flex items-center justify-center shrink-0"
                      }
                    >
                      {isJama ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <p className="text-sm font-semibold text-foreground truncate">{entry.customerName}</p>
                        <span className="font-mono text-[11px] text-muted-foreground">{entry.code}</span>
                      </div>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">{entry.item}</p>
                      <p className="text-[11px] font-mono text-muted-foreground/85 truncate mt-1">
                        &ldquo;{entry.rawPhrase}&rdquo;
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      className={
                        isJama
                          ? "font-mono text-sm font-semibold text-success tabular-inr"
                          : "font-mono text-sm font-semibold text-coral tabular-inr"
                      }
                    >
                      {isJama ? "+" : "-"}
                      {formatINR(entry.amount)}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{formatIndianDate(entry.date)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Rail: Due Reminders & Shop Insights */}
        <div className="space-y-6">
          <section className="py-5 khata-rise" style={{ animationDelay: "220ms" }}>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
              <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <BellRing className="h-4 w-4 text-primary" />
                Due Reminders
              </h2>
              <Link to="/reminders" className="text-xs font-medium text-primary hover:underline">
                Open all
              </Link>
            </div>

            {openReminders.length === 0 ? (
              <p className="py-6 text-sm text-muted-foreground text-center">
                All due bills have been settled in this demo.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {openReminders.map((rem) => (
                  <div key={rem.id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-foreground truncate">{rem.customerName}</p>
                      <span className="font-mono text-sm font-semibold text-foreground tabular-inr">
                        {formatINR(rem.amountDue)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className={rem.overdueDays > 0 ? "text-destructive font-medium" : "text-muted-foreground"}>
                        {rem.overdueDays > 0 ? `${rem.overdueDays}d overdue` : "Due today"}
                      </span>
                      <span className="text-muted-foreground truncate max-w-[160px]">{rem.replyNote}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <Button asChild variant="outline" size="sm" className="w-full mt-3">
              <Link to="/reminders">Simulate WhatsApp replies</Link>
            </Button>
          </section>

          <section className="py-5 border-t border-border space-y-3 khata-rise" style={{ animationDelay: "260ms" }}>
            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-coral" />
              Shop Insights (Demo)
            </h2>
            <ul className="space-y-2.5 text-xs text-muted-foreground leading-relaxed">
              <li className="flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <span>
                  <strong className="text-foreground">Human-in-the-loop safety:</strong> Voice entries never write automatically until the vendor taps Confirm.
                </span>
              </li>
              {topUdhaar && topUdhaar.netUdhaar > 0 && (
                <li className="flex items-start gap-2">
                  <ArrowUpRight className="h-4 w-4 text-coral shrink-0 mt-0.5" />
                  <span>
                    Highest open khata is <strong className="text-foreground">{topUdhaar.customer.name}</strong> at{" "}
                    <strong className="text-foreground">{formatINR(topUdhaar.netUdhaar)}</strong>.
                  </span>
                </li>
              )}
              {rawGarlic && (
                <li className="flex items-start gap-2">
                  <Package className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-foreground">{rawGarlic.quantity} kg Raw Garlic</strong> ready for peeling transformation (+₹1,150 value per 20 kg batch).{" "}
                    <Link to="/inventory" className="text-primary font-medium underline underline-offset-2">
                      Transform stock
                    </Link>
                  </span>
                </li>
              )}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
