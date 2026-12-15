/* tools/dev/ids.mjs — sortable identifiers: UUIDv7 and ULID. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const CROCK = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

function randomBytes(n) {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return b;
}

const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');

export function uuidv7(now = Date.now()) {
  const b = randomBytes(16);
  const ms = BigInt(now);
  b[0] = Number((ms >> 40n) & 0xffn);
  b[1] = Number((ms >> 32n) & 0xffn);
  b[2] = Number((ms >> 24n) & 0xffn);
  b[3] = Number((ms >> 16n) & 0xffn);
  b[4] = Number((ms >> 8n) & 0xffn);
  b[5] = Number(ms & 0xffn);
  b[6] = (b[6] & 0x0f) | 0x70;
  b[8] = (b[8] & 0x3f) | 0x80;
  const s = hex(b);
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}

export function ulid(now = Date.now()) {
  const time = BigInt(now);
  let head = '';
  let t = time;
  for (let i = 0; i < 10; i++) {
    head = CROCK[Number(t & 31n)] + head;
    t >>= 5n;
  }
  const rnd = randomBytes(16);
  let tail = '';
  let acc = 0n;
  for (const byte of rnd) acc = (acc << 8n) | BigInt(byte);
  for (let i = 0; i < 16; i++) {
    tail = CROCK[Number(acc & 31n)] + tail;
    acc >>= 5n;
  }
  return head + tail;
}

export const tools = {
  'uuid-v7': {
    strings: {
      label: F('How many UUIDs', 'كم معرفاً'),
      run: F('Generate', 'أنشئ'),
      done: F('{n} UUIDv7 values', '{n} قيمة UUIDv7'),
      count: F('Count', 'العدد'),
      bad: F('Ask for between 1 and 500', 'اطلب بين 1 و500'),
      version: F('Version', 'الإصدار'),
      sortable: F('Sortable by time', 'قابل للترتيب زمنياً'),
      timestamp: F('Time part', 'الجزء الزمني'),
      yes: F('yes', 'نعم'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '3', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const n = Number(text.trim() || '1');
          if (!Number.isInteger(n) || n < 1 || n > 500) throw new Error(ctx.s('bad'));
          const ids = Array.from({ length: n }, () => uuidv7());
          const body = ids.join('\n');
          return {
            text: body,
            note: ctx.s('done', { n }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'uuid-v7.txt' }],
            kv: [
              [ctx.s('version'), '7'],
              [ctx.s('sortable'), ctx.s('yes')],
              [ctx.s('timestamp'), ids[0].slice(0, 13).replace('-', '')],
            ],
          };
        },
      });
    },
  },
  'ulid-generate': {
    strings: {
      label: F('How many ULIDs', 'كم معرفاً'),
      run: F('Generate', 'أنشئ'),
      done: F('{n} ULIDs', '{n} قيمة ULID'),
      bad: F('Ask for between 1 and 500', 'اطلب بين 1 و500'),
      length: F('Length', 'الطول'),
      alphabet: F('Alphabet', 'الأبجدية'),
      sortable: F('Sortable by time', 'قابل للترتيب زمنياً'),
      yes: F('yes', 'نعم'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '3', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const n = Number(text.trim() || '1');
          if (!Number.isInteger(n) || n < 1 || n > 500) throw new Error(ctx.s('bad'));
          const ids = Array.from({ length: n }, () => ulid());
          const body = ids.join('\n');
          return {
            text: body,
            note: ctx.s('done', { n }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'ulid.txt' }],
            kv: [
              [ctx.s('length'), String(ids[0].length)],
              [ctx.s('alphabet'), 'Crockford base32'],
              [ctx.s('sortable'), ctx.s('yes')],
            ],
          };
        },
      });
    },
  },
};

export default tools;
