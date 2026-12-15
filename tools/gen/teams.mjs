/* tools/gen/teams.mjs — split a list of names into fair teams. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export const tools = {
  'random-teams': {
    strings: {
      label: F('One name per line', 'اسم في كل سطر'),
      run: F('Make the teams', 'أنشئ الفرق'),
      done: F('{n} teams of about {s}', '{n} فرق بمعدل {s}'),
      empty: F('Add at least two names', 'أضف اسمين على الأقل'),
      teams: F('How many teams', 'كم فريقاً'),
      count: F('Teams', 'الفرق'),
      size: F('Largest team', 'أكبر فريق'),
      names: F('Names', 'الأسماء'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: 'Ada\nGrace\nLinus\nMargaret', dir: 'ltr' },
        action: ctx.s('run'),
        options: [{ name: 'teams', type: 'number', value: 2, min: 2, max: 50, label: ctx.s('teams') }],
        run: (text, o) => {
          const names = text.split('\n').map((l) => l.trim()).filter(Boolean);
          if (names.length < 2) throw new Error(ctx.s('empty'));
          const count = Math.max(2, Math.min(50, Number(o.teams) || 2, names.length));
          const pool = [...names];
          for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [pool[i], pool[j]] = [pool[j], pool[i]];
          }
          const buckets = Array.from({ length: count }, () => []);
          pool.forEach((n, i) => buckets[i % count].push(n));
          const body = buckets.map((b, i) => `${i + 1}. ${b.join(', ')}`).join('\n');
          const largest = Math.max(...buckets.map((b) => b.length));
          return {
            text: body,
            note: ctx.s('done', { n: count, s: Math.round(names.length / count) }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'teams.txt' }],
            kv: [
              [ctx.s('count'), String(count)],
              [ctx.s('size'), String(largest)],
              [ctx.s('names'), String(names.length)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
