import { describe, expect, it } from 'vitest';
import { calculateGarlicTransform, computeCustomerSummaries, createInitialKhataState } from '@/lib/khata-seed';
import { createLedgerEntry, insertLedgerEntry, outstanding, replyToReminder, settlePayment, transformStock } from '@/lib/khata-transactions';
import { parseVernacularPhrase } from '@/lib/voice-parser';

const garlic = { rawQtyKg: 20, rawRatePerKg: 80, peeledQtyKg: 16, peeledRatePerKg: 170, skinQtyKg: 3, skinRatePerKg: 10, lossQtyKg: 1 };
describe('Submission demo rules', () => {
  it('extracts Gujarati peti quantity without confusing it with ₹1800', () => {
    expect(parseVernacularPhrase('Rameshbhai ne 2 peti tel 1800 udhaar').draft).toMatchObject({ customerName: 'Rameshbhai', amount: 1800, type: 'udhaar', item: '2 peti tel' });
  });
  it('extracts Sita ben ₹500 jama', () => {
    expect(parseVernacularPhrase('Sita ben e 500 jama karya').draft).toMatchObject({ customerName: 'Sita Ben', amount: 500, type: 'jama' });
  });
  it('extracts Hindi bori credit', () => {
    expect(parseVernacularPhrase('Maheshbhai ko 3 bori gehu 2400 udhar diya').draft).toMatchObject({ amount: 2400, type: 'udhaar', item: '3 bori gehu' });
  });
  it('extracts Hinglish cash received', () => {
    expect(parseVernacularPhrase('Kiranben paid 1200 cash for chana dal').draft).toMatchObject({ customerName: 'Kiranben', amount: 1200, type: 'jama', item: 'Chana dal' });
  });
  it('supports Gujarati script and Gujarati digits', () => {
    expect(parseVernacularPhrase('રમેશભાઈ ને ૨ પેટી તેલ ૧૮૦૦ ઉધાર').draft).toMatchObject({ customerName: 'રમેશભાઈ', amount: 1800, type: 'udhaar', item: '2 peti tel' });
  });
  it('supports Hindi script and Hindi digits', () => {
    expect(parseVernacularPhrase('सीता ने ५०० जमा').draft).toMatchObject({ customerName: 'सीता', amount: 500, type: 'jama' });
  });
  it('reads grouped currency without splitting 1,800 into 800', () => {
    expect(parseVernacularPhrase('Rameshbhai ne tel ₹1,800 udhaar').draft?.amount).toBe(1800);
  });
  it('never uses quantity alone as a rupee amount', () => {
    expect(parseVernacularPhrase('Rameshbhai ne 2 peti tel udhaar').ok).toBe(false);
  });
  it('requires a phrase before creating a draft', () => { expect(parseVernacularPhrase('').ok).toBe(false); });
  it('leaves the ledger untouched until confirmation, then adds exactly one entry', () => {
    const initial = createInitialKhataState();
    const draft = parseVernacularPhrase('Rameshbhai ne 2 peti tel 1800 udhaar').draft;
    if (!draft) throw new Error('Expected review draft');
    const entry = createLedgerEntry(initial, { ...draft, source: 'voice-demo' });
    expect(initial.entries).toHaveLength(9);
    const saved = insertLedgerEntry(initial, entry);
    expect(saved.entries).toHaveLength(10);
    expect(insertLedgerEntry(saved, entry).entries).toHaveLength(10);
    expect(saved.entries[0]?.id).toBe(entry.id);
    expect(outstanding(saved.entries, 'c-ramesh')).toBe(5200);
    expect(saved.reminders.find(r => r.customerId === 'c-ramesh')?.amountDue).toBe(5200);
  });
  it('starts with ledger balances matching every reminder', () => {
    const state = createInitialKhataState();
    expect(computeCustomerSummaries(state.customers, state.entries, state.reminders).reduce((sum, c) => sum + c.netUdhaar, 0)).toBe(11920);
    for (const rem of state.reminders) expect(outstanding(state.entries, rem.customerId)).toBe(rem.amountDue);
  });
  it('settles all customer bills when a combined reminder receives Paid', () => {
    const initial = createInitialKhataState();
    const added = insertLedgerEntry(initial, createLedgerEntry(initial, { customerName: 'Rameshbhai', amount: 1800, type: 'udhaar', item: '2 peti tel', date: '2026-12-05', source: 'voice-demo', rawPhrase: 'sample' }));
    const settled = replyToReminder(added, 'rem-3', 'paid');
    expect(outstanding(settled.entries, 'c-ramesh')).toBe(0);
    expect(settled.reminders.find(r => r.id === 'rem-3')?.amountDue).toBe(0);
    expect(settled.entries[0]?.amount).toBe(5200);
    expect(replyToReminder(settled, 'rem-3', 'paid').entries.length).toBe(settled.entries.length);
  });
  it('records an exact ₹50 partial reply without a hidden ₹100 minimum', () => {
    const paid = replyToReminder(createInitialKhataState(), 'rem-1', 'partial', 50);
    expect(paid.entries[0]?.amount).toBe(50);
    expect(outstanding(paid.entries, 'c-mahesh')).toBe(3550);
    expect(paid.reminders.find(r => r.id === 'rem-1')?.amountDue).toBe(3550);
  });
  it('records Friday commitments without creating payment entries', () => {
    const initial = createInitialKhataState();
    const promised = replyToReminder(initial, 'rem-1', 'pay_friday');
    expect(promised.entries.length).toBe(initial.entries.length);
    expect(promised.entries.find(e => e.id === 'e-104')?.status).toBe('promised');
    expect(outstanding(promised.entries, 'c-mahesh')).toBe(3600);
  });
  it('caps a direct bill settlement at its unpaid amount', () => {
    const settled = settlePayment(createInitialKhataState(), 'c-mahesh', 9000, 'typed-demo', 'e-104');
    expect(settled.entries[0]?.amount).toBe(3600);
    expect(outstanding(settled.entries, 'c-mahesh')).toBe(0);
  });
  it('values 20 kg raw → 16 kg peeled + 3 kg skin + 1 kg loss', () => {
    expect(calculateGarlicTransform({ ...garlic, availableRawKg: 45 }).record).toMatchObject({ inputValue: 1600, totalOutputValue: 2750, valueAdded: 1150, yieldPercent: 80 });
  });
  it('applies all three garlic stock movements atomically', () => {
    const result = transformStock(createInitialKhataState(), garlic);
    expect(result.inventory.find(i => i.id === 'inv-raw-garlic')?.quantity).toBe(25);
    expect(result.inventory.find(i => i.id === 'inv-peeled-garlic')?.quantity).toBe(28);
    expect(result.inventory.find(i => i.id === 'inv-garlic-skin')?.quantity).toBe(7);
    expect(result.transforms).toHaveLength(1);
  });
  it('rejects output quantities that do not conserve mass', () => {
    expect(calculateGarlicTransform({ ...garlic, peeledQtyKg: 17, availableRawKg: 45 }).ok).toBe(false);
  });
  it('rejects transformation beyond available stock', () => {
    expect(calculateGarlicTransform({ ...garlic, availableRawKg: 19 }).ok).toBe(false);
  });
});
