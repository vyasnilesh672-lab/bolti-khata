import type {
  Customer,
  CustomerSummary,
  InventoryItem,
  KhataState,
  LedgerEntry,
  ReminderItem,
  TransformRecord,
} from "./khata-types";
import { getDemoTodayIso } from "./khata-format";

export const KHATA_STORAGE_KEY = "vernacular-ai-khata:demo:v1";

export function createInitialKhataState(): KhataState {
  const customers: Customer[] = [
    { id: "c-ramesh", name: "Rameshbhai Patel", phone: "+91 98251 44102", area: "Varachha Road", preferredLanguage: "gu", onTimeCount: 7, lateCount: 1, totalPromisedKept: 5, totalPromised: 6, notes: "Buys cooking oil tins & wholesale pulses weekly." },
    { id: "c-sita", name: "Sita ben Desai", phone: "+91 98790 21834", area: "Adajan Gam", preferredLanguage: "gu", onTimeCount: 9, lateCount: 0, totalPromisedKept: 6, totalPromised: 6, notes: "Runs home tiffin kitchen; pays reliably every Friday." },
    { id: "c-mahesh", name: "Maheshbhai Shah", phone: "+91 97240 66119", area: "Katargam", preferredLanguage: "hi", onTimeCount: 4, lateCount: 3, totalPromisedKept: 2, totalPromised: 5, notes: "Small farsan stall; prefers evening WhatsApp reminders." },
    { id: "c-kiran", name: "Kiranben Joshi", phone: "+91 99094 53201", area: "Piplod", preferredLanguage: "en", onTimeCount: 6, lateCount: 1, totalPromisedKept: 4, totalPromised: 5, notes: "Orders bulk dal & flour for catering orders." },
    { id: "c-prakash", name: "Prakashbhai Gohil", phone: "+91 98254 88320", area: "Udhna Darwaja", preferredLanguage: "gu", onTimeCount: 3, lateCount: 3, totalPromisedKept: 1, totalPromised: 4, notes: "Buys peeled & raw garlic for street-food cart." },
  ];

  const entries: LedgerEntry[] = [
    { id: "e-101", code: "KH-2401", customerId: "c-ramesh", customerName: "Rameshbhai Patel", type: "udhaar", amount: 3400, paidAmount: 0, item: "4 peti singtel (groundnut oil)", date: "2026-12-01", dueDate: "2026-12-05", status: "pending", source: "seed", rawPhrase: "Rameshbhai ne 4 peti singtel 3400 udhaar", parsedLanguage: "Gujarati / Hinglish" },
    { id: "e-102", code: "KH-2402", customerId: "c-sita", customerName: "Sita ben Desai", type: "udhaar", amount: 1850, paidAmount: 1850, item: "25 kg sharbati gehu + besan", date: "2026-11-29", dueDate: "2026-12-04", status: "paid", source: "seed", rawPhrase: "Sita ben 25 kg gehu besan 1850 udhaar", parsedLanguage: "Gujarati / Hinglish" },
    { id: "e-103", code: "KH-2403", customerId: "c-sita", customerName: "Sita ben Desai", type: "jama", amount: 1850, paidAmount: 1850, item: "UPI settlement received", date: "2026-12-05", status: "paid", source: "seed", rawPhrase: "Sita ben e 1850 jama karya", parsedLanguage: "Gujarati / Hinglish" },
    { id: "e-104", code: "KH-2404", customerId: "c-mahesh", customerName: "Maheshbhai Shah", type: "udhaar", amount: 4600, paidAmount: 1000, item: "5 bori besan + 20 kg tel", date: "2026-11-24", dueDate: "2026-12-01", status: "overdue", source: "seed", rawPhrase: "Maheshbhai ko 5 bori besan 4600 udhar diya", parsedLanguage: "Hindi / Hinglish" },
    { id: "e-105", code: "KH-2405", customerId: "c-mahesh", customerName: "Maheshbhai Shah", type: "jama", amount: 1000, paidAmount: 1000, item: "Partial cash received", date: "2026-12-03", status: "paid", source: "seed", rawPhrase: "Maheshbhai 1000 cash jama", parsedLanguage: "Hindi / Hinglish" },
    { id: "e-106", code: "KH-2406", customerId: "c-kiran", customerName: "Kiranben Joshi", type: "udhaar", amount: 2200, paidAmount: 0, item: "30 kg toor dal + 10 kg khand", date: "2026-12-02", dueDate: "2026-12-05", status: "promised", source: "seed", rawPhrase: "Kiranben 30 kg toor dal 2200 baki", parsedLanguage: "Hinglish", commitmentNote: "Promised payment today evening" },
    { id: "e-107", code: "KH-2407", customerId: "c-kiran", customerName: "Kiranben Joshi", type: "jama", amount: 1450, paidAmount: 1450, item: "Earlier catering khata cleared", date: "2026-12-05", status: "paid", source: "seed", rawPhrase: "Kiranben paid 1450 cash", parsedLanguage: "Hinglish" },
    { id: "e-109", code: "KH-2409", customerId: "c-kiran", customerName: "Kiranben Joshi", type: "udhaar", amount: 1450, paidAmount: 1450, item: "Earlier catering order (settled)", date: "2026-11-20", status: "paid", source: "seed", rawPhrase: "Kiranben catering order 1450 udhaar" },
    { id: "e-108", code: "KH-2408", customerId: "c-prakash", customerName: "Prakashbhai Gohil", type: "udhaar", amount: 2720, paidAmount: 0, item: "16 kg peeled garlic (chholelu lasan)", date: "2026-11-26", dueDate: "2026-12-02", status: "overdue", source: "seed", rawPhrase: "Prakashbhai ne 16 kg lasan 2720 udhaar", parsedLanguage: "Gujarati / Hinglish" },
  ];

  const inventory: InventoryItem[] = [
    { id: "inv-raw-garlic", name: "Raw Garlic", localName: "Kachu Lasan", category: "raw", quantity: 45, unit: "kg", ratePerUnit: 80, reorderLevel: 15 },
    { id: "inv-peeled-garlic", name: "Peeled Garlic", localName: "Chholelu Lasan", category: "processed", quantity: 12, unit: "kg", ratePerUnit: 170, reorderLevel: 10 },
    { id: "inv-garlic-skin", name: "Garlic Skin (By-product)", localName: "Lasan na Chotra", category: "byproduct", quantity: 4, unit: "kg", ratePerUnit: 10, reorderLevel: 0 },
    { id: "inv-oil", name: "Groundnut Oil Tin (15L)", localName: "Singtel Peti", category: "grocery", quantity: 18, unit: "peti", ratePerUnit: 900, reorderLevel: 6 },
    { id: "inv-wheat", name: "Sharbati Wheat Sack", localName: "Gehu Bori", category: "grocery", quantity: 14, unit: "bori", ratePerUnit: 800, reorderLevel: 5 },
    { id: "inv-toor", name: "Toor Dal (Unpolished)", localName: "Tuver Dal", category: "grocery", quantity: 62, unit: "kg", ratePerUnit: 145, reorderLevel: 20 },
  ];

  const reminders: ReminderItem[] = [
    { id: "rem-1", customerId: "c-mahesh", customerName: "Maheshbhai Shah", phone: "+91 97240 66119", ledgerEntryId: "e-104", amountDue: 3600, dueDate: "2026-12-01", overdueDays: 4, preferredLanguage: "hi", replyStatus: "none", replyNote: "Awaiting reply in demo preview", lastSentLabel: "Today, 9:15 AM (Demo)" },
    { id: "rem-2", customerId: "c-prakash", customerName: "Prakashbhai Gohil", phone: "+91 98254 88320", ledgerEntryId: "e-108", amountDue: 2720, dueDate: "2026-12-02", overdueDays: 3, preferredLanguage: "gu", replyStatus: "none", replyNote: "Awaiting reply in demo preview", lastSentLabel: "Today, 10:00 AM (Demo)" },
    { id: "rem-3", customerId: "c-ramesh", customerName: "Rameshbhai Patel", phone: "+91 98251 44102", ledgerEntryId: "e-101", amountDue: 3400, dueDate: "2026-12-05", overdueDays: 0, preferredLanguage: "gu", replyStatus: "none", replyNote: "Due today · ready to send", lastSentLabel: "Scheduled today (Demo)" },
    { id: "rem-4", customerId: "c-kiran", customerName: "Kiranben Joshi", phone: "+91 99094 53201", ledgerEntryId: "e-106", amountDue: 2200, dueDate: "2026-12-05", overdueDays: 0, preferredLanguage: "en", replyStatus: "pay_friday", replyNote: "Committed to pay this evening", repliedAt: "10:42 AM", lastSentLabel: "Today, 9:30 AM (Demo)" },
  ];

  const transforms: TransformRecord[] = [];

  return {
    version: 1,
    customers,
    entries,
    inventory,
    transforms,
    reminders,
    demoFlags: {
      voiceConfirmed: false,
      reminderReplied: false,
      garlicTransformed: false,
    },
  };
}

