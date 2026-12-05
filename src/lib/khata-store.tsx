import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { getDemoTodayIso } from "./khata-format";
import {
  calculateGarlicTransform,
  computeCustomerSummaries,
  createInitialKhataState,
  KHATA_STORAGE_KEY,
  type GarlicTransformInput,
} from "./khata-seed";
import type {
  Customer,
  CustomerSummary,
  EntrySource,
  EntryType,
  KhataState,
  LedgerEntry,
  ReminderReplyType,
  TransformRecord,
} from "./khata-types";

export interface NewEntryPayload {
  customerName: string;
  amount: number;
  type: EntryType;
  item: string;
  date: string;
  source: EntrySource;
  rawPhrase: string;
  parsedLanguage?: string;
}

interface KhataContextValue {
  state: KhataState;
  hydrated: boolean;
  demoGuideOpen: boolean;
  setDemoGuideOpen: (open: boolean) => void;
  customerSummaries: CustomerSummary[];
  todayCollections: number;
  totalOutstandingUdhaar: number;
  dueTodayAmount: number;
  dueTodayCount: number;
  addLedgerEntry: (payload: NewEntryPayload) => LedgerEntry;
  recordEntryPayment: (entryId: string, payAmount: number) => void;
  applyReminderReply: (reminderId: string, reply: ReminderReplyType, partialAmount?: number) => void;
  applyGarlicTransform: (input: Omit<GarlicTransformInput, "availableRawKg">) => {
    ok: boolean;
    error?: string;
    record?: TransformRecord;
  };
  resetDemoData: () => void;
}

const KhataContext = createContext<KhataContextValue | null>(null);

function matchCustomer(customers: Customer[], rawName: string): Customer | undefined {
  const norm = rawName.trim().toLowerCase();
  if (!norm) return undefined;
  const exact = customers.find((c) => c.name.toLowerCase() === norm);
  if (exact) return exact;
  const firstWord = norm.split(/\s+/)[0] ?? "";
  if (firstWord.length < 3) return undefined;
  return customers.find((c) => c.name.toLowerCase().startsWith(firstWord));
}

