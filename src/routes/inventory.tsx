import { createFileRoute } from "@tanstack/react-router";
import { AlertCircle, ArrowRight, CheckCircle2, Info, Package, RefreshCw, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatIndianDate, formatINR, formatQty } from "@/lib/khata-format";
import { calculateGarlicTransform } from "@/lib/khata-seed";
import { useKhata } from "@/lib/khata-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/inventory")({
  head: () => ({
    meta: [
      { title: "Inventory & Transformation — Vernacular AI Khata" },
      {
        name: "description",
        content: "Track local shop stock and simulate raw-to-processed garlic transformation with yield and value breakdown.",
      },
      { property: "og:title", content: "Inventory & Transformation — Vernacular AI Khata" },
      { property: "og:description", content: "Stock list and interactive garlic peeling transformation demo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: InventoryPage,
});

function InventoryPage() {
  const { state, applyGarlicTransform } = useKhata();

  // Preloaded with exact Homingo Hack Days garlic transformation example
  const [rawQty, setRawQty] = useState("20");
  const [rawRate, setRawRate] = useState("80");
  const [peeledQty, setPeeledQty] = useState("16");
  const [peeledRate, setPeeledRate] = useState("170");
  const [skinQty, setSkinQty] = useState("3");
  const [skinRate, setSkinRate] = useState("10");
  const [lossQty, setLossQty] = useState("1");

  const rawGarlicStock = state.inventory.find((i) => i.id === "inv-raw-garlic");
  const peeledGarlicStock = state.inventory.find((i) => i.id === "inv-peeled-garlic");
  const skinGarlicStock = state.inventory.find((i) => i.id === "inv-garlic-skin");
  const availableRawKg = rawGarlicStock?.quantity ?? 0;

  const preview = useMemo(() => {
    return calculateGarlicTransform({
      rawQtyKg: Number(rawQty),
      rawRatePerKg: Number(rawRate),
      peeledQtyKg: Number(peeledQty),
      peeledRatePerKg: Number(peeledRate),
      skinQtyKg: Number(skinQty),
      skinRatePerKg: Number(skinRate),
      lossQtyKg: Number(lossQty),
      availableRawKg,
    });
  }, [rawQty, rawRate, peeledQty, peeledRate, skinQty, skinRate, lossQty, availableRawKg]);

  const handleApplyTransform = () => {
    const res = applyGarlicTransform({
      rawQtyKg: Number(rawQty),
      rawRatePerKg: Number(rawRate),
      peeledQtyKg: Number(peeledQty),
      peeledRatePerKg: Number(peeledRate),
      skinQtyKg: Number(skinQty),
      skinRatePerKg: Number(skinRate),
      lossQtyKg: Number(lossQty),
    });
    if (!res.ok) {
      toast.error(res.error ?? "Cannot run stock transformation.");
      return;
    }
    toast.success(
      `Transformed ${rawQty} kg raw garlic into ${peeledQty} kg peeled + ${skinQty} kg skin (Demo simulation).`,
    );
  };

  const loadPresetExample = () => {
    setRawQty("20");
    setRawRate("80");
    setPeeledQty("16");
    setPeeledRate("170");
    setSkinQty("3");
    setSkinRate("10");
    setLossQty("1");
  };

  const totalStockValue = state.inventory.reduce((sum, i) => sum + i.quantity * i.ratePerUnit, 0);

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-primary font-medium">
            Local Demo Simulation · Stock Value {formatINR(totalStockValue)}
          </p>
          <h1 className="text-3xl font-semibold text-foreground mt-1">Inventory &amp; Stock Transformation</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track raw produce and processed goods — including peeling yield, by-products, and process loss.
          </p>
        </div>
      </header>

      {/* Interactive Garlic Transformation Workflow */}
      <section className="khata-card khata-rule p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-mono font-medium text-coral">
              <Sparkles className="h-3.5 w-3.5" />
              Transform Stock Workflow · Garlic Peeling Example
            </span>
            <h2 className="text-2xl font-semibold text-foreground mt-0.5">
              Raw Garlic → Peeled Garlic + Skin + Process Loss
            </h2>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={loadPresetExample}>
            <RefreshCw className="h-3.5 w-3.5" />
            Load 20 kg preset
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Inputs */}
          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-lg border border-border bg-background p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-foreground">1. Raw Input Batch</p>
                <span className="font-mono text-xs text-primary">In stock: {formatQty(availableRawKg)} kg</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="raw-qty" className="text-xs">Raw Garlic (kg)</Label>
                  <Input
                    id="raw-qty"
                    type="number"
                    min={1}
                    step="0.5"
                    value={rawQty}
                    onChange={(e) => setRawQty(e.target.value)}
                    className="bg-card font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="raw-rate" className="text-xs">Cost Rate (₹/kg)</Label>
                  <Input
                    id="raw-rate"
                    type="number"
                    min={0}
                    value={rawRate}
                    onChange={(e) => setRawRate(e.target.value)}
                    className="bg-card font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-background p-4 space-y-3">
              <p className="text-sm font-semibold text-foreground">2. Outputs &amp; Process Loss (must sum to input)</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="peeled-qty" className="text-xs">Peeled Garlic (kg)</Label>
                  <Input
                    id="peeled-qty"
                    type="number"
                    min={0}
                    step="0.5"
                    value={peeledQty}
                    onChange={(e) => setPeeledQty(e.target.value)}
                    className="bg-card font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="peeled-rate" className="text-xs">Selling Rate (₹/kg)</Label>
                  <Input
                    id="peeled-rate"
                    type="number"
                    min={0}
                    value={peeledRate}
                    onChange={(e) => setPeeledRate(e.target.value)}
                    className="bg-card font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="skin-qty" className="text-xs">Garlic Skin By-product (kg)</Label>
                  <Input
                    id="skin-qty"
                    type="number"
                    min={0}
                    step="0.5"
                    value={skinQty}
                    onChange={(e) => setSkinQty(e.target.value)}
                    className="bg-card font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="skin-rate" className="text-xs">By-product Rate (₹/kg)</Label>
                  <Input
                    id="skin-rate"
                    type="number"
                    min={0}
                    value={skinRate}
                    onChange={(e) => setSkinRate(e.target.value)}
                    className="bg-card font-mono"
                  />
                </div>
                <div className="col-span-2 space-y-1">
                  <Label htmlFor="loss-qty" className="text-xs">Process Loss / Moisture &amp; Waste (kg @ ₹0)</Label>
                  <Input
                    id="loss-qty"
                    type="number"
                    min={0}
                    step="0.5"
                    value={lossQty}
                    onChange={(e) => setLossQty(e.target.value)}
                    className="bg-card font-mono"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Before / After Preview & Yield Breakdown */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-4">
            {preview.ok && preview.record ? (
              <div className="rounded-lg border border-border bg-background p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-foreground">Before → After Impact Preview</p>
                  <span className="rounded-full bg-teal-soft px-2.5 py-0.5 font-mono text-xs font-semibold text-primary">
                    {preview.record.yieldPercent}% peeled yield
                  </span>
                </div>

                {/* Visual Mass Split Bar */}
                <div className="space-y-1.5">
                  <div className="h-3 w-full rounded-full overflow-hidden flex bg-muted">
                    <div
                      className="bg-primary transition-all duration-300"
                      style={{ width: `${(Number(peeledQty) / Math.max(0.01, Number(rawQty))) * 100}%` }}
                    />
                    <div
                      className="bg-warning transition-all duration-300"
                      style={{ width: `${(Number(skinQty) / Math.max(0.01, Number(rawQty))) * 100}%` }}
                    />
                    <div
                      className="bg-coral/60 transition-all duration-300"
                      style={{ width: `${(Number(lossQty) / Math.max(0.01, Number(rawQty))) * 100}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap justify-between gap-2 text-[11px] text-muted-foreground">
                    <span className="text-primary font-medium">
                      Peeled: {peeledQty} kg ({Math.round((Number(peeledQty) / Number(rawQty)) * 100)}%)
                    </span>
                    <span className="text-warning font-medium">
                      Skin: {skinQty} kg ({Math.round((Number(skinQty) / Number(rawQty)) * 100)}%)
                    </span>
                    <span className="text-coral font-medium">
                      Loss: {lossQty} kg ({Math.round((Number(lossQty) / Number(rawQty)) * 100)}%)
                    </span>
                  </div>
                </div>

                {/* Value Comparison */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  <div className="rounded-md bg-card border border-border p-3">
                    <p className="text-[11px] text-muted-foreground">Before (Raw Input)</p>
                    <p className="font-mono text-base font-semibold text-foreground tabular-inr mt-0.5">
                      {formatINR(preview.record.inputValue)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {rawQty} kg @ ₹{rawRate}/kg
                    </p>
                  </div>
                  <div className="rounded-md bg-card border border-border p-3">
                    <p className="text-[11px] text-muted-foreground">After (Sellable Output)</p>
                    <p className="font-mono text-base font-semibold text-primary tabular-inr mt-0.5">
                      {formatINR(preview.record.totalOutputValue)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Peeled + Skin
                    </p>
                  </div>
                  <div className="rounded-md bg-success-soft border border-success/20 p-3">
                    <p className="text-[11px] text-success">Gross Value Added</p>
                    <p className="font-mono text-base font-semibold text-success tabular-inr mt-0.5">
                      {preview.record.valueAdded >= 0 ? "+" : ""}
                      {formatINR(preview.record.valueAdded)}
                    </p>
                    <p className="text-[11px] text-success/80">Excl. peeling labour</p>
                  </div>
                </div>

                {/* Stock Before -> After Table */}
                <div className="text-xs border-t border-border pt-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Raw Garlic stock</span>
                    <span className="font-mono text-foreground inline-flex items-center gap-1.5">
                      {formatQty(availableRawKg)} kg <ArrowRight className="h-3 w-3 text-muted-foreground" />
                      <strong className="text-coral">{formatQty(availableRawKg - Number(rawQty))} kg</strong>
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Peeled Garlic stock</span>
                    <span className="font-mono text-foreground inline-flex items-center gap-1.5">
                      {formatQty(peeledGarlicStock?.quantity ?? 0)} kg{" "}
                      <ArrowRight className="h-3 w-3 text-muted-foreground" />
                      <strong className="text-success">
                        {formatQty((peeledGarlicStock?.quantity ?? 0) + Number(peeledQty))} kg
                      </strong>
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Garlic Skin stock</span>
                    <span className="font-mono text-foreground inline-flex items-center gap-1.5">
                      {formatQty(skinGarlicStock?.quantity ?? 0)} kg{" "}
                      <ArrowRight className="h-3 w-3 text-muted-foreground" />
                      <strong className="text-primary">
                        {formatQty((skinGarlicStock?.quantity ?? 0) + Number(skinQty))} kg
                      </strong>
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div
                role="alert"
                className="rounded-lg border border-coral/30 bg-coral-soft p-4 flex items-start gap-2.5 text-sm text-foreground"
              >
                <AlertCircle className="h-5 w-5 text-coral shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Check transformation quantities</p>
                  <p className="text-xs text-muted-foreground mt-1">{preview.error}</p>
                </div>
              </div>
            )}

            <div className="space-y-3">
              <Button
                type="button"
                variant="coral"
                size="lg"
                className="w-full"
                disabled={!preview.ok}
                onClick={handleApplyTransform}
              >
                <CheckCircle2 className="h-4 w-4" />
                Apply Stock Transformation (Demo Simulation)
              </Button>
              <p className="flex items-start gap-1.5 text-[11px] text-muted-foreground">
                <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-primary" />
                <span>
                  Local demo simulation stored in your browser — does not run database transactions or real GST/inventory accounting.
                </span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Stock List & Recent Transformations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 khata-card p-5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-border">
            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Package className="h-4 w-4 text-primary" />
              Current Shop Stock
            </h2>
            <span className="text-xs text-muted-foreground">{state.inventory.length} items</span>
          </div>
          <div className="divide-y divide-border">
            {state.inventory.map((item) => {
              const low = item.reorderLevel > 0 && item.quantity <= item.reorderLevel;
              return (
                <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-foreground truncate">{item.name}</p>
                      <span className="text-[11px] rounded-full bg-muted px-2 py-0.5 text-muted-foreground capitalize">
                        {item.category}
                      </span>
                      {low && (
                        <span className="text-[11px] rounded-full bg-coral-soft px-2 py-0.5 text-coral font-medium">
                          Low stock
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {item.localName} · {formatINR(item.ratePerUnit)}/{item.unit}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-sm font-semibold text-foreground tabular-inr">
                      {formatQty(item.quantity)} {item.unit}
                    </p>
                    <p className="font-mono text-[11px] text-muted-foreground tabular-inr">
                      {formatINR(item.quantity * item.ratePerUnit)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-5 khata-card p-5 space-y-3">
          <h2 className="text-lg font-semibold text-foreground pb-2 border-b border-border">
            Transformation Log (Local)
          </h2>
          {state.transforms.length === 0 ? (
            <p className="py-6 text-xs text-muted-foreground leading-relaxed">
              No stock transformations applied yet. Click <strong className="text-foreground">Apply Stock Transformation</strong> above to convert 20 kg raw garlic and inspect the before/after log here.
            </p>
          ) : (
            <div className="space-y-3">
              {state.transforms.map((tr) => (
                <div key={tr.id} className="rounded-md border border-border bg-background p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground">
                      {formatQty(tr.inputQty)} kg {tr.inputItemName}
                    </span>
                    <span className="font-mono text-success font-semibold">
                      +{formatINR(tr.valueAdded)} value
                    </span>
                  </div>
                  <ul className="space-y-0.5 text-muted-foreground">
                    {tr.outputs.map((out) => (
                      <li key={out.name} className="flex justify-between">
                        <span>{out.name}</span>
                        <span className="font-mono">
                          {formatQty(out.quantity)} kg ({formatINR(out.value)})
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-[11px] text-muted-foreground pt-1 border-t border-border">
                    {formatIndianDate(tr.date)} · {tr.yieldPercent}% yield · Demo simulation
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}