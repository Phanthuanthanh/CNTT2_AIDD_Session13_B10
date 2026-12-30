import {after, before, describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {startServer} from './server-helper.js';

describe('Rooms capacity filter API', () => {
  let server;

  before(async () => {
    server = await startServer();
  });

  after(async () => {
    await server.stop();
  });

  it('returns all rooms when minCapacity is omitted or blank', async () => {
    const noParam = await server.api('/api/rooms?date=2027-03-15');
    assert.equal(noParam.status, 200);
    assert.deepEqual(
      noParam.body.map((r) => ({name: r.name, capacity: r.capacity})),
      [
        {name: 'Phòng Sen', capacity: 6},
        {name: 'Phòng Trúc', capacity: 10},
        {name: 'Phòng Mai', capacity: 20},
      ],
    );

    const blankParam = await server.api('/api/rooms?date=2027-03-15&minCapacity=');
    assert.equal(blankParam.status, 200);
    assert.equal(blankParam.body.length, 3);

    const spacesParam = await server.api('/api/rooms?date=2027-03-15&minCapacity=%20%20');
    assert.equal(spacesParam.status, 200);
    assert.equal(spacesParam.body.length, 3);
  });

  it('filters rooms by minimum capacity and preserves bookedSlots for the selected date', async () => {
    const res = await server.api('/api/rooms?date=2027-03-15&minCapacity=8');
    assert.equal(res.status, 200);
    assert.deepEqual(
      res.body.map((r) => ({name: r.name, capacity: r.capacity})),
      [
        {name: 'Phòng Trúc', capacity: 10},
        {name: 'Phòng Mai', capacity: 20},
      ],
    );
    const truc = res.body.find((r) => r.name === 'Phòng Trúc');
    assert.deepEqual(truc.bookedSlots, [{startTime: '13:30', endTime: '14:30'}]);
    const mai = res.body.find((r) => r.name === 'Phòng Mai');
    assert.deepEqual(mai.bookedSlots, []);

    const withoutDate = await server.api('/api/rooms?minCapacity=10');
    assert.equal(withoutDate.status, 200);
    assert.deepEqual(
      withoutDate.body.map((r) => r.name),
      ['Phòng Trúc', 'Phòng Mai'],
    );
  });

  it('handles exact capacity boundaries and returns an empty array when no room is large enough', async () => {
    const cap6 = await server.api('/api/rooms?date=2027-03-15&minCapacity=6');
    assert.equal(cap6.status, 200);
    assert.equal(cap6.body.length, 3);

    const cap20 = await server.api('/api/rooms?date=2027-03-15&minCapacity=20');
    assert.equal(cap20.status, 200);
    assert.deepEqual(
      cap20.body.map((r) => r.name),
      ['Phòng Mai'],
    );

    const cap25 = await server.api('/api/rooms?date=2027-03-15&minCapacity=25');
    assert.equal(cap25.status, 200);
    assert.deepEqual(cap25.body, []);
  });

  it('rejects negative numbers, zero, non-integers, letters, overflow, and duplicate params with 400', async () => {
    const invalidValues = ['-1', '-8', '-0', '0', '000', 'abc', '8abc', '8.5', '8,5', '+8', '1e2', 'NaN', 'Infinity', '1 2', '８'];
    for (const value of invalidValues) {
      const res = await server.api(`/api/rooms?date=2027-03-15&minCapacity=${encodeURIComponent(value)}`);
      assert.equal(res.status, 400, `Expected 400 for minCapacity=${value}`);
      assert.equal(res.body.error, 'Số người dự họp phải là số nguyên dương');
    }

    const maxSafe = await server.api('/api/rooms?date=2027-03-15&minCapacity=9007199254740991');
    assert.equal(maxSafe.status, 200);
    assert.deepEqual(maxSafe.body, []);

    for (const huge of ['9007199254740992', '99999999999999999999']) {
      const res = await server.api(`/api/rooms?date=2027-03-15&minCapacity=${huge}`);
      assert.equal(res.status, 400);
      assert.equal(res.body.error, 'Số người dự họp quá lớn');
    }

    const duplicate = await server.api('/api/rooms?date=2027-03-15&minCapacity=8&minCapacity=abc');
    assert.equal(duplicate.status, 400);
    assert.equal(duplicate.body.error, 'Tham số số người dự họp không hợp lệ');

    const padded = await server.api('/api/rooms?date=2027-03-15&minCapacity=%208%20');
    assert.equal(padded.status, 200);
    assert.equal(padded.body.length, 2);

    const health = await server.api('/api/health');
    assert.equal(health.status, 200);
  });
});
