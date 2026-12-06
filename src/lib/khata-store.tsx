import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { getDemoTodayIso } from './khata-format';
import { calculateGarlicTransform, computeCustomerSummaries, createInitialKhataState, KHATA_STORAGE_KEY, type GarlicTransformInput } from './khata-seed';
import { createLedgerEntry, insertLedgerEntry, replyToReminder, settlePayment, transformStock, type NewEntryPayload } from './khata-transactions';
import type { CustomerSummary, KhataState, LedgerEntry, ReminderReplyType, TransformRecord } from './khata-types';
export type { NewEntryPayload } from './khata-transactions';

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
  applyGarlicTransform: (input: Omit<GarlicTransformInput, 'availableRawKg'>) => { ok: boolean; error?: string; record?: TransformRecord };
  resetDemoData: () => void;
}
const KhataContext = createContext<KhataContextValue | null>(null);

function isStoredState(value: unknown): value is KhataState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<KhataState>;
  return candidate.version === 1 && Array.isArray(candidate.customers) && Array.isArray(candidate.entries)
    && Array.isArray(candidate.inventory) && Array.isArray(candidate.reminders) && Array.isArray(candidate.transforms)
    && typeof candidate.demoFlags?.voiceConfirmed === 'boolean'
    && candidate.entries.every(e => typeof e.id === 'string' && typeof e.amount === 'number' && typeof e.paidAmount === 'number' && typeof e.customerId === 'string');
}

export function KhataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<KhataState>(createInitialKhataState);
  const stateRef = useRef(state);
  const [hydrated, setHydrated] = useState(false);
  const [demoGuideOpen, setDemoGuideOpen] = useState(false);
  const update = useCallback((change: (previous: KhataState) => KhataState) => {
    const next = change(stateRef.current);
    stateRef.current = next;
    setState(next);
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KHATA_STORAGE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      if (isStoredState(parsed)) {
        // Repair the original sample's missing settled bill without resetting user demo actions.
        const seedBill = createInitialKhataState().entries.find(e => e.id === 'e-109');
        const entries = seedBill && parsed.entries.some(e => e.id === 'e-107') && !parsed.entries.some(e => e.id === seedBill.id)
          ? [...parsed.entries, seedBill] : parsed.entries;
        const repaired = { ...parsed, entries };
        stateRef.current = repaired;
        setState(repaired);
      }
    } catch { /* Invalid or unavailable storage falls back to sample data. */ }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try { window.localStorage.setItem(KHATA_STORAGE_KEY, JSON.stringify(state)); }
    catch { /* Browser storage may be unavailable; the current session still works. */ }
  }, [state, hydrated]);

  const addLedgerEntry = useCallback((payload: NewEntryPayload) => {
    const entry = createLedgerEntry(stateRef.current, payload);
    update(previous => insertLedgerEntry(previous, entry));
    return entry;
  }, [update]);
  const recordEntryPayment = useCallback((entryId: string, amount: number) => {
    update(previous => {
      const entry = previous.entries.find(e => e.id === entryId);
      return entry ? settlePayment(previous, entry.customerId, amount, 'typed-demo', entryId) : previous;
    });
  }, [update]);
  const applyReminderReply = useCallback((id: string, reply: ReminderReplyType, amount?: number) => {
    update(previous => replyToReminder(previous, id, reply, amount));
  }, [update]);
  const applyGarlicTransform = useCallback((input: Omit<GarlicTransformInput, 'availableRawKg'>) => {
    const result = calculateGarlicTransform({ ...input, availableRawKg: stateRef.current.inventory.find(i => i.id === 'inv-raw-garlic')?.quantity ?? 0 });
    if (result.ok) update(previous => transformStock(previous, input));
    return result;
  }, [update]);
  const resetDemoData = useCallback(() => { update(createInitialKhataState); }, [update]);
  const customerSummaries = useMemo(() => computeCustomerSummaries(state.customers, state.entries, state.reminders), [state]);
  const today = getDemoTodayIso();
  const due = state.reminders.filter(r => r.amountDue > 0 && r.replyStatus !== 'paid' && r.dueDate <= today);
  const value: KhataContextValue = {
    state, hydrated, demoGuideOpen, setDemoGuideOpen, customerSummaries,
    todayCollections: state.entries.filter(e => e.type === 'jama' && e.date === today).reduce((sum, e) => sum + e.amount, 0),
    totalOutstandingUdhaar: customerSummaries.reduce((sum, c) => sum + c.netUdhaar, 0),
    dueTodayAmount: due.reduce((sum, r) => sum + r.amountDue, 0), dueTodayCount: due.length,
    addLedgerEntry, recordEntryPayment, applyReminderReply, applyGarlicTransform, resetDemoData,
  };
  return <KhataContext.Provider value={value}>{children}</KhataContext.Provider>;
}
export function useKhata() {
  const context = useContext(KhataContext);
  if (!context) throw new Error('useKhata must be used within KhataProvider');
  return context;
}
