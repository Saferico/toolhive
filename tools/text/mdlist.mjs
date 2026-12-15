/* tools/text/mdlist.mjs — a table of contents from headings, and lines into a Markdown list. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const slug = (s) => String(s).toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');

export function tableOfContents(markdown) {
  const out = [];
  for (const line of String(markdown).split('\n')) {
    const m = line.match(/^(#{1,6})\s+(.*)$/);
    if (!m) continue;
    const level = m[1].length;
    const title = m[2].replace(/#+\s*$/, '').trim();
    out.push(`${'  '.repeat(level - 1)}- [${title}](#${slug(title)})`);
  }
  return out;
}

export const tools = {
  'text-toc': {
    strings: {
      label: F('Paste Markdown with headings', 'الصق Markdown بعناوين'),
      run: F('Build the contents', 'أنشئ الفهرس'),
      done: F('{n} headings', '{n} عنواناً'),
      empty: F('Paste some Markdown first', 'الصق Markdown أولاً'),
      none: F('No # headings found', 'لم يُعثر على عناوين #'),
      headings: F('Headings', 'العناوين'),
      depth: F('Deepest level', 'أقصى مستوى'),
      lines: F('Lines', 'الأسطر'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: '# Title\n\n## Part one\n\n### Deep', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          if (!text.trim()) throw new Error(ctx.s('empty'));
          const list = tableOfContents(text);
          if (!list.length) throw new Error(ctx.s('none'));
          const body = list.join('\n');
          const depth = Math.max(...text.split('\n').filter((l) => /^#{1,6}\s/.test(l)).map((l) => (l.match(/^#+/) || [''])[0].length));
          return {
            text: body,
            note: ctx.s('done', { n: list.length }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/markdown;charset=utf-8'), name: 'contents.md' }],
            kv: [
              [ctx.s('headings'), String(list.length)],
              [ctx.s('depth'), String(depth)],
              [ctx.s('lines'), String(body.split('\n').length)],
            ],
          };
        },
      });
    },
  },
  'markdown-list': {
    strings: {
      label: F('One item per line', 'عنصر في كل سطر'),
      run: F('Make the list', 'أنشئ القائمة'),
      done: F('{n} items', '{n} عنصراً'),
      empty: F('Paste a list first', 'الصق قائمة أولاً'),
      style: F('Style', 'النمط'),
      bullets: F('Bullets', 'نقاط'),
      numbers: F('Numbers', 'أرقام'),
      tasks: F('Checkboxes', 'مربعات اختيار'),
      trim: F('Trim spaces', 'احذف المسافات'),
      items: F('Items', 'العناصر'),
      longest: F('Longest item', 'أطول عنصر'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: 'one\ntwo\nthree', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'style', type: 'select', value: 'bullets', label: ctx.s('style'), options: [
            { value: 'bullets', label: ctx.s('bullets') }, { value: 'numbers', label: ctx.s('numbers') }, { value: 'tasks', label: ctx.s('tasks') },
          ] },
          { name: 'trim', type: 'checkbox', value: true, label: ctx.s('trim') },
        ],
        run: (text, o) => {
          let lines = text.split('\n').filter((l) => l.trim() !== '');
          if (!lines.length) throw new Error(ctx.s('empty'));
          if (o.trim !== false) lines = lines.map((l) => l.trim());
          const style = o.style || 'bullets';
          const body = lines.map((l, i) => (style === 'numbers' ? `${i + 1}. ${l}` : style === 'tasks' ? `- [ ] ${l}` : `- ${l}`)).join('\n');
          const longest = lines.reduce((a, b) => (b.length > a.length ? b : a), '');
          return {
            text: body,
            note: ctx.s('done', { n: lines.length }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/markdown;charset=utf-8'), name: 'list.md' }],
            kv: [
              [ctx.s('items'), String(lines.length)],
              [ctx.s('longest'), String(longest.length)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
