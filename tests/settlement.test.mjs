import test from 'node:test';
import assert from 'node:assert/strict';
import { newSettlement, calcSettlement, combineSettlements, shareRatios } from '../js/settlement.js';

const base = (extra = {}) => ({ ...newSettlement(['יקיר', 'חן']), ...extra });

test('equal split: the partner holding the money transfers to the other', () => {
  const s = base({
    expenses: [
      { partner: 0, category: 'סופר (קניות)', amount: 1000 },
      { partner: 1, category: 'סופר (קניות)', amount: 500 },
    ],
    incomes: [{ description: 'אירוע', amounts: [5000, 0] }],
  });
  const r = calcSettlement(s);
  assert.equal(r.income, 5000);
  assert.equal(r.expenses, 1500);
  assert.equal(r.profit, 3500);
  assert.equal(r.partners[0].share, 1750);
  assert.equal(r.partners[1].share, 1750);
  assert.equal(r.partners[0].balance, -2250);
  assert.equal(r.partners[1].balance, 2250);
  assert.deepEqual(r.transfers.map((t) => [t.fromName, t.toName, t.amount]), [['יקיר', 'חן', 2250]]);
  // אחרי ההעברה לכל אחד נשאר בדיוק החלק שלו ברווח
  assert.equal(r.partners[0].holds - 2250, 1750);
  assert.equal(r.partners[1].holds + 2250, 1750);
});

test('income already split between the partners', () => {
  const s = base({
    expenses: [{ partner: 1, category: 'סופר (קניות)', amount: 800 }],
    incomes: [{ amounts: [3000, 2000] }],
  });
  const r = calcSettlement(s);
  assert.equal(r.profit, 4200);
  // יקיר מחזיק 3000, מגיע לו 2100 → מעביר 900. חן מחזיק 1200, מגיע לו 2100 → מקבל 900
  assert.deepEqual(r.transfers.map((t) => [t.from, t.to, t.amount]), [[0, 1, 900]]);
});

test('no transfer when already balanced', () => {
  const r = calcSettlement(base({ incomes: [{ amounts: [1000, 1000] }] }));
  assert.equal(r.transfers.length, 0);
});

test('a loss is shared too', () => {
  const r = calcSettlement(base({ expenses: [{ partner: 0, amount: 600 }] }));
  assert.equal(r.profit, -600);
  assert.equal(r.partners[1].balance, -300);
  assert.deepEqual(r.transfers.map((t) => [t.from, t.to, t.amount]), [[1, 0, 300]]);
});

test('custom shares and categories summary', () => {
  const s = base({
    shares: [60, 40],
    expenses: [
      { partner: 0, category: 'דלק', amount: 100 },
      { partner: 0, category: 'סופר (קניות)', amount: 300 },
      { partner: 1, category: 'סופר (קניות)', amount: 200 },
    ],
    incomes: [{ amounts: [0, 2600] }],
  });
  assert.deepEqual(shareRatios(s), [0.6, 0.4]);
  const r = calcSettlement(s);
  assert.equal(r.profit, 2000);
  assert.equal(r.partners[0].share, 1200);
  assert.equal(r.partners[1].share, 800);
  assert.deepEqual(r.byCategory, [{ category: 'סופר (קניות)', amount: 500 }, { category: 'דלק', amount: 100 }]);
  // יקיר שילם 400 ולא קיבל כלום: מגיע לו 1600 מחן
  assert.deepEqual(r.transfers.map((t) => [t.from, t.to, t.amount]), [[1, 0, 1600]]);
});

test('empty shares fall back to an equal split; blank amounts are ignored', () => {
  const s = base({ shares: ['', ''], expenses: [{ partner: 0, amount: '' }], incomes: [{ amounts: ['', 900] }] });
  const r = calcSettlement(s);
  assert.equal(r.expenses, 0);
  assert.equal(r.partners[0].share, 450);
});

test('combining settlements matches partners by name', () => {
  const a = base({ incomes: [{ amounts: [1000, 0] }] }); // יקיר חייב 500
  const b = { ...newSettlement(['חן', 'יקיר']), incomes: [{ amounts: [400, 0] }] }; // חן חייב 200
  const c = combineSettlements([a, b]);
  assert.equal(c.income, 1400);
  assert.deepEqual(c.transfers.map((t) => [t.fromName, t.toName, t.amount]), [['יקיר', 'חן', 300]]);
});
