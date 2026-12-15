/* tools/pdf/form.mjs — list and fill the form fields inside a PDF. */
import { mountFileTool, readBytes } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export const tools = {
  'pdf-form-fill': {
    strings: {
      drop: F('Choose a PDF with a form', 'اختر ملف PDF يحتوي نموذجاً'),
      dropHint: F('Fields are listed first, then filled in the page', 'تُعرض الحقول أولاً ثم تُملأ داخل الصفحة'),
      noFile: F('Choose a PDF first', 'اختر ملف PDF أولاً'),
      run: F('Read the form', 'اقرأ النموذج'),
      done: F('{n} fields', '{n} حقلاً'),
      none: F('This PDF has no form fields', 'لا يحتوي هذا PDF على حقول نموذج'),
      filled: F('Filled {n} fields', '{n} حقلاً مملوءاً'),
      unknown: F('No field is called {name}', 'لا يوجد حقل باسم {name}'),
      values: F('Values, one per line: field=value', 'القيم، سطر لكل حقل: الحقل=القيمة'),
      fields: F('Fields', 'الحقول'),
      pages: F('Pages', 'الصفحات'),
      filledCount: F('Filled', 'المملوء'),
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: 'application/pdf',
        dropLabel: ctx.s('drop'),
        dropHint: ctx.s('dropHint'),
        noFile: ctx.s('noFile'),
        action: ctx.s('run'),
        options: [{ name: 'values', type: 'text', value: '', label: ctx.s('values') }],
        async run(files, o) {
          const bytes = await readBytes(files[0]);
          const { PDFDocument } = await import('../../assets/vendor/pdf-lib.esm.js');
          const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
          const form = doc.getForm();
          const fields = form.getFields();
          if (!fields.length) return { note: ctx.s('none'), text: ctx.s('none'), kv: [[ctx.s('fields'), '0']] };
          const rows = fields.map((f) => {
            const type = f.constructor.name.replace('PDF', '').replace('Field', '');
            let value = '';
            try { value = typeof f.getText === 'function' ? f.getText() || '' : ''; } catch { value = ''; }
            return [f.getName(), type, value];
          });
          const raw = String(o.values || '').trim();
          if (!raw) {
            return {
              note: ctx.s('done', { n: fields.length }),
              text: rows.map(([n, t, v]) => `${n} (${t})${v ? `: ${v}` : ''}`).join('\n'),
              table: { headers: ['field', 'type', 'value'], rows },
              kv: [
                [ctx.s('fields'), String(fields.length)],
                [ctx.s('pages'), String(doc.getPageCount())],
              ],
            };
          }
          let filled = 0;
          for (const line of raw.split('\n')) {
            const eq = line.indexOf('=');
            if (eq < 1) continue;
            const name = line.slice(0, eq).trim();
            const value = line.slice(eq + 1).trim();
            const field = fields.find((f) => f.getName() === name);
            if (!field) throw new Error(ctx.s('unknown', { name }));
            if (typeof field.setText === 'function') { field.setText(value); filled += 1; }
            else if (typeof field.check === 'function') { field.check(); filled += 1; }
          }
          const out = await doc.save();
          const name = String(files[0].name || 'form.pdf').replace(/\.pdf$/i, '') + '-filled.pdf';
          return {
            downloads: [{ blob: new Blob([out], { type: 'application/pdf' }), name }],
            note: ctx.s('filled', { n: filled }),
            table: { headers: ['field', 'type', 'value'], rows },
            kv: [
              [ctx.s('fields'), String(fields.length)],
              [ctx.s('filledCount'), String(filled)],
              [ctx.s('pages'), String(doc.getPageCount())],
            ],
          };
        },
      });
    },
  },
};

export default tools;
