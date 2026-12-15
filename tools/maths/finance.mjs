/* tools/maths/finance.mjs — loan payments, VAT and splitting a bill. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const money = (n) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const num = (text) => Number(String(text).trim().replace(/[,\s]/g, ''));

export const tools = {
  'loan-payment': {
    strings: {
      label: F('How much you borrow', 'المبلغ المقترض'),
      run: F('Work out the payment', 'احسب القسط'),
      done: F('{p} a month', '{p} شهرياً'),
      bad: F('Enter a loan amount above zero', 'أدخل مبلغ قرض أكبر من صفر'),
      rate: F('Yearly interest rate (%)', 'سعر الفائدة السنوي (%)'),
      years: F('Years', 'السنوات'),
      payment: F('Monthly payment', 'القسط الشهري'),
      total: F('Total paid', 'الإجمالي المدفوع'),
      interest: F('Interest paid', 'الفوائد المدفوعة'),
      months: F('Payments', 'عدد الأقساط'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '200000', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'rate', type: 'number', value: 5, min: 0, max: 100, step: '0.01', label: ctx.s('rate') },
          { name: 'years', type: 'number', value: 30, min: 1, max: 50, label: ctx.s('years') },
        ],
        run: (text, o) => {
          const principal = num(text);
          if (!Number.isFinite(principal) || principal <= 0) throw new Error(ctx.s('bad'));
          const rate = Number(o.rate) || 0;
          const months = Math.round((Number(o.years) || 1) * 12);
          const r = rate / 100 / 12;
          const payment = r === 0 ? principal / months : (principal * r) / (1 - (1 + r) ** -months);
          const total = payment * months;
          const body = money(payment);
          return {
            text: body,
            note: ctx.s('done', { p: money(payment) }),
            downloads: [{ blob: blobFromText(`${money(payment)} per month\n`, 'text/plain;charset=utf-8'), name: 'payment.txt' }],
            kv: [
              [ctx.s('payment'), money(payment)],
              [ctx.s('total'), money(total)],
              [ctx.s('interest'), money(total - principal)],
              [ctx.s('months'), String(months)],
            ],
          };
        },
      });
    },
  },
  'vat-calculator': {
    strings: {
      label: F('An amount', 'مبلغ'),
      run: F('Calculate', 'احسب'),
      done: F('VAT {v}', 'الضريبة {v}'),
      bad: F('Enter an amount', 'أدخل مبلغاً'),
      rate: F('VAT rate (%)', 'نسبة الضريبة (%)'),
      mode: F('The amount is', 'المبلغ'),
      add: F('before VAT (add it)', 'قبل الضريبة (أضفها)'),
      remove: F('after VAT (take it out)', 'بعد الضريبة (استخرجها)'),
      net: F('Before VAT', 'قبل الضريبة'),
      vat: F('VAT', 'الضريبة'),
      gross: F('After VAT', 'بعد الضريبة'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '100', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'rate', type: 'number', value: 14, min: 0, max: 100, step: '0.01', label: ctx.s('rate') },
          { name: 'mode', type: 'select', value: 'add', label: ctx.s('mode'), options: [{ value: 'add', label: ctx.s('add') }, { value: 'remove', label: ctx.s('remove') }] },
        ],
        run: (text, o) => {
          const amount = num(text);
          if (!Number.isFinite(amount)) throw new Error(ctx.s('bad'));
          const rate = (Number(o.rate) || 0) / 100;
          const net = o.mode === 'remove' ? amount / (1 + rate) : amount;
          const vat = net * rate;
          const gross = net + vat;
          const body = `${ctx.s('net')}: ${money(net)}\n${ctx.s('vat')}: ${money(vat)}\n${ctx.s('gross')}: ${money(gross)}`;
          return {
            text: body,
            note: ctx.s('done', { v: money(vat) }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'vat.txt' }],
            kv: [
              [ctx.s('net'), money(net)],
              [ctx.s('vat'), money(vat)],
              [ctx.s('gross'), money(gross)],
            ],
          };
        },
      });
    },
  },
  'tip-split': {
    strings: {
      label: F('The bill', 'قيمة الفاتورة'),
      run: F('Split it', 'قسّمها'),
      done: F('{p} each', '{p} لكل شخص'),
      bad: F('Enter the bill amount', 'أدخل قيمة الفاتورة'),
      tip: F('Tip (%)', 'البقشيش (%)'),
      people: F('People', 'الأشخاص'),
      roundUp: F('Round up to whole units', 'قرّب للأعلى إلى وحدات كاملة'),
      tipAmount: F('Tip', 'البقشيش'),
      total: F('Total', 'الإجمالي'),
      each: F('Each pays', 'يدفع كل شخص'),
      peopleCount: F('People', 'عدد الأشخاص'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '100', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'tip', type: 'number', value: 10, min: 0, max: 100, label: ctx.s('tip') },
          { name: 'people', type: 'number', value: 4, min: 1, max: 100, label: ctx.s('people') },
          { name: 'roundUp', type: 'checkbox', value: false, label: ctx.s('roundUp') },
        ],
        run: (text, o) => {
          const bill = num(text);
          if (!Number.isFinite(bill)) throw new Error(ctx.s('bad'));
          const tip = bill * ((Number(o.tip) || 0) / 100);
          const total = bill + tip;
          const people = Math.max(1, Math.round(Number(o.people) || 1));
          let each = total / people;
          if (o.roundUp) each = Math.ceil(each);
          const body = money(each);
          return {
            text: body,
            note: ctx.s('done', { p: money(each) }),
            downloads: [{ blob: blobFromText(`${money(each)} each\n`, 'text/plain;charset=utf-8'), name: 'split.txt' }],
            kv: [
              [ctx.s('tipAmount'), money(tip)],
              [ctx.s('total'), money(total)],
              [ctx.s('each'), money(each)],
              [ctx.s('peopleCount'), String(people)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
