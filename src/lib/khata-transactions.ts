import { getDemoTodayIso } from './khata-format';
import { calculateGarlicTransform, type GarlicTransformInput } from './khata-seed';
import type { Customer, EntrySource, EntryType, KhataState, LedgerEntry, ReminderReplyType } from './khata-types';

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

export function matchCustomer(customers: Customer[], name: string) {
  const normalized = name.trim().toLowerCase().replace(/\s+/g, ' ');
  const exact = customers.find(c => c.name.toLowerCase() === normalized);
  if (exact) return exact;
  const first = normalized.split(' ')[0] ?? '';
  const matches = customers.filter(c => first.length >= 3 && c.name.toLowerCase().split(' ')[0] === first);
  return matches.length === 1 ? matches[0] : undefined;
}

export function outstanding(entries: LedgerEntry[], customerId: string) {
  return entries.filter(e => e.customerId === customerId && e.type === 'udhaar')
    .reduce((sum, e) => sum + Math.max(0, e.amount - e.paidAmount), 0);
}

// Apply one payment once, oldest bill first (or a specifically selected bill).
function allocate(entries: LedgerEntry[], customerId: string, amount: number, targetId?: string) {
  let remaining = amount;
  const amounts = new Map<string, number>();
  const bills = entries.filter(e => e.customerId === customerId && e.type === 'udhaar' && (!targetId || e.id === targetId))
    .sort((a, b) => a.date.localeCompare(b.date) || a.code.localeCompare(b.code));
  for (const bill of bills) {
    const applied = Math.min(Math.max(0, bill.amount - bill.paidAmount), remaining);
    amounts.set(bill.id, applied);
    remaining -= applied;
  }
  return entries.map(e => {
    const applied = amounts.get(e.id) ?? 0;
    return applied > 0 ? { ...e, paidAmount: e.paidAmount + applied, status: e.paidAmount + applied >= e.amount ? 'paid' as const : e.status } : e;
  });
}

function syncReminders(state: KhataState, customerId: string, note: string) {
  const due = outstanding(state.entries, customerId);
  return { ...state, reminders: state.reminders.map(r => r.customerId === customerId ? {
    ...r, amountDue: due, replyStatus: due === 0 ? 'paid' as const : 'partial' as const,
    replyNote: note, repliedAt: 'Just now',
  } : r) };
}

export function createLedgerEntry(state: KhataState, payload: NewEntryPayload): LedgerEntry {
  const customer = matchCustomer(state.customers, payload.customerName);
  const maxCode = state.entries.reduce((max, e) => Math.max(max, Number(e.code.replace('KH-', '')) || 2400), 2400);
  return {
    id: `e-${crypto.randomUUID()}`, code: `KH-${maxCode + 1}`,
    customerId: customer?.id ?? `c-${crypto.randomUUID()}`,
    customerName: customer?.name ?? payload.customerName.trim(),
    type: payload.type, amount: Math.round(payload.amount),
    paidAmount: payload.type === 'jama' ? Math.round(payload.amount) : 0,
    item: payload.item.trim(), date: payload.date || getDemoTodayIso(),
    status: payload.type === 'jama' ? 'paid' : 'pending',
    source: payload.source, rawPhrase: payload.rawPhrase,
    ...(payload.type === 'udhaar' ? { dueDate: getDemoTodayIso() } : {}),
    ...(payload.parsedLanguage ? { parsedLanguage: payload.parsedLanguage } : {}),
  };
}

