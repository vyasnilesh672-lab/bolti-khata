export type EntryType = "udhaar" | "jama";

export type EntryStatus = "paid" | "pending" | "promised" | "overdue";

export type EntrySource = "voice-demo" | "typed-demo" | "whatsapp-reply-demo" | "seed";

export interface Customer {
  id: string;
  name: string;
  phone: string;
  area: string;
  preferredLanguage: "gu" | "hi" | "en";
  onTimeCount: number;
  lateCount: number;
  totalPromisedKept: number;
  totalPromised: number;
  notes: string;
}

export interface LedgerEntry {
  id: string;
  code: string;
  customerId: string;
  customerName: string;
  type: EntryType;
  amount: number;
  paidAmount: number;
  item: string;
  date: string; // YYYY-MM-DD
  dueDate?: string; // YYYY-MM-DD
  status: EntryStatus;
  source: EntrySource;
  rawPhrase: string;
  parsedLanguage?: string;
  commitmentNote?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  localName: string;
  category: "raw" | "processed" | "byproduct" | "grocery";
  quantity: number;
  unit: "kg" | "peti" | "bori" | "litre";
  ratePerUnit: number;
  reorderLevel: number;
}

export interface TransformOutputLine {
  name: string;
  quantity: number;
  ratePerUnit: number;
  value: number;
  kind: "processed" | "byproduct" | "loss";
}

export interface TransformRecord {
  id: string;
  date: string;
  inputItemName: string;
  inputQty: number;
  inputRate: number;
  inputValue: number;
  outputs: TransformOutputLine[];
  totalOutputValue: number;
  valueAdded: number;
  yieldPercent: number;
}

export type ReminderReplyType = "none" | "paid" | "pay_friday" | "partial";

export interface ReminderItem {
  id: string;
  customerId: string;
  customerName: string;
  phone: string;
  ledgerEntryId: string;
  amountDue: number;
  dueDate: string;
  overdueDays: number;
  preferredLanguage: "gu" | "hi" | "en";
  replyStatus: ReminderReplyType;
  replyNote: string;
  repliedAt?: string;
  lastSentLabel: string;
}

export interface KhataState {
  version: number;
  customers: Customer[];
  entries: LedgerEntry[];
  inventory: InventoryItem[];
  transforms: TransformRecord[];
  reminders: ReminderItem[];
  demoFlags: {
    voiceConfirmed: boolean;
    reminderReplied: boolean;
    garlicTransformed: boolean;
  };
}

export interface CustomerSummary {
  customer: Customer;
  netUdhaar: number;
  totalUdhaar: number;
  totalJama: number;
  overdueAmount: number;
  nextCommitment?: string;
  entryCount: number;
  reliabilityScore: number;
  reliabilityBand: "Steady" | "Watch" | "Follow up";
  reliabilityReasons: string[];
}