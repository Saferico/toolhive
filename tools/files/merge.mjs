/* tools/files/merge.mjs — join several text files into one, in the order you picked them. */
import { mountFileTool, blobFromText, readText, fmtBytes } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export const tools = {
  'text-files-join': {
    strings: {
      drop: F('Choose the text files to join', 'اختر ملفات النص المطلوب دمجها'),
      dropHint: F('They are joined in the order you select them', 'تُدمج بالترتيب الذي تختارها به'),
      noFile: F('Choose at least one file', 'اختر ملفاً واحداً على الأقل'),
      run: F('Join them', 'ادمجها'),
      done: F('{n} files joined', '{n} ملفاً مدموجاً'),
      separator: F('Between files', 'بين الملفات'),
      blank: F('A blank line', 'سطر فارغ'),
      newline: F('A new line', 'سطر جديد'),
      header: F('The file name as a heading', 'اسم الملف كعنوان'),
      none: F('Nothing', 'بدون'),
      name: F('Download name', 'اسم التنزيل'),
      files: F('Files', 'الملفات'),
      total: F('Total size', 'الحجم الكلي'),
      bad: F('One of those files is not text', 'أحد هذه الملفات ليس نصاً'),
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: '.txt,.md,.csv,.json,.log,text/*',
        multiple: true,
        dropLabel: ctx.s('drop'),
        dropHint: ctx.s('dropHint'),
        noFile: ctx.s('noFile'),
        action: ctx.s('run'),
        options: [
          {
            name: 'separator', type: 'select', value: 'blank', label: ctx.s('separator'),
            options: [
              { value: 'blank', label: ctx.s('blank') },
              { value: 'newline', label: ctx.s('newline') },
              { value: 'header', label: ctx.s('header') },
              { value: 'none', label: ctx.s('none') },
            ],
          },
          { name: 'name', type: 'text', value: 'joined.txt', label: ctx.s('name') },
        ],
        async run(files, o) {
          const parts = [];
          for (const f of files) {
            let body;
            try { body = await readText(f); } catch { throw new Error(ctx.s('bad')); }
            if (o.separator === 'header') parts.push(`## ${f.name}\n\n${body.trimEnd()}`);
            else parts.push(body.trimEnd());
          }
          const sep = o.separator === 'blank' ? '\n\n' : o.separator === 'none' ? '' : '\n';
          const body = parts.join(sep) + '\n';
          const name = String(o.name || 'joined.txt').replace(/[^\w.-]+/g, '-') || 'joined.txt';
          return {
            text: body.length > 4000 ? `${body.slice(0, 4000)}\n…` : body,
            note: ctx.s('done', { n: files.length }),
            downloads: [{ blob: blobFromText(body), name }],
            kv: [[ctx.s('files'), String(files.length)], [ctx.s('total'), fmtBytes(new TextEncoder().encode(body).length)]],
          };
        },
      });
    },
  },
};

export default tools;
