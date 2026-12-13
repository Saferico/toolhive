/* tools/web/og.mjs — the tags a link needs to preview well, plus the card itself. */
import { mountTextTool, blobFromText, h } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const tools = {
  'og-preview': {
    strings: {
      label: F('One field per line: title, description, url, image (image is optional)', 'حقل في كل سطر: العنوان، الوصف، الرابط، الصورة (الصورة اختيارية)'),
      run: F('Make the tags', 'أنشئ الوسوم'),
      done: F('Made {n} tags', 'أُنشئت {n} وسوم'),
      bad: F('Give at least a title on the first line', 'أعطِ عنواناً في السطر الأول على الأقل'),
      title: F('Title', 'العنوان'),
      desc: F('Description', 'الوصف'),
      tags: F('Tags', 'الوسوم'),
      site: F('Site name', 'اسم الموقع'),
      long: F('Titles over 60 characters and descriptions over 160 get cut off in most previews', 'العناوين فوق 60 حرفاً والأوصاف فوق 160 حرفاً تُقطع في معظم المعاينات'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 6, placeholder: 'My page title\nA short description of the page.\nhttps://example.com/page\nhttps://example.com/card.png', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'site', type: 'text', value: '', label: ctx.s('site'), help: 'og:site_name' },
        ],
        run: (text, o) => {
          const lines = text.split('\n').map((l) => l.trim());
          const [title, description, url, image] = lines;
          if (!title) throw new Error(ctx.s('bad'));
          const tags = [];
          const push = (attr, key, value) => { if (value) tags.push(`<meta ${attr}="${key}" content="${esc(value)}">`); };
          push('property', 'og:title', title);
          push('property', 'og:description', description);
          push('property', 'og:url', url);
          push('property', 'og:image', image);
          push('property', 'og:type', 'website');
          if (o.site) push('property', 'og:site_name', o.site);
          push('name', 'twitter:card', image ? 'summary_large_image' : 'summary');
          push('name', 'twitter:title', title);
          push('name', 'twitter:description', description);
          push('name', 'twitter:image', image);
          const body = tags.join('\n');
          const note = `${ctx.s('done', { n: tags.length })} · ${ctx.s('long')}`;
          const card = h('div', { class: 'og-card' },
            image ? h('img', { src: image, alt: '', loading: 'lazy' }) : null,
            h('div', { class: 'og-body' },
              h('p', { class: 'og-site' }, o.site || (url ? url.replace(/^https?:\/\//, '').split('/')[0] : '')),
              h('p', { class: 'og-title' }, title),
              description ? h('p', { class: 'og-desc' }, description) : null));
          return {
            text: body,
            note,
            after: (r) => r.append(card),
            downloads: [{ blob: blobFromText(body + '\n', 'text/html;charset=utf-8'), name: 'meta-tags.html' }],
            kv: [
              [ctx.s('tags'), String(tags.length)],
              [ctx.s('title'), String(title.length)],
              [ctx.s('desc'), String((description || '').length)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
