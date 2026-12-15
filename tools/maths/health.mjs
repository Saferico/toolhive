/* tools/maths/health.mjs — BMI, and hours worked from a timesheet row. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

export const tools = {
  bmi: {
    strings: {
      label: F('Your weight in kilograms', 'وزنك بالكيلوجرام'),
      run: F('Work it out', 'احسب'),
      done: F('BMI {b}', 'مؤشر الكتلة {b}'),
      bad: F('Enter a weight above zero', 'أدخل وزناً أكبر من صفر'),
      height: F('Height (cm)', 'الطول (سم)'),
      bmi: F('BMI', 'مؤشر كتلة الجسم'),
      category: F('Category', 'الفئة'),
      healthy: F('Healthy range', 'النطاق الصحي'),
      weightFor: F('Weight for BMI 25', 'الوزن عند مؤشر 25'),
      under: F('underweight', 'نقص في الوزن'),
      normal: F('normal weight', 'وزن طبيعي'),
      over: F('overweight', 'زيادة في الوزن'),
      obese: F('obese', 'سمنة'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '80', dir: 'ltr' },
        action: ctx.s('run'),
        options: [{ name: 'height', type: 'number', value: 180, min: 50, max: 260, label: ctx.s('height') }],
        run: (text, o) => {
          const kg = Number(String(text).trim().replace(',', '.'));
          const cm = Number(o.height) || 0;
          if (!Number.isFinite(kg) || kg <= 0 || cm < 50) throw new Error(ctx.s('bad'));
          const m = cm / 100;
          const bmi = kg / (m * m);
          const cat = bmi < 18.5 ? ctx.s('under') : bmi < 25 ? ctx.s('normal') : bmi < 30 ? ctx.s('over') : ctx.s('obese');
          const body = `${round(bmi, 1)} (${cat})`;
          return {
            text: body,
            note: ctx.s('done', { b: round(bmi, 1) }),
            downloads: [{ blob: blobFromText(`${round(bmi, 1)} ${cat}\n`, 'text/plain;charset=utf-8'), name: 'bmi.txt' }],
            kv: [
              [ctx.s('bmi'), String(round(bmi, 1))],
              [ctx.s('category'), cat],
              [ctx.s('healthy'), `${round(18.5 * m * m, 1)} – ${round(24.9 * m * m, 1)} kg`],
              [ctx.s('weightFor'), `${round(25 * m * m, 1)} kg`],
            ],
          };
        },
      });
    },
  },
  'hours-calculator': {
    strings: {
      label: F('Two times, one per line, like 09:00 and 17:30', 'وقتان، واحد في كل سطر، مثل 09:00 و17:30'),
      run: F('Work out the hours', 'احسب الساعات'),
      done: F('{h} hours', '{h} ساعة'),
      bad: F('Use times like 09:00 and 17:30 on two lines', 'استخدم أوقاتاً مثل 09:00 و17:30 في سطرين'),
      order: F('The end time is before the start time', 'وقت النهاية قبل وقت البداية'),
      brk: F('Unpaid break (minutes)', 'استراحة غير مدفوعة (دقائق)'),
      hours: F('Hours', 'الساعات'),
      decimal: F('Decimal hours', 'ساعات عشرية'),
      minutes: F('Minutes paid', 'الدقائق المدفوعة'),
      breakTaken: F('Break', 'الاستراحة'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 3, placeholder: '09:00\n17:30', dir: 'ltr' },
        action: ctx.s('run'),
        options: [{ name: 'brk', type: 'number', value: 30, min: 0, max: 600, label: ctx.s('brk') }],
        run: (text, o) => {
          const times = (String(text).match(/\b(\d{1,2}):(\d{2})\b/g) || []).slice(0, 2);
          if (times.length < 2) throw new Error(ctx.s('bad'));
          const mins = times.map((t) => {
            const [h, m] = t.split(':').map(Number);
            return h * 60 + m;
          });
          let span = mins[1] - mins[0];
          if (span < 0) throw new Error(ctx.s('order'));
          const brk = Math.max(0, Number(o.brk) || 0);
          const paid = Math.max(0, span - brk);
          const hh = Math.floor(paid / 60), mm = paid % 60;
          const body = `${hh}:${String(mm).padStart(2, '0')}`;
          return {
            text: body,
            note: ctx.s('done', { h: round(paid / 60, 2) }),
            downloads: [{ blob: blobFromText(`${body}\n`, 'text/plain;charset=utf-8'), name: 'hours.txt' }],
            kv: [
              [ctx.s('hours'), body],
              [ctx.s('decimal'), String(round(paid / 60, 2))],
              [ctx.s('minutes'), String(paid)],
              [ctx.s('breakTaken'), `${brk} min`],
            ],
          };
        },
      });
    },
  },
};

export default tools;
