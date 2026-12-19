// התחשבנות (קיזוזים) בין השותפים.
// התחשבנות אחת יכולה להיות לאירוע, לכמה אירועים או לתקופה – לא חייבת להיות משויכת לאירוע.
//
// מבנה:
//   { id, title, date, partners: ['יקיר', 'חן'], shares: [50, 50], quoteIds: [],
//     expenses: [{ date, partner, category, description, amount }],   // partner – אינדקס השותף ששילם
//     incomes:  [{ date, description, quoteId, amounts: [a0, a1] }],  // כמה כסף קיבל כל שותף
//     settled: false, settledAt: '', notes: '' }
//
// החישוב: רווח = הכנסות − הוצאות. כל שותף זכאי לחלק שלו ברווח (לפי האחוזים, ברירת מחדל שווה בשווה).
// מה שכל שותף "מחזיק" בפועל = מה שקיבל מהכנסות − מה ששילם מכיסו על הוצאות.
// ההפרש בין הזכאות למה שהוא מחזיק = כמה הוא צריך לקבל (חיובי) או להעביר (שלילי).

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const round2 = (v) => Math.round(num(v) * 100) / 100;

export const DEFAULT_CATEGORIES = ['סופר (קניות)', 'חומרי גלם', 'דלק', 'גז', 'ציוד', 'עובדים', 'אחר'];

export function newSettlement(partners, date) {
  const names = (partners || []).map((p) => String(p).trim()).filter(Boolean);
  const list = names.length >= 2 ? names : ['שותף 1', 'שותף 2'];
  return {
    id: '',
    title: '',
    date: date || '',
    partners: list,
    shares: list.map(() => round2(100 / list.length)),
    quoteIds: [],
    expenses: [],
    incomes: [],
    settled: false,
    settledAt: '',
    notes: '',
    createdAt: new Date().toISOString(),
  };
}

// אחוזי החלוקה מנורמלים לסכום 1. אם לא הוזנו – שווה בשווה.
export function shareRatios(s) {
  const n = s.partners.length;
  const raw = s.partners.map((_, i) => Math.max(0, num(s.shares?.[i])));
  const total = raw.reduce((a, b) => a + b, 0);
  return total > 0 ? raw.map((x) => x / total) : s.partners.map(() => 1 / n);
}

export const incomeTotal = (inc) => (inc.amounts || []).reduce((a, b) => a + num(b), 0);

export function calcSettlement(s) {
  const n = s.partners.length;
  const ratios = shareRatios(s);
  const paid = Array(n).fill(0);
  const received = Array(n).fill(0);
  const byCategory = {};

  for (const e of s.expenses || []) {
    const amount = num(e.amount);
    if (!amount) continue;
    const i = Number(e.partner);
    if (i >= 0 && i < n) paid[i] += amount;
    const cat = String(e.category || '').trim() || 'אחר';
    byCategory[cat] = (byCategory[cat] || 0) + amount;
  }
  for (const inc of s.incomes || []) {
    for (let i = 0; i < n; i++) received[i] += num(inc.amounts?.[i]);
  }

  const income = received.reduce((a, b) => a + b, 0);
  const expenses = paid.reduce((a, b) => a + b, 0);
  const profit = income - expenses;

  const partners = s.partners.map((name, i) => {
    const share = profit * ratios[i]; // נטו שמגיע לשותף
    const holds = received[i] - paid[i]; // מה שנשאר אצלו בפועל לפני ההעברות
    return {
      name,
      ratio: ratios[i],
      paid: round2(paid[i]),
      received: round2(received[i]),
      share: round2(share),
      holds: round2(holds),
      balance: round2(share - holds), // חיובי – צריך לקבל; שלילי – צריך להעביר
    };
  });

  return {
    income: round2(income),
    expenses: round2(expenses),
    profit: round2(profit),
    margin: income ? profit / income : 0,
    byCategory: Object.entries(byCategory)
      .map(([category, amount]) => ({ category, amount: round2(amount) }))
      .sort((a, b) => b.amount - a.amount),
    partners,
    transfers: transfersFor(partners),
  };
}

// מינימום העברות: מי שחייב מעביר למי שמגיע לו, מהגדול לקטן
export function transfersFor(partners) {
  const debtors = partners.map((p, i) => ({ i, v: -p.balance })).filter((x) => x.v > 0.5).sort((a, b) => b.v - a.v);
  const creditors = partners.map((p, i) => ({ i, v: p.balance })).filter((x) => x.v > 0.5).sort((a, b) => b.v - a.v);
  const out = [];
  let d = 0;
  let c = 0;
  while (d < debtors.length && c < creditors.length) {
    const amount = Math.min(debtors[d].v, creditors[c].v);
    if (amount > 0.5) out.push({ from: debtors[d].i, to: creditors[c].i, fromName: partners[debtors[d].i].name, toName: partners[creditors[c].i].name, amount: round2(amount) });
    debtors[d].v -= amount;
    creditors[c].v -= amount;
    if (debtors[d].v <= 0.5) d++;
    if (creditors[c].v <= 0.5) c++;
  }
  return out;
}

// סיכום של כמה התחשבנויות יחד (למשל כל מה שעוד לא הועבר).
// השותפים מזוהים לפי השם, כך שגם התחשבנויות עם סדר שותפים שונה מתחברות נכון.
export function combineSettlements(list) {
  const names = [];
  const acc = {};
  let income = 0;
  let expenses = 0;
  for (const s of list) {
    const r = calcSettlement(s);
    income += r.income;
    expenses += r.expenses;
    for (const p of r.partners) {
      if (!acc[p.name]) {
        names.push(p.name);
        acc[p.name] = { name: p.name, paid: 0, received: 0, share: 0, holds: 0, balance: 0 };
      }
      for (const k of ['paid', 'received', 'share', 'holds', 'balance']) acc[p.name][k] += p[k];
    }
  }
  const partners = names.map((n) => {
    const p = acc[n];
    for (const k of ['paid', 'received', 'share', 'holds', 'balance']) p[k] = round2(p[k]);
    return p;
  });
  return {
    count: list.length,
    income: round2(income),
    expenses: round2(expenses),
    profit: round2(income - expenses),
    partners,
    transfers: transfersFor(partners),
  };
}
