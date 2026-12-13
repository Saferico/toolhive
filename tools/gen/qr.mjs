/* tools/gen/qr.mjs — QR codes drawn in the page, never sent to a service. */
import { mountTextTool, makeCanvas, canvasToBlob, h } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export const tools = {
  'qr-code': {
    strings: {
      label: F('Text or a link to encode', 'نص أو رابط لترميزه'),
      run: F('Make the QR', 'أنشئ الرمز'),
      done: F('Made a {v} code', 'أُنشئ رمز إصدار {v}'),
      bad: F('Type something to encode first', 'اكتب شيئاً لترميزه أولاً'),
      tooLong: F('That text is too long for a QR code. Shorten it or lower the correction level.', 'النص أطول من سعة رمز QR. اختصره أو اخفض مستوى التصحيح.'),
      size: F('Size in pixels', 'الحجم بالبكسل'),
      pixels: F('Pixels', 'البكسلات'),
      sizeHelp: F('Rounded down to whole modules so every square is crisp', 'يُقرّب لأسفل إلى وحدات كاملة ليبقى كل مربع واضحاً'),
      ec: F('Error correction', 'تصحيح الأخطاء'),
      margin: F('Quiet border', 'الهامش'),
      bg: F('Background', 'الخلفية'),
      white: F('White (best for printing)', 'أبيض (الأفضل للطباعة)'),
      transparent: F('Transparent', 'شفاف'),
      version: F('Version', 'الإصدار'),
      modules: F('Modules', 'الوحدات'),
      chars: F('Characters', 'الأحرف'),
      preview: F('QR code preview', 'معاينة رمز QR'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 4, placeholder: 'https://example.com', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'size', type: 'select', value: '512', label: ctx.s('size'), help: ctx.s('sizeHelp'), options: ['256', '512', '1024'].map((v) => ({ value: v, label: `${v} px` })) },
          { name: 'ec', type: 'select', value: 'M', label: ctx.s('ec'), options: [
            { value: 'L', label: 'L — 7%' }, { value: 'M', label: 'M — 15%' }, { value: 'Q', label: 'Q — 25%' }, { value: 'H', label: 'H — 30%' },
          ] },
          { name: 'margin', type: 'number', value: 4, label: ctx.s('margin'), help: '0 – 12' },
          { name: 'bg', type: 'select', value: 'white', label: ctx.s('bg'), options: [
            { value: 'white', label: ctx.s('white') },
            { value: 'transparent', label: ctx.s('transparent') },
          ] },
        ],
        run: async (text, o, { result }) => {
          const raw = text.trim();
          if (!raw) throw new Error(ctx.s('bad'));
          const mod = await import('../../assets/vendor/qrcode.esm.js');
          const QR = mod.default || mod.QRCode;
          const ec = ['L', 'M', 'Q', 'H'].includes(o.ec) ? o.ec : 'M';
          let qr;
          try {
            qr = QR.create(raw, { errorCorrectionLevel: ec });
          } catch {
            throw new Error(ctx.s('tooLong'));
          }
          const n = qr.modules.size;
          const bits = qr.modules.data;
          const margin = Math.min(12, Math.max(0, Math.trunc(Number(o.margin)) || 0));
          const px = Math.min(1024, Math.max(128, Math.trunc(Number(o.size)) || 512));
          const total = n + margin * 2;
          const scale = Math.max(1, Math.floor(px / total));
          const canvas = makeCanvas(total * scale, total * scale);
          const g = canvas.getContext('2d');
          if (o.bg !== 'transparent') {
            g.fillStyle = '#ffffff';
            g.fillRect(0, 0, canvas.width, canvas.height);
          }
          g.fillStyle = '#000000';
          for (let y = 0; y < n; y++) {
            for (let x = 0; x < n; x++) {
              if (bits[y * n + x]) g.fillRect((x + margin) * scale, (y + margin) * scale, scale, scale);
            }
          }
          const blob = await canvasToBlob(canvas, 'image/png');
          const opaque = o.bg !== 'transparent';
          return {
            note: ctx.s('done', { v: qr.version }),
            after: (r) => {
              const el = h('img', { class: 'out-image', src: URL.createObjectURL(blob), alt: ctx.s('preview'), 'data-output-image': '' });
              r.append(el);
            },
            downloads: [{ blob, name: `qr-${qr.version}-${canvas.width}.png` }],
            kv: [
              [ctx.s('version'), String(qr.version)],
              [ctx.s('modules'), `${n} × ${n}`],
              [ctx.s('chars'), String(raw.length)],
              [ctx.s('ec'), ec],
              [ctx.s('pixels'), `${canvas.width} × ${canvas.height}`],
              [ctx.s('bg'), o.bg === 'transparent' ? ctx.s('transparent') : ctx.s('white')],
            ],
          };
        },
      });
    },
  },
};

export default tools;
