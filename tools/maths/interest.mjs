/* tools/maths/interest.mjs — compound interest. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export function compound(principal, ratePercent, years, perYear) {
  const r = ratePercent / 100;
  const n = perYear;
  const amount = principal * Math.pow(1 + r / n, n * years);
  const effective = (Math.pow(1 + r / n, n) - 1) * 100;
  return { amount, interest: amount - principal, effective };
}

const money = (n) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const tools = {
  'compound-interest': {
    strings: {
      label: F('Starting amount', 'المبلغ الابتدائي'),
      run: F('Work it out', 'احسب'),
      done: F('Done', 'تم'),
      rate: F('Yearly interest rate (%)', 'نسبة الفائدة السنوية (%)'),
      years: F('Years', 'السنوات'),
      per: F('Compounded', 'دورية التجديد'),
      yearly: F('Once a year', 'مرة في السنة'),
      half: F('Twice a year', 'مرتين في السنة'),
      quarterly: F('Four times a year', 'أربع مرات في السنة'),
      monthly: F('Every month', 'كل شهر'),
      final: F('Final amount', 'المبلغ النهائي'),
      interest: F('Interest earned', 'الفائدة المكتسبة'),
      effective: F('Effective yearly rate', 'النسبة السنوية الفعلية'),
      bad: F('Starting amount, rate and years must all be positive numbers', 'المبلغ والنسبة والسنوات يجب أن تكون أرقاماً موجبة'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '1000', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'rate', type: 'number', value: 5, label: ctx.s('rate'), help: '0 – 100' },
          { name: 'years', type: 'number', value: 10, label: ctx.s('years'), help: '1 – 100' },
          { name: 'per', type: 'select', value: '1', label: ctx.s('per'), options: [
            { value: '1', label: ctx.s('yearly') },
            { value: '2', label: ctx.s('half') },
            { value: '4', label: ctx.s('quarterly') },
            { value: '12', label: ctx.s('monthly') },
          ] },
        ],
        run: (text, o) => {
          const principal = Number(String(text).replace(/[,\s]/g, ''));
          const rate = Number(o.rate);
          const years = Number(o.years);
          if (!(principal > 0) || !(rate >= 0) || !(years > 0)) throw new Error(ctx.s('bad'));
          const perYear = [1, 2, 4, 12].includes(Number(o.per)) ? Number(o.per) : 1;
          const r = compound(principal, rate, years, perYear);
          const body = `${ctx.s('final')}: ${money(r.amount)}\n${ctx.s('interest')}: ${money(r.interest)}\n${ctx.s('effective')}: ${r.effective.toFixed(2)}%`;
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'interest.txt' }],
            kv: [
              [ctx.s('final'), money(r.amount)],
              [ctx.s('interest'), money(r.interest)],
              [ctx.s('effective'), `${r.effective.toFixed(2)}%`],
            ],
          };
        },
      });
    },
  },
};

export default tools;
