import test from 'node:test';
import assert from 'node:assert/strict';
import { dateKey, parseDate, validDate, validMoney, sumMoney, formatMoney, subscriptionOccursOn, nextOccurrence } from '../lib/jai.ts';

const monthly = { cycle: 'monthly', nextBillingDate: '2026-01-31' };
test('month-end billing clamps without drifting its anchor', () => {
  assert.equal(subscriptionOccursOn(monthly, parseDate('2026-02-28')), true);
  assert.equal(subscriptionOccursOn(monthly, parseDate('2026-03-31')), true);
  assert.equal(subscriptionOccursOn(monthly, parseDate('2026-03-28')), false);
  assert.equal(subscriptionOccursOn(monthly, parseDate('2025-12-31')), false);
  assert.equal(nextOccurrence(monthly, '2026-02-01'), '2026-02-28');
});
test('leap years, quarterly and weekly schedules', () => {
  assert.equal(subscriptionOccursOn({cycle:'yearly',nextBillingDate:'2024-02-29'}, parseDate('2025-02-28')), true);
  assert.equal(subscriptionOccursOn({cycle:'quarterly',nextBillingDate:'2026-01-31'}, parseDate('2026-04-30')), true);
  const weekly = {cycle:'weekly',nextBillingDate:'2026-09-22'};
  assert.equal(subscriptionOccursOn(weekly, parseDate('2026-09-15')), false);
  assert.equal(subscriptionOccursOn(weekly, parseDate('2026-09-29')), true);
});
test('stopping preserves earlier dates and prevents new scheduled dues', () => {
  const stopped = {...monthly, stoppedAt:'2026-03-01'};
  assert.equal(subscriptionOccursOn(stopped, parseDate('2026-02-28')), true);
  assert.equal(nextOccurrence(stopped, '2026-03-01'), null);
});
test('money retains cents and rejects unsupported values', () => {
  assert.equal(formatMoney(49.5), '49.50');
  assert.equal(sumMoney([0.1,0.2]), 0.3);
  for (const invalid of [Infinity,NaN,-1,0,1.001,100000000]) assert.equal(validMoney(invalid), false);
  assert.equal(validMoney(99999999.99), true);
});
test('date validation rejects impossible dates', () => {
  for (const invalid of ['2026-02-29','2026-13-01','2026-1-01','not-a-date']) assert.equal(validDate(invalid),false);
  assert.equal(validDate('2024-02-29'),true);
  assert.equal(dateKey(parseDate('2026-01-31')), '2026-01-31');
});
