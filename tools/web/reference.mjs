/* tools/web/reference.mjs — HTTP status codes, looked up. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const CODES = [
  [100, 'Continue', 'استمرار', '1xx'],
  [101, 'Switching Protocols', 'تبديل البروتوكولات', '1xx'],
  [200, 'OK', 'تم بنجاح', '2xx'],
  [201, 'Created', 'أُنشئ', '2xx'],
  [202, 'Accepted', 'مقبول', '2xx'],
  [204, 'No Content', 'بلا محتوى', '2xx'],
  [206, 'Partial Content', 'محتوى جزئي', '2xx'],
  [301, 'Moved Permanently', 'نُقل نهائياً', '3xx'],
  [302, 'Found', 'وُجد', '3xx'],
  [303, 'See Other', 'انظر مكاناً آخر', '3xx'],
  [304, 'Not Modified', 'لم يُعدّل', '3xx'],
  [307, 'Temporary Redirect', 'إعادة توجيه مؤقتة', '3xx'],
  [308, 'Permanent Redirect', 'إعادة توجيه دائمة', '3xx'],
  [400, 'Bad Request', 'طلب غير صالح', '4xx'],
  [401, 'Unauthorized', 'غير مصرح', '4xx'],
  [402, 'Payment Required', 'الدفع مطلوب', '4xx'],
  [403, 'Forbidden', 'محظور', '4xx'],
  [404, 'Not Found', 'غير موجود', '4xx'],
  [405, 'Method Not Allowed', 'الطريقة غير مسموحة', '4xx'],
  [406, 'Not Acceptable', 'غير مقبول', '4xx'],
  [408, 'Request Timeout', 'انتهت مهلة الطلب', '4xx'],
  [409, 'Conflict', 'تعارض', '4xx'],
  [410, 'Gone', 'زال', '4xx'],
  [411, 'Length Required', 'الطول مطلوب', '4xx'],
  [412, 'Precondition Failed', 'فشل الشرط المسبق', '4xx'],
  [413, 'Payload Too Large', 'الحمولة كبيرة جداً', '4xx'],
  [414, 'URI Too Long', 'الرابط طويل جداً', '4xx'],
  [415, 'Unsupported Media Type', 'نوع الوسائط غير مدعوم', '4xx'],
  [418, "I'm a teapot", 'أنا إبريق شاي', '4xx'],
  [422, 'Unprocessable Content', 'محتوى غير قابل للمعالجة', '4xx'],
  [425, 'Too Early', 'مبكر جداً', '4xx'],
  [429, 'Too Many Requests', 'طلبات كثيرة جداً', '4xx'],
  [431, 'Request Header Fields Too Large', 'ترويسات الطلب كبيرة جداً', '4xx'],
  [451, 'Unavailable For Legal Reasons', 'غير متاح لأسباب قانونية', '4xx'],
  [500, 'Internal Server Error', 'خطأ داخلي في الخادم', '5xx'],
  [501, 'Not Implemented', 'غير منفّذ', '5xx'],
  [502, 'Bad Gateway', 'بوابة غير صالحة', '5xx'],
  [503, 'Service Unavailable', 'الخدمة غير متاحة', '5xx'],
  [504, 'Gateway Timeout', 'انتهت مهلة البوابة', '5xx'],
  [505, 'HTTP Version Not Supported', 'إصدار HTTP غير مدعوم', '5xx'],
  [511, 'Network Authentication Required', 'مطلوب مصادقة الشبكة', '5xx'],
];

export const tools = {
  'http-status': {
    strings: {
      label: F('A status code, or part of a name', 'رمز الحالة، أو جزء من الاسم'),
      run: F('Look it up', 'ابحث عنه'),
      done: F('Found {n} codes', 'وُجد {n} رمزاً'),
      none: F('No status code matches that', 'لا يوجد رمز حالة مطابق'),
      code: F('Code', 'الرمز'),
      name: F('Name', 'الاسم'),
      family: F('Family', 'العائلة'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '404 or timeout', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const q = text.trim().toLowerCase();
          const lang = ctx.lang;
          const matches = CODES.filter(([code, en, ar, fam]) => !q || String(code).includes(q) || en.toLowerCase().includes(q) || ar.includes(q) || fam === q);
          if (!matches.length) throw new Error(ctx.s('none'));
          const rows = matches.map(([code, en, ar, fam]) => `${code}\t${lang === 'ar' ? ar : en}\t${fam}`).join('\n');
          return {
            text: rows,
            note: ctx.s('done', { n: matches.length }),
            downloads: [{ blob: blobFromText(rows, 'text/plain;charset=utf-8'), name: 'http-status.txt' }],
            kv: matches.length === 1 ? [
              [ctx.s('code'), String(matches[0][0])],
              [ctx.s('name'), lang === 'ar' ? matches[0][2] : matches[0][1]],
              [ctx.s('family'), matches[0][3]],
            ] : [
              [ctx.s('code'), String(matches.length)],
              [ctx.s('family'), [...new Set(matches.map((m) => m[3]))].join(', ')],
            ],
          };
        },
      });
    },
  },
};

export default tools;
