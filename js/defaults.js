// ברירות מחדל של המערכת – ניתן לערוך הכל ממסך ההגדרות.
// שינוי ההגדרות לא משפיע על הצעות שכבר נשמרו (כל הצעה שומרת עותק משלה).

export const STATUSES = [
  { id: 'draft', label: 'טיוטה' },
  { id: 'sent', label: 'נשלחה' },
  { id: 'approved', label: 'אושרה' },
  { id: 'deposit', label: 'התקבלה מקדמה' },
  { id: 'done', label: 'אירוע בוצע' },
  { id: 'cancelled', label: 'בוטלה' },
];

// "התקבלה מקדמה" ו"אירוע בוצע" הן הצעות מאושרות לכל דבר (הזמנות, טופס מנות, אירועים, כספים וקיזוזים)
export const APPROVED_STATUSES = ['approved', 'deposit', 'done'];
export const isApproved = (q) => APPROVED_STATUSES.includes(q?.status);

export const PAYMENT_METHODS = ['העברה בנקאית', 'ביט', 'פייבוקס', 'מזומן', 'כרטיס אשראי', 'צ׳ק', 'אחר'];

export const DEFAULT_SETTINGS = {
  schema: 5,
  numbering: { start: 1001 },
  business: {
    name: 'PIZZA-BAR בטאבון',
    title: 'פיצות נאפוליטניות בטאבון',
    subtitle: 'חוויה קולינרית טרייה, עשירה ומלאת אווירה',
    intro:
      'שמחים להציע לכם עמדת פיצות נאפוליטניות לאירוע, עם הכנה ואפייה במקום לעיני האורחים. חוויית הגשה מוקפדת המשלבת חומרי גלם איכותיים, צוות מיומן ופיצות חמות וטריות לאורך האירוע.',
    contact: 'טבע 052-6177698 · יקיר 050-6858090 · אינסטגרם: pizzabar_yakir.chen',
    closing: 'נשמח לקחת חלק בחגיגה שלכם ולהעניק לאורחים חוויה טעימה ובלתי נשכחת.',
    blessing: 'מזל טוב! 🥂',
    priceNote: 'כל המחירים בש״ח',
    // פתיח במסמך ההזמנה שנשלח ללקוח אחרי בחירת המנות
    orderIntro: 'שמחים לאשר את ההזמנה שלכם! ריכזנו כאן את פרטי האירוע ואת המנות שבחרתם. אם משהו לא תואם – נשמח שתעדכנו אותנו.',
    // מסמך "אישור קבלת מקדמה"
    depositIntro: 'תודה! קיבלנו את המקדמה, ותאריך האירוע שלכם שמור אצלנו 🎉',
    depositMenuNote: 'כשבוע לפני האירוע ניצור איתכם קשר כדי שתוכלו לבחור את המנות.',
    depositBalanceNote: 'יתרת התשלום תשולם עד 3 ימי עסקים לאחר האירוע.',
    depositDisclaimer: 'מסמך זה מאשר את קבלת המקדמה ואינו מהווה חשבונית מס.',
  },
  paymentMethods: PAYMENT_METHODS,
  images: {
    logo: 'assets/logo.png',
    photo1: 'assets/photo1.jpg',
    photo2: 'assets/photo2.jpg',
  },
  ageGroups: {
    adultFromAge: 7,
    childFromAge: 3,
    childToAge: 6,
    infantToAge: 2,
    childFactor: 0.5,
  },
  eventTypes: ['מסיבת רווקות', 'מסיבת רווקים', 'חתונה', 'יום הולדת', 'אירוע חברה', 'מסיבה', 'אחר'],
  // ברירות מחדל להצעה חדשה – ניתן לשנות בהגדרות
  quoteDefaults: {
    eventType: 'מסיבת רווקות',
    packageId: 'full',
    pizzaCount: 5,
    startTime: '',
    showBreakdown: true,
    validatePhone: true,
  },
  packages: [
    {
      id: 'full',
      name: 'אירוע מלא',
      includes: 'ראשונות וסלטים, פוקאצ׳ות, פיצות ללא הגבלה, קלצונה נוטלה',
      description:
        'הגשת הפיצות נמשכת ללא הגבלת כמות במהלך הזמן הכלול במסלול; לפי בקשתכם מסיימים פיצות ועוברים לקלצונה נוטלה. השירות כולל הובלת הציוד, הקמה והערכות מקדימה, תפעול העמדה ופינוי בסיום.',
      hours: 3,
      minGuests: 15,
      minPrice: 2700,
      extraAdult: 150,
      starterCount: 4,
    },
    {
      id: 'pizza',
      name: 'פיצות בלבד',
      includes: 'פיצות ללא הגבלה, קלצונה נוטלה',
      description:
        'הגשת הפיצות נמשכת ללא הגבלת כמות במהלך הזמן הכלול במסלול; לפי בקשתכם מסיימים פיצות ועוברים לקלצונה נוטלה. השירות כולל הובלת הציוד, הקמה והערכות מקדימה, תפעול העמדה ופינוי בסיום.',
      hours: 2,
      minGuests: 15,
      minPrice: 2100,
      extraAdult: 120,
      starterCount: 0,
    },
  ],
  extension: { hourPrice: 500, halfHourPrice: 250 },
  deposit: { percent: 25, min: 500 },
  cancellation: { partialFeePercent: 50 },
  pasta: { name: 'פסטה', pricePerPortion: 35, setupFee: 0 },
  // מחירון תוספות – מחירים לדוגמה, יש לעדכן במסך ההגדרות
  addons: [
    { id: 'a1', name: 'מנה ראשונה נוספת (לסועד)', category: 'ראשונות', price: 15, unit: 'qty' },
    { id: 'a2', name: 'סלט נוסף (מגש)', category: 'ראשונות', price: 120, unit: 'qty' },
    { id: 'a3', name: 'פוקאצ׳ה (מגש)', category: 'ראשונות', price: 60, unit: 'qty' },
    { id: 'a4', name: 'מלבי (מנה)', category: 'קינוחים', price: 15, unit: 'qty' },
    { id: 'a5', name: 'פיצה שחיתות (קינוח)', category: 'קינוחים', price: 60, unit: 'qty' },
    { id: 'a6', name: 'דמי נסיעה', category: 'אחר', price: 300, unit: 'fixed' },
  ],
  features: [
    { title: '4 טאבונים מקצועיים', text: 'אפייה במקום בטמפרטורה של עד 450 מעלות לקבלת פיצות נאפוליטניות טריות ומהירות.' },
    { title: 'צוות מקצועי', text: 'אנשי צוות מנוסים לתפעול הטאבונים, הכנת הפיצות והגשה רציפה במהלך האירוע.' },
    { title: 'הגשה ומיתוג', text: 'הגשה לשולחן בופה במגשים ייעודיים. אפשרות למיתוג אישי של המגשים בתיאום מראש.' },
    { title: 'חומרי גלם מובחרים', text: 'בצק איכותי בהתפחה איטית של 72 שעות, חומרי גלם טריים ומגוון תוספות וטעמים.' },
  ],
  menuNote: 'כשבוע לפני מועד האירוע יש לבחור {מספר_פיצות} סוגי פיצות מתוך תפריט הפיצות.',
  // מודפס בכרטיס התפריט כשבמסלול יש מנות ראשונות לבחירה
  starterNote: 'יש לבחור {מספר_ראשונות} מנות ראשונות מתוך התפריט, בנוסף לפוקאצ׳ות.',
  // תנאים – ניתן להשתמש במשתנים: {מקדמה} {יתרה} {סכום} {דמי_ביטול_חלקיים} {מספר_פיצות}
  terms: [
    'מקדמה לשריון התאריך: {מקדמה}. המקדמה היא חלק מסכום ההצעה ומופחתת מהיתרה.',
    'יתרת התשלום ({יתרה}) תשולם עד 3 ימי עסקים לאחר האירוע.',
    'תנאי ביטול: ביטול 21 ימים ומעלה לפני האירוע – החזר מלא; ביטול 8–20 ימים לפני האירוע – דמי ביטול בסך {דמי_ביטול_חלקיים} (50% מהמקדמה); ביטול 7 ימים או פחות לפני האירוע – דמי ביטול בגובה המקדמה.',
    'עדכון כמות המשתתפים ובחירת {מספר_פיצות} סוגי פיצות מהתפריט – כשבוע לפני מועד האירוע.',
    'מועד האירוע, מיקום האירוע ושעות ההגשה ייקבעו בתיאום מראש.',
    'תנאי הביטול כפופים לדין החל.',
  ],
  internal: { costPerGuest: 0, fixedCost: 0, commissionPercent: 0 },
  // תחזית הוצאות לאירוע – ערכים לדוגמה, יש לעדכן במסך ההגדרות
  expenses: {
    partners: ['יקיר', 'חן'], // הרווח מתחלק שווה בשווה ביניהם
    setupHours: 3, // שעות עבודה מעבר לזמן ההגשה: נסיעה, הקמה ופירוק
    staff: [
      { name: 'פיצאיולים', count: 2, rate: 60, type: 'hour' },
      { name: 'עובד/ת הגשה', count: 1, rate: 50, type: 'hour' },
    ],
    foodPerGuest: 25, // עלות חומרי גלם לאורח, כשאין מחירים ברשימת הקניות
    fuel: { distanceKm: 30, kmPerLiter: 10, pricePerLiter: 7.5 },
    gas: { ovens: 4, kgPerHourPerOven: 0.7, preheatHours: 1, cylinderKg: 12, cylinderPrice: 280 },
    other: [{ name: 'כלים חד פעמיים', amount: 1.5, per: 'guest' }],
  },
  // סוגי הוצאות במסך הקיזוזים בין השותפים (אפשר להוסיף סוגים מהמסך עצמו)
  settlementCategories: ['סופר (קניות)', 'חומרי גלם', 'דלק', 'גז', 'ציוד', 'עובדים', 'אחר'],
  // רשימת קניות: כמויות לאירוע לפי מספר האורחים והמנות שנבחרו – ערכים לדוגמה, יש לעדכן
  shopping: [
    { name: 'קמח 00', category: 'בצק', unit: 'ק״ג', qty: 0.2, per: 'guest', dish: '', price: 6 },
    { name: 'שמרים יבשים', category: 'בצק', unit: 'ק״ג', qty: 0.1, per: 'event', dish: '', price: 40 },
    { name: 'רוטב עגבניות', category: 'רטבים', unit: 'ק״ג', qty: 0.08, per: 'guest', dish: '', price: 10 },
    { name: 'מוצרלה', category: 'גבינות', unit: 'ק״ג', qty: 0.12, per: 'guest', dish: '', price: 40 },
    { name: 'גבינת בורטה', category: 'גבינות', unit: 'יח׳', qty: 0.3, per: 'share', dish: 'בוראטה', price: 12 },
    { name: 'פטריות פורטובלו', category: 'ירקות', unit: 'ק״ג', qty: 0.06, per: 'share', dish: 'פיצה פולנטה', price: 30 },
    { name: 'בזיליקום טרי', category: 'ירקות', unit: 'חבילה', qty: 2, per: 'event', dish: '', price: 8 },
    { name: 'שמן זית', category: 'מזווה', unit: 'בקבוק', qty: 1, per: 'event', dish: '', price: 40 },
    { name: 'נוטלה', category: 'קינוחים', unit: 'ק״ג', qty: 0.03, per: 'guest', dish: 'קלצונה נוטלה', price: 45 },
    { name: 'מסקרפונה', category: 'קינוחים', unit: 'ק״ג', qty: 0.02, per: 'guest', dish: 'קלצונה נוטלה', price: 40 },
    { name: 'מגשי הגשה חד פעמיים', category: 'ציוד', unit: 'חבילה', qty: 0.05, per: 'guest', dish: '', price: 15 },
  ],
  // התראה בוואטסאפ לבעל העסק כשלקוח שולח טופס מנות (CallMeBot – ראו README)
  notify: { phone: '', apikey: '', ntfyTopic: '', appUrl: '' },
  // הודעת וואטסאפ – משתנים: {שם_לקוח} {סוג_אירוע} {תאריך_אירוע} {מספר_הצעה} {סכום} {קישור}
  whatsapp: {
    message:
      'שלום {שם_לקוח} 👋\nמצורפת הצעת המחיר מ-PIZZA-BAR בטאבון ל{סוג_אירוע} ({תאריך_אירוע}):\n{קישור}\n\nנשמח לענות על כל שאלה 🍕',
    // הודעה לשליחת מסמך ההזמנה. משתנים: {שם_לקוח} {סוג_אירוע} {תאריך_אירוע} {מספר_הזמנה} {סכום} {קישור}
    // הודעה עם קישור לטופס בחירת המנות. משתנים: {שם_לקוח} {סוג_אירוע} {תאריך_אירוע} {מספר_הצעה} {קישור}
    formMessage:
      'שלום {שם_לקוח} 👋\nהאירוע מתקרב! 🍕\nנשמח שתבחרו את המנות לאירוע ({תאריך_אירוע}) בטופס הקצר הזה:\n{קישור}\n\nמסמנים את המנות ולוחצים "שליחת הבחירה". תודה!',
    orderMessage:
      'שלום {שם_לקוח} 👋\nמצורף אישור ההזמנה מ-PIZZA-BAR בטאבון ל{סוג_אירוע} ({תאריך_אירוע}), כולל המנות שבחרתם:\n{קישור}\n\nנתראה באירוע! 🍕',
    // הודעה לשליחת אישור קבלת המקדמה. משתנים: {שם_לקוח} {סוג_אירוע} {תאריך_אירוע} {מספר_הצעה} {מקדמה} {יתרה} {קישור}
    depositMessage:
      'שלום {שם_לקוח} 👋\nתודה! קיבלנו את המקדמה בסך {מקדמה} ל{סוג_אירוע} ({תאריך_אירוע}), והתאריך שמור לכם.\nמצורף אישור קבלת המקדמה:\n{קישור}\n\nכשבוע לפני האירוע ניצור איתכם קשר לבחירת המנות 🍕',
  },
  menu: {
    starters: [
      { name: 'כרובית על טחינה', desc: 'שמן זית, בצל ירוק ושקדים קלויים' },
      { name: 'קרפצ׳יו סלק', desc: 'בלסמי מצומצם, סילאן, שמן זית, פטה ואגוזי מלך' },
      { name: 'ארטישוק על לאבנה', desc: 'שמן זית, בצל ירוק וצנוברים' },
      { name: 'קולורבי צלוי בטאבון על יוגורט טחינה', desc: 'שמן שומשום, סילאן, נענע, פלפל חריף ובלסמי מצומצם' },
      { name: 'סלט עלים קראנץ׳ ופטה', desc: 'ויניגרט הדרים, קראנץ׳ בטטה וגבינת פטה מגורדת' },
      { name: 'סלט פנצנלה', desc: 'עגבניות שרי, מוצרלה פרסקה, בזיליקום, קרעי פוקאצ׳ה, שמן זית, חומץ בלסמי ופסטו' },
      { name: 'סלט קיסר', desc: 'חסה, קרוטונים, פרמז׳ן ורוטב קיסר' },
      { name: 'אנטיפסטי', desc: 'בטטה, גמבה, גזר, כרוב, שום ובצל בתיבול שמן זית ומלח גס' },
      { name: 'פוקאצ׳ה', desc: 'לחם איטלקי בטאבון, שום קונפי, שמן זית ומלח גס', fixed: true },
    ],
    pizzas: [
      { name: 'מרגריטה', desc: 'רוטב עגבניות, מוצרלה ובזיליקום טרי' },
      { name: 'בוראטה', desc: 'רוטב עגבניות, מוצרלה, גבינת בורטה, שום קונפי ועלי רוקט טריים' },
      { name: 'פיצה ערמונים', desc: 'רוטב עגבניות, מוצרלה, ערמונים, שמנת חמוצה ובצל ירוק' },
      { name: 'ביאנקה כמהין', desc: 'רוטב שמנת כמהין, מוצרלה, בצל מקורמל, שום קונפי ופרמז׳ן' },
      { name: 'ים תיכונית', desc: 'פסטו, מוצרלה, גבינת פטה, זיתי קלמטה ובזיליקום טרי' },
      { name: 'קרצ׳ופי', desc: 'רוטב עגבניות, מוצרלה, ארטישוק, שום קונפי ובזיליקום טרי' },
      { name: 'בטטה עיזים', desc: 'רוטב עגבניות, מוצרלה, בטטה וגבינת עיזים' },
      { name: 'ארביאטה 🌶️🌶️', desc: 'רוטב עגבניות, מוצרלה, פלפלים חריפים ובצל סגול' },
      { name: 'פיצה פולנטה', desc: 'קרם תירס, מוצרלה, פטריות פורטובלו, פרמז׳ן ובזיליקום טרי' },
    ],
    desserts: [
      { name: 'קלצונה נוטלה', desc: 'הבצק שלנו, נוטלה, גבינת מסקרפונה ואבקת סוכר', fixed: true },
      { name: 'פיצה שחיתות', desc: 'הבצק שלנו, נוטלה, פינוקי שוקולד וחלבה', hidden: true },
      { name: 'מלבי', desc: 'מלבי שמנת, מי ורדים, קוקוס, בוטנים מסוכרים ופיסטוק', note: 'בתוספת 10 ₪ לאדם' },
    ],
  },
};

