/* tests/specs/dates2.mjs — date and time arithmetic.
 * Every expected date is worked out from the calendar, not from the tool: a
 * leap day, a year boundary, a month-end clamp, a weekend skip and a known
 * Unix epoch are all pinned here. */
import assert from 'node:assert/strict';

export const specs = [
  { id: 'subtract-days', async run(t) {
    await t.setValue('[data-input]', '2024-03-01');
    await t.setOpt('days', '1');
    await t.run();
    assert.equal(await t.text(), '2024-02-29');
    assert.equal((await t.kv())['Day of week'], 'Thursday');
    await t.setValue('[data-input]', '2024-01-01');
    await t.setOpt('days', '1');
    await t.run();
    assert.equal(await t.text(), '2023-12-31');
  } },
  { id: 'days-until', async run(t) {
    await t.setValue('[data-input]', '2027-01-01');
    await t.setOpt('from', '2026-12-13');
    await t.run();
    assert.equal(await t.text(), '19 days from 2026-12-13');
    assert.equal((await t.kv()).Weeks, '2 weeks 5 days');
    await t.setValue('[data-input]', '2026-12-01');
    await t.run();
    assert.equal(await t.text(), '12 days before 2026-12-13');
  } },
  { id: 'leap-year-check', async run(t) {
    await t.setValue('[data-input]', '2024');
    await t.run();
    assert.equal(await t.text(), '2024 is a leap year, with 366 days');
    assert.equal((await t.kv())['Next leap year'], '2028');
    await t.setValue('[data-input]', '1900');
    await t.run();
    assert.equal(await t.text(), '1900 is not a leap year, with 365 days');
    assert.equal((await t.kv())['Days in February'], '28');
    await t.setValue('[data-input]', '2000');
    await t.run();
    assert.equal(await t.text(), '2000 is a leap year, with 366 days');
  } },
  { id: 'days-in-month', async run(t) {
    await t.setValue('[data-input]', '2024-02');
    await t.run();
    assert.equal(await t.text(), '29 days');
    assert.equal((await t.kv())['First day'], 'Thursday');
    await t.setValue('[data-input]', '2023-02');
    await t.run();
    assert.equal(await t.text(), '28 days');
    assert.equal((await t.kv())['Last day'], '2023-02-28');
  } },
  { id: 'day-of-year', async run(t) {
    await t.setValue('[data-input]', '2024-03-01');
    await t.run();
    assert.equal(await t.text(), '61');
    assert.equal((await t.kv())['Days left in the year'], '305');
    await t.setValue('[data-input]', '2023-12-31');
    await t.run();
    assert.equal(await t.text(), '365');
  } },
  { id: 'week-start-date', async run(t) {
    await t.setValue('[data-input]', '2024-05-15');
    await t.run();
    assert.equal(await t.text(), '2024-05-13');
    assert.equal((await t.kv())['Week ends on'], '2024-05-19');
    await t.setOpt('start', '0');
    await t.run();
    assert.equal(await t.text(), '2024-05-12');
  } },
  { id: 'quarter-of-year', async run(t) {
    await t.setValue('[data-input]', '2024-05-15');
    await t.run();
    assert.equal(await t.text(), 'Q2 2024');
    const kv = await t.kv();
    assert.equal(kv['Quarter starts'], '2024-04-01');
    assert.equal(kv['Quarter ends'], '2024-06-30');
    assert.equal(kv['Day of the quarter'], '45');
  } },
  { id: 'months-between', async run(t) {
    await t.setValue('[data-input]', '2024-01-15\n2024-07-20');
    await t.run();
    assert.equal(await t.text(), '6 months 5 days');
    assert.equal((await t.kv())['Total days'], '187');
    await t.setValue('[data-input]', '2024-01-31\n2024-03-01');
    await t.run();
    assert.equal(await t.text(), '1 month 1 day');
  } },
  { id: 'seconds-to-hms', async run(t) {
    await t.setValue('[data-input]', '3661');
    await t.run();
    assert.equal(await t.text(), '1:01:01');
    await t.setValue('[data-input]', '59');
    await t.run();
    assert.equal(await t.text(), '0:00:59');
    await t.setValue('[data-input]', '90061');
    await t.run();
    assert.equal(await t.text(), '25:01:01');
    assert.equal((await t.kv()).Days, '1');
  } },
  { id: 'hms-to-seconds', async run(t) {
    await t.setValue('[data-input]', '1:01:01');
    await t.run();
    assert.equal(await t.text(), '3661');
    await t.setValue('[data-input]', '0:00:59');
    await t.run();
    assert.equal(await t.text(), '59');
  } },
  { id: 'next-weekday', async run(t) {
    await t.setValue('[data-input]', '2024-05-15');
    await t.setOpt('wd', '5');
    await t.run();
    assert.equal(await t.text(), '2024-05-17');
    assert.equal((await t.kv())['Days ahead'], '2');
    await t.setOpt('wd', '3');
    await t.run();
    assert.equal(await t.text(), '2024-05-22');
  } },
  { id: 'add-business-days', async run(t) {
    await t.setValue('[data-input]', '2024-05-15');
    await t.setOpt('days', '3');
    await t.run();
    assert.equal(await t.text(), '2024-05-20');
    assert.equal((await t.kv())['Calendar days'], '5');
    await t.setValue('[data-input]', '2024-05-17');
    await t.setOpt('days', '1');
    await t.run();
    assert.equal(await t.text(), '2024-05-20');
    await t.setValue('[data-input]', '2024-05-15');
    await t.setOpt('days', '-3');
    await t.run();
    assert.equal(await t.text(), '2024-05-10');
  } },
  { id: 'date-to-unix', async run(t) {
    await t.setValue('[data-input]', '2024-01-01T00:00:00Z');
    await t.run();
    assert.equal(await t.text(), '1704067200');
    assert.equal((await t.kv())['ISO 8601'], '2024-01-01T00:00:00Z');
    await t.setValue('[data-input]', '2026-12-13T02:00:00Z');
    await t.run();
    assert.equal(await t.text(), '1797127200');
  } },
  { id: 'unix-to-date', async run(t) {
    await t.setValue('[data-input]', '1704067200');
    await t.run();
    assert.equal(await t.text(), '2024-01-01T00:00:00Z');
    assert.equal((await t.kv())['Day of week'], 'Monday');
    await t.setValue('[data-input]', '1704067200000');
    await t.run();
    assert.equal(await t.text(), '2024-01-01T00:00:00Z');
  } },
];
