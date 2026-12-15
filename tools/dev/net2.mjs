/* tools/dev/net2.mjs — IPv4 subnets: the maths for one CIDR, and the addresses inside. */
import { textTool, out, F } from '../_kit.mjs';

export function parseCidr(text) {
  const m = String(text).trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?:\/(\d{1,2}))?$/);
  if (!m) return null;
  const parts = [1, 2, 3, 4].map((i) => Number(m[i]));
  if (parts.some((n) => n > 255)) return null;
  const bits = m[5] === undefined ? 32 : Number(m[5]);
  if (bits > 32) return null;
  const ip = ((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3];
  const size = 2 ** (32 - bits);
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  const network = (ip & mask) >>> 0;
  return { ip, bits, size, mask, network, broadcast: (network + size - 1) >>> 0 };
}

export const ipToString = (n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');

export const tools = {
  'subnet-calc': textTool({
    input: { rows: 2, placeholder: '192.168.10.25/24' },
    strings: {
      label: F('An IPv4 address or CIDR', 'عنوان IPv4 أو CIDR'),
      network: F('Network', 'الشبكة'),
      broadcast: F('Broadcast', 'البث'),
      mask: F('Netmask', 'قناع الشبكة'),
      wildcard: F('Wildcard', 'القناع العكسي'),
      first: F('First host', 'أول مضيف'),
      last: F('Last host', 'آخر مضيف'),
      hosts: F('Usable hosts', 'المضيفون المتاحون'),
      private: F('Private range', 'نطاق خاص'),
      yes: F('Yes', 'نعم'),
      no: F('No', 'لا'),
      bad: F('Use an address like 192.168.10.25/24', 'استخدم عنواناً مثل 192.168.10.25/24'),
    },
    run(text, o, ctx) {
      const c = parseCidr(text);
      if (!c) throw new Error(ctx.s('bad'));
      const first = c.bits >= 31 ? c.network : c.network + 1;
      const last = c.bits >= 31 ? c.broadcast : c.broadcast - 1;
      const hosts = c.bits >= 31 ? c.size : Math.max(0, c.size - 2);
      const isPrivate = (c.network >>> 24) === 10
        || ((c.network >>> 20) === 0xac1)
        || ((c.network >>> 16) === 0xc0a8);
      const rows = [
        [ctx.s('network'), `${ipToString(c.network)}/${c.bits}`],
        [ctx.s('broadcast'), ipToString(c.broadcast)],
        [ctx.s('mask'), ipToString(c.mask)],
        [ctx.s('wildcard'), ipToString((~c.mask) >>> 0)],
        [ctx.s('first'), ipToString(first)],
        [ctx.s('last'), ipToString(last)],
        [ctx.s('hosts'), String(hosts)],
        [ctx.s('private'), isPrivate ? ctx.s('yes') : ctx.s('no')],
      ];
      return out(rows.map(([k, v]) => `${k}: ${v}`).join('\n'), ctx.s('network'), { name: 'subnet.txt', kv: rows });
    },
  }),

  'ip-range-list': textTool({
    input: { rows: 2, placeholder: '192.168.0.0/30' },
    strings: {
      label: F('A CIDR block', 'كتلة CIDR'),
      count: F('Addresses', 'العناوين'),
      bad: F('Use a block like 192.168.0.0/30', 'استخدم كتلة مثل 192.168.0.0/30'),
      wide: F('That block is too large. The limit is 4096 addresses (a /20).', 'هذه الكتلة كبيرة جداً. الحد 4096 عنواناً (/20).'),
    },
    run(text, o, ctx) {
      const c = parseCidr(text);
      if (!c) throw new Error(ctx.s('bad'));
      if (c.size > 4096) throw new Error(ctx.s('wide'));
      const lines = [];
      for (let i = 0; i < c.size; i++) lines.push(ipToString(c.network + i));
      return out(lines.join('\n'), ctx.s('count', { n: lines.length }), { name: 'addresses.txt', kv: [[ctx.s('count'), String(lines.length)]] });
    },
  }),
};

export default tools;
