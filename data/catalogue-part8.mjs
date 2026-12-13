/* catalogue rows: extra encoders and converters. */
export const CATALOGUE_RAW = [
  ['hex-encode', 'developer', 'text', 'Text to hex | نص إلى ست عشري', 'Every byte of your text as a hex pair. | كل بايت من نصك في زوج ست عشري.', 'text to hex, hex encoder | نص إلى hex, ترميز ست عشري', 'tools/misc/extra.mjs'],
  ['hex-decode', 'developer', 'text', 'Hex to text | ست عشري إلى نص', 'Hex digits back to readable text, UTF-8 safe. | أرقام ست عشرية إلى نص مقروء بترميز UTF-8.', 'hex to text, hex decoder | hex إلى نص, فك ست عشري', 'tools/misc/extra.mjs'],
  ['text-to-binary', 'developer', 'text', 'Text to binary | نص إلى ثنائي', 'Each character as eight bits. | كل حرف في ثماني بتات.', 'text to binary, binary converter | نص إلى ثنائي, تحويل ثنائي', 'tools/misc/extra.mjs'],
  ['binary-to-text', 'developer', 'text', 'Binary to text | ثنائي إلى نص', 'Groups of eight bits back into characters. | مجموعات من ثماني بتات إلى حروف.', 'binary to text, binary decoder | ثنائي إلى نص, فك ثنائي', 'tools/misc/extra.mjs'],
  ['json-escape', 'developer', 'text', 'JSON escape | تهريب JSON', 'Escape a string so it can sit inside JSON. | هرّب نصاً ليصلح داخل JSON.', 'json escape, escape quotes | تهريب json, تهريب الاقتباس', 'tools/misc/extra.mjs'],
  ['json-unescape', 'developer', 'text', 'JSON unescape | فك تهريب JSON', 'Turn escaped JSON text back into plain text. | أعِد النص المهرب إلى نص عادي.', 'json unescape, unescape quotes | فك تهريب json', 'tools/misc/extra.mjs'],
  ['csv-to-tsv', 'data', 'text', 'CSV to TSV | CSV إلى TSV', 'Convert comma-separated data to tab-separated, quotes handled. | حوّل بيانات CSV إلى مفصولة بعلامات جدولة.', 'csv to tsv, tab separated | csv إلى tsv, مفصول بجدولة', 'tools/misc/extra.mjs'],
  ['date-format-convert', 'dates', 'text', 'Date format converter | محول صيغة التاريخ', 'ISO dates to DD/MM/YYYY, MM/DD/YYYY or a written month. | تواريخ ISO إلى صيغ أخرى مقروءة.', 'date format, dmy mdy | صيغة التاريخ, يوم شهر سنة', 'tools/misc/extra.mjs'],
  ['prime-check', 'maths', 'text', 'Prime checker | فحص الأولية', 'Say whether a number is prime, with its prime factors. | افحص إن كان الرقم أولياً مع عوامله الأولية.', 'prime checker, is prime, factorization | فحص الأولية, عوامل أولية', 'tools/misc/extra.mjs'],
  ['path-split', 'files', 'text', 'Split a file path | تقسيم مسار الملف', 'Directory, file name, extension and base name from any path. | المجلد والاسم والامتداد والأساس من أي مسار.', 'split path, path parser, file extension | تقسيم المسار, امتداد الملف', 'tools/misc/extra.mjs'],
];
