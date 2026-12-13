/* catalogue.mjs — every tool the site intends to ship, as data.
 *
 * One row per tool. A tool is live only after its automated check passes; the
 * test runner writes data/live.json and the build publishes exactly those ids.
 * So the published count is always the number that genuinely works.
 *
 *   [ id, category, input, "Title EN | Title AR", "Description EN | Description AR",
 *     "keyword, keyword | كلمة, كلمة", impl? ]
 *
 * input: 'file' | 'text' | 'none' (badge on the page)
 * impl:  module path, defaults to tools/<id>.mjs
 */
const RAW = [];
const add = (rows) => RAW.push(...rows);

/* ------------------------------------------------------------------ PDF */
add([
  ['pdf-merge', 'pdf', 'file', 'Merge PDF files | دمج ملفات PDF', 'Combine several PDFs into one document, in the order you choose. | اجمع عدة ملفات PDF في مستند واحد بالترتيب الذي تختاره.', 'merge pdf, combine pdf, join pdf, ضم ملفات pdf | دمج pdf, ضم pdf, تجميع pdf', 'tools/pdf/edit.mjs'],
  ['pdf-split', 'pdf', 'file', 'Split a PDF | تقسيم ملف PDF', 'Split by page ranges, or break the document into one file per page. | قسّم بنطاقات صفحات، أو إلى ملف لكل صفحة.', 'split pdf, separate pdf pages | تقسيم pdf, فصل صفحات pdf', 'tools/pdf/edit.mjs'],
  ['pdf-rotate', 'pdf', 'file', 'Rotate PDF pages | تدوير صفحات PDF', 'Turn all pages or only the ones you list by 90, 180 or 270 degrees. | دوّر كل الصفحات أو صفحات محددة بمقدار 90 أو 180 أو 270 درجة.', 'rotate pdf, turn pdf pages | تدوير pdf, قلب صفحات pdf', 'tools/pdf/edit.mjs'],
  ['pdf-delete-pages', 'pdf', 'file', 'Delete PDF pages | حذف صفحات PDF', 'Remove the pages you do not need and download the shorter PDF. | احذف الصفحات غير المطلوبة ونزّل ملف PDF أقصر.', 'delete pdf pages, remove pdf page | حذف صفحات pdf, إزالة صفحة', 'tools/pdf/edit.mjs'],
  ['pdf-extract-pages', 'pdf', 'file', 'Extract PDF pages | استخراج صفحات PDF', 'Keep only the pages you list and download them as a new PDF. | احتفظ بالصفحات المحددة فقط ونزّلها في ملف PDF جديد.', 'extract pdf pages, keep pdf pages | استخراج صفحات, نسخ صفحات pdf', 'tools/pdf/edit.mjs'],
  ['pdf-reorder-pages', 'pdf', 'file', 'Reorder PDF pages | إعادة ترتيب صفحات PDF', 'Set a new page order, for example 3,1,2, and download the result. | حدّد ترتيباً جديداً مثل 3,1,2 ونزّل النتيجة.', 'reorder pdf, rearrange pdf pages | ترتيب صفحات pdf, إعادة تنظيم pdf', 'tools/pdf/edit.mjs'],
  ['pdf-watermark', 'pdf', 'file', 'Watermark a PDF | إضافة علامة مائية إلى PDF', 'Stamp text diagonally across every page with the size, colour and opacity you pick. | اطبع نصاً مائلاً على كل صفحة بالحجم واللون والشفافية التي تختارها.', 'pdf watermark, stamp pdf | علامة مائية pdf, ختم pdf', 'tools/pdf/stamp.mjs'],
  ['pdf-page-numbers', 'pdf', 'file', 'Add page numbers to a PDF | ترقيم صفحات PDF', 'Number the pages in a corner of your choice, with a start number and format. | رقّم الصفحات في الزاوية التي تختارها مع رقم بداية وصيغة.', 'page numbers pdf, number pdf pages | ترقيم pdf, أرقام الصفحات', 'tools/pdf/stamp.mjs'],
  ['pdf-metadata', 'pdf', 'file', 'Edit PDF metadata | تعديل بيانات PDF', 'Change the title, author, subject and keywords stored inside a PDF. | غيّر العنوان والمؤلف والموضوع والكلمات المفتاحية داخل ملف PDF.', 'pdf metadata, pdf title author | بيانات pdf, معلومات الملف', 'tools/pdf/stamp.mjs'],
  ['pdf-grayscale', 'pdf', 'file', 'Convert PDF to grayscale | تحويل PDF إلى تدرج رمادي', 'Desaturate the images and text in a PDF for cheaper printing. | أزل الألوان من صور ونصوص PDF لطباعة أوفر.', 'grayscale pdf, black and white pdf | pdf أبيض وأسود, تدرج رمادي', 'tools/pdf/render.mjs'],
  ['pdf-crop', 'pdf', 'file', 'Crop PDF pages | قص صفحات PDF', 'Trim equal margins from every page, or crop to a fixed box. | اقتطع هوامش متساوية من كل صفحة أو إلى إطار محدد.', 'crop pdf, trim pdf margins | قص pdf, إزالة هوامش pdf', 'tools/pdf/edit.mjs'],
  ['pdf-nup', 'pdf', 'file', 'Print several PDF pages per sheet | طباعة عدة صفحات في ورقة', 'Place 2 or 4 pages on one sheet to save paper. | ضع صفحتين أو أربعاً في ورقة واحدة لتوفير الورق.', 'nup pdf, pages per sheet | دمج صفحات في ورقة, n-up', 'tools/pdf/edit.mjs'],
  ['pdf-page-size', 'pdf', 'file', 'Resize PDF pages | تغيير مقاس صفحات PDF', 'Scale every page to A4, Letter, A3 or A5 with the margins you set. | قيّس كل صفحة إلى A4 أو Letter أو A3 أو A5 بالهوامش التي تحددها.', 'resize pdf pages, pdf a4 letter | مقاس pdf, تحويل إلى a4', 'tools/pdf/edit.mjs'],
  ['pdf-flatten', 'pdf', 'file', 'Flatten PDF forms | تسطيح نماذج PDF', 'Make filled form fields part of the page so they cannot be edited. | اجعل حقول النموذج المعبأة جزءاً من الصفحة حتى لا تُعدّل.', 'flatten pdf, lock pdf form | تسطيح pdf, تثبيت النموذج', 'tools/pdf/edit.mjs'],
  ['pdf-info', 'pdf', 'file', 'PDF information | معلومات ملف PDF', 'Page count, page sizes, rotation and document metadata at a glance. | عدد الصفحات ومقاساتها ودورانها وبيانات المستند في لمحة.', 'pdf info, pdf page count | معلومات pdf, عدد الصفحات', 'tools/pdf/read.mjs'],
  ['pdf-to-text', 'pdf', 'file', 'Extract text from a PDF | استخراج النص من PDF', 'Pull the selectable text out of every page and save it as .txt. | استخرج النص القابل للتحديد من كل صفحة واحفظه في ملف نصي.', 'pdf to text, extract pdf text | pdf إلى نص, استخراج نص', 'tools/pdf/read.mjs'],
  ['pdf-to-images', 'pdf', 'file', 'PDF to images | تحويل PDF إلى صور', 'Render each page to PNG or JPEG at the resolution you choose. | حوّل كل صفحة إلى صورة PNG أو JPEG بالدقة التي تختارها.', 'pdf to image, pdf to png, pdf to jpg | pdf إلى صورة, pdf إلى png', 'tools/pdf/render.mjs'],
  ['images-to-pdf', 'pdf', 'file', 'Images to PDF | تحويل الصور إلى PDF', 'Turn photos or scans into one PDF, one image per page, with page size and orientation. | حوّل الصور أو الممسوحات إلى PDF واحد، صورة في كل صفحة، بمقاس واتجاه تحددهما.', 'image to pdf, jpg to pdf, png to pdf | صورة إلى pdf, jpg إلى pdf', 'tools/pdf/build.mjs'],
]);

