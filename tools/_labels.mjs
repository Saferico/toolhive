/* tools/_labels.mjs — result-table labels shared by several tools.
 *
 * A kv row label is a visible word, so it has to exist in both languages. The
 * tools that show the same rows (Days, Bytes, Before/After) read them from
 * here instead of each carrying its own copy of the Arabic.
 */
const F = (en, ar) => ({ en, ar });

export const LABELS = {
  weeks: F('Weeks', 'الأسابيع'),
  daysInFebruary: F('Days in February', 'أيام فبراير'),
  nextLeapYear: F('Next leap year', 'السنة الكبيسة التالية'),
  month: F('Month', 'الشهر'),
  lastDay: F('Last day', 'آخر يوم'),
  daysInYear: F('Days in the year', 'أيام السنة'),
  months: F('Months', 'الأشهر'),
  days: F('Days', 'الأيام'),
  totalDays: F('Total days', 'مجموع الأيام'),
  minutes: F('Minutes', 'الدقائق'),
  seconds: F('Seconds', 'الثواني'),
  hours: F('Hours', 'الساعات'),
  daysAhead: F('Days ahead', 'الأيام القادمة'),
  calendarDays: F('Calendar days', 'الأيام التقويمية'),
  milliseconds: F('Milliseconds', 'الميلي ثانية'),
  iso: F('ISO 8601', 'ISO 8601'),
  dateOnly: F('Date only', 'التاريخ فقط'),
  at150: F('At 150 words a minute', 'بمعدل 150 كلمة في الدقيقة'),
  allWords: F('All words of that length', 'كل الكلمات بهذا الطول'),
  averageValue: F('Average value', 'القيمة المتوسطة'),
  contrastWhite: F('Contrast with white', 'التباين مع الأبيض'),
  contrastBlack: F('Contrast with black', 'التباين مع الأسود'),
  canonical: F('Canonical form', 'الصيغة القياسية'),
  from: F('From', 'من'),
  to: F('To', 'إلى'),
  items: F('Items', 'العناصر'),
  heads: F('Heads', 'صورة'),
  tails: F('Tails', 'كتابة'),
  range: F('Range', 'النطاق'),
  bytes: F('Bytes', 'البايتات'),
  words: F('Words', 'الكلمات'),
  wordList: F('Word list', 'قائمة الكلمات'),
  entropy: F('Entropy', 'الإنتروبيا'),
  repeated: F('Repeated characters', 'أحرف مكررة'),
  sequential: F('Sequential run', 'تسلسل متتابع'),
  firstMatch: F('First match', 'أول تطابق'),
  firstMatchAt: F('First match at', 'موضع أول تطابق'),
  parts: F('Parts', 'الأجزاء'),
  matches: F('Matches', 'التطابقات'),
  escapedChars: F('Escaped characters', 'الأحرف المهجّنة'),
  bitsSet: F('Bits set', 'البتات المضبوطة'),
  bitLength: F('Bit length', 'طول البتات'),
  reversedValue: F('Reversed value', 'القيمة المعكوسة'),
  before: F('Before', 'قبل'),
  after: F('After', 'بعد'),
  swapped: F('Swapped', 'بعد التبديل'),
  decimal: F('Decimal', 'عشري'),
  rangeAtWidth: F('Range at this width', 'النطاق بهذا العرض'),
  lines: F('Lines', 'الأسطر'),
  bits: F('Bits', 'البتات'),
  codePoints: F('Code points', 'نقاط الترميز'),
  characters: F('characters', 'حرفاً'),
  yes: F('yes', 'نعم'),
  no: F('no', 'لا'),
};

export function L(ctx, key) {
  const entry = LABELS[key];
  if (!entry) return key;
  return entry[ctx.lang === 'ar' ? 'ar' : 'en'];
}

export default L;