export function KhataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<KhataState>(() => createInitialKhataState());
  const [hydrated, setHydrated] = useState(false);
  const [demoGuideOpen, setDemoGuideOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KHATA_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<KhataState>;
        if (parsed && parsed.version === 1 && Array.isArray(parsed.entries) && Array.isArray(parsed.customers)) {
          setState(parsed as KhataState);
        }
      }
    } catch {
      // Ignore malformed storage and keep fresh seed
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(KHATA_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota unavailable
    }
  }, [state, hydrated]);

  const addLedgerEntry = useCallback((payload: NewEntryPayload): LedgerEntry => {
    const today = getDemoTodayIso();
    let createdEntry: LedgerEntry | null = null;

    setState((prev) => {
      let customer = matchCustomer(prev.customers, payload.customerName);
      let nextCustomers = prev.customers;

      if (!customer) {
        const slug = payload.customerName.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 18) || "guest";
        customer = {
          id: `c-${slug}-${prev.customers.length + 1}`,
          name: payload.customerName.trim(),
          phone: "+91 98250 11000",
          area: "Local Market",
          preferredLanguage: "gu",
          onTimeCount: 1,
          lateCount: 0,
          totalPromisedKept: 1,
          totalPromised: 1,
          notes: "Added via Voice Khata demo.",
        };
        nextCustomers = [customer, ...prev.customers];
      }

      const codeNum = 2401 + prev.entries.length;
      const newEntry: LedgerEntry = {
        id: `e-${Date.now()}-${prev.entries.length}`,
        code: `KH-${codeNum}`,
        customerId: customer.id,
        customerName: customer.name,
        type: payload.type,
        amount: Math.round(payload.amount),
        paidAmount: payload.type === "jama" ? Math.round(payload.amount) : 0,
        item: payload.item.trim(),
        date: payload.date || today,
        status: payload.type === "jama" ? "paid" : "pending",
        source: payload.source,
        rawPhrase: payload.rawPhrase,
      };
      if (payload.type === "udhaar") {
        newEntry.dueDate = today;
      }
      if (payload.parsedLanguage) {
        newEntry.parsedLanguage = payload.parsedLanguage;
      }
      createdEntry = newEntry;

      let nextEntries = [newEntry, ...prev.entries];
      let nextReminders = prev.reminders;

      // If jama payment arrives for a customer with open udhaar, credit it against oldest open udhaar
      if (payload.type === "jama") {
        let remainingToApply = Math.round(payload.amount);
        nextEntries = nextEntries.map((entry) => {
          if (
            remainingToApply > 0 &&
            entry.id !== newEntry.id &&
            entry.customerId === customer.id &&
            entry.type === "udhaar" &&
            entry.status !== "paid"
          ) {
            const unpaid = Math.max(0, entry.amount - entry.paidAmount);
            const apply = Math.min(unpaid, remainingToApply);
            remainingToApply -= apply;
            const updatedPaid = entry.paidAmount + apply;
            return {
              ...entry,
              paidAmount: updatedPaid,
              status: updatedPaid >= entry.amount ? "paid" : entry.status,
            };
          }
          return entry;
        });

        nextReminders = prev.reminders.map((rem) => {
          if (rem.customerId !== customer.id || rem.amountDue <= 0) return rem;
          const nextDue = Math.max(0, rem.amountDue - Math.round(payload.amount));
          return {
            ...rem,
            amountDue: nextDue,
            replyStatus: nextDue === 0 ? "paid" : "partial",
            replyNote: nextDue === 0 ? "Settled via Voice Khata entry" : `₹${Math.round(payload.amount).toLocaleString("en-IN")} received via Voice Khata`,
          };
        });
      } else {
        // New udhaar creates or updates a reminder so Reminder Center stays synced
        const existingRem = prev.reminders.find((r) => r.customerId === customer.id && r.replyStatus !== "paid");
        if (existingRem) {
          nextReminders = prev.reminders.map((r) =>
            r.id === existingRem.id
              ? { ...r, amountDue: r.amountDue + newEntry.amount, replyNote: `Updated with +₹${newEntry.amount.toLocaleString("en-IN")} udhaar` }
              : r,
          );
        } else {
          nextReminders = [
            {
              id: `rem-${Date.now()}`,
              customerId: customer.id,
              customerName: customer.name,
              phone: customer.phone,
              ledgerEntryId: newEntry.id,
              amountDue: newEntry.amount,
              dueDate: today,
              overdueDays: 0,
              preferredLanguage: customer.preferredLanguage,
              replyStatus: "none",
              replyNote: "Added from Voice Khata · due today",
              lastSentLabel: "Ready to preview (Demo)",
            },
            ...prev.reminders,
          ];
        }
      }

      return {
        ...prev,
        customers: nextCustomers,
        entries: nextEntries,
        reminders: nextReminders,
        demoFlags: {
          ...prev.demoFlags,
          voiceConfirmed: prev.demoFlags.voiceConfirmed || payload.source === "voice-demo" || payload.source === "typed-demo",
        },
      };
    });

    return (
      createdEntry ?? {
        id: "e-fallback",
        code: "KH-2499",
        customerId: "c-fallback",
        customerName: payload.customerName,
        type: payload.type,
        amount: payload.amount,
        paidAmount: payload.type === "jama" ? payload.amount : 0,
        item: payload.item,
        date: payload.date || today,
        status: payload.type === "jama" ? "paid" : "pending",
        source: payload.source,
        rawPhrase: payload.rawPhrase,
      }
    );
  }, []);

  const recordEntryPayment = useCallback((entryId: string, payAmount: number) => {
    if (!Number.isFinite(payAmount) || payAmount <= 0) return;
    const today = getDemoTodayIso();

    setState((prev) => {
      const target = prev.entries.find((e) => e.id === entryId);
      if (!target || target.type !== "udhaar") return prev;
      const remaining = Math.max(0, target.amount - target.paidAmount);
      if (remaining <= 0) return prev;
      const applied = Math.min(remaining, Math.round(payAmount));
      const newPaid = target.paidAmount + applied;
      const fullyPaid = newPaid >= target.amount;

      const jamaEntry: LedgerEntry = {
        id: `e-pay-${Date.now()}`,
        code: `KH-${2401 + prev.entries.length}`,
        customerId: target.customerId,
        customerName: target.customerName,
        type: "jama",
        amount: applied,
        paidAmount: applied,
        item: fullyPaid ? `Full settlement for ${target.code}` : `Partial payment for ${target.code}`,
        date: today,
        status: "paid",
        source: "typed-demo",
        rawPhrase: `${target.customerName} paid ₹${applied} against ${target.code}`,
      };

      const nextEntries = [
        jamaEntry,
        ...prev.entries.map((e) =>
          e.id === entryId
            ? { ...e, paidAmount: newPaid, status: fullyPaid ? ("paid" as const) : e.status }
            : e,
        ),
      ];

      const nextReminders = prev.reminders.map((r) => {
        if (r.ledgerEntryId !== entryId && r.customerId !== target.customerId) return r;
        const updatedDue = Math.max(0, r.amountDue - applied);
        return {
          ...r,
          amountDue: updatedDue,
          replyStatus: updatedDue === 0 ? ("paid" as const) : ("partial" as const),
          replyNote: updatedDue === 0 ? "Paid in full (recorded in ledger)" : `₹${applied.toLocaleString("en-IN")} received · ₹${updatedDue.toLocaleString("en-IN")} left`,
          repliedAt: "Just now",
        };
      });

      return { ...prev, entries: nextEntries, reminders: nextReminders };
    });
  }, []);

  const applyReminderReply = useCallback(
    (reminderId: string, reply: ReminderReplyType, partialAmount?: number) => {
      const today = getDemoTodayIso();
      setState((prev) => {
        const rem = prev.reminders.find((r) => r.id === reminderId);
        if (!rem) return prev;

        let nextEntries = prev.entries;
        let nextDue = rem.amountDue;
        let replyNote = rem.replyNote;

        if (reply === "paid" && rem.amountDue > 0) {
          const settled = rem.amountDue;
          nextDue = 0;
          replyNote = `Customer tapped "Paid" · ₹${settled.toLocaleString("en-IN")} logged (Demo)`;
          const jama: LedgerEntry = {
            id: `e-wa-${Date.now()}`,
            code: `KH-${2401 + prev.entries.length}`,
            customerId: rem.customerId,
            customerName: rem.customerName,
            type: "jama",
            amount: settled,
            paidAmount: settled,
            item: "WhatsApp reminder reply · Paid (Demo)",
            date: today,
            status: "paid",
            source: "whatsapp-reply-demo",
            rawPhrase: `${rem.customerName} confirmed payment of ₹${settled} via demo reply`,
          };
          nextEntries = [
            jama,
            ...prev.entries.map((e) =>
              e.id === rem.ledgerEntryId ? { ...e, paidAmount: e.amount, status: "paid" as const } : e,
            ),
          ];
        } else if (reply === "pay_friday") {
          replyNote = 'Customer tapped "Pay Friday" · promised for Fri, 11 Dec';
          nextEntries = prev.entries.map((e) =>
            e.id === rem.ledgerEntryId
              ? { ...e, status: "promised" as const, commitmentNote: "Promised via WhatsApp demo: Pay Friday (11 Dec)" }
              : e,
          );
        } else if (reply === "partial" && rem.amountDue > 0) {
          const payAmt = Math.min(
            rem.amountDue,
            Math.max(100, Math.round(partialAmount ?? Math.round(rem.amountDue / 2))),
          );
          nextDue = Math.max(0, rem.amountDue - payAmt);
          replyNote = `Customer sent ₹${payAmt.toLocaleString("en-IN")} partial · ₹${nextDue.toLocaleString("en-IN")} remaining`;
          const jama: LedgerEntry = {
            id: `e-wa-part-${Date.now()}`,
            code: `KH-${2401 + prev.entries.length}`,
            customerId: rem.customerId,
            customerName: rem.customerName,
            type: "jama",
            amount: payAmt,
            paidAmount: payAmt,
            item: "WhatsApp reminder reply · Partial payment (Demo)",
            date: today,
            status: "paid",
            source: "whatsapp-reply-demo",
            rawPhrase: `${rem.customerName} sent partial payment ₹${payAmt} via demo reply`,
          };
          nextEntries = [
            jama,
            ...prev.entries.map((e) => {
              if (e.id !== rem.ledgerEntryId) return e;
              const updatedPaid = Math.min(e.amount, e.paidAmount + payAmt);
              return {
                ...e,
                paidAmount: updatedPaid,
                status: updatedPaid >= e.amount ? ("paid" as const) : ("promised" as const),
                commitmentNote: `Partial ₹${payAmt.toLocaleString("en-IN")} received`,
              };
            }),
          ];
        }

        const nextReminders = prev.reminders.map((r) =>
          r.id === reminderId
            ? {
                ...r,
                amountDue: nextDue,
                replyStatus: nextDue === 0 ? ("paid" as const) : reply,
                replyNote,
                repliedAt: "Just now",
              }
            : r,
        );

        return {
          ...prev,
          entries: nextEntries,
          reminders: nextReminders,
          demoFlags: { ...prev.demoFlags, reminderReplied: true },
        };
      });
    },
    [],
  );

  const applyGarlicTransform = useCallback(
    (input: Omit<GarlicTransformInput, "availableRawKg">) => {
      const rawItem = state.inventory.find((i) => i.id === "inv-raw-garlic");
      const availableRawKg = rawItem?.quantity ?? 0;
      const result = calculateGarlicTransform({ ...input, availableRawKg });
      if (!result.ok || !result.record) {
        return result;
      }

      const record = result.record;
      setState((prev) => {
        const nextInventory = prev.inventory.map((item) => {
          if (item.id === "inv-raw-garlic") {
            return { ...item, quantity: Number(Math.max(0, item.quantity - input.rawQtyKg).toFixed(2)) };
          }
          if (item.id === "inv-peeled-garlic") {
            return {
              ...item,
              quantity: Number((item.quantity + input.peeledQtyKg).toFixed(2)),
              ratePerUnit: input.peeledRatePerKg,
            };
          }
          if (item.id === "inv-garlic-skin") {
            return {
              ...item,
              quantity: Number((item.quantity + input.skinQtyKg).toFixed(2)),
              ratePerUnit: input.skinRatePerKg,
            };
          }
          return item;
        });

        return {
          ...prev,
          inventory: nextInventory,
          transforms: [record, ...prev.transforms],
          demoFlags: { ...prev.demoFlags, garlicTransformed: true },
        };
      });

      return result;
    },
    [state.inventory],
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialKhataState();
    setState(fresh);
    try {
      window.localStorage.removeItem(KHATA_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
  }, []);

  const customerSummaries = useMemo(
    () => computeCustomerSummaries(state.customers, state.entries, state.reminders),
    [state.customers, state.entries, state.reminders],
  );

  const derived = useMemo(() => {
    const today = getDemoTodayIso();
    const todayCollections = state.entries
      .filter((e) => e.type === "jama" && e.date === today)
      .reduce((sum, e) => sum + e.amount, 0);

    const totalOutstandingUdhaar = customerSummaries.reduce((sum, s) => sum + s.netUdhaar, 0);

    const dueTodayReminders = state.reminders.filter(
      (r) => r.amountDue > 0 && r.replyStatus !== "paid" && r.dueDate <= today,
    );
    const dueTodayAmount = dueTodayReminders.reduce((sum, r) => sum + r.amountDue, 0);

    return {
      todayCollections,
      totalOutstandingUdhaar,
      dueTodayAmount,
      dueTodayCount: dueTodayReminders.length,
    };
  }, [state.entries, state.reminders, customerSummaries]);

  const value: KhataContextValue = {
    state,
    hydrated,
    demoGuideOpen,
    setDemoGuideOpen,
    customerSummaries,
    todayCollections: derived.todayCollections,
    totalOutstandingUdhaar: derived.totalOutstandingUdhaar,
    dueTodayAmount: derived.dueTodayAmount,
    dueTodayCount: derived.dueTodayCount,
    addLedgerEntry,
    recordEntryPayment,
    applyReminderReply,
    applyGarlicTransform,
    resetDemoData,
  };

  return <KhataContext.Provider value={value}>{children}</KhataContext.Provider>;
}

export function useKhata() {
  const ctx = useContext(KhataContext);
  if (!ctx) throw new Error("useKhata must be used within KhataProvider");
  return ctx;
}