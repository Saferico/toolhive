/* tools/web/sitemap.mjs — build a sitemap.xml from a list of URLs. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function buildSitemap(urls) {
  const lines = urls.map((u) => `  <url><loc>${esc(u)}</loc></url>`);
  return ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...lines, '</urlset>', ''].join('\n');
}

export const tools = {
  'sitemap-generate': {
    strings: {
      label: F('One URL per line', 'رابط في كل سطر'),
      run: F('Make the sitemap', 'أنشئ خريطة الموقع'),
      done: F('Made a sitemap with {n} URLs', 'أُنشئت خريطة بـ {n} رابطاً'),
      urls: F('URLs', 'الروابط'),
      bad: F('Add at least one URL', 'أضف رابطاً واحداً على الأقل'),
      notFull: F('This line is not a full URL starting with http:// or https://: {v}', 'هذا السطر ليس رابطاً كاملاً يبدأ بـ http:// أو https://: {v}'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 6, placeholder: 'https://example.com/\nhttps://example.com/about', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const urls = text.split('\n').map((l) => l.trim()).filter(Boolean);
          if (!urls.length) throw new Error(ctx.s('bad'));
          for (const u of urls) {
            if (!/^https?:\/\/[^\s]+$/i.test(u)) throw new Error(ctx.s('notFull', { v: u }));
          }
          const xml = buildSitemap(urls);
          return {
            text: xml,
            note: ctx.s('done', { n: urls.length }),
            downloads: [{ blob: blobFromText(xml, 'application/xml;charset=utf-8'), name: 'sitemap.xml' }],
            kv: [[ctx.s('urls'), String(urls.length)]],
          };
        },
      });
    },
  },
};

export default tools;
