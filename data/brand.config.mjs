// Branding lives here and nowhere else.
// To rename the product, change `name` (and `domain` when it is bought) and run:
//   node scripts/build.mjs
// Every page title, header, footer, manifest and meta tag is rebuilt from this file.

export const brand = {
  name: 'Toolhive', // PLACEHOLDER NAME: one-line change
  domain: 'toolhive.example', // PLACEHOLDER DOMAIN
  tagline: {
    en: 'Free tools that run in your browser',
    ar: 'أدوات مجانية تعمل داخل متصفحك',
  },
  description: {
    en: 'Fifty free tools for PDF, images, text, data and code. Everything runs on your own device, so your files are never uploaded and nothing needs an account.',
    ar: 'خمسون أداة مجانية لملفات PDF والصور والنصوص والبيانات والشيفرة. كل شيء يعمل على جهازك، فلا تُرفع ملفاتك ولا تحتاج إلى حساب.',
  },
  themeColor: '#0f766e',
  // Accent colours per category. Used for the badge on cards and category headers.
  categoryColors: {
    pdf: '#b45309',
    image: '#0e7490',
    text: '#4d7c0f',
    data: '#0369a1',
    developer: '#6d28d9',
    colour: '#a21caf',
    dates: '#0f766e',
    maths: '#7c2d12',
    files: '#475569',
    web: '#1d4ed8',
    generators: '#c2410c',
    utilities: '#be123c',
  },
  // Where the site is served from: '/' for a domain root,
  // '/<repo>/' for a GitHub project page. The build applies it to every link.
  base: '/',
  contact: 'hello@toolhive.example',
};
