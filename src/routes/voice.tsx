import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Keyboard,
  Mic,
  MicOff,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatIndianDate, formatINR, getDemoTodayIso } from "@/lib/khata-format";
import { useKhata } from "@/lib/khata-store";
import type { EntryType, LedgerEntry } from "@/lib/khata-types";
import { cn } from "@/lib/utils";
import { parseVernacularPhrase, SAMPLE_VOICE_PHRASES, type ParsedVoiceDraft } from "@/lib/voice-parser";

export const Route = createFileRoute("/voice")({
  head: () => ({
    meta: [
      { title: "Voice Khata — Vernacular AI Khata" },
      {
        name: "description",
        content: "Speak naturally in Gujarati, Hindi, or Hinglish and confirm extracted ledger entries before saving.",
      },
      { property: "og:title", content: "Voice Khata — Vernacular AI Khata" },
      {
        property: "og:description",
        content: "Zero-typing voice ledger with deterministic local parsing and explicit vendor confirmation.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VoiceKhataPage,
});

type FlowStage = "idle" | "listening" | "parsing" | "review" | "confirmed";

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechConstructor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  const ctor = w["SpeechRecognition"] ?? w["webkitSpeechRecognition"];
  return typeof ctor === "function" ? (ctor as new () => SpeechRecognitionLike) : null;
}

const WAVE_DELAYS = ["0ms", "90ms", "180ms", "260ms", "140ms", "60ms", "220ms", "110ms", "40ms", "190ms", "80ms", "150ms"];

function VoiceKhataPage() {
  const { state, addLedgerEntry } = useKhata();
  const [stage, setStage] = useState<FlowStage>("idle");
  const [speechLang, setSpeechLang] = useState<"en-IN" | "hi-IN" | "gu-IN">("en-IN");
  const [speechSupported, setSpeechSupported] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [parseError, setParseError] = useState<string | null>(null);
  const [draft, setDraft] = useState<ParsedVoiceDraft | null>(null);
  const [inputSource, setInputSource] = useState<"voice-demo" | "typed-demo">("voice-demo");
  const [confirmedEntry, setConfirmedEntry] = useState<LedgerEntry | null>(null);

  // Editable review card fields
  const [editCustomer, setEditCustomer] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editType, setEditType] = useState<EntryType>("udhaar");
  const [editItem, setEditItem] = useState("");
  const [editDate, setEditDate] = useState(getDemoTodayIso());

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const parseTimerRef = useRef<number | null>(null);
  const confirmingRef = useRef(false);

  useEffect(() => {
    setSpeechSupported(getSpeechConstructor() !== null);
    return () => {
      recognitionRef.current?.stop();
      if (parseTimerRef.current !== null) window.clearTimeout(parseTimerRef.current);
    };
  }, []);

  const triggerParse = (phrase: string, source: "voice-demo" | "typed-demo") => {
    confirmingRef.current = false;
    if (recognitionRef.current) {
      recognitionRef.current.onend = null;
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setParseError(null);
    setConfirmedEntry(null);
    setTranscript(phrase);
    setInputSource(source);
    setStage("parsing");

    if (parseTimerRef.current !== null) window.clearTimeout(parseTimerRef.current);
    parseTimerRef.current = window.setTimeout(() => {
      const result = parseVernacularPhrase(phrase);
      if (!result.ok || !result.draft) {
        setParseError(result.error ?? "Could not extract transaction details.");
        setDraft(null);
        setStage("idle");
        return;
      }
      const parsed = result.draft;
      setDraft(parsed);
      setEditCustomer(parsed.customerName);
      setEditAmount(String(parsed.amount));
      setEditType(parsed.type);
      setEditItem(parsed.item);
      setEditDate(parsed.date);
      setStage("review");
    }, 360);
  };

  const handleMicToggle = () => {
    if (stage === "listening") {
      recognitionRef.current?.stop();
      setStage("idle");
      return;
    }

    const SpeechCtor = getSpeechConstructor();
    if (!SpeechCtor) {
      setParseError("Browser microphone speech recognition is unavailable here. Use a sample phrase or type below.");
      return;
    }

    setParseError(null);
    setConfirmedEntry(null);
    setDraft(null);

    try {
      const rec = new SpeechCtor();
      rec.lang = speechLang;
      rec.continuous = false;
      rec.interimResults = true;
      let latestText = "";

      rec.onresult = (event) => {
        const parts: string[] = [];
        for (let i = 0; i < event.results.length; i++) {
          const alt = event.results[i]?.[0];
          if (alt?.transcript) parts.push(alt.transcript);
        }
        latestText = parts.join(" ").trim();
        setTranscript(latestText);
      };

      rec.onerror = (ev) => {
        setStage("idle");
        if (ev.error === "not-allowed") {
          setParseError("Microphone access was blocked. Type a phrase or tap any sample phrase below.");
        } else {
          setParseError("Could not capture speech. Try again or use a sample phrase below.");
        }
      };

      rec.onend = () => {
        if (latestText) {
          triggerParse(latestText, "voice-demo");
        } else {
          setStage((prev) => (prev === "listening" ? "idle" : prev));
        }
      };

      recognitionRef.current = rec;
      setStage("listening");
      rec.start();
    } catch {
      setStage("idle");
      setParseError("Unable to start browser voice recognition. Use the typed input or sample phrases below.");
    }
  };

  const handleConfirm = () => {
    if (confirmingRef.current || stage !== "review") return;
    const parsedAmt = Number(editAmount);
    if (!editCustomer.trim()) {
      setParseError("Customer name is required before recording.");
      return;
    }
    if (!Number.isFinite(parsedAmt) || parsedAmt <= 0) {
      setParseError("Enter a valid positive INR amount.");
      return;
    }
    if (!editItem.trim()) {
      setParseError("Item or note is required before recording.");
      return;
    }

    setParseError(null);
    confirmingRef.current = true;
    const entryPayload = {
      customerName: editCustomer.trim(),
      amount: Math.round(parsedAmt),
      type: editType,
      item: editItem.trim(),
      date: editDate || getDemoTodayIso(),
      source: inputSource,
      rawPhrase: draft?.rawPhrase ?? transcript,
      ...(draft?.detectedLanguage ? { parsedLanguage: draft.detectedLanguage } : {}),
    };
    const saved = addLedgerEntry(entryPayload);
    setConfirmedEntry(saved);
    setDraft(null);
    setStage("confirmed");
    toast.success(`Recorded ${formatINR(saved.amount)} ${saved.type === "jama" ? "jama" : "udhaar"} for ${saved.customerName}`);
  };

  const handleCancelDraft = () => {
    setDraft(null);
    setParseError(null);
    setStage("idle");
    toast("Draft discarded — nothing was written to the ledger.");
  };

  const matchedExistingCustomer = state.customers.find((c) => {
    const first = editCustomer.trim().toLowerCase().split(/\s+/)[0] ?? "";
    return first.length >= 3 && c.name.toLowerCase().startsWith(first);
  });

  const stepIndex = stage === "idle" || stage === "listening" ? 0 : stage === "parsing" ? 1 : stage === "review" ? 2 : 3;

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-primary font-medium">
            Local Deterministic Parser · No External AI Key Required
          </p>
          <h1 className="text-3xl font-semibold text-foreground mt-1">Voice Khata</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Speak naturally in Gujarati, Hindi, or Hinglish. Review the extracted slip and confirm before saving.
          </p>
        </div>
        {/* Step indicator */}
        <div className="flex items-center gap-1.5 text-xs font-mono shrink-0" aria-label="Entry workflow steps">
          {["Speak", "Parse", "Review", "Saved"].map((step, idx) => (
            <span
              key={step}
              className={cn(
                "px-2.5 py-1 rounded-full border transition-colors",
                idx === stepIndex
                  ? "bg-primary text-primary-foreground border-primary font-semibold"
                  : idx < stepIndex
                    ? "bg-success-soft text-success border-success/25"
                    : "bg-card text-muted-foreground border-border",
              )}
            >
              {idx + 1}. {step}
            </span>
          ))}
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Mic + Sample Phrases + Typed Fallback */}
        <section className="lg:col-span-6 space-y-5">
          <div className="khata-card khata-rule p-6 text-center space-y-5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-muted-foreground font-medium">
                {speechSupported ? "Web Speech API ready" : "Typed & Sample Mode (Speech API unavailable)"}
              </span>
              <div className="inline-flex rounded-md border border-border bg-background p-0.5">
                {(
                  [
                    { id: "en-IN", label: "Hinglish" },
                    { id: "gu-IN", label: "Gujarati" },
                    { id: "hi-IN", label: "Hindi" },
                  ] as const
                ).map((opt) => (
                  <Button variant="ghost"
                    key={opt.id}
                    type="button"
                    onClick={() => setSpeechLang(opt.id)}
                    className={cn(
                      "h-auto px-2 py-1 rounded-sm text-[11px] font-medium transition-colors cursor-pointer",
                      speechLang === opt.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {opt.label}
                  </Button>
                ))}
              </div>
            </div>

            {/* Mic Button */}
            <div className="py-3 flex flex-col items-center justify-center">
              <div className="relative flex items-center justify-center">
                {stage === "listening" && (
                  <>
                    <span className="absolute h-28 w-28 rounded-full bg-coral/35 voice-ring" aria-hidden="true" />
                    <span
                      className="absolute h-28 w-28 rounded-full bg-coral/20 voice-ring"
                      style={{ animationDelay: "0.5s" }}
                      aria-hidden="true"
                    />
                  </>
                )}
                <Button variant="ghost"
                  type="button"
                  onClick={handleMicToggle}
                  aria-label={stage === "listening" ? "Stop voice recording" : "Start voice recording"}
                  className={cn(
                    "p-0 relative z-10 h-24 w-24 rounded-full flex items-center justify-center shadow-md transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    stage === "listening"
                      ? "bg-coral text-coral-foreground"
                      : "bg-primary text-primary-foreground hover:bg-primary/92",
                  )}
                >
                  {stage === "listening" ? <MicOff className="h-9 w-9" /> : <Mic className="h-9 w-9" />}
                </Button>
              </div>

              {/* Live Waveform */}
              <div className="mt-5 h-8 flex items-center justify-center gap-1.5" aria-hidden="true">
                {WAVE_DELAYS.map((delay, i) => (
                  <span
                    key={i}
                    className={cn(
                      "w-1 rounded-full transition-all",
                      stage === "listening"
                        ? "h-7 bg-coral wave-bar"
                        : stage === "parsing"
                          ? "h-5 bg-primary wave-bar"
                          : "h-2 bg-border",
                    )}
                    style={stage === "listening" || stage === "parsing" ? { animationDelay: delay } : undefined}
                  />
                ))}
              </div>

              <p className="mt-2 text-sm font-medium text-foreground">
                {stage === "listening"
                  ? "Listening… speak naturally and pause when done"
                  : stage === "parsing"
                    ? "Extracting customer, item, and rupee amount…"
                    : "Tap the mic or click a sample shop phrase below"}
              </p>
            </div>

            {/* Typed fallback form */}
            <form
              className="pt-4 border-t border-border text-left space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                triggerParse(transcript, "typed-demo");
              }}
            >
              <Label htmlFor="voice-phrase-input" className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Keyboard className="h-3.5 w-3.5" />
                Typed fallback (Gujarati / Hindi / Hinglish)
              </Label>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  id="voice-phrase-input"
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  placeholder='e.g. "Rameshbhai ne 2 peti tel 1800 udhaar"'
                  className="bg-background"
                />
                <Button type="submit" variant="khata" className="shrink-0">
                  <Sparkles className="h-4 w-4" />
                  Extract
                </Button>
              </div>
            </form>

            {parseError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md bg-coral-soft border border-coral/25 px-3.5 py-2.5 text-left text-xs text-foreground"
              >
                <AlertCircle className="h-4 w-4 text-coral shrink-0 mt-0.5" />
                <span>{parseError}</span>
              </div>
            )}
          </div>

          {/* Clickable Demo Phrases */}
          <div className="khata-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-foreground">Sample Shop Phrases</h2>
              <span className="text-[11px] font-mono text-muted-foreground">Click to simulate voice</span>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {SAMPLE_VOICE_PHRASES.map((sample) => (
                <Button variant="ghost"
                  key={sample.id}
                  type="button"
                  onClick={() => triggerParse(sample.phrase, "voice-demo")}
                  className="h-auto block w-full text-left rounded-md border border-border bg-background/75 hover:bg-teal-soft/60 hover:border-primary/40 px-3.5 py-2.5 transition-all active:scale-[0.99] cursor-pointer"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center items-start justify-between gap-2">
                    <span className="text-sm font-medium text-foreground">&ldquo;{sample.phrase}&rdquo;</span>
                    <span className="text-[11px] font-mono text-primary shrink-0">{sample.label}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{sample.gloss}</p>
                </Button>
              ))}
            </div>
          </div>
        </section>

        {/* Right: Review Card / Confirmed Card */}
        <section className="lg:col-span-6">
          <AnimatePresence mode="wait" initial={false}>
          <motion.div key={stage === "review" || stage === "confirmed" ? stage : "empty"} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }} className="h-full">
          {stage === "review" && draft ? (
            <div className="khata-card khata-rule p-6 space-y-5 khata-rise" aria-live="polite">
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-border">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono font-medium text-primary">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Review before recording · {draft.detectedLanguage}
                  </span>
                  <h2 className="text-2xl font-semibold text-foreground mt-1">Confirm Khata Slip</h2>
                </div>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-1 text-xs font-semibold",
                    editType === "jama" ? "bg-success-soft text-success" : "bg-coral-soft text-coral",
                  )}
                >
                  {editType === "jama" ? "Jama (Received)" : "Udhaar (Credit)"}
                </span>
              </div>

              <div className="rounded-md bg-background border border-border px-3.5 py-2.5 text-xs">
                <p className="text-muted-foreground">Captured phrase</p>
                <p className="font-mono text-foreground mt-0.5">&ldquo;{draft.rawPhrase}&rdquo;</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="review-customer">Customer</Label>
                  <Input
                    id="review-customer"
                    value={editCustomer}
                    onChange={(e) => setEditCustomer(e.target.value)}
                    className="bg-background"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    {matchedExistingCustomer
                      ? `Matches existing khata: ${matchedExistingCustomer.name}`
                      : "Will create a new customer khata on confirm"}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="review-amount">Amount (₹ INR)</Label>
                  <Input
                    id="review-amount"
                    type="number"
                    min={1}
                    value={editAmount}
                    onChange={(e) => setEditAmount(e.target.value)}
                    className="bg-background font-mono tabular-inr"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Transaction Type</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Button variant="ghost"
                      type="button"
                      onClick={() => setEditType("udhaar")}
                      className={cn(
                        "h-9 rounded-md border text-xs font-semibold transition-colors cursor-pointer",
                        editType === "udhaar"
                          ? "bg-coral text-coral-foreground border-coral"
                          : "bg-background text-muted-foreground border-border hover:text-foreground",
                      )}
                    >
                      Udhaar (Credit)
                    </Button>
                    <Button variant="ghost"
                      type="button"
                      onClick={() => setEditType("jama")}
                      className={cn(
                        "h-9 rounded-md border text-xs font-semibold transition-colors cursor-pointer",
                        editType === "jama"
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-muted-foreground border-border hover:text-foreground",
                      )}
                    >
                      Jama (Paid)
                    </Button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="review-date">Date</Label>
                  <Input
                    id="review-date"
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="bg-background font-mono"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="review-item">Item / Shop Note</Label>
                  <Input
                    id="review-item"
                    value={editItem}
                    onChange={(e) => setEditItem(e.target.value)}
                    className="bg-background"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {draft.matchedSignals.map((sig) => (
                  <span
                    key={sig}
                    className="rounded-full bg-teal-soft px-2.5 py-0.5 text-[11px] font-medium text-primary"
                  >
                    {sig}
                  </span>
                ))}
              </div>

              <div className="pt-4 border-t border-border flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
                <Button type="button" variant="outline" onClick={handleCancelDraft}>
                  <X className="h-4 w-4" />
                  Cancel &amp; Discard
                </Button>
                <Button type="button" variant="coral" onClick={handleConfirm}>
                  <Check className="h-4 w-4" />
                  Confirm &amp; Record to Ledger
                </Button>
              </div>
            </div>
          ) : stage === "confirmed" && confirmedEntry ? (
            <div className="khata-card khata-rule p-6 space-y-5 khata-rise" aria-live="polite">
              <div className="flex items-start gap-3">
                <span className="h-10 w-10 rounded-full bg-success-soft text-success flex items-center justify-center shrink-0">
                  <CheckCircle2 className="h-6 w-6" />
                </span>
                <div>
                  <p className="font-mono text-xs text-success uppercase font-medium">
                    Confirmed &amp; Saved Locally · {confirmedEntry.code}
                  </p>
                  <h2 className="text-2xl font-semibold text-foreground mt-0.5">Added to Payment Ledger</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Customer balance, dashboard KPIs, and reminder queue have been updated automatically.
                  </p>
                </div>
              </div>

              <dl className="rounded-lg border border-border bg-background p-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground">Customer</dt>
                  <dd className="font-semibold text-foreground mt-0.5">{confirmedEntry.customerName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Amount</dt>
                  <dd className="font-mono font-semibold text-foreground mt-0.5 tabular-inr">
                    {formatINR(confirmedEntry.amount)} ({confirmedEntry.type === "jama" ? "Jama" : "Udhaar"})
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Item</dt>
                  <dd className="text-foreground mt-0.5">{confirmedEntry.item}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Date</dt>
                  <dd className="text-foreground mt-0.5">{formatIndianDate(confirmedEntry.date)}</dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center gap-2.5">
                <Button asChild variant="khata">
                  <Link to="/ledger">
                    View in Payment Ledger
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setStage("idle");
                    setTranscript("");
                    setConfirmedEntry(null);
                  }}
                >
                  <RotateCcw className="h-4 w-4" />
                  Record another
                </Button>
              </div>
            </div>
          ) : (
            <div className="khata-card p-6 sm:p-8 h-full flex flex-col justify-center space-y-4">
              <div className="h-11 w-11 rounded-lg bg-teal-soft text-primary flex items-center justify-center">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h2 className="text-2xl font-semibold text-foreground">Zero Accidental Entries</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                When you speak or pick a sample phrase on the left, our local deterministic parser extracts the
                customer name, shop units (<span className="font-mono text-foreground">peti, bori, kg</span>), rupee
                amount, and <span className="font-mono text-foreground">udhaar / jama</span> intent into an editable
                review slip here.
              </p>
              <p className="text-xs text-muted-foreground border-t border-border pt-4">
                Nothing is saved to your khata until you explicitly click <strong className="text-foreground">Confirm &amp; Record</strong>.
                All parsing runs locally in your browser for this Homingo Hack Days demo.
              </p>
            </div>
          )}
          </motion.div>
          </AnimatePresence>
        </section>
      </div>
    </div>
  );
}