export function clone(o) {
  return JSON.parse(JSON.stringify(o));
}

// משלים שדות חסרים בהגדרות שמורות (למשל אחרי עדכון גרסה)
export function withDefaults(saved) {
  const d = clone(DEFAULT_SETTINGS);
  if (!saved) return d;
  const out = { ...d, ...saved };
  for (const k of ['numbering', 'business', 'images', 'ageGroups', 'extension', 'deposit', 'cancellation', 'pasta', 'internal', 'menu', 'quoteDefaults', 'whatsapp', 'notify', 'expenses']) {
    out[k] = { ...d[k], ...(saved[k] || {}) };
  }
  if ((saved.schema || 1) < 2) {
    // גרסה 2: סוגי אירוע חדשים ומספר פיצות גמיש
    const missing = ['מסיבת רווקות', 'מסיבת רווקים'].filter((t) => !out.eventTypes.includes(t));
    out.eventTypes = [...missing, ...out.eventTypes];
    const pizzaVar = (t) => String(t).replace(/\b6 סוגי פיצות/g, '{מספר_פיצות} סוגי פיצות');
    out.menuNote = pizzaVar(out.menuNote);
    out.terms = out.terms.map(pizzaVar);
    out.schema = 2;
  }
  if (out.schema < 3) {
    // גרסה 3: מספר מנות ראשונות לבחירה לכל מסלול
    out.packages = out.packages.map((p) => ({ ...p, starterCount: p.starterCount ?? (p.id === 'full' ? 4 : 0) }));
    out.schema = 3;
  }
  if (out.schema < 4) {
    // גרסה 4: מנות קבועות / מוסתרות / עם הערה בתפריט (לטופס בחירת המנות ולהזמנה)
    const norm = (n) => String(n || '').replace(/[׳'’`]/g, "'").trim();
    const mark = (list, name, extra) =>
      (list || []).map((x) => (norm(x.name) === norm(name) && !('fixed' in x || 'hidden' in x || 'note' in x) ? { ...x, ...extra } : x));
    out.menu = {
      ...out.menu,
      starters: mark(out.menu.starters, 'פוקאצ׳ה', { fixed: true }),
      desserts: mark(
        mark(mark(out.menu.desserts, 'קלצונה נוטלה', { fixed: true }), 'פיצה שחיתות', { hidden: true }),
        'מלבי',
        { note: 'בתוספת 10 ₪ לאדם' }
      ),
    };
    out.schema = 4;
  }
  if (out.schema < 5) {
    // גרסה 5: סלט קיסר במנות הראשונות (לפני הפוקאצ׳ה, אם עוד לא קיים)
    const norm = (n) => String(n || '').replace(/[׳'’`]/g, "'").trim();
    const starters = [...(out.menu.starters || [])];
    if (!starters.some((x) => norm(x.name) === norm('סלט קיסר'))) {
      const caesar = { name: 'סלט קיסר', desc: 'חסה, קרוטונים, פרמז׳ן ורוטב קיסר' };
      const at = starters.findIndex((x) => x.fixed);
      starters.splice(at < 0 ? starters.length : at, 0, caesar);
    }
    out.menu = { ...out.menu, starters };
    out.schema = 5;
  }
  return out;
}
