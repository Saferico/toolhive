/* tools/files/files2.mjs — several files at once: compare, count, merge, encode. */
import { mountFileTool, mountTextTool, blobFromText, readText, readBytes, bytesToBase64, base64ToBytes, fmtBytes } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export const tools = {
  'text-files-compare': {
    strings: {
      drop: F('Choose two text files', 'اختر ملفين نصيين'),
      dropHint: F('Compared line by line in the page', 'تُقارن سطراً بسطر داخل الصفحة'),
      noFile: F('Choose two files', 'اختر ملفين'),
      run: F('Compare', 'قارن'),
      done: F('Compared', 'تمت المقارنة'),
      same: F('The files are identical', 'الملفات متطابقة'),
      different: F('{n} lines differ', '{n} سطراً مختلفاً'),
      added: F('Only in the second file', 'في الملف الثاني فقط'),
      removed: F('Only in the first file', 'في الملف الأول فقط'),
      changed: F('Lines changed', 'أسطر متغيرة'),
      bad: F('Choose exactly two files', 'اختر ملفين بالضبط'),
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: '.txt,.md,.csv,.json,.log,text/*',
        multiple: true,
        dropLabel: ctx.s('drop'),
        dropHint: ctx.s('dropHint'),
        noFile: ctx.s('noFile'),
        action: ctx.s('run'),
        async run(files) {
          if (files.length !== 2) throw new Error(ctx.s('bad'));
          const a = (await readText(files[0])).split(/\r?\n/);
          const b = (await readText(files[1])).split(/\r?\n/);
          const setA = new Set(a), setB = new Set(b);
          const removed = a.filter((l) => !setB.has(l));
          const added = b.filter((l) => !setA.has(l));
          const same = a.length === b.length && a.every((l, i) => l === b[i]);
          const lines = [];
          if (same) lines.push(ctx.s('same'));
          else {
            for (const l of removed) lines.push(`- ${l}`);
            for (const l of added) lines.push(`+ ${l}`);
          }
          const body = lines.join('\n') || ctx.s('same');
          return {
            text: body,
            note: same ? ctx.s('same') : ctx.s('different', { n: removed.length + added.length }),
            downloads: [{ blob: blobFromText(body + '\n'), name: 'differences.txt' }],
            kv: [[ctx.s('removed'), String(removed.length)], [ctx.s('added'), String(added.length)], [ctx.s('changed'), String(removed.length + added.length)]],
          };
        },
      });
    },
  },

  'file-text-stats': {
    strings: {
      drop: F('Choose a text file', 'اختر ملفاً نصياً'),
      dropHint: F('Counted in the page', 'يُعدّ داخل الصفحة'),
      noFile: F('Choose a file first', 'اختر ملفاً أولاً'),
      run: F('Count it', 'اعدّه'),
      done: F('Counted', 'تم العد'),
      lines: F('Lines', 'الأسطر'),
      words: F('Words', 'الكلمات'),
      chars: F('Characters', 'الأحرف'),
      bytes: F('Bytes', 'البايتات'),
      longest: F('Longest line', 'أطول سطر'),
      bad: F('That file is not text', 'هذا الملف ليس نصاً'),
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: '.txt,.md,.csv,.json,.log,text/*',
        dropLabel: ctx.s('drop'),
        dropHint: ctx.s('dropHint'),
        noFile: ctx.s('noFile'),
        action: ctx.s('run'),
        async run(files) {
          let text;
          try { text = await readText(files[0]); } catch { throw new Error(ctx.s('bad')); }
          const lines = text.split(/\r?\n/);
          const words = text.split(/\s+/).filter(Boolean).length;
          const longest = lines.reduce((m, l) => Math.max(m, l.length), 0);
          const bytes = (await readBytes(files[0])).length;
          return {
            text: `${ctx.s('lines')}: ${lines.length}\n${ctx.s('words')}: ${words}\n${ctx.s('chars')}: ${text.length}\n${ctx.s('bytes')}: ${bytes}`,
            note: ctx.s('done'),
            kv: [[ctx.s('lines'), String(lines.length)], [ctx.s('words'), String(words)], [ctx.s('chars'), String(text.length)], [ctx.s('bytes'), fmtBytes(bytes)], [ctx.s('longest'), String(longest)]],
          };
        },
      });
    },
  },

  'csv-files-merge': {
    strings: {
      drop: F('Choose the CSV files to merge', 'اختر ملفات CSV المطلوب دمجها'),
      dropHint: F('The first file header is used once', 'عناوين الملف الأول تُستخدم مرة واحدة'),
      noFile: F('Choose at least one CSV', 'اختر ملف CSV واحداً على الأقل'),
      run: F('Merge them', 'ادمجها'),
      done: F('{n} files merged', '{n} ملفاً مدموجاً'),
      header: F('Use the first row as the header', 'استخدم الصف الأول كعناوين'),
      name: F('Download name', 'اسم التنزيل'),
      rows: F('Data rows', 'صفوف البيانات'),
      files: F('Files', 'الملفات'),
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: '.csv,text/csv',
        multiple: true,
        dropLabel: ctx.s('drop'),
        dropHint: ctx.s('dropHint'),
        noFile: ctx.s('noFile'),
        action: ctx.s('run'),
        options: [
          { name: 'header', type: 'checkbox', value: true, label: ctx.s('header') },
          { name: 'name', type: 'text', value: 'merged.csv', label: ctx.s('name') },
        ],
        async run(files, o) {
          const parts = [];
          for (const f of files) parts.push((await readText(f)).replace(/\r/g, '').replace(/\n+$/, '').split('\n'));
          let head = null;
          let body = [];
          for (const rows of parts) {
            if (o.header !== false) {
              if (!head) head = rows[0];
              body = body.concat(rows.slice(1));
            } else body = body.concat(rows);
          }
          const all = head ? [head, ...body] : body;
          const text = all.join('\n') + '\n';
          const name = String(o.name || 'merged.csv').replace(/[^\w.-]+/g, '-') || 'merged.csv';
          return {
            text: text.length > 2000 ? `${text.slice(0, 2000)}\n…` : text,
            note: ctx.s('done', { n: files.length }),
            downloads: [{ blob: blobFromText(text, 'text/csv;charset=utf-8'), name }],
            kv: [[ctx.s('files'), String(files.length)], [ctx.s('rows'), String(body.length)]],
          };
        },
      });
    },
  },

  'file-to-base64': {
    strings: {
      drop: F('Choose any file', 'اختر أي ملف'),
      dropHint: F('Encoded in the page, nothing uploaded', 'يُشفّر داخل الصفحة ولا يُرسل شيء'),
      noFile: F('Choose a file first', 'اختر ملفاً أولاً'),
      run: F('Encode it', 'شفّره'),
      done: F('Encoded', 'تم التشفير'),
      bytes: F('Bytes', 'البايتات'),
      length: F('Base64 length', 'طول base64'),
      prefix: F('Data URI', 'رابط data'),
      wrap: F('Wrap at 76 characters', 'قسّم عند 76 حرفاً'),
      name: F('Download name', 'اسم التنزيل'),
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        dropLabel: ctx.s('drop'),
        dropHint: ctx.s('dropHint'),
        noFile: ctx.s('noFile'),
        action: ctx.s('run'),
        options: [
          { name: 'wrap', type: 'checkbox', value: false, label: ctx.s('wrap') },
          { name: 'name', type: 'text', value: 'encoded.txt', label: ctx.s('name') },
        ],
        async run(files, o) {
          const bytes = await readBytes(files[0]);
          let b64 = bytesToBase64(bytes);
          if (o.wrap) b64 = b64.replace(/(.{76})/g, '$1\n');
          const name = String(o.name || 'encoded.txt').replace(/[^\w.-]+/g, '-') || 'encoded.txt';
          return {
            text: b64.length > 4000 ? `${b64.slice(0, 4000)}\n…` : b64,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(b64 + '\n'), name }],
            kv: [[ctx.s('bytes'), fmtBytes(bytes.length)], [ctx.s('length'), String(b64.length)], [ctx.s('prefix'), `data:${files[0].type || 'application/octet-stream'};base64,`]],
          };
        },
      });
    },
  },

  'base64-to-file': {
    strings: {
      label: F('Paste base64 (a data URI works too)', 'الصق base64 (رابط data مقبول أيضاً)'),
      run: F('Decode', 'فكّ'),
      done: F('Decoded', 'تم الفك'),
      name: F('File name', 'اسم الملف'),
      bytes: F('Bytes', 'البايتات'),
      type: F('Type', 'النوع'),
      bad: F('That is not valid base64', 'هذا ليس base64 صالحاً'),
      empty: F('Paste some base64 first', 'الصق base64 أولاً'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: 'iVBORw0KGgo...' },
        action: ctx.s('run'),
        options: [{ name: 'name', type: 'text', value: 'decoded.bin', label: ctx.s('name') }],
        async run(text, o) {
          let raw = String(text).trim();
          if (!raw) throw new Error(ctx.s('empty'));
          let type = 'application/octet-stream';
          const m = raw.match(/^data:([^;]*);base64,([\s\S]*)$/);
          if (m) { type = m[1] || type; raw = m[2]; }
          raw = raw.replace(/\s+/g, '');
          let bytes;
          try { bytes = base64ToBytes(raw); } catch { throw new Error(ctx.s('bad')); }
          if (!bytes.length) throw new Error(ctx.s('bad'));
          const name = String(o.name || 'decoded.bin').replace(/[^\w.-]+/g, '-') || 'decoded.bin';
          return {
            text: `${ctx.s('bytes')}: ${bytes.length}\n${ctx.s('type')}: ${type}`,
            note: ctx.s('done'),
            downloads: [{ blob: new Blob([bytes], { type }), name }],
            kv: [[ctx.s('bytes'), fmtBytes(bytes.length)], [ctx.s('type'), type]],
          };
        },
      });
    },
  },

  'text-files-dedupe': {
    strings: {
      drop: F('Choose the text files to combine', 'اختر ملفات النص المطلوب دمجها'),
      dropHint: F('Every line kept once, in the order it first appears', 'كل سطر مرة واحدة، بترتيب ظهوره الأول'),
      noFile: F('Choose at least one file', 'اختر ملفاً واحداً على الأقل'),
      run: F('Combine', 'ادمج'),
      done: F('{n} unique lines', '{n} سطراً فريداً'),
      kept: F('Lines kept', 'أسطر محفوظة'),
      dropped: F('Duplicates dropped', 'مكررات محذوفة'),
      name: F('Download name', 'اسم التنزيل'),
      sort: F('Sort the result', 'رتّب الناتج'),
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: '.txt,.md,.csv,.log,text/*',
        multiple: true,
        dropLabel: ctx.s('drop'),
        dropHint: ctx.s('dropHint'),
        noFile: ctx.s('noFile'),
        action: ctx.s('run'),
        options: [
          { name: 'sort', type: 'checkbox', value: false, label: ctx.s('sort') },
          { name: 'name', type: 'text', value: 'unique.txt', label: ctx.s('name') },
        ],
        async run(files, o) {
          const seen = new Set();
          const kept = [];
          let total = 0;
          for (const f of files) {
            for (const line of (await readText(f)).split(/\r?\n/)) {
              total++;
              const key = line.trim();
              if (!key || seen.has(key)) continue;
              seen.add(key);
              kept.push(line);
            }
          }
          const list = o.sort ? [...kept].sort((a, b) => a.localeCompare(b)) : kept;
          const name = String(o.name || 'unique.txt').replace(/[^\w.-]+/g, '-') || 'unique.txt';
          return {
            text: list.join('\n'),
            note: ctx.s('done', { n: list.length }),
            downloads: [{ blob: blobFromText(list.join('\n') + '\n'), name }],
            kv: [[ctx.s('kept'), String(list.length)], [ctx.s('dropped'), String(total - list.length)]],
          };
        },
      });
    },
  },
};

export default tools;