export function insertLedgerEntry(state: KhataState, entry: LedgerEntry): KhataState {
  if (state.entries.some(e => e.id === entry.id)) return state;
  const customer = state.customers.find(c => c.id === entry.customerId) ?? {
    id: entry.customerId, name: entry.customerName, phone: 'Not provided', area: 'Local Market',
    preferredLanguage: 'gu' as const, onTimeCount: 0, lateCount: 0,
    totalPromisedKept: 0, totalPromised: 0, notes: 'Added in local demo.',
  };
  let entries = [entry, ...state.entries];
  if (entry.type === 'jama') entries = allocate(entries, entry.customerId, entry.amount);
  let next = { ...state, entries,
    customers: state.customers.some(c => c.id === customer.id) ? state.customers : [customer, ...state.customers],
    demoFlags: { ...state.demoFlags, voiceConfirmed: true },
  };
  if (entry.type === 'jama') return syncReminders(next, customer.id, `₹${entry.amount.toLocaleString('en-IN')} received · local demo`);
  const existing = state.reminders.find(r => r.customerId === customer.id);
  const due = outstanding(entries, customer.id);
  if (existing) {
    next = { ...next, reminders: state.reminders.map(r => r.id === existing.id ? {
      ...r, amountDue: due, replyStatus: 'none', replyNote: 'New udhaar added · local demo',
    } : r) };
  } else {
    next = { ...next, reminders: [{ id: `rem-${entry.id}`, customerId: customer.id,
      customerName: customer.name, phone: customer.phone, ledgerEntryId: entry.id,
      amountDue: due, dueDate: getDemoTodayIso(), overdueDays: 0,
      preferredLanguage: customer.preferredLanguage, replyStatus: 'none',
      replyNote: 'Due today · local demo', lastSentLabel: 'Preview only · not sent',
    }, ...state.reminders] };
  }
  return next;
}

export function settlePayment(state: KhataState, customerId: string, amount: number, source: EntrySource, targetId?: string): KhataState {
  const customer = state.customers.find(c => c.id === customerId);
  const bill = targetId ? state.entries.find(e => e.id === targetId && e.type === 'udhaar') : undefined;
  if (!customer || !Number.isFinite(amount) || amount <= 0 || (targetId && !bill)) return state;
  const due = bill ? Math.max(0, bill.amount - bill.paidAmount) : outstanding(state.entries, customerId);
  const applied = Math.min(due, Math.round(amount));
  if (applied <= 0) return state;
  const entry = createLedgerEntry(state, { customerName: customer.name, amount: applied, type: 'jama',
    item: bill ? `Payment for ${bill.code}` : 'Simulated WhatsApp payment reply',
    date: getDemoTodayIso(), source, rawPhrase: `${customer.name} paid ₹${applied} · local demo`,
  });
  return syncReminders({ ...state, entries: [entry, ...allocate(state.entries, customerId, applied, targetId)] },
    customerId, `₹${applied.toLocaleString('en-IN')} received · local demo`);
}

export function replyToReminder(state: KhataState, reminderId: string, reply: ReminderReplyType, amount?: number): KhataState {
  const reminder = state.reminders.find(r => r.id === reminderId);
  if (!reminder || reminder.amountDue <= 0 || reply === 'none') return state;
  let next = state;
  if (reply === 'pay_friday') {
    next = { ...state,
      entries: state.entries.map(e => e.customerId === reminder.customerId && e.type === 'udhaar' && e.paidAmount < e.amount
        ? { ...e, status: 'promised', commitmentNote: 'Promised Friday, 11 Dec 2026 · simulated reply' } : e),
      reminders: state.reminders.map(r => r.id === reminderId ? { ...r, replyStatus: 'pay_friday',
        replyNote: 'Promised Friday, 11 Dec 2026 · simulated reply', repliedAt: 'Just now' } : r),
    };
  } else {
    const value = reply === 'paid' ? reminder.amountDue : amount ?? Math.round(reminder.amountDue / 2);
    if (!Number.isFinite(value) || value <= 0 || value > reminder.amountDue) return state;
    next = settlePayment(state, reminder.customerId, value, 'whatsapp-reply-demo');
  }
  return { ...next, demoFlags: { ...next.demoFlags, reminderReplied: true } };
}

export function transformStock(state: KhataState, input: Omit<GarlicTransformInput, 'availableRawKg'>) {
  const result = calculateGarlicTransform({ ...input, availableRawKg: state.inventory.find(i => i.id === 'inv-raw-garlic')?.quantity ?? 0 });
  if (!result.ok || !result.record) return state;
  return { ...state, inventory: state.inventory.map(i => {
    if (i.id === 'inv-raw-garlic') return { ...i, quantity: Number((i.quantity - input.rawQtyKg).toFixed(2)) };
    if (i.id === 'inv-peeled-garlic') return { ...i, quantity: Number((i.quantity + input.peeledQtyKg).toFixed(2)), ratePerUnit: input.peeledRatePerKg };
    if (i.id === 'inv-garlic-skin') return { ...i, quantity: Number((i.quantity + input.skinQtyKg).toFixed(2)), ratePerUnit: input.skinRatePerKg };
    return i;
  }), transforms: [result.record, ...state.transforms], demoFlags: { ...state.demoFlags, garlicTransformed: true } };
}