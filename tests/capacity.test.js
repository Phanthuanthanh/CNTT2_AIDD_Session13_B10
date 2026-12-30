import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {parseMinCapacity} from '../src/capacity.js';

describe('capacity filter helper', () => {
  it('treats null, undefined, empty, and whitespace-only values as empty filter', () => {
    for (const value of [null, undefined, '', '   ', '\t']) {
      assert.deepEqual(parseMinCapacity(value), {valid: true, empty: true, value: null});
    }
  });

  it('parses valid positive integers including surrounding spaces and leading zeros', () => {
    assert.deepEqual(parseMinCapacity('8'), {valid: true, empty: false, value: 8});
    assert.deepEqual(parseMinCapacity(' 10 '), {valid: true, empty: false, value: 10});
    assert.deepEqual(parseMinCapacity('08'), {valid: true, empty: false, value: 8});
    assert.deepEqual(parseMinCapacity('9007199254740991'), {
      valid: true,
      empty: false,
      value: 9007199254740991,
    });
  });

  it('rejects negative numbers, zero, non-integers, letters, and full-width digits', () => {
    for (const bad of ['-1', '-0', '0', '000', 'abc', '8abc', '8.5', '8,5', '+8', '1e2', '1 2', '８']) {
      const res = parseMinCapacity(bad);
      assert.equal(res.valid, false, `Expected invalid for ${bad}`);
      assert.equal(res.code, 'invalid_format');
      assert.equal(res.error, 'Số người dự họp phải là số nguyên dương');
    }

    const withExample = parseMinCapacity('-5', {withExample: true});
    assert.equal(withExample.valid, false);
    assert.equal(withExample.error, 'Số người dự họp phải là số nguyên dương (ví dụ: 8)');
  });

  it('reports a distinct error for integers exceeding MAX_SAFE_INTEGER', () => {
    for (const huge of ['9007199254740992', '99999999999999999999']) {
      const res = parseMinCapacity(huge);
      assert.equal(res.valid, false);
      assert.equal(res.code, 'too_large');
      assert.equal(res.error, 'Số người dự họp quá lớn');
    }
  });
});
