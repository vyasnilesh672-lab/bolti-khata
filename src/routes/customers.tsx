import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownLeft, ArrowUpRight, BellRing, Info, MapPin, Mic, Phone } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { formatIndianDate, formatINR } from "@/lib/khata-format";
import { useKhata } from "@/lib/khata-store";
import type { CustomerSummary } from "@/lib/khata-types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/customers")({
  head: () => ({
    meta: [
      { title: "Customers — Vernacular AI Khata" },
      {
        name: "description",
        content: "Customer khatas, synced udhaar balances, payment history, commitments, and explainable demo reliability indicator.",
      },
      { property: "og:title", content: "Customers — Vernacular AI Khata" },
      { property: "og:description", content: "View customer balances, history, and upcoming payment commitments." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CustomersPage,
});

function ScoreArc({ score, band }: { score: number; band: CustomerSummary["reliabilityBand"] }) {
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const stroke =
    band === "Steady" ? "var(--success)" : band === "Watch" ? "var(--warning)" : "var(--coral)";

  return (
    <div className="relative h-14 w-14 shrink-0 flex items-center justify-center">
      <svg className="h-14 w-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
        <circle cx="28" cy="28" r={radius} fill="none" stroke="var(--border)" strokeWidth="5" />
        <circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          stroke={stroke}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500"
        />
      </svg>
      <span className="absolute font-mono text-xs font-semibold text-foreground">{score}</span>
    </div>
  );
}

function CustomersPage() {
  const { state, customerSummaries } = useKhata();
  const [selectedId, setSelectedId] = useState<string>(() => customerSummaries[0]?.customer.id ?? "");

  const selected =
    customerSummaries.find((s) => s.customer.id === selectedId) ?? customerSummaries[0];

  const history = selected
    ? state.entries.filter((e) => e.customerId === selected.customer.id)
    : [];

  return (
    <div className="space-y-5">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-primary font-medium">
            Synced Customer Khatas · {customerSummaries.length} Local Buyers
          </p>
          <h1 className="text-3xl font-semibold text-foreground mt-1">Customers</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Inspect individual balances, spoken entry history, upcoming commitments, and sample payment patterns.
          </p>
        </div>
        <Button asChild variant="coral">
          <Link to="/voice">
            <Mic className="h-4 w-4" />
            Voice entry
          </Link>
        </Button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Customer List */}
        <section className="lg:col-span-5 space-y-2.5" aria-label="Customer list">
          {customerSummaries.map((item) => {
            const isSelected = selected?.customer.id === item.customer.id;
            return (
              <Button variant="ghost"
                key={item.customer.id}
                type="button"
                onClick={() => setSelectedId(item.customer.id)}
                className={cn(
                  "h-auto block whitespace-normal w-full text-left khata-card p-4 transition-all cursor-pointer",
                  isSelected
                    ? "border-primary ring-1 ring-primary/30 bg-card"
                    : "hover:border-primary/40",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-base text-foreground truncate">{item.customer.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">{item.customer.area}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={cn(
                        "font-mono text-base font-semibold tabular-inr",
                        item.netUdhaar > 0 ? "text-coral" : "text-success",
                      )}
                    >
                      {item.netUdhaar > 0 ? formatINR(item.netUdhaar) : "Settled"}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {item.netUdhaar > 0 ? "Net udhaar" : "₹0 due"}
                    </p>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-border flex items-center justify-between gap-2 text-xs">
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 font-medium",
                      item.reliabilityBand === "Steady"
                        ? "bg-success-soft text-success"
                        : item.reliabilityBand === "Watch"
                          ? "bg-warning-soft text-warning"
                          : "bg-coral-soft text-coral",
                    )}
                  >
                    Demo score {item.reliabilityScore}/100 · {item.reliabilityBand}
                  </span>
                  <span className="text-muted-foreground truncate max-w-[155px]">
                    {item.nextCommitment ?? "No open due"}
                  </span>
                </div>
              </Button>
            );
          })}
        </section>

        {/* Selected Customer Profile & History */}
        <section className="lg:col-span-7">
          {selected ? (
            <div className="khata-card khata-rule p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-border">
                <div>
                  <h2 className="text-2xl font-semibold text-foreground">{selected.customer.name}</h2>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5" />
                      {selected.customer.phone}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {selected.customer.area}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">{selected.customer.notes}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button asChild size="sm" variant="outline">
                    <Link to="/reminders">
                      <BellRing className="h-3.5 w-3.5" />
                      Reminders
                    </Link>
                  </Button>
                </div>
              </div>

              {/* Balance Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-md border border-border bg-background p-3">
                  <p className="text-[11px] text-muted-foreground">Open Udhaar</p>
                  <p className="font-mono text-lg font-semibold text-coral tabular-inr mt-0.5">
                    {formatINR(selected.netUdhaar)}
                  </p>
                </div>
                <div className="rounded-md border border-border bg-background p-3">
                  <p className="text-[11px] text-muted-foreground">Total Billed</p>
                  <p className="font-mono text-lg font-semibold text-foreground tabular-inr mt-0.5">
                    {formatINR(selected.totalUdhaar)}
                  </p>
                </div>
                <div className="rounded-md border border-border bg-background p-3">
                  <p className="text-[11px] text-muted-foreground">Total Paid</p>
                  <p className="font-mono text-lg font-semibold text-success tabular-inr mt-0.5">
                    {formatINR(selected.totalJama)}
                  </p>
                </div>
              </div>

              {/* Explainable Sample Reliability Indicator */}
              <div className="rounded-lg border border-border bg-background p-4 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-mono uppercase tracking-wide text-primary font-medium">
                      Explainable Sample Risk Indicator
                    </p>
                    <p className="text-sm font-semibold text-foreground mt-0.5">
                      {selected.reliabilityBand} payment habit ({selected.reliabilityScore} / 100)
                    </p>
                  </div>
                  <ScoreArc score={selected.reliabilityScore} band={selected.reliabilityBand} />
                </div>
                <ul className="space-y-1 text-xs text-muted-foreground list-disc pl-4">
                  {selected.reliabilityReasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
                <p className="flex items-start gap-1.5 text-[11px] text-muted-foreground pt-2 border-t border-border">
                  <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-primary" />
                  <span>
                    Sample demo heuristic computed from local shop history only. Not a credit bureau score or financial advice.
                  </span>
                </p>
              </div>

              {/* Upcoming Commitment */}
              {selected.nextCommitment && (
                <div className="rounded-md bg-teal-soft/70 border border-primary/20 px-4 py-3 flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-primary">Upcoming commitment: {selected.nextCommitment}</span>
                  <Link to="/reminders" className="font-semibold text-primary underline underline-offset-2 shrink-0">
                    Update reply
                  </Link>
                </div>
              )}

              {/* Customer Transaction History */}
              <div>
                <h3 className="text-base font-semibold text-foreground pb-2.5 border-b border-border">
                  Khata History ({history.length})
                </h3>
                {history.length === 0 ? (
                  <p className="py-6 text-xs text-muted-foreground">No entries recorded for this customer yet.</p>
                ) : (
                  <div className="divide-y divide-border">
                    {history.map((entry) => (
                      <div key={entry.id} className="py-3 flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          {entry.type === "jama" ? (
                            <ArrowDownLeft className="h-4 w-4 text-success mt-0.5 shrink-0" />
                          ) : (
                            <ArrowUpRight className="h-4 w-4 text-coral mt-0.5 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{entry.item}</p>
                            <p className="text-[11px] font-mono text-muted-foreground truncate">
                              {entry.code} · &ldquo;{entry.rawPhrase}&rdquo;
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p
                            className={cn(
                              "font-mono text-sm font-semibold tabular-inr",
                              entry.type === "jama" ? "text-success" : "text-coral",
                            )}
                          >
                            {entry.type === "jama" ? "+" : "-"}
                            {formatINR(entry.amount)}
                          </p>
                          <p className="text-[11px] text-muted-foreground">{formatIndianDate(entry.date)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="khata-card p-8 text-center text-sm text-muted-foreground">
              Select a customer to view their khata profile.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}