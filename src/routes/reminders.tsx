import { createFileRoute } from "@tanstack/react-router";
import { BellRing, CalendarClock, CheckCircle2, MessageSquareText, Wallet } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatIndianDate, formatINR } from "@/lib/khata-format";
import { useKhata } from "@/lib/khata-store";
import type { ReminderItem } from "@/lib/khata-types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/reminders")({
  head: () => ({
    meta: [
      { title: "Reminder Center — Vernacular AI Khata" },
      {
        name: "description",
        content: "Upcoming and overdue payment reminders with Gujarati, Hindi, and English message previews and simulated customer reply chips.",
      },
      { property: "og:title", content: "Reminder Center — Vernacular AI Khata" },
      { property: "og:description", content: "Two-way WhatsApp payment commitment demo in Gujarati, Hindi, and English." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReminderCenterPage,
});

type PreviewLang = "gu" | "hi" | "en";

function buildReminderMessage(rem: ReminderItem, lang: PreviewLang): string {
  const amt = formatINR(rem.amountDue);
  const due = formatIndianDate(rem.dueDate);
  if (lang === "gu") {
    return `નમસ્તે ${rem.customerName}, શ્રી ગણેશ કિરાણા તરફથી યાદ અપાવું છું કે તમારું ${amt} ખાતું (${due}) બાકી છે. નીચેથી જવાબ આપો: ચૂકવી દીધા / શુક્રવારે આપીશ / અડધા ચૂકવ્યા.`;
  }
  if (lang === "hi") {
    return `नमस्ते ${rem.customerName}, श्री गणेश किराना की ओर से याद दिलाते हैं कि आपका ${amt} उधार (${due}) बाकी है। नीचे विकल्प चुनकर जवाब दें: भुगतान किया / शुक्रवार को दूंगा / आंशिक भुगतान।`;
  }
  return `Namaste ${rem.customerName}, gentle reminder from Shree Ganesh Kirana: ${amt} is due (${due}). Tap a quick reply below: Paid, Pay Friday, or Partial payment.`;
}

function ReminderCenterPage() {
  const { state, applyReminderReply } = useKhata();
  const [langMap, setLangMap] = useState<Record<string, PreviewLang>>({});
  const [partialOpenId, setPartialOpenId] = useState<string | null>(null);
  const [partialValues, setPartialValues] = useState<Record<string, string>>({});

  const getLang = (rem: ReminderItem): PreviewLang => langMap[rem.id] ?? rem.preferredLanguage;

  const handlePaid = (rem: ReminderItem) => {
    applyReminderReply(rem.id, "paid");
    setPartialOpenId(null);
    toast.success(`Simulated "${rem.customerName} tapped Paid" — ledger & balance updated.`);
  };

  const handlePayFriday = (rem: ReminderItem) => {
    applyReminderReply(rem.id, "pay_friday");
    setPartialOpenId(null);
    toast.success(`Simulated "${rem.customerName} tapped Pay Friday" — commitment recorded.`);
  };

  const handlePartialSubmit = (rem: ReminderItem) => {
    const raw = partialValues[rem.id] ?? String(Math.round(rem.amountDue / 2));
    const val = Number(raw);
    if (!Number.isFinite(val) || val <= 0) {
      toast.error("Enter a valid positive INR amount.");
      return;
    }
    if (val > rem.amountDue) {
      toast.error(`Partial payment cannot exceed ${formatINR(rem.amountDue)}.`);
      return;
    }
    applyReminderReply(rem.id, "partial", val);
    setPartialOpenId(null);
    toast.success(`Logged ${formatINR(val)} partial payment from ${rem.customerName} (Demo).`);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-primary font-medium">
            Local Demo Simulation · No Real WhatsApp Messages Sent
          </p>
          <h1 className="text-3xl font-semibold text-foreground mt-1">Reminder Center</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Preview vernacular WhatsApp reminders and simulate customer two-way replies to watch balances sync live.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-3 py-1 text-xs font-medium text-warning border border-warning/20 shrink-0">
          <MessageSquareText className="h-3.5 w-3.5" />
          Simulated WhatsApp Replies
        </span>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {state.reminders.map((rem) => {
          const lang = getLang(rem);
          const settled = rem.amountDue === 0 || rem.replyStatus === "paid";
          const defaultHalf = Math.max(1, Math.round(rem.amountDue / 2));

          return (
            <article key={rem.id} className="khata-card p-5 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                {/* Card Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold text-foreground truncate">{rem.customerName}</h2>
                      {settled ? (
                        <span className="rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-medium text-success">
                          Paid
                        </span>
                      ) : rem.replyStatus === "pay_friday" ? (
                        <span className="rounded-full bg-teal-soft px-2 py-0.5 text-[11px] font-medium text-primary">
                          Promised Friday
                        </span>
                      ) : rem.overdueDays > 0 ? (
                        <span className="rounded-full bg-coral-soft px-2 py-0.5 text-[11px] font-medium text-coral">
                          {rem.overdueDays}d overdue
                        </span>
                      ) : (
                        <span className="rounded-full bg-warning-soft px-2 py-0.5 text-[11px] font-medium text-warning">
                          Due today
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {rem.phone} · {rem.lastSentLabel}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={cn(
                        "font-mono text-lg font-semibold tabular-inr",
                        settled ? "text-success" : "text-foreground",
                      )}
                    >
                      {settled ? "₹0" : formatINR(rem.amountDue)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Due {formatIndianDate(rem.dueDate)}</p>
                  </div>
                </div>

                {/* Language Toggle */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-muted-foreground uppercase">WhatsApp Preview (Demo)</span>
                  <div className="inline-flex rounded-md border border-border bg-background p-0.5">
                    {(
                      [
                        { id: "gu", label: "ગુજરાતી" },
                        { id: "hi", label: "हिन्दी" },
                        { id: "en", label: "English" },
                      ] as const
                    ).map((opt) => (
                      <Button variant="ghost"
                        key={opt.id}
                        type="button"
                        onClick={() => setLangMap((prev) => ({ ...prev, [rem.id]: opt.id }))}
                        className={cn(
                          "h-auto px-2.5 py-1 rounded-sm text-xs font-medium transition-colors cursor-pointer",
                          lang === opt.id
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {opt.label}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* WhatsApp-style Message Bubble */}
                <div className="rounded-lg border border-primary/20 bg-teal-soft/55 p-3.5 text-sm leading-relaxed text-foreground">
                  <p>{buildReminderMessage(rem, lang)}</p>
                </div>

                {/* Current Two-Way Status */}
                <div className="rounded-md border border-border bg-background px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="text-muted-foreground flex items-center gap-1.5 min-w-0">
                    <BellRing className="h-3.5 w-3.5 text-primary shrink-0" />
                    <span className="truncate">{rem.replyNote}</span>
                  </span>
                  {rem.repliedAt && <span className="font-mono text-[11px] text-muted-foreground shrink-0">{rem.repliedAt}</span>}
                </div>
              </div>

              {/* Simulated Customer Reply Chips */}
              <div className="pt-3 border-t border-border space-y-2.5">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Simulate customer WhatsApp reply (local demo):
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={settled ? "secondary" : "khata"}
                    disabled={settled}
                    onClick={() => handlePaid(rem)}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Paid
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={settled}
                    onClick={() => handlePayFriday(rem)}
                  >
                    <CalendarClock className="h-3.5 w-3.5" />
                    Pay Friday
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={settled}
                    onClick={() => {
                      setPartialOpenId((prev) => (prev === rem.id ? null : rem.id));
                      setPartialValues((prev) => ({
                        ...prev,
                        [rem.id]: prev[rem.id] ?? String(defaultHalf),
                      }));
                    }}
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    Partial payment
                  </Button>
                </div>

                {partialOpenId === rem.id && !settled && (
                  <div className="flex items-center gap-2 pt-1">
                    <Input
                      type="number"
                      min={1}
                      max={rem.amountDue}
                      value={partialValues[rem.id] ?? String(defaultHalf)}
                      onChange={(e) =>
                        setPartialValues((prev) => ({ ...prev, [rem.id]: e.target.value }))
                      }
                      aria-label={`Partial payment amount for ${rem.customerName}`}
                      className="h-8 bg-background font-mono text-xs"
                    />
                    <Button type="button" size="sm" variant="coral" onClick={() => handlePartialSubmit(rem)}>
                      Apply ₹
                    </Button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}