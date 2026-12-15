/* tools/web/md.mjs — HTML to Markdown, for moving an article into a README. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

function inline(node) {
  let out = '';
  for (const child of node.childNodes) {
    if (child.nodeType === 3) { out += child.nodeValue.replace(/\s+/g, ' '); continue; }
    if (child.nodeType !== 1) continue;
    const tag = child.tagName.toLowerCase();
    const inner = inline(child);
    if (tag === 'strong' || tag === 'b') out += `**${inner.trim()}**`;
    else if (tag === 'em' || tag === 'i') out += `*${inner.trim()}*`;
    else if (tag === 'code') out += `\`${inner.trim()}\``;
    else if (tag === 'a') out += `[${inner.trim()}](${child.getAttribute('href') || ''})`;
    else if (tag === 'img') out += `![${child.getAttribute('alt') || ''}](${child.getAttribute('src') || ''})`;
    else if (tag === 'br') out += '\n';
    else out += inner;
  }
  return out;
}

function blocks(node) {
  const out = [];
  for (const child of node.childNodes) {
    if (child.nodeType === 3) {
      const t = child.nodeValue.replace(/\s+/g, ' ').trim();
      if (t) out.push(t);
      continue;
    }
    if (child.nodeType !== 1) continue;
    const tag = child.tagName.toLowerCase();
    if (/^h[1-6]$/.test(tag)) out.push(`${'#'.repeat(Number(tag[1]))} ${inline(child).trim()}`);
    else if (tag === 'p') out.push(inline(child).trim());
    else if (tag === 'ul' || tag === 'ol') {
      const items = [...child.children].filter((c) => c.tagName.toLowerCase() === 'li');
      out.push(items.map((li, i) => `${tag === 'ol' ? `${i + 1}. ` : '- '}${inline(li).trim()}`).join('\n'));
    } else if (tag === 'blockquote') {
      out.push(blocks(child).join('\n\n').split('\n').map((l) => `> ${l}`).join('\n'));
    } else if (tag === 'pre') {
      out.push(`\`\`\`\n${child.textContent.replace(/\n$/, '')}\n\`\`\``);
    } else if (tag === 'hr') out.push('---');
    else if (tag === 'table') {
      const rows = [...child.querySelectorAll('tr')].map((tr) => [...tr.children].map((td) => inline(td).trim()));
      if (rows.length) {
        const head = `| ${rows[0].join(' | ')} |`;
        const rule = `| ${rows[0].map(() => '---').join(' | ')} |`;
        out.push([head, rule, ...rows.slice(1).map((r) => `| ${r.join(' | ')} |`)].join('\n'));
      }
    } else out.push(...blocks(child));
  }
  return out.filter((b) => b !== '');
}

export function htmlToMarkdown(html) {
  const doc = new DOMParser().parseFromString(`<body>${String(html)}</body>`, 'text/html');
  return blocks(doc.body).join('\n\n');
}

export const tools = {
  'html-to-markdown': {
    strings: {
      label: F('Paste HTML', 'الصق HTML'),
      run: F('Convert', 'حوّل'),
      done: F('{n} blocks', '{n} كتلة'),
      bad: F('That HTML has no readable content', 'لا يحتوي هذا HTML على محتوى مقروء'),
      empty: F('Paste some HTML first', 'الصق HTML أولاً'),
      blocks: F('Blocks', 'الكتل'),
      lines: F('Lines', 'الأسطر'),
      links: F('Links', 'الروابط'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: '<h2>Hi</h2><p>Some <strong>bold</strong> and <a href="https://x.test">link</a>.</p>', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          if (!text.trim()) throw new Error(ctx.s('empty'));
          const body = htmlToMarkdown(text);
          if (!body.trim()) throw new Error(ctx.s('bad'));
          return {
            text: body,
            note: ctx.s('done', { n: body.split('\n\n').length }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/markdown;charset=utf-8'), name: 'converted.md' }],
            kv: [
              [ctx.s('blocks'), String(body.split('\n\n').length)],
              [ctx.s('lines'), String(body.split('\n').length)],
              [ctx.s('links'), String((body.match(/\]\(/g) || []).length)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
