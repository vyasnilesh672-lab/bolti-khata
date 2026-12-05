import { Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Circle, Compass, RotateCcw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useKhata } from "@/lib/khata-store";

export function DemoGuide() {
  const { state, demoGuideOpen, setDemoGuideOpen, resetDemoData } = useKhata();
  const { voiceConfirmed, reminderReplied, garlicTransformed } = state.demoFlags;

  const steps = [
    {
      num: "01",
      title: "Speak or tap a Gujarati/Hindi phrase",
      detail: 'Open Voice Khata, pick "Rameshbhai ne 2 peti tel 1800 udhaar", inspect the review card, and click Confirm & Record.',
      to: "/voice" as const,
      cta: "Open Voice Khata",
      done: voiceConfirmed,
    },
    {
      num: "02",
      title: "Verify live ledger & customer sync",
      detail: "Check Payment Ledger or Customers to see the confirmed entry update outstanding udhaar immediately.",
      to: "/ledger" as const,
      cta: "Inspect Ledger",
      done: voiceConfirmed,
    },
    {
      num: "03",
      title: "Simulate a two-way WhatsApp reply",
      detail: 'In Reminder Center, preview Gujarati/Hindi/English messages and click "Paid", "Pay Friday", or "Partial payment".',
      to: "/reminders" as const,
      cta: "Open Reminders",
      done: reminderReplied,
    },
    {
      num: "04",
      title: "Run the Garlic Stock Transformation",
      detail: "In Inventory, convert 20 kg raw garlic @ ₹80/kg into 16 kg peeled + 3 kg skin + 1 kg loss and view the before/after value.",
      to: "/inventory" as const,
      cta: "Open Inventory",
      done: garlicTransformed,
    },
  ];

  const completedCount = [voiceConfirmed, reminderReplied, garlicTransformed].filter(Boolean).length;

  return (
    <Sheet open={demoGuideOpen} onOpenChange={setDemoGuideOpen}>
      <SheetContent className="w-full sm:max-w-md bg-card border-l border-border overflow-y-auto">
        <SheetHeader className="text-left pb-4 border-b border-border">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-primary uppercase tracking-wider">
            <Compass className="h-3.5 w-3.5" />
            Homingo Hack Days · Demo Guide
          </div>
          <SheetTitle className="font-display text-2xl text-foreground">Try the 2-Minute Demo</SheetTitle>
          <SheetDescription className="text-muted-foreground">
            Every action runs locally in your browser with deterministic parsing and seeded Indian shop data — no live WhatsApp or API keys needed.
          </SheetDescription>
          <div className="pt-2 flex items-center justify-between text-xs text-muted-foreground">
            <span>Demo milestones completed</span>
            <span className="font-mono font-semibold text-primary">{completedCount} / 3 core flows</span>
          </div>
        </SheetHeader>

        <div className="py-5 space-y-3">
          {steps.map((step) => (
            <div
              key={step.num}
              className="rounded-lg border border-border bg-background/70 p-4 space-y-2.5 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  {step.done ? (
                    <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
                  ) : (
                    <Circle className="h-4 w-4 text-muted-foreground shrink-0" />
                  )}
                  <span className="font-mono text-xs text-muted-foreground">{step.num}</span>
                  <h3 className="font-sans text-sm font-semibold text-foreground">{step.title}</h3>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground pl-6">{step.detail}</p>
              <div className="pl-6">
                <Button
                  asChild
                  size="sm"
                  variant={step.done ? "outline" : "khata"}
                  onClick={() => setDemoGuideOpen(false)}
                >
                  <Link to={step.to}>
                    {step.cta}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-border flex items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">Want a clean slate for judges?</p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              resetDemoData();
              toast.success("Demo data reset to fresh sample shop records.");
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset demo data
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}