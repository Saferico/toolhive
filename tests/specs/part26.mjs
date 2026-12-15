/* tests/specs/part26.mjs — file forensics, chunking, money maths, dates. */
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { join } from 'node:path';

async function mustFail(t, pattern) {
  let msg = null;
  try { await t.run(); } catch (e) { msg = e.message; }
  assert.ok(msg, 'expected the tool to refuse this input');
  assert.match(msg, pattern);
}

const fx = (name) => join(process.cwd(), 'tests/fixtures', name);

async function uploadMany(t, names) {
  const input = await t.page.$('[data-input="file"]');
  await input.uploadFile(...names.map(fx));
  await t.page.waitForFunction((n) => {
    const el = document.querySelector('[data-input="file"]');
    return el && el.files && el.files.length === n;
  }, {}, names.length);
}

export const specs = [
  { id: 'exif-view', async run(t) {
    await t.open('exif-view');
    await t.upload('[data-input="file"]', 'exif.jpg');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv.Fields, '4');
    assert.equal(kv.Camera, 'TestCam X100');
    assert.equal(kv.Taken, '2024:05:01 12:00:00');
    assert.match(await t.text(), /Make: TestCam/);
    await t.shot('exif-view');
  } },

  { id: 'exif-remove', async run(t) {
    await t.open('exif-remove');
    await t.upload('[data-input="file"]', 'exif.jpg');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Blocks removed'], '1');
    assert.equal(kv['Size after'], '4 B');
    const dl = await t.downloads();
    assert.equal(dl.length, 1);
    assert.equal(dl[0].filename, 'exif-clean.jpg');
    assert.equal(dl[0].bytes.length, 4);
    await t.shot('exif-remove');
  } },

  { id: 'file-type-detect', async run(t) {
    await t.open('file-type-detect');
    await t.upload('[data-input="file"]', 'sample.pdf');
    await t.run();
    let kv = await t.kv();
    assert.equal(kv.Type, 'PDF');
    assert.equal(kv['MIME type'], 'application/pdf');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.run();
    kv = await t.kv();
    assert.equal(kv.Type, 'PNG image');
    assert.equal(kv['MIME type'], 'image/png');
    await t.shot('file-type-detect');
  } },

  { id: 'svg-optimize', async run(t) {
    await t.open('svg-optimize');
    await t.setValue('[data-input]', '<svg xmlns="http://www.w3.org/2000/svg">\n  <!-- a dot -->\n  <circle cx="5" cy="5" r="4"/>\n</svg>');
    await t.run();
    assert.equal(await t.text(), '<svg xmlns="http://www.w3.org/2000/svg"><circle cx="5" cy="5" r="4"/></svg>');
    await t.shot('svg-optimize');
  } },

  { id: 'file-split', async run(t) {
    await t.open('file-split');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.setOpt('size', 64);
    await t.run();
    const kv = await t.kv();
    assert.equal(kv.Parts, '3');
    const dl = await t.downloads();
    assert.equal(dl[0].filename, 'photo-parts.zip');
    await t.shot('file-split');
  } },

  { id: 'file-join', async run(t) {
    await t.open('file-join');
    await uploadMany(t, ['notes.txt', 'data.csv']);
    await t.run();
    const total = statSync(fx('notes.txt')).size + statSync(fx('data.csv')).size;
    const kv = await t.kv();
    assert.equal(kv['Files joined'], '2');
    assert.equal(kv['Joined size'], `${total} B`);
    assert.equal(kv['First file'], 'data.csv');
    await t.shot('file-join');
  } },

  { id: 'batch-rename', async run(t) {
    await t.open('batch-rename');
    await uploadMany(t, ['notes.txt', 'data.csv']);
    await t.setOpt('pattern', 'file-{n}');
    await t.setOpt('start', 1);
    await t.run();
    const kv = await t.kv();
    assert.equal(kv.Files, '2');
    assert.equal(kv['First new name'], 'file-1.csv');
    const dl = await t.downloads();
    assert.equal(dl[0].filename, 'renamed.zip');
    await t.shot('batch-rename');
  } },

  { id: 'file-encoding', async run(t) {
    await t.open('file-encoding');
    await t.upload('[data-input="file"]', 'notes.txt');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv.Encoding, 'UTF-8');
    assert.equal(kv['BOM bytes'], '0');
    await t.shot('file-encoding');
  } },

  { id: 'zip-extract', async run(t) {
    await t.open('zip-extract');
    await t.upload('[data-input="file"]', 'bundle.zip');
    await t.setOpt('entry', '');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv.Files, '2');
    await t.setOpt('entry', 'readme.txt');
    await t.run();
    const dl = await t.downloads();
    assert.equal(dl[0].filename, 'readme.txt');
    assert.equal(dl[0].bytes.length, 14);
    await t.shot('zip-extract');
  } },

  { id: 'statistics', async run(t) {
    await t.open('statistics');
    await t.setValue('[data-input]', '1, 2, 3, 4');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv.Count, '4');
    assert.equal(kv.Sum, '10');
    assert.equal(kv.Mean, '2.5');
    assert.equal(kv.Median, '2.5');
    assert.equal(kv.Mode, 'none');
    assert.equal(kv.Variance, '1.6667');
    assert.equal(kv['Standard deviation'], '1.291');
    assert.equal(kv['Lower quartile'], '1.75');
    assert.equal(kv['Upper quartile'], '3.25');
    await t.setValue('[data-input]', '5, 5, 7');
    await t.run();
    assert.equal((await t.kv()).Mode, '5');
    await t.shot('statistics');
  } },

  { id: 'loan-payment', async run(t) {
    await t.open('loan-payment');
    await t.setValue('[data-input]', '200000');
    await t.setOpt('rate', 5);
    await t.setOpt('years', 30);
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Monthly payment'], '1,073.64');
    assert.equal(kv.Payments, '360');
    assert.ok(Math.abs(Number(kv['Total paid'].replace(/,/g, '')) - 386511.44) < 1);
    await t.shot('loan-payment');
  } },

  { id: 'vat-calculator', async run(t) {
    await t.open('vat-calculator');
    await t.setValue('[data-input]', '100');
    await t.setOpt('rate', 14);
    await t.run();
    let kv = await t.kv();
    assert.equal(kv['Before VAT'], '100.00');
    assert.equal(kv.VAT, '14.00');
    assert.equal(kv['After VAT'], '114.00');
    await t.setValue('[data-input]', '114');
    await t.setOpt('mode', 'remove');
    await t.run();
    kv = await t.kv();
    assert.equal(kv['Before VAT'], '100.00');
    assert.equal(kv.VAT, '14.00');
    await t.shot('vat-calculator');
  } },

  { id: 'tip-split', async run(t) {
    await t.open('tip-split');
    await t.setValue('[data-input]', '100');
    await t.setOpt('tip', 10);
    await t.setOpt('people', 4);
    await t.run();
    const kv = await t.kv();
    assert.equal(kv.Tip, '10.00');
    assert.equal(kv.Total, '110.00');
    assert.equal(kv['Each pays'], '27.50');
    assert.equal(await t.text(), '27.50');
    await t.shot('tip-split');
  } },

  { id: 'quadratic-solve', async run(t) {
    await t.open('quadratic-solve');
    await t.setValue('[data-input]', '1, -3, 2');
    await t.run();
    assert.equal(await t.text(), 'x1 = 2\nx2 = 1');
    let kv = await t.kv();
    assert.equal(kv.Discriminant, '1');
    assert.equal(kv.Roots, 'two real roots');
    await t.setValue('[data-input]', '1, 0, 1');
    await t.run();
    kv = await t.kv();
    assert.equal(kv.Roots, 'complex roots');
    assert.equal(kv['First root'], '0 + 1i');
    await t.shot('quadratic-solve');
  } },

  { id: 'fraction-simplify', async run(t) {
    await t.open('fraction-simplify');
    await t.setValue('[data-input]', '8/12');
    await t.run();
    assert.equal(await t.text(), '2/3');
    const kv = await t.kv();
    assert.equal(kv.Decimal, '0.666667');
    assert.equal(kv['Mixed number'], '2/3');
    assert.equal(kv.Percent, '66.67%');
    await t.setValue('[data-input]', '9/4');
    await t.run();
    assert.equal((await t.kv())['Mixed number'], '2 1/4');
    await t.shot('fraction-simplify');
  } },

  { id: 'bmi', async run(t) {
    await t.open('bmi');
    await t.setValue('[data-input]', '80');
    await t.setOpt('height', 180);
    await t.run();
    const kv = await t.kv();
    assert.equal(kv.BMI, '24.7');
    assert.equal(kv.Category, 'normal weight');
    assert.equal(await t.text(), '24.7 (normal weight)');
    await t.shot('bmi');
  } },

  { id: 'hours-calculator', async run(t) {
    await t.open('hours-calculator');
    await t.setValue('[data-input]', '09:00\n17:30');
    await t.setOpt('brk', 30);
    await t.run();
    const kv = await t.kv();
    assert.equal(kv.Hours, '8:00');
    assert.equal(kv['Minutes paid'], '480');
    assert.equal(kv.Break, '30 min');
    await t.shot('hours-calculator');
  } },

  { id: 'working-hours-between', async run(t) {
    await t.open('working-hours-between');
    await t.setValue('[data-input]', '2026-01-05T09:00\n2026-01-06T17:00');
    await t.run();
    assert.equal(await t.text(), '16');
    let kv = await t.kv();
    assert.equal(kv['Working days'], '2');
    await t.setValue('[data-input]', '2026-01-05T09:00\n2026-01-11T17:00');
    await t.run();
    assert.equal((await t.kv())['Working days'], '5');
    await t.shot('working-hours-between');
  } },

  { id: 'duration-format', async run(t) {
    await t.open('duration-format');
    await t.setValue('[data-input]', '90061');
    await t.run();
    assert.equal(await t.text(), '1 day 1 hour 1 minute 1 second');
    const kv = await t.kv();
    assert.equal(kv['ISO 8601'], 'PT25H1M1S');
    assert.equal(kv.Clock, '25:01:01');
    assert.equal(kv.Hours, '25.02');
    await t.shot('duration-format');
  } },

  { id: 'date-parse', async run(t) {
    await t.open('date-parse');
    await t.setValue('[data-input]', '2026-01-05');
    await t.run();
    assert.equal(await t.text(), '2026-01-05');
    const kv = await t.kv();
    assert.equal(kv['Day of week'], 'Monday');
    assert.equal(kv['ISO week'], '2026-W02');
    assert.equal(kv['Day of the year'], '5');
    assert.equal(kv.Month, 'January');
    await t.shot('date-parse');
  } },

  { id: 'date-format-tokens', async run(t) {
    await t.open('date-format-tokens');
    await t.setValue('[data-input]', '2026-01-05');
    await t.setOpt('pattern', 'dddd, D MMMM YYYY');
    await t.run();
    assert.equal(await t.text(), 'Monday, 5 January 2026');
    await t.setOpt('pattern', 'DD/MM/YY');
    await t.run();
    assert.equal(await t.text(), '05/01/26');
    await t.shot('date-format-tokens');
  } },

  { id: 'calendar-month', async run(t) {
    await t.open('calendar-month');
    await t.setValue('[data-input]', '2026-02');
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.equal(lines[0], 'Mo Tu We Th Fr Sa Su');
    assert.equal(lines.length, 6);
    const kv = await t.kv();
    assert.equal(kv.Days, '28');
    assert.equal(kv['Starts on'], 'Sunday');
    assert.equal(kv.Month, 'February 2026');
    await t.shot('calendar-month');
  } },

  { id: 'iso-week-date', async run(t) {
    await t.open('iso-week-date');
    await t.setValue('[data-input]', '2026-W02');
    await t.run();
    assert.equal(await t.text(), '2026-W02: 2026-01-05 to 2026-01-11');
    let kv = await t.kv();
    assert.equal(kv.Monday, '2026-01-05');
    assert.equal(kv.Sunday, '2026-01-11');
    await t.setValue('[data-input]', '2026-01-05');
    await t.run();
    assert.equal((await t.kv())['ISO week'], '2026-W02');
    await t.shot('iso-week-date');
  } },
];
