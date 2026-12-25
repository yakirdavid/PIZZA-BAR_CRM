// שאלוני המשוב: סדנאות ואירועים – שני שאלונים נפרדים.
// אותן הגדרות משמשות את הדף הציבורי (feedback.html) ואת דף "משובים" במערכת, כדי שהשאלות והסיכום תמיד יתאימו.
// {מדריך} מוחלף בשם המדריך מהקישור.

export const NPS_QUESTION = 'מ-0 עד 10, כמה סביר שתמליצו עלינו לחברים?';

export const FEEDBACK = {
  workshop: {
    icon: '🎓',
    name: 'סדנאות',
    title: 'משוב על הסדנה',
    intro: 'תודה שהשתתפתם בסדנה! נשמח לשמוע מה חשבתם – זה לוקח דקה. אפשר למלא בלי שם.',
    ratings: [
      { id: 'overall', q: 'איך הייתה הסדנה בסך הכול?', required: true },
      { id: 'clarity', q: 'עד כמה ההסברים היו ברורים?' },
      { id: 'knowledge', q: 'הידע המקצועי של {מדריך}' },
      { id: 'vibe', q: 'היחס, האווירה והסבלנות של {מדריך}' },
      { id: 'food', q: 'איכות חומרי הגלם והאוכל שהכנו' },
      { id: 'pace', q: 'הארגון, הזמנים והקצב של הסדנה' },
      { id: 'value', q: 'התמורה למחיר' },
    ],
    choices: [
      { id: 'again', q: 'תרצו להשתתף בסדנה נוספת?', opts: ['כן, בטח', 'אולי', 'לא'] },
      { id: 'source', q: 'איך שמעתם על הסדנה?', opts: ['אינסטגרם', 'חבר/ה', 'גוגל', 'אירוע של PIZZA-BAR', 'אחר'] },
    ],
    open: [
      { id: 'liked', q: 'מה הכי אהבתם בסדנה?' },
      { id: 'improve', q: 'מה אפשר לשפר?' },
      { id: 'next', q: 'אילו מתכונים או נושאים תרצו בסדנה הבאה?' },
      { id: 'note', q: 'משהו שתרצו להגיד ל{מדריך}?' },
    ],
  },
  event: {
    icon: '🍕',
    name: 'אירועים',
    title: 'משוב על האירוע',
    intro: 'תודה שבחרתם ב-PIZZA-BAR! נשמח לשמוע איך היה – זה לוקח דקה.',
    ratings: [
      { id: 'overall', q: 'שביעות רצון כללית מהאירוע', required: true },
      { id: 'pizza', q: 'טעם ואיכות הפיצות' },
      { id: 'starters', q: 'המנות הראשונות והסלטים (אם היו)' },
      { id: 'staff', q: 'הצוות – אדיבות ומקצועיות' },
      { id: 'timing', q: 'עמידה בזמנים, הקמה ופינוי' },
      { id: 'comms', q: 'התקשורת והתיאום לפני האירוע' },
      { id: 'value', q: 'התמורה למחיר' },
    ],
    choices: [
      { id: 'amount', q: 'כמות האוכל הייתה…', opts: ['בדיוק מתאימה', 'קצת חסר', 'יותר מדי'] },
      { id: 'again', q: 'תזמינו אותנו שוב לאירוע?', opts: ['כן, בטח', 'אולי', 'לא'] },
    ],
    open: [
      { id: 'liked', q: 'מה הכי אהבתם?' },
      { id: 'improve', q: 'מה נוכל לשפר?' },
      { id: 'testimonial', q: 'משפט קצר שנוכל לשתף כהמלצה (רשות)' },
    ],
  },
};

export const fillInstructor = (text, name) => String(text).replaceAll('{מדריך}', name || 'המדריך');

// מדד ההמלצה (NPS): אחוז הממליצים (9–10) פחות אחוז המסתייגים (0–6)
export function npsScore(values) {
  const v = values.filter((x) => Number.isInteger(x) && x >= 0 && x <= 10);
  if (!v.length) return null;
  const promoters = v.filter((x) => x >= 9).length;
  const detractors = v.filter((x) => x <= 6).length;
  return Math.round(((promoters - detractors) / v.length) * 100);
}

// סיכום תשובות של שאלון אחד: ממוצע לכל שאלת דירוג, התפלגות לבחירות, NPS
export function summarize(kind, rows) {
  const def = FEEDBACK[kind];
  const answers = rows.map((r) => r.data || {});
  const ratings = def.ratings.map((x) => {
    const vals = answers.map((a) => a.ratings?.[x.id]).filter((n) => Number.isInteger(n) && n >= 1 && n <= 5);
    return { ...x, count: vals.length, avg: vals.length ? Math.round((vals.reduce((s, n) => s + n, 0) / vals.length) * 10) / 10 : null };
  });
  const choices = def.choices.map((x) => {
    const counts = Object.fromEntries(x.opts.map((o) => [o, 0]));
    for (const a of answers) if (a.choices?.[x.id] in counts) counts[a.choices[x.id]]++;
    return { ...x, counts, total: Object.values(counts).reduce((s, n) => s + n, 0) };
  });
  return { count: rows.length, ratings, choices, nps: npsScore(answers.map((a) => a.nps)) };
}

// השוואה בין קבוצות (סדנה/אירוע לפי השם בקישור): מספר משובים, דירוג כללי, NPS. החדשה ראשונה.
export function compareGroups(kind, rows) {
  const groups = new Map();
  for (const r of rows) {
    const key = r.label || '';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  return [...groups]
    .map(([label, list]) => {
      const s = summarize(kind, list);
      return {
        label,
        count: list.length,
        overall: s.ratings.find((x) => x.id === 'overall')?.avg ?? null,
        nps: s.nps,
        last: list.reduce((m, r) => (r.created_at > m ? r.created_at : m), ''),
      };
    })
    .sort((a, b) => b.last.localeCompare(a.last));
}
