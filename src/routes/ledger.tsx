import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownLeft, ArrowUpRight, CheckCircle2, Mic, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { formatIndianDate, formatINR } from "@/lib/khata-format";
import { useKhata } from "@/lib/khata-store";
import type { EntryStatus, EntryType, LedgerEntry } from "@/lib/khata-types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/ledger")({
  head: () => ({
    meta: [
      { title: "Payment Ledger — Vernacular AI Khata" },
      {
        name: "description",
        content: "Searchable and filterable khata entries with debit/credit status, quick payment recording, and detail drawer.",
      },
      { property: "og:title", content: "Payment Ledger — Vernacular AI Khata" },
      { property: "og:description", content: "Track every confirmed udhaar and jama entry in one local ledger." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PaymentLedgerPage,
});

const STATUS_STYLE: Record<EntryStatus, { label: string; className: string }> = {
  paid: { label: "Paid", className: "bg-success-soft text-success" },
  pending: { label: "Pending", className: "bg-warning-soft text-warning" },
  promised: { label: "Promised", className: "bg-teal-soft text-primary" },
  overdue: { label: "Overdue", className: "bg-coral-soft text-coral" },
};

function PaymentLedgerPage() {
  const { state, recordEntryPayment } = useKhata();
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | EntryType>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | EntryStatus>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [partialInput, setPartialInput] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.entries.filter((e) => {
      if (typeFilter !== "all" && e.type !== typeFilter) return false;
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      if (!q) return true;
      return (
        e.customerName.toLowerCase().includes(q) ||
        e.item.toLowerCase().includes(q) ||
        e.rawPhrase.toLowerCase().includes(q) ||
        e.code.toLowerCase().includes(q)
      );
    });
  }, [state.entries, query, typeFilter, statusFilter]);

  const selectedEntry: LedgerEntry | undefined = state.entries.find((e) => e.id === selectedId);
  const remainingForSelected = selectedEntry ? Math.max(0, selectedEntry.amount - selectedEntry.paidAmount) : 0;

  const handleMarkPaid = (entry: LedgerEntry) => {
    const due = Math.max(0, entry.amount - entry.paidAmount);
    if (due <= 0) return;
    recordEntryPayment(entry.id, due);
    toast.success(`Recorded ${formatINR(due)} full payment for ${entry.customerName}`);
  };

  const handlePartialPay = () => {
    if (!selectedEntry) return;
    const amt = Number(partialInput);
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.error("Enter a valid positive INR amount.");
      return;
    }
    if (amt > remainingForSelected) {
      toast.error(`Amount exceeds remaining due (${formatINR(remainingForSelected)}).`);
      return;
    }
    recordEntryPayment(selectedEntry.id, amt);
    setPartialInput("");
    toast.success(`Logged ${formatINR(amt)} payment against ${selectedEntry.code}`);
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-primary font-medium">
            Synced Local Ledger · {state.entries.length} Entries
          </p>
          <h1 className="text-3xl font-semibold text-foreground mt-1">Payment Ledger</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Filter udhaar and jama entries, inspect original spoken phrases, and record settlements.
          </p>
        </div>
        <Button asChild variant="coral">
          <Link to="/voice">
            <Mic className="h-4 w-4" />
            Add via Voice
          </Link>
        </Button>
      </header>

      {/* Search & Filters */}
      <section className="khata-card p-4 flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customer, item, code, or spoken phrase…"
            className="pl-9 bg-background"
            aria-label="Search ledger entries"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(["all", "udhaar", "jama"] as const).map((t) => (
            <Button variant="ghost"
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer",
                typeFilter === t
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background text-muted-foreground border-border hover:text-foreground",
              )}
            >
              {t === "all" ? "All types" : t === "udhaar" ? "Udhaar" : "Jama"}
            </Button>
          ))}
          <span className="h-4 w-px bg-border mx-1 hidden sm:inline-block" />
          {(["all", "overdue", "pending", "promised", "paid"] as const).map((st) => (
            <Button variant="ghost"
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                "px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer capitalize",
                statusFilter === st
                  ? "bg-secondary text-secondary-foreground border-primary/40"
                  : "bg-background text-muted-foreground border-border hover:text-foreground",
              )}
            >
              {st}
            </Button>
          ))}
        </div>
      </section>

      {/* Ledger Table (Desktop) & Stacked Cards (Mobile) */}
      <section className="khata-card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="font-display text-lg font-medium text-foreground">No matching ledger entries</p>
            <p className="text-xs text-muted-foreground">Try clearing your search or filters.</p>
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/45 text-left text-xs text-muted-foreground">
                    <th className="py-3 px-4 font-medium">Entry &amp; Customer</th>
                    <th className="py-3 px-4 font-medium">Date</th>
                    <th className="py-3 px-4 font-medium">Type</th>
                    <th className="py-3 px-4 font-medium text-right">Amount</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((entry) => {
                    const st = STATUS_STYLE[entry.status];
                    const unpaid = entry.type === "udhaar" ? Math.max(0, entry.amount - entry.paidAmount) : 0;
                    return (
                      <tr
                        key={entry.id}
                        onClick={() => setSelectedId(entry.id)}
                        className="hover:bg-background/80 transition-colors cursor-pointer"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-muted-foreground">{entry.code}</span>
                            <span className="font-semibold text-foreground">{entry.customerName}</span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-md">{entry.item}</p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-muted-foreground whitespace-nowrap">
                          {formatIndianDate(entry.date)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 text-xs font-medium">
                            {entry.type === "jama" ? (
                              <>
                                <ArrowDownLeft className="h-3.5 w-3.5 text-success" />
                                <span className="text-success">Jama</span>
                              </>
                            ) : (
                              <>
                                <ArrowUpRight className="h-3.5 w-3.5 text-coral" />
                                <span className="text-coral">Udhaar</span>
                              </>
                            )}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-inr whitespace-nowrap">
                          <span className={entry.type === "jama" ? "text-success" : "text-foreground"}>
                            {entry.type === "jama" ? "+" : ""}
                            {formatINR(entry.amount)}
                          </span>
                          {unpaid > 0 && unpaid < entry.amount && (
                            <p className="text-[11px] font-normal text-muted-foreground">{formatINR(unpaid)} left</p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium", st.className)}>
                            {st.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          {unpaid > 0 ? (
                            <Button size="sm" variant="outline" onClick={() => handleMarkPaid(entry)}>
                              <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                              Mark paid
                            </Button>
                          ) : (
                            <Button size="sm" variant="ghost" onClick={() => setSelectedId(entry.id)}>
                              Details
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked List */}
            <div className="md:hidden divide-y divide-border">
              {filtered.map((entry) => {
                const st = STATUS_STYLE[entry.status];
                const unpaid = entry.type === "udhaar" ? Math.max(0, entry.amount - entry.paidAmount) : 0;
                return (
                  <div
                    key={entry.id}
                    onClick={() => setSelectedId(entry.id)}
                    className="p-4 space-y-2.5 active:bg-background/80 cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-foreground truncate">{entry.customerName}</p>
                        <p className="text-xs text-muted-foreground truncate">{entry.item}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className={cn("font-mono text-sm font-semibold tabular-inr", entry.type === "jama" ? "text-success" : "text-coral")}>
                          {entry.type === "jama" ? "+" : "-"}
                          {formatINR(entry.amount)}
                        </p>
                        <p className="text-[11px] text-muted-foreground">{formatIndianDate(entry.date)}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", st.className)}>{st.label}</span>
                      {unpaid > 0 && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMarkPaid(entry);
                          }}
                        >
                          Mark paid ({formatINR(unpaid)})
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Entry Detail Drawer */}
      <Sheet open={selectedEntry !== undefined} onOpenChange={(open) => !open && setSelectedId(null)}>
        <SheetContent className="w-full sm:max-w-md bg-card border-l border-border overflow-y-auto">
          {selectedEntry && (
            <>
              <SheetHeader className="text-left pb-4 border-b border-border">
                <p className="font-mono text-xs text-primary">{selectedEntry.code} · Local Khata Record</p>
                <SheetTitle className="font-display text-2xl">{selectedEntry.customerName}</SheetTitle>
                <SheetDescription>{selectedEntry.item}</SheetDescription>
              </SheetHeader>

              <div className="py-5 space-y-5">
                <div className="rounded-lg border border-border bg-background p-4 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-muted-foreground">Total Amount</p>
                    <p className="font-mono text-lg font-semibold tabular-inr mt-0.5">{formatINR(selectedEntry.amount)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Type &amp; Status</p>
                    <p className="font-medium capitalize mt-1">
                      {selectedEntry.type} · {selectedEntry.status}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Recorded Date</p>
                    <p className="mt-0.5">{formatIndianDate(selectedEntry.date)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Remaining Due</p>
                    <p className="font-mono font-semibold text-coral tabular-inr mt-0.5">
                      {selectedEntry.type === "udhaar" ? formatINR(remainingForSelected) : "₹0"}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">Original Voice / Text Phrase</p>
                  <p className="rounded-md border border-border bg-background px-3.5 py-2.5 font-mono text-xs text-foreground">
                    &ldquo;{selectedEntry.rawPhrase}&rdquo;
                  </p>
                  {selectedEntry.commitmentNote && (
                    <p className="text-xs text-primary pt-1">Commitment: {selectedEntry.commitmentNote}</p>
                  )}
                </div>

                {selectedEntry.type === "udhaar" && remainingForSelected > 0 && (
                  <div className="rounded-lg border border-border bg-background p-4 space-y-3">
                    <p className="text-sm font-semibold text-foreground">Record Payment</p>
                    <Button variant="khata" className="w-full" onClick={() => handleMarkPaid(selectedEntry)}>
                      <CheckCircle2 className="h-4 w-4" />
                      Mark Full {formatINR(remainingForSelected)} Paid
                    </Button>
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        min={1}
                        max={remainingForSelected}
                        value={partialInput}
                        onChange={(e) => setPartialInput(e.target.value)}
                        placeholder="Partial ₹ amount"
                        className="bg-card font-mono"
                      />
                      <Button variant="outline" onClick={handlePartialPay}>
                        Log Partial
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}