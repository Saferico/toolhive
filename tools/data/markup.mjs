/* tools/data/markup.mjs — Markdown to HTML, and HTML down to plain text. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export const tools = {
  'markdown-to-html': {
    strings: {
      label: F('Markdown', 'ماركداون'),
      run: F('Convert', 'حوّل'),
      done: F('Converted', 'تم التحويل'),
      bad: F('Paste some Markdown first', 'الصق ماركداون أولاً'),
      tags: F('Tags made', 'الوسوم الناتجة'),
      links: F('Links', 'الروابط'),
      headings: F('Headings', 'العناوين'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 10, placeholder: '# Title\n\nSome **bold** text and a [link](https://example.com).', dir: 'ltr' },
        action: ctx.s('run'),
        run: async (text) => {
          if (!text.trim()) throw new Error(ctx.s('bad'));
          const mod = await import('../../assets/vendor/marked.esm.js');
          const marked = mod.marked || (mod.default && mod.default.marked) || mod.default;
          const html = marked.parse(text, { mangle: false, headerIds: false });
          return {
            text: html,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(html, 'text/html;charset=utf-8'), name: 'converted.html' }],
            kv: [
              [ctx.s('tags'), String((html.match(/<[a-z][a-z0-9]*/gi) || []).length)],
              [ctx.s('links'), String((html.match(/<a\s/gi) || []).length)],
              [ctx.s('headings'), String((html.match(/<h[1-6][\s>]/gi) || []).length)],
            ],
          };
        },
      });
    },
  },

  'html-to-text': {
    strings: {
      label: F('HTML', 'كود HTML'),
      run: F('Strip the tags', 'أزل الوسوم'),
      done: F('Stripped', 'تمت الإزالة'),
      bad: F('Paste some HTML first', 'الصق كود HTML أولاً'),
      words: F('Words', 'الكلمات'),
      lines: F('Lines', 'الأسطر'),
      links: F('Links found', 'روابط موجودة'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 10, placeholder: '<h1>Title</h1><p>Some <b>bold</b> text.</p>', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          if (!text.trim()) throw new Error(ctx.s('bad'));
          const doc = new DOMParser().parseFromString(text, 'text/html');
          doc.querySelectorAll('script, style, noscript').forEach((n) => n.remove());
          doc.querySelectorAll('br').forEach((n) => n.replaceWith('\n'));
          doc.querySelectorAll('p, div, li, tr, h1, h2, h3, h4, h5, h6, blockquote, pre').forEach((n) => n.append('\n'));
          const links = doc.querySelectorAll('a[href]').length;
          const out = (doc.body ? doc.body.textContent : '').replace(/[ \t]+/g, ' ').replace(/\n\s*\n\s*\n+/g, '\n\n').split('\n').map((l) => l.trim()).filter((l, i, a) => l || (i > 0 && a[i - 1])).join('\n').trim();
          return {
            text: out,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(out, 'text/plain;charset=utf-8'), name: 'text.txt' }],
            kv: [
              [ctx.s('words'), String(out.split(/\s+/).filter(Boolean).length)],
              [ctx.s('lines'), String(out.split('\n').filter(Boolean).length)],
              [ctx.s('links'), String(links)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
