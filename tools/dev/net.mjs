/* tools/dev/net.mjs — IPv4 and IPv6 maths: ranges, subnets, integers, MAC addresses. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export function v4ToBig(ip) {
  const parts = String(ip).trim().split('.');
  if (parts.length !== 4) return null;
  let v = 0n;
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) return null;
    const n = Number(p);
    if (n > 255) return null;
    v = (v << 8n) | BigInt(n);
  }
  return v;
}

export const bigToV4 = (v) => [24n, 16n, 8n, 0n].map((s) => String((v >> s) & 255n)).join('.');

export function v6ToBig(ip) {
  let s = String(ip).trim().toLowerCase();
  if (s.includes('.')) {
    const idx = s.lastIndexOf(':');
    if (idx < 0) return null;
    const v4 = v4ToBig(s.slice(idx + 1));
    if (v4 === null) return null;
    s = `${s.slice(0, idx + 1)}${((v4 >> 16n) & 0xffffn).toString(16)}:${(v4 & 0xffffn).toString(16)}`;
  }
  const halves = s.split('::');
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(':') : [];
  const tail = halves.length === 2 ? (halves[1] ? halves[1].split(':') : []) : [];
  let groups = head.concat(tail);
  if (halves.length === 2) {
    const missing = 8 - groups.length;
    if (missing < 1) return null;
    groups = head.concat(Array(missing).fill('0'), tail);
  }
  if (groups.length !== 8) return null;
  let v = 0n;
  for (const g of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    v = (v << 16n) | BigInt(parseInt(g, 16));
  }
  return v;
}

export function bigToV6(v) {
  const groups = [];
  for (let i = 7; i >= 0; i--) groups.push(((v >> BigInt(i * 16)) & 0xffffn).toString(16));
  let bestStart = -1, bestLen = 0, curStart = -1, curLen = 0;
  groups.forEach((g, i) => {
    if (g === '0') {
      if (curStart < 0) { curStart = i; curLen = 0; }
      curLen += 1;
      if (curLen > bestLen) { bestLen = curLen; bestStart = curStart; }
    } else { curStart = -1; curLen = 0; }
  });
  if (bestLen < 2) return groups.join(':');
  const left = groups.slice(0, bestStart).join(':');
  const right = groups.slice(bestStart + bestLen).join(':');
  return `${left}::${right}`;
}

function parseCidr(text) {
  const raw = String(text).trim();
  const [addr, bitsRaw] = raw.split('/');
  const v6 = addr.includes(':');
  const bits = v6 ? 128 : 32;
  const value = v6 ? v6ToBig(addr) : v4ToBig(addr);
  if (value === null) return null;
  const prefix = bitsRaw === undefined ? bits : Number(bitsRaw);
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > bits) return null;
  const size = 1n << BigInt(bits - prefix);
  const network = (value / size) * size;
  return { v6, bits, prefix, value, network, last: network + size - 1n, count: size };
}

const show = (v, v6) => (v6 ? bigToV6(v) : bigToV4(v));

export const tools = {
  'ip-in-cidr': {
    strings: {
      label: F('An IP on the first line, a CIDR block on the second', 'عنوان IP في السطر الأول وكتلة CIDR في الثاني'),
      run: F('Check the range', 'افحص النطاق'),
      done: F('Checked', 'تم الفحص'),
      bad: F('Use an IPv4 or IPv6 address and a block like 192.168.1.0/24', 'استخدم عنوان IPv4 أو IPv6 وكتلة مثل 192.168.1.0/24'),
      inside: F('In range', 'داخل النطاق'),
      network: F('Network', 'الشبكة'),
      broadcast: F('Broadcast', 'البث'),
      first: F('First usable', 'أول عنوان متاح'),
      last: F('Last usable', 'آخر عنوان متاح'),
      addresses: F('Addresses', 'عدد العناوين'),
      yes: F('yes', 'نعم'),
      no: F('no', 'لا'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 3, placeholder: '192.168.1.10\n192.168.1.0/24', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
          let ipLine, blockLine;
          if (lines.length === 1 && lines[0].includes('/')) {
            const [addr, pfx] = lines[0].split('/');
            ipLine = addr;
            blockLine = `${addr}/${pfx}`;
          } else if (lines.length === 2) {
            [ipLine, blockLine] = lines;
          } else throw new Error(ctx.s('bad'));
          const block = parseCidr(blockLine);
          if (!block) throw new Error(ctx.s('bad'));
          const ip = block.v6 ? v6ToBig(ipLine) : v4ToBig(ipLine);
          if (ip === null) throw new Error(ctx.s('bad'));
          const inside = ip >= block.network && ip <= block.last;
          const usableFirst = block.v6 ? block.network : block.network + (block.count > 2n ? 1n : 0n);
          const usableLast = block.v6 ? block.last : block.last - (block.count > 2n ? 1n : 0n);
          const body = `${ctx.s('inside')}: ${inside ? ctx.s('yes') : ctx.s('no')}`;
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(`${ipLine}\n${blockLine}\n${body}\n`, 'text/plain;charset=utf-8'), name: 'range.txt' }],
            kv: [
              [ctx.s('inside'), inside ? ctx.s('yes') : ctx.s('no')],
              [ctx.s('network'), `${show(block.network, block.v6)}/${block.prefix}`],
              [ctx.s('broadcast'), block.v6 ? '—' : show(block.last, false)],
              [ctx.s('first'), show(usableFirst, block.v6)],
              [ctx.s('last'), show(usableLast, block.v6)],
              [ctx.s('addresses'), block.count.toString()],
            ],
          };
        },
      });
    },
  },
  'cidr-split': {
    strings: {
      label: F('A CIDR block', 'كتلة CIDR'),
      run: F('Split it', 'قسّمها'),
      done: F('{n} subnets', '{n} شبكة فرعية'),
      bad: F('Use a block like 10.0.0.0/24', 'استخدم كتلة مثل 10.0.0.0/24'),
      badCount: F('Ask for a power of two between 2 and 1024', 'اطلب قوة للعدد 2 بين 2 و1024'),
      count: F('How many subnets', 'كم شبكة فرعية'),
      subnets: F('Subnets', 'الشبكات الفرعية'),
      prefix: F('New prefix', 'البادئة الجديدة'),
      addresses: F('Addresses each', 'العناوين لكل شبكة'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '10.0.0.0/24', dir: 'ltr' },
        action: ctx.s('run'),
        options: [{ name: 'count', type: 'number', value: 4, min: 2, max: 1024, label: ctx.s('count') }],
        run: (text, o) => {
          const block = parseCidr(text);
          if (!block) throw new Error(ctx.s('bad'));
          const n = Number(o.count) || 2;
          if (!Number.isInteger(n) || n < 2 || n > 1024 || (n & (n - 1)) !== 0) throw new Error(ctx.s('badCount'));
          const extra = Math.log2(n);
          const prefix = block.prefix + extra;
          if (prefix > block.bits) throw new Error(ctx.s('badCount'));
          const step = 1n << BigInt(block.bits - prefix);
          const lines = [];
          for (let i = 0; i < n; i++) lines.push(`${show(block.network + BigInt(i) * step, block.v6)}/${prefix}`);
          const body = lines.join('\n');
          return {
            text: body,
            note: ctx.s('done', { n }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'subnets.txt' }],
            kv: [
              [ctx.s('subnets'), String(n)],
              [ctx.s('prefix'), `/${prefix}`],
              [ctx.s('addresses'), step.toString()],
            ],
          };
        },
      });
    },
  },
  'ip-to-int': {
    strings: {
      label: F('An IPv4 address', 'عنوان IPv4'),
      run: F('Convert', 'حوّل'),
      done: F('Converted', 'تم التحويل'),
      bad: F('Enter four numbers 0-255 separated by dots', 'أدخل أربعة أرقام من 0 إلى 255 مفصولة بنقاط'),
      decimal: F('Decimal', 'عشري'),
      hex: F('Hex', 'ست عشري'),
      binary: F('Binary', 'ثنائي'),
      cls: F('Class', 'الفئة'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '192.168.1.1', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const v = v4ToBig(text);
          if (v === null) throw new Error(ctx.s('bad'));
          const first = Number(String(text).trim().split('.')[0]);
          const cls = first < 128 ? 'A' : first < 192 ? 'B' : first < 224 ? 'C' : first < 240 ? 'D' : 'E';
          const body = v.toString();
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'ip.txt' }],
            kv: [
              [ctx.s('decimal'), v.toString()],
              [ctx.s('hex'), `0x${v.toString(16).toUpperCase().padStart(8, '0')}`],
              [ctx.s('binary'), v.toString(2).padStart(32, '0')],
              [ctx.s('cls'), cls],
            ],
          };
        },
      });
    },
  },
  'int-to-ip': {
    strings: {
      label: F('A 32-bit number', 'عدد 32 بت'),
      run: F('Convert', 'حوّل'),
      done: F('Converted', 'تم التحويل'),
      bad: F('Enter a whole number from 0 to 4294967295', 'أدخل عدداً صحيحاً من 0 إلى 4294967295'),
      address: F('Address', 'العنوان'),
      hex: F('Hex', 'ست عشري'),
      reverse: F('Reverse DNS name', 'اسم DNS العكسي'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '3232235777', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const raw = text.trim().replace(/[,_ ]/g, '');
          if (!/^\d+$/.test(raw)) throw new Error(ctx.s('bad'));
          const v = BigInt(raw);
          if (v > 4294967295n) throw new Error(ctx.s('bad'));
          const ip = bigToV4(v);
          return {
            text: ip,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(ip + '\n', 'text/plain;charset=utf-8'), name: 'ip.txt' }],
            kv: [
              [ctx.s('address'), ip],
              [ctx.s('hex'), `0x${v.toString(16).toUpperCase().padStart(8, '0')}`],
              [ctx.s('reverse'), ip.split('.').reverse().join('.') + '.in-addr.arpa'],
            ],
          };
        },
      });
    },
  },
  'mac-normalize': {
    strings: {
      label: F('A MAC address', 'عنوان MAC'),
      run: F('Normalize', 'وحّد الصيغة'),
      done: F('Normalized', 'تم التوحيد'),
      bad: F('Enter twelve hex digits, like 00-1A-2B-3C-4D-5E', 'أدخل اثني عشر رقماً ست عشرياً مثل 00-1A-2B-3C-4D-5E'),
      colon: F('Colon form', 'صيغة النقطتين'),
      dash: F('Dash form', 'صيغة الشرطة'),
      cisco: F('Cisco form', 'صيغة سيسكو'),
      oui: F('Vendor prefix (OUI)', 'بادئة المصنّع'),
      multicast: F('Multicast', 'بث جماعي'),
      local: F('Locally administered', 'مُدار محلياً'),
      yes: F('yes', 'نعم'),
      no: F('no', 'لا'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '00-1A-2B-3C-4D-5E', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const hexOnly = String(text).replace(/[^0-9a-fA-F]/g, '').toLowerCase();
          if (hexOnly.length !== 12) throw new Error(ctx.s('bad'));
          const pairs = hexOnly.match(/.{2}/g);
          const colon = pairs.join(':');
          const dash = pairs.join('-');
          const cisco = `${hexOnly.slice(0, 4)}.${hexOnly.slice(4, 8)}.${hexOnly.slice(8, 12)}`;
          const first = parseInt(pairs[0], 16);
          return {
            text: colon,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(`${colon}\n${dash}\n${cisco}\n`, 'text/plain;charset=utf-8'), name: 'mac.txt' }],
            kv: [
              [ctx.s('colon'), colon],
              [ctx.s('dash'), dash],
              [ctx.s('cisco'), cisco],
              [ctx.s('oui'), colon.slice(0, 8)],
              [ctx.s('multicast'), first & 1 ? ctx.s('yes') : ctx.s('no')],
              [ctx.s('local'), first & 2 ? ctx.s('yes') : ctx.s('no')],
            ],
          };
        },
      });
    },
  },
};

export default tools;