export interface GarlicTransformInput {
  rawQtyKg: number;
  rawRatePerKg: number;
  peeledQtyKg: number;
  peeledRatePerKg: number;
  skinQtyKg: number;
  skinRatePerKg: number;
  lossQtyKg: number;
  availableRawKg: number;
}

export interface GarlicTransformCalculation {
  ok: boolean;
  error?: string;
  record?: TransformRecord;
}

export function calculateGarlicTransform(input: GarlicTransformInput): GarlicTransformCalculation {
  const {
    rawQtyKg,
    rawRatePerKg,
    peeledQtyKg,
    peeledRatePerKg,
    skinQtyKg,
    skinRatePerKg,
    lossQtyKg,
    availableRawKg,
  } = input;

  const values = [rawQtyKg, rawRatePerKg, peeledQtyKg, peeledRatePerKg, skinQtyKg, skinRatePerKg, lossQtyKg];
  if (values.some((v) => !Number.isFinite(v) || v < 0)) {
    return { ok: false, error: "Quantities and rates must be valid non-negative numbers." };
  }
  if (rawQtyKg <= 0) {
    return { ok: false, error: "Raw garlic input quantity must be greater than 0 kg." };
  }
  if (rawQtyKg > availableRawKg) {
    return { ok: false, error: `Only ${availableRawKg} kg of raw garlic is in stock.` };
  }

  const totalAccounted = Number((peeledQtyKg + skinQtyKg + lossQtyKg).toFixed(3));
  if (Math.abs(totalAccounted - rawQtyKg) > 0.01) {
    return {
      ok: false,
      error: `Output + process loss (${totalAccounted} kg) must equal raw input (${rawQtyKg} kg).`,
    };
  }

  const inputValue = Math.round(rawQtyKg * rawRatePerKg);
  const peeledValue = Math.round(peeledQtyKg * peeledRatePerKg);
  const skinValue = Math.round(skinQtyKg * skinRatePerKg);
  const totalOutputValue = peeledValue + skinValue;
  const valueAdded = totalOutputValue - inputValue;
  const yieldPercent = Math.round((peeledQtyKg / rawQtyKg) * 100);

  return {
    ok: true,
    record: {
      id: `tr-${Date.now()}`,
      date: getDemoTodayIso(),
      inputItemName: "Raw Garlic",
      inputQty: rawQtyKg,
      inputRate: rawRatePerKg,
      inputValue,
      outputs: [
        { name: "Peeled Garlic", quantity: peeledQtyKg, ratePerUnit: peeledRatePerKg, value: peeledValue, kind: "processed" },
        { name: "Garlic Skin (By-product)", quantity: skinQtyKg, ratePerUnit: skinRatePerKg, value: skinValue, kind: "byproduct" },
        { name: "Process Loss (Moisture & Peel Waste)", quantity: lossQtyKg, ratePerUnit: 0, value: 0, kind: "loss" },
      ],
      totalOutputValue,
      valueAdded,
      yieldPercent,
    },
  };
}

