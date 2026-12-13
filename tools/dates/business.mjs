/* tools/dates/business.mjs — working days between two dates. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const parse = (s) => {
  const m = s.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return null;
  const [, y, mo, d] = m.map(Number);
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
  return date;
};
const isWork = (d) => d.getUTCDay() !== 0 && d.getUTCDay() !== 6;

export const tools = {
  'business-days': {
    strings: {
      label: F('Two dates, one per line (YYYY-MM-DD)', 'تاريخان، كل منهما في سطر (YYYY-MM-DD)'),
      run: F('Count the working days', 'احسب أيام العمل'),
      done: F('Counted', 'تم الحساب'),
      bad: F('Give two dates as YYYY-MM-DD', 'أعطِ تاريخين بصيغة YYYY-MM-DD'),
      order: F('The second date comes before the first', 'التاريخ الثاني قبل الأول'),
      include: F('Count the last day too', 'احسب اليوم الأخير أيضاً'),
      days: F('Working days', 'أيام العمل'),
      total: F('Days in between', 'إجمالي الأيام'),
      weekends: F('Weekend days', 'أيام نهاية الأسبوع'),
      span: F('From', 'من'),
      note: F('Monday to Friday. Public holidays are not included.', 'من الاثنين إلى الجمعة. العطلات الرسمية غير محسوبة.'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 4, placeholder: '2026-12-11\n2027-01-05', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'include', type: 'checkbox', value: false, label: ctx.s('include') },
        ],
        run: (text, o) => {
          const parts = text.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
          if (parts.length !== 2) throw new Error(ctx.s('bad'));
          const [a, b] = parts.map(parse);
          if (!a || !b) throw new Error(ctx.s('bad'));
          if (b < a) throw new Error(ctx.s('order'));
          const include = !!o.include;
          let work = 0;
          let total = 0;
          for (let d = new Date(a); d < b || (include && d.getTime() === b.getTime()); d.setUTCDate(d.getUTCDate() + 1)) {
            total += 1;
            if (isWork(d)) work += 1;
          }
          const body = `${ctx.s('days')}: ${work}\n${ctx.s('total')}: ${total}\n${ctx.s('weekends')}: ${total - work}`;
          return {
            text: body,
            note: `${ctx.s('done')} · ${ctx.s('note')}`,
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'business-days.txt' }],
            kv: [
              [ctx.s('days'), String(work)],
              [ctx.s('total'), String(total)],
              [ctx.s('weekends'), String(total - work)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
