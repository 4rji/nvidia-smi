import test from 'node:test';
import assert from 'node:assert/strict';
import { litDashes, memoryText, parseGpu, percent, powerText, statusUrl } from '../src/gpu.js';

test('parses the agent payload', () => {
  const gpu = parseGpu({ name: 'RTX 3070', utilization: '43%', memory: '4096MiB / 8192MiB', power: '42.95W / 240.00W' });
  assert.equal(percent(gpu.utilization), 43);
  assert.equal(percent(gpu.memory), 50);
  assert.equal(memoryText(gpu.memory), '4.0 / 8.0 GiB');
  assert.equal(powerText(gpu.power), '43 / 240 W');
});

test('fields nvidia-smi does not support are not shown as NaN', () => {
  const gpu = parseGpu({ name: 'T400', utilization: '[N/A]%', memory: '1MiB / 2MiB', power: '[N/A]W / [N/A]W' });
  assert.equal(percent(gpu.utilization), null);
  assert.equal(percent(gpu.power), null);
  assert.equal(powerText(gpu.power), 'Not reported');
  assert.equal(powerText({ used: 30, total: null }), '30 W');
});

test('lights ticks in proportion, zone by zone', () => {
  const lit = (pct) => ['own', 'warm', 'hot'].map((zone) => litDashes(pct, zone).split('6 ').length - 1);
  assert.deepEqual(lit(null), [0, 0, 0]);
  assert.deepEqual(lit(0), [0, 0, 0]);
  assert.deepEqual(lit(1), [1, 0, 0]);
  assert.deepEqual(lit(50), [18, 0, 0]);
  assert.deepEqual(lit(80), [25, 4, 0]);
  assert.deepEqual(lit(100), [25, 7, 4]);
  assert.equal(litDashes(75, 'warm'), '0 250 6 4 6 999');
});

test('validates the server address', () => {
  assert.equal(statusUrl(' 192.168.1.5 ', '3001'), 'http://192.168.1.5:3001/status');
  for (const [h, p] of [['', '3001'], ['a b', '1'], ['x/y', '1'], ['999.1.1.1', '80'], ['host', '0'], ['host', '70000'], ['host', '']]) {
    assert.equal(statusUrl(h, p), null, `${h}:${p}`);
  }
});
