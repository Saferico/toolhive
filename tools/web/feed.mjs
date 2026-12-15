/* tools/web/feed.mjs — build an RSS feed from a list, or read a feed as JSON. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function buildRss(items, channel) {
  const rows = items.map((it) => [
    '    <item>',
    `      <title>${esc(it.title)}</title>`,
    it.link ? `      <link>${esc(it.link)}</link>` : '',
    it.description ? `      <description>${esc(it.description)}</description>` : '',
    it.date ? `      <pubDate>${esc(new Date(it.date).toUTCString())}</pubDate>` : '',
    '    </item>',
  ].filter(Boolean).join('\n'));
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0">',
    '  <channel>',
    `    <title>${esc(channel.title)}</title>`,
    `    <link>${esc(channel.link)}</link>`,
    `    <description>${esc(channel.description)}</description>`,
    `    <lastBuildDate>${new Date(channel.now).toUTCString()}</lastBuildDate>`,
    ...rows,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
}

export function readFeed(xml) {
  const doc = new DOMParser().parseFromString(String(xml), 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('BAD_XML');
  const root = doc.documentElement;
  if (!root) throw new Error('BAD_XML');
  const tag = root.tagName.toLowerCase();
  const text = (el, name) => {
    const node = [...el.children].find((c) => c.tagName.toLowerCase() === name);
    return node ? node.textContent.trim() : '';
  };
  const atomLink = (el) => {
    const links = [...el.children].filter((c) => c.tagName.toLowerCase() === 'link');
    const alt = links.find((l) => (l.getAttribute('rel') || 'alternate') === 'alternate') || links[0];
    return alt ? alt.getAttribute('href') || alt.textContent.trim() : '';
  };
  let channel = { title: '', link: '', description: '' };
  let items = [];
  if (tag === 'rss' || tag === 'rdf:rdf') {
    const ch = [...root.children].find((c) => c.tagName.toLowerCase() === 'channel') || root;
    channel = { title: text(ch, 'title'), link: text(ch, 'link'), description: text(ch, 'description') };
    items = [...ch.children].filter((c) => c.tagName.toLowerCase() === 'item').map((el) => ({
      title: text(el, 'title'),
      link: text(el, 'link'),
      date: text(el, 'pubdate') || text(el, 'date'),
      description: text(el, 'description') || text(el, 'summary'),
    }));
  } else if (tag === 'feed') {
    channel = { title: text(root, 'title'), link: atomLink(root), description: text(root, 'subtitle') };
    items = [...root.children].filter((c) => c.tagName.toLowerCase() === 'entry').map((el) => ({
      title: text(el, 'title'),
      link: atomLink(el),
      date: text(el, 'updated') || text(el, 'published'),
      description: text(el, 'summary') || text(el, 'content'),
    }));
  } else {
    throw new Error('BAD_XML');
  }
  return { channel, items };
}

export const tools = {
  'rss-generate': {
    strings: {
      label: F('One item per line: title | link | description', 'عنصر في كل سطر: العنوان | الرابط | الوصف'),
      run: F('Build the feed', 'أنشئ الخلاصة'),
      done: F('{n} items', '{n} عنصراً'),
      bad: F('Each line needs at least a title, like: First post | https://example.com/1', 'كل سطر يحتاج عنواناً على الأقل، مثل: مقال أول | https://example.com/1'),
      empty: F('Add at least one line', 'أضف سطراً واحداً على الأقل'),
      title: F('Feed title', 'عنوان الخلاصة'),
      link: F('Site link', 'رابط الموقع'),
      description: F('Feed description', 'وصف الخلاصة'),
      items: F('Items', 'العناصر'),
      bytes: F('Feed size', 'حجم الخلاصة'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: 'First post | https://example.com/1 | What happened\nSecond post | https://example.com/2', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'title', type: 'text', value: 'My site', label: ctx.s('title') },
          { name: 'link', type: 'text', value: 'https://example.com/', label: ctx.s('link') },
          { name: 'description', type: 'text', value: 'Notes and updates', label: ctx.s('description') },
        ],
        run: (text, o) => {
          const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
          if (!lines.length) throw new Error(ctx.s('empty'));
          const items = [];
          for (const line of lines) {
            const [title, link, description] = line.split('|').map((s) => (s || '').trim());
            if (!title) throw new Error(ctx.s('bad'));
            items.push({ title, link, description });
          }
          const body = buildRss(items, {
            title: String(o.title || 'My site'),
            link: String(o.link || 'https://example.com/'),
            description: String(o.description || ''),
            now: Date.now(),
          });
          return {
            text: body,
            note: ctx.s('done', { n: items.length }),
            downloads: [{ blob: blobFromText(body, 'application/rss+xml;charset=utf-8'), name: 'feed.xml' }],
            kv: [
              [ctx.s('items'), String(items.length)],
              [ctx.s('bytes'), `${body.length} B`],
              [ctx.s('title'), String(o.title || 'My site')],
            ],
          };
        },
      });
    },
  },
  'rss-to-json': {
    strings: {
      label: F('Paste an RSS or Atom feed', 'الصق خلاصة RSS أو Atom'),
      run: F('Read it', 'اقرأها'),
      done: F('{n} entries', '{n} مدخلاً'),
      bad: F('That is not an RSS or Atom feed', 'هذه ليست خلاصة RSS أو Atom'),
      empty: F('Paste a feed first', 'الصق خلاصة أولاً'),
      entries: F('Entries', 'المداخل'),
      title: F('Feed title', 'عنوان الخلاصة'),
      link: F('Feed link', 'رابط الخلاصة'),
      first: F('First entry', 'أول مدخل'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: '<?xml version="1.0"?>\n<rss version="2.0"><channel><title>My site</title><item><title>First</title></item></channel></rss>', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          if (!text.trim()) throw new Error(ctx.s('empty'));
          let feed;
          try { feed = readFeed(text); } catch { throw new Error(ctx.s('bad')); }
          const body = JSON.stringify({ channel: feed.channel, items: feed.items }, null, 2);
          return {
            text: body,
            note: ctx.s('done', { n: feed.items.length }),
            downloads: [{ blob: blobFromText(body + '\n', 'application/json;charset=utf-8'), name: 'feed.json' }],
            kv: [
              [ctx.s('entries'), String(feed.items.length)],
              [ctx.s('title'), feed.channel.title || '—'],
              [ctx.s('link'), feed.channel.link || '—'],
              [ctx.s('first'), feed.items[0] ? feed.items[0].title : '—'],
            ],
          };
        },
      });
    },
  },
};

export default tools;
