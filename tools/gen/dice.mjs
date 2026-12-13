/* tools/gen/dice.mjs — roll dice in the page. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export function rollDice(count, sides, rand = Math.random) {
  const out = [];
  for (let i = 0; i < count; i++) out.push(1 + Math.floor(rand() * sides));
  return out;
}

export const tools = {
  'dice-roll': {
    strings: {
      label: F('Anything to label this roll (optional)', 'أي نص لتسمية هذه الرمية (اختياري)'),
      run: F('Roll', 'ارمِ'),
      done: F('Rolled {n}', 'رُمي {n}'),
      count: F('How many dice', 'كم نرداً'),
      sides: F('Sides per die', 'أوجه كل نرد'),
      rolls: F('Rolls', 'الرميات'),
      total: F('Total', 'المجموع'),
      average: F('Average', 'المتوسط'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: 'Attack roll' },
        action: ctx.s('run'),
        options: [
          { name: 'count', type: 'number', value: 2, label: ctx.s('count'), help: '1 – 100' },
          { name: 'sides', type: 'number', value: 6, label: ctx.s('sides'), help: '2 – 1000' },
        ],
        run: (text, o) => {
          const count = Math.max(1, Math.min(100, Math.trunc(Number(o.count)) || 1));
          const sides = Math.max(2, Math.min(1000, Math.trunc(Number(o.sides)) || 6));
          const rolls = rollDice(count, sides);
          const total = rolls.reduce((a, b) => a + b, 0);
          const label = text.trim();
          const head = label ? `${label}: ` : '';
          const body = `${head}${rolls.join(' + ')} = ${total}`;
          return {
            text: body,
            note: ctx.s('done', { n: count }),
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'dice.txt' }],
            kv: [
              [ctx.s('rolls'), rolls.join(', ')],
              [ctx.s('total'), String(total)],
              [ctx.s('average'), (total / count).toFixed(1)],
              [ctx.s('sides'), `d${sides}`],
            ],
          };
        },
      });
    },
  },
};

export default tools;