export function computeCustomerSummaries(
  customers: Customer[],
  entries: LedgerEntry[],
  reminders: ReminderItem[],
): CustomerSummary[] {
  return customers.map((customer) => {
    const custEntries = entries.filter((e) => e.customerId === customer.id);
    let totalUdhaar = 0;
    let totalJama = 0;
    let overdueAmount = 0;

    for (const entry of custEntries) {
      if (entry.type === "udhaar") {
        totalUdhaar += entry.amount;
        const remaining = Math.max(0, entry.amount - entry.paidAmount);
        if (entry.status === "overdue" && remaining > 0) {
          overdueAmount += remaining;
        }
      } else {
        totalJama += entry.amount;
      }
    }

    const netUdhaar = custEntries.filter(e => e.type === "udhaar").reduce((sum, e) => sum + Math.max(0, e.amount - e.paidAmount), 0);

    const activeReminder = reminders.find(
      (r) => r.customerId === customer.id && r.amountDue > 0 && r.replyStatus !== "paid",
    );
    const nextCommitment =
      activeReminder?.replyStatus === "pay_friday"
        ? activeReminder.replyNote
        : activeReminder
          ? `Due ${activeReminder.dueDate}`
          : undefined;

    // Transparent, explainable heuristic (explicitly sample demo only — never credit/financial advice)
    const totalCycles = Math.max(1, customer.onTimeCount + customer.lateCount);
    const onTimeRatio = customer.onTimeCount / totalCycles;
    const promiseRatio =
      customer.totalPromised > 0 ? customer.totalPromisedKept / customer.totalPromised : 0.8;
    const overduePenalty = overdueAmount > 0 ? Math.min(28, Math.round(overdueAmount / 200)) : 0;
    const rawScore = Math.round(onTimeRatio * 55 + promiseRatio * 45 - overduePenalty);
    const reliabilityScore = Math.max(25, Math.min(98, rawScore));

    const reliabilityBand: CustomerSummary["reliabilityBand"] =
      reliabilityScore >= 78 ? "Steady" : reliabilityScore >= 58 ? "Watch" : "Follow up";

    const reliabilityReasons: string[] = [
      `${customer.onTimeCount} of ${customer.onTimeCount + customer.lateCount} past bills paid on time`,
      `${customer.totalPromisedKept} of ${customer.totalPromised} WhatsApp payment promises kept`,
      overdueAmount > 0
        ? `Currently ₹${overdueAmount.toLocaleString("en-IN")} overdue`
        : "No overdue bills right now",
    ];

    const summary: CustomerSummary = {
      customer,
      netUdhaar,
      totalUdhaar,
      totalJama,
      overdueAmount,
      entryCount: custEntries.length,
      reliabilityScore,
      reliabilityBand,
      reliabilityReasons,
    };
    if (nextCommitment) {
      summary.nextCommitment = nextCommitment;
    }
    return summary;
  });
}