/* ---------------------------------------------------------------- image */
add([
  ['image-resize', 'image', 'file', 'Resize an image | تغيير حجم صورة', 'Set exact width and height, a percentage, or a longest side, keeping the aspect ratio. | حدّد العرض والارتفاع أو نسبة مئوية أو أطول ضلع مع الحفاظ على النسبة.', 'resize image, scale image, change image size | تصغير صورة, تكبير صورة, تغيير مقاس', 'tools/image/transform.mjs'],
  ['image-compress', 'image', 'file', 'Compress an image | ضغط صورة', 'Shrink the file size by re-encoding at the quality you choose, with a before and after size. | قلّل حجم الملف بإعادة الترميز بالجودة التي تختارها، مع حجم قبل وبعد.', 'compress image, reduce image size, optimize jpg | ضغط صورة, تقليل حجم الصورة', 'tools/image/transform.mjs'],
  ['image-crop', 'image', 'file', 'Crop an image | قص صورة', 'Crop to a rectangle in pixels or to a fixed aspect ratio such as 1:1 or 16:9. | اقتطع مستطيلاً بالبكسل أو بنسبة أبعاد مثل 1:1 أو 16:9.', 'crop image, cut image | قص صورة, اقتطاع صورة', 'tools/image/transform.mjs'],
  ['image-rotate', 'image', 'file', 'Rotate an image | تدوير صورة', 'Rotate by 90, 180 or 270 degrees, or by any angle with an expanded canvas. | دوّر 90 أو 180 أو 270 درجة أو بأي زاوية مع توسيع اللوحة.', 'rotate image, turn photo | تدوير صورة, قلب صورة', 'tools/image/transform.mjs'],
  ['image-flip', 'image', 'file', 'Flip an image | قلب صورة', 'Mirror an image horizontally, vertically or both. | اعكس الصورة أفقياً أو رأسياً أو الاثنين.', 'flip image, mirror image | قلب الصورة, عكس الصورة', 'tools/image/transform.mjs'],
  ['image-watermark', 'image', 'file', 'Watermark an image | إضافة علامة مائية لصورة', 'Add text over a photo with control of position, size, colour, opacity and rotation. | أضف نصاً على الصورة مع التحكم في الموضع والحجم واللون والشفافية والدوران.', 'watermark image, add text to image | علامة مائية, كتابة على الصورة', 'tools/image/transform.mjs'],
  ['image-info', 'image', 'file', 'Image information | معلومات الصورة', 'Dimensions, aspect ratio, file size, format and colour count. | الأبعاد ونسبة العرض إلى الارتفاع وحجم الملف والصيغة وعدد الألوان.', 'image info, image dimensions | معلومات الصورة, أبعاد الصورة', 'tools/image/analyze.mjs'],
  ['image-palette', 'image', 'file', 'Extract a colour palette | استخراج لوحة ألوان', 'Pull the dominant colours out of a photo with their hex codes. | استخرج الألوان السائدة من الصورة مع أكوادها.', 'color palette from image, dominant colors | ألوان الصورة, لوحة ألوان', 'tools/image/analyze.mjs'],
  ['image-grayscale', 'image', 'file', 'Grayscale an image | تحويل الصورة إلى تدرج رمادي', 'Remove colour from a photo. | أزل الألوان من الصورة.', 'grayscale image, black and white photo | صورة رمادية, أبيض وأسود', 'tools/image/filters.mjs'],
  ['image-blur', 'image', 'file', 'Blur an image | تمويه صورة', 'Apply a gaussian blur at the radius you choose. | طبّق تمويهاً غاوسياً بالنصف القطر الذي تختاره.', 'blur image, gaussian blur | تمويه الصورة, ضبابية', 'tools/image/filters.mjs'],
  ['image-brightness', 'image', 'file', 'Brightness and contrast | السطوع والتباين', 'Lighten, darken and add contrast with a live preview. | افتح الصورة أو أغمقها وأضف تبايناً مع معاينة فورية.', 'brightness contrast image, lighten photo | سطوع الصورة, تباين الصورة', 'tools/image/filters.mjs'],
  ['image-saturate', 'image', 'file', 'Saturation | التشبع اللوني', 'Boost or drain colour intensity. | زد حِدّة الألوان أو قلّلها.', 'saturate image, color intensity | تشبع الألوان, حيوية الصورة', 'tools/image/filters.mjs'],
  ['image-invert', 'image', 'file', 'Invert image colours | عكس ألوان الصورة', 'Flip every colour to its opposite, like a photo negative. | اعكس كل لون إلى مقابله كلون الفيلم السالب.', 'invert image, negative photo | عكس الألوان, صورة سالبة', 'tools/image/filters.mjs'],
  ['image-sepia', 'image', 'file', 'Sepia tone | تأثير السيبيا', 'Apply a warm sepia tone at the strength you pick. | طبّق لوناً بنياً دافئاً بالقوة التي تختارها.', 'sepia filter, vintage photo | فلتر سيبيا, صورة قديمة', 'tools/image/filters.mjs'],
  ['image-pixelate', 'image', 'file', 'Pixelate an image | ترميز الصورة بالبكسل', 'Censor or stylise part of an image with pixel blocks. | أخفِ جزءاً من الصورة أو حوّله إلى مربعات بكسلة.', 'pixelate image, censor photo | بكسلة الصورة, إخفاء', 'tools/image/filters.mjs'],
  ['image-rounded-corners', 'image', 'file', 'Round image corners | تدوير زوايا الصورة', 'Add rounded corners with a transparent background. | أضف زوايا دائرية بخلفية شفافة.', 'rounded corners image, circle crop | زوايا دائرية, صورة دائرية', 'tools/image/transform.mjs'],
  ['image-border', 'image', 'file', 'Add a border to an image | إضافة إطار لصورة', 'Frame a photo with a solid border of any width and colour. | أضف إطاراً بأي عرض ولون.', 'image border, add frame | إطار صورة, حدود', 'tools/image/transform.mjs'],
  ['image-split', 'image', 'file', 'Split an image into tiles | تقسيم الصورة إلى أجزاء', 'Cut a photo into a grid and download the tiles as a zip. | اقسم الصورة إلى شبكة ونزّل الأجزاء في ملف مضغوط.', 'split image, image grid | تقسيم الصورة, شبكة صور', 'tools/image/transform.mjs'],
  ['image-combine', 'image', 'file', 'Combine images side by side | دمج الصور جنباً إلى جنب', 'Join several images into one, horizontally or vertically, with equal heights. | ادمج عدة صور في صورة واحدة أفقياً أو رأسياً بارتفاعات متساوية.', 'combine images, merge photos | دمج الصور, تجميع صور', 'tools/image/transform.mjs'],
  ['image-social-crop', 'image', 'file', 'Crop for social media | قص لأحجام التواصل', 'Crop to Instagram, X, Facebook, YouTube and story sizes in one click. | اقتطع لمقاسات إنستغرام وX وفيسبوك ويوتيوب والقصص بضغطة.', 'instagram crop, social media sizes | مقاسات إنستغرام, صور التواصل', 'tools/image/transform.mjs'],
  ['image-optimize', 'image', 'file', 'Optimise an image for the web | تحسين صورة للويب', 'Cap the width, convert to WebP and pick a quality in one step. | حدّد أقصى عرض وحوّل إلى WebP واختر الجودة في خطوة واحدة.', 'optimize image for web, webp | تحسين صورة للويب, webp', 'tools/image/transform.mjs'],
  ['image-convert', 'image', 'file', 'Convert an image format | تحويل صيغة صورة', 'Convert to PNG, JPEG, WebP or BMP, with transparency handled. | حوّل إلى PNG أو JPEG أو WebP أو BMP مع معالجة الشفافية.', 'convert image, image format converter | تحويل صيغة, محول صور', 'tools/image/convert.mjs'],
  ['png-to-jpg', 'image', 'file', 'PNG to JPG | تحويل PNG إلى JPG', 'Convert a PNG to JPG and fill transparency with a colour you choose. | حوّل PNG إلى JPG واملأ الشفافية باللون الذي تختاره.', 'png to jpg, png to jpeg | png إلى jpg, تحويل png', 'tools/image/convert.mjs'],
  ['jpg-to-png', 'image', 'file', 'JPG to PNG | تحويل JPG إلى PNG', 'Convert a JPEG to lossless PNG. | حوّل JPEG إلى PNG بلا فقد.', 'jpg to png, jpeg to png | jpg إلى png, تحويل jpg', 'tools/image/convert.mjs'],
  ['png-to-webp', 'image', 'file', 'PNG to WebP | تحويل PNG إلى WebP', 'Convert a PNG to a much smaller WebP. | حوّل PNG إلى WebP أصغر حجماً بكثير.', 'png to webp | png إلى webp', 'tools/image/convert.mjs'],
  ['jpg-to-webp', 'image', 'file', 'JPG to WebP | تحويل JPG إلى WebP', 'Convert a JPEG photo to WebP at the quality you set. | حوّل صورة JPEG إلى WebP بالجودة التي تحددها.', 'jpg to webp, jpeg to webp | jpg إلى webp', 'tools/image/convert.mjs'],
  ['webp-to-png', 'image', 'file', 'WebP to PNG | تحويل WebP إلى PNG', 'Convert a WebP image to PNG for older software. | حوّل WebP إلى PNG للبرامج القديمة.', 'webp to png | webp إلى png', 'tools/image/convert.mjs'],
  ['webp-to-jpg', 'image', 'file', 'WebP to JPG | تحويل WebP إلى JPG', 'Convert a WebP photo to JPEG. | حوّل صورة WebP إلى JPEG.', 'webp to jpg | webp إلى jpg', 'tools/image/convert.mjs'],
  ['bmp-to-png', 'image', 'file', 'BMP to PNG | تحويل BMP إلى PNG', 'Convert a bitmap to a compact PNG. | حوّل صورة BMP إلى PNG مضغوطة.', 'bmp to png | bmp إلى png', 'tools/image/convert.mjs'],
  ['svg-to-png', 'image', 'file', 'SVG to PNG | تحويل SVG إلى PNG', 'Render an SVG file to a PNG at any size. | حوّل ملف SVG إلى PNG بأي مقاس.', 'svg to png, svg to image | svg إلى png, تحويل svg', 'tools/image/convert.mjs'],
  ['favicon-generator', 'image', 'file', 'Favicon generator | مولّد أيقونات الموقع', 'Create the full favicon set, including apple-touch and PWA sizes, as a zip. | أنشئ مجموعة الأيقونات كاملة بما فيها مقاسات آبل وPWA في ملف مضغوط.', 'favicon generator, site icon | أيقونة الموقع, favicon', 'tools/image/icons.mjs'],
  ['image-to-base64', 'image', 'file', 'Image to Base64 | تحويل صورة إلى Base64', 'Turn an image into a data URI you can paste into CSS or HTML. | حوّل صورة إلى Data URI للصقها في CSS أو HTML.', 'image to base64, data uri | صورة إلى base64', 'tools/image/encode.mjs'],
  ['base64-to-image', 'image', 'text', 'Base64 to image | تحويل Base64 إلى صورة', 'Paste Base64 or a data URI and get a real image back. | الصق Base64 أو Data URI واحصل على صورة حقيقية.', 'base64 to image, data uri to image | base64 إلى صورة', 'tools/image/encode.mjs'],
]);

export const CATALOGUE_RAW = RAW;
