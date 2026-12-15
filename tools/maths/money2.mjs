/* tools/maths/money2.mjs — money maths: error, interest, discounts, margin. */
import { textTool, out, F } from '../_kit.mjs';

const money = (n) => {
  const r = Math.round(n * 100) / 100;
  return r.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

export const tools = {
  'percent-error': textTool({
    input: { rows: 2, placeholder: '105 100' },
    strings: {
      label: F('Measured and true value, for example 105 100', 'القيمة المقاسة والحقيقية، مثل 105 100'),
      error: F('Percent error', 'نسبة الخطأ'),
      diff: F('Percent difference', 'نسبة الفرق'),
      abs: F('Absolute difference', 'الفرق المطلق'),
      bad: F('Use two numbers like 105 100', 'استخدم رقمين مثل 105 100'),
      zero: F('The true value cannot be zero', 'القيمة الحقيقية لا يمكن أن تكون صفراً'),
    },
    run(text, o, ctx) {
      const parts = String(text).trim().split(/[\s,]+/).map(Number);
      if (parts.length !== 2 || parts.some((n) => !Number.isFinite(n))) throw new Error(ctx.s('bad'));
      const [measured, actual] = parts;
      if (actual === 0) throw new Error(ctx.s('zero'));
      const err = ((measured - actual) / actual) * 100;
      const avg = (measured + actual) / 2;
      const diff = avg === 0 ? 0 : (Math.abs(measured - actual) / Math.abs(avg)) * 100;
      return out(`${err.toFixed(4)}%`, ctx.s('error'), {
        name: 'percent-error.txt',
        kv: [[ctx.s('error'), `${err.toFixed(4)}%`], [ctx.s('diff'), `${diff.toFixed(4)}%`], [ctx.s('abs'), money(Math.abs(measured - actual))]],
      });
    },
  }),

  'simple-interest': textTool({
    input: { rows: 2, placeholder: '1000' },
    strings: {
      label: F('Principal amount', 'المبلغ الأصلي'),
      rate: F('Yearly rate %', 'النسبة السنوية %'),
      years: F('Years', 'السنوات'),
      interest: F('Interest', 'الفائدة'),
      total: F('Total', 'الإجمالي'),
      monthly: F('Per month', 'شهرياً'),
      bad: F('Use a positive amount', 'استخدم مبلغاً موجباً'),
    },
    options: [
      { name: 'rate', type: 'number', value: '5', label: F('Yearly rate %', 'النسبة السنوية %') },
      { name: 'years', type: 'number', value: '1', label: F('Years', 'السنوات') },
    ],
    run(text, o, ctx) {
      const principal = Number(String(text).trim());
      if (!Number.isFinite(principal) || principal <= 0) throw new Error(ctx.s('bad'));
      const rate = Number(o.rate || 0), years = Number(o.years || 0);
      const interest = (principal * rate * years) / 100;
      return out(`Interest ${money(interest)}\nTotal ${money(principal + interest)}`, ctx.s('interest'), {
        name: 'interest.txt',
        kv: [[ctx.s('interest'), money(interest)], [ctx.s('total'), money(principal + interest)], [ctx.s('monthly'), money(interest / (years * 12 || 1))]],
      });
    },
  }),

  'discount-price': textTool({
    input: { rows: 2, placeholder: '250' },
    strings: {
      label: F('Original price', 'السعر الأصلي'),
      discount: F('Discount %', 'الخصم %'),
      tax: F('Tax %', 'الضريبة %'),
      final: F('Final price', 'السعر النهائي'),
      saved: F('You save', 'التوفير'),
      taxAmount: F('Tax added', 'الضريبة المضافة'),
      bad: F('Use a price like 250', 'استخدم سعراً مثل 250'),
    },
    options: [
      { name: 'discount', type: 'number', value: '20', label: F('Discount %', 'الخصم %') },
      { name: 'tax', type: 'number', value: '0', label: F('Tax %', 'الضريبة %') },
    ],
    run(text, o, ctx) {
      const price = Number(String(text).trim());
      if (!Number.isFinite(price) || price < 0) throw new Error(ctx.s('bad'));
      const disc = Number(o.discount || 0), tax = Number(o.tax || 0);
      const saved = (price * disc) / 100;
      const afterDiscount = price - saved;
      const taxAmount = (afterDiscount * tax) / 100;
      const final = afterDiscount + taxAmount;
      return out(money(final), ctx.s('final'), {
        name: 'price.txt',
        kv: [[ctx.s('final'), money(final)], [ctx.s('saved'), money(saved)], [ctx.s('taxAmount'), money(taxAmount)]],
      });
    },
  }),

  'markup-margin': textTool({
    input: { rows: 2, placeholder: '80 100' },
    strings: {
      label: F('Cost and selling price, for example 80 100', 'التكلفة وسعر البيع، مثل 80 100'),
      margin: F('Margin', 'هامش الربح'),
      markup: F('Markup', 'الزيادة'),
      profit: F('Profit', 'الربح'),
      bad: F('Use two numbers like 80 100', 'استخدم رقمين مثل 80 100'),
      zero: F('The selling price cannot be zero', 'سعر البيع لا يمكن أن يكون صفراً'),
    },
    run(text, o, ctx) {
      const parts = String(text).trim().split(/[\s,]+/).map(Number);
      if (parts.length !== 2 || parts.some((n) => !Number.isFinite(n))) throw new Error(ctx.s('bad'));
      const [cost, price] = parts;
      if (price === 0) throw new Error(ctx.s('zero'));
      const profit = price - cost;
      const margin = (profit / price) * 100;
      const markup = cost === 0 ? null : (profit / cost) * 100;
      return out(`Margin ${margin.toFixed(2)}%`, ctx.s('margin'), {
        name: 'margin.txt',
        kv: [[ctx.s('margin'), `${margin.toFixed(2)}%`], [ctx.s('markup'), markup === null ? '—' : `${markup.toFixed(2)}%`], [ctx.s('profit'), money(profit)]],
      });
    },
  }),
};

export default tools;
