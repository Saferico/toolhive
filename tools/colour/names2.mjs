/* tools/colour/names2.mjs — the CSS named colours as a list you can copy. */
import { textTool, out, F } from '../_kit.mjs';

const NAMED = [
  ['black', '#000000'], ['white', '#ffffff'], ['red', '#ff0000'], ['lime', '#00ff00'], ['blue', '#0000ff'],
  ['yellow', '#ffff00'], ['cyan', '#00ffff'], ['magenta', '#ff00ff'], ['silver', '#c0c0c0'], ['gray', '#808080'],
  ['maroon', '#800000'], ['olive', '#808000'], ['green', '#008000'], ['purple', '#800080'], ['teal', '#008080'],
  ['navy', '#000080'], ['orange', '#ffa500'], ['pink', '#ffc0cb'], ['brown', '#a52a2a'], ['gold', '#ffd700'],
  ['indigo', '#4b0082'], ['violet', '#ee82ee'], ['salmon', '#fa8072'], ['tomato', '#ff6347'], ['coral', '#ff7f50'],
  ['crimson', '#dc143c'], ['khaki', '#f0e68c'], ['beige', '#f5f5dc'], ['ivory', '#fffff0'], ['lavender', '#e6e6fa'],
  ['turquoise', '#40e0d0'], ['skyblue', '#87ceeb'], ['steelblue', '#4682b4'], ['slategray', '#708090'], ['darkgreen', '#006400'],
  ['darkblue', '#00008b'], ['darkred', '#8b0000'], ['lightgray', '#d3d3d3'], ['lightblue', '#add8e6'], ['lightgreen', '#90ee90'],
];

export const tools = {
  'colour-names-list': textTool({
    input: { rows: 2, placeholder: 'Optional filter, like blue' },
    strings: {
      label: F('Optional filter', 'مرشح اختياري'),
      format: F('Format', 'الصيغة'),
      nameFirst: F('name then hex', 'الاسم ثم hex'),
      cssFirst: F('hex then name', 'hex ثم الاسم'),
      colours: F('Colours', 'الألوان'),
      none: F('No named colour matched that filter', 'لا لون مطابق لهذا المرشح'),
    },
    options: [{
      name: 'format', type: 'select', value: 'name', label: F('Format', 'الصيغة'),
      options: [{ value: 'name', label: F('name then hex', 'الاسم ثم hex') }, { value: 'css', label: F('hex then name', 'hex ثم الاسم') }],
    }],
    run(text, o, ctx) {
      const filter = String(text).trim().toLowerCase();
      const list = NAMED.filter(([name, hex]) => !filter || name.includes(filter) || hex.includes(filter));
      if (!list.length) throw new Error(ctx.s('none'));
      const body = list.map(([name, hex]) => (o.format === 'css' ? `${hex}  ${name}` : `${name.padEnd(12)} ${hex}`)).join('\n');
      return out(body, ctx.s('colours') + ': ' + list.length, { name: 'colours.txt', kv: [[ctx.s('colours'), String(list.length)]] });
    },
  }),
};
