/* tools/files/gzip.mjs — gzip one text in, or read a .gz back out. */
import { mountTextTool, mountFileTool, blobFromText, readBytes, textToBytes, bytesToText, fmtBytes } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export const tools = {
  'gzip-create': {
    strings: {
      label: F('Paste the text to compress', 'الصق النص المطلوب ضغطه'),
      run: F('Compress', 'اضغط'),
      done: F('Compressed', 'تم الضغط'),
      name: F('File name', 'اسم الملف'),
      before: F('Before', 'قبل'),
      after: F('After', 'بعد'),
      saved: F('Saved', 'وفّرت'),
      empty: F('Paste some text first', 'الصق نصاً أولاً'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: 'Paste text here' },
        action: ctx.s('run'),
        options: [{ name: 'name', type: 'text', value: 'text.txt', label: ctx.s('name') }],
        async run(text, o) {
          if (!String(text).length) throw new Error(ctx.s('empty'));
          const { gzipSync } = await import('../../assets/vendor/fflate.esm.js');
          const bytes = textToBytes(String(text));
          const gz = gzipSync(bytes, { level: 9 });
          const name = (String(o.name || 'text.txt').replace(/[^\w.-]+/g, '-') || 'text.txt').replace(/\.gz$/, '') + '.gz';
          const pct = bytes.length ? Math.round((1 - gz.length / bytes.length) * 100) : 0;
          return {
            text: `${ctx.s('before')}: ${fmtBytes(bytes.length)}\n${ctx.s('after')}: ${fmtBytes(gz.length)}\n${ctx.s('saved')}: ${pct}%`,
            note: ctx.s('done'),
            downloads: [{ blob: new Blob([gz], { type: 'application/gzip' }), name }],
            kv: [[ctx.s('before'), fmtBytes(bytes.length)], [ctx.s('after'), fmtBytes(gz.length)], [ctx.s('saved'), `${pct}%`]],
          };
        },
      });
    },
  },

  'gzip-extract': {
    strings: {
      drop: F('Choose a .gz file', 'اختر ملف .gz'),
      dropHint: F('Unpacked in the page, nothing uploaded', 'يُفك داخل الصفحة، ولا يُرسل شيء'),
      noFile: F('Choose a .gz file first', 'اختر ملف .gz أولاً'),
      run: F('Open it', 'افتحه'),
      done: F('Unpacked', 'تم الفك'),
      bad: F('That is not a gzip file', 'هذا ليس ملف gzip'),
      size: F('Unpacked size', 'الحجم بعد الفك'),
      packed: F('Compressed size', 'الحجم المضغوط'),
      binary: F('The file is not text, so it is offered as a download only', 'الملف ليس نصاً، لذا يُعرض للتنزيل فقط'),
      name: F('Download name', 'اسم التنزيل'),
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: '.gz,application/gzip',
        dropLabel: ctx.s('drop'),
        dropHint: ctx.s('dropHint'),
        noFile: ctx.s('noFile'),
        action: ctx.s('run'),
        options: [{ name: 'name', type: 'text', value: 'unpacked.txt', label: ctx.s('name') }],
        async run(files, o) {
          const bytes = await readBytes(files[0]);
          const { gunzipSync } = await import('../../assets/vendor/fflate.esm.js');
          let raw;
          try { raw = gunzipSync(bytes); } catch { throw new Error(ctx.s('bad')); }
          let text = null;
          try { text = bytesToText(raw); } catch { text = null; }
          const printable = text !== null && !/[\u0000-\u0008\u000e-\u001f]/.test(text);
          const name = String(o.name || 'unpacked.txt').replace(/[^\w.-]+/g, '-') || 'unpacked.txt';
          return {
            text: printable ? text : null,
            note: printable ? ctx.s('done') : ctx.s('binary'),
            downloads: [{ blob: new Blob([raw], { type: printable ? 'text/plain;charset=utf-8' : 'application/octet-stream' }), name }],
            kv: [[ctx.s('packed'), fmtBytes(bytes.length)], [ctx.s('size'), fmtBytes(raw.length)]],
          };
        },
      });
    },
  },
};

export default tools;
