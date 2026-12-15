/* tools/gen/fake.mjs — believable test records, made on the device. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const FIRST = ['Ada', 'Grace', 'Linus', 'Margaret', 'Alan', 'Katherine', 'Dennis', 'Barbara', 'Ken', 'Radia', 'Tim', 'Anita', 'Guido', 'Frances', 'Vint', 'Shafi'];
const LAST = ['Lovelace', 'Hopper', 'Torvalds', 'Hamilton', 'Turing', 'Johnson', 'Ritchie', 'Liskov', 'Thompson', 'Perlman', 'Berners-Lee', 'Borg', 'Rossum', 'Allen', 'Cerf', 'Goldwasser'];
const DOMAINS = ['example.com', 'example.org', 'test.example', 'mail.example'];
const CITIES = ['Alexandria', 'Cairo', 'Berlin', 'Lisbon', 'Nairobi', 'Osaka', 'Toronto', 'Valencia'];

export const tools = {
  'fake-data': {
    strings: {
      label: F('How many records', 'كم سجلاً'),
      run: F('Generate', 'أنشئ'),
      done: F('{n} records', '{n} سجلاً'),
      bad: F('Ask for between 1 and 500 records', 'اطلب بين 1 و500 سجل'),
      format: F('Format', 'الصيغة'),
      json: F('JSON', 'JSON'),
      csv: F('CSV', 'CSV'),
      count: F('Records', 'السجلات'),
      fields: F('Fields each', 'الحقول لكل سجل'),
      bytes: F('Size', 'الحجم'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '5', dir: 'ltr' },
        action: ctx.s('run'),
        options: [{ name: 'format', type: 'select', value: 'json', label: ctx.s('format'), options: [{ value: 'json', label: ctx.s('json') }, { value: 'csv', label: ctx.s('csv') }] }],
        run: (text, o) => {
          const n = Number(String(text).trim() || '5');
          if (!Number.isInteger(n) || n < 1 || n > 500) throw new Error(ctx.s('bad'));
          const pick = (list) => list[Math.floor(Math.random() * list.length)];
          const rows = Array.from({ length: n }, (_, i) => {
            const first = pick(FIRST), last = pick(LAST);
            return {
              id: i + 1,
              name: `${first} ${last}`,
              email: `${first}.${last}${i + 1}@${pick(DOMAINS)}`.toLowerCase(),
              phone: `+20 1${Math.floor(10 + Math.random() * 89)} ${String(Math.floor(10000000 + Math.random() * 89999999))}`,
              city: pick(CITIES),
            };
          });
          const fmt = o.format === 'csv' ? 'csv' : 'json';
          const head = Object.keys(rows[0]);
          const body = fmt === 'csv'
            ? [head.join(','), ...rows.map((r) => head.map((k) => String(r[k])).join(','))].join('\n')
            : JSON.stringify(rows, null, 2);
          return {
            text: body,
            note: ctx.s('done', { n }),
            downloads: [{ blob: blobFromText(body + '\n', fmt === 'csv' ? 'text/csv;charset=utf-8' : 'application/json;charset=utf-8'), name: `fake-data.${fmt}` }],
            kv: [
              [ctx.s('count'), String(n)],
              [ctx.s('fields'), String(head.length)],
              [ctx.s('bytes'), `${body.length} B`],
            ],
          };
        },
      });
    },
  },
};

export default tools;
