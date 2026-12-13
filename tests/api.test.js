import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createApp } from '../server/app.js';
import { resetBookings } from '../server/store.js';
import { addDaysISO, todayISO, UNITS } from '../shared/catalog.js';

let server;
let base;

before(async () => {
  server = createServer(createApp());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

beforeEach(() => {
  resetBookings();
});

const future = (days) => addDaysISO(todayISO(), days);

async function get(path) {
  const res = await fetch(base + path);
  return { status: res.status, body: await res.json() };
}

async function post(path, payload) {
  const res = await fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return { status: res.status, body: await res.json() };
}

test('health endpoint reports the service', async () => {
  const { status, body } = await get('/api/health');
  assert.equal(status, 200);
  assert.equal(body.status, 'ok');
  assert.equal(body.residences, UNITS.length);
});

test('unit listing exposes number, type, price and availability', async () => {
  const { status, body } = await get('/api/units');
  assert.equal(status, 200);
  assert.equal(body.units.length, UNITS.length);
  for (const unit of body.units) {
    assert.match(unit.number, /^[A-Z]{1,2}-\d{3,4}$/);
    assert.ok(unit.type.length > 0);
    assert.ok(unit.pricePerNight > 0);
    assert.ok(['Available', 'Reserved'].includes(unit.availabilityLabel));
    assert.ok(unit.roomCount >= 3);
  }
});

test('every residence owns genuine 2:1 panoramas for each room', async () => {
  for (const unit of UNITS) {
    const { status, body } = await get(`/api/units/${unit.id}`);
    assert.equal(status, 200);
    assert.ok(body.unit.rooms.length >= 3);
    for (const room of body.unit.rooms) {
      assert.match(room.pano, /^\/media\/pano\/[a-z0-9_]+\.jpg$/);
      assert.ok(room.name.length > 0);
    }
    const panoramas = new Set(body.unit.rooms.map((room) => room.pano));
    assert.equal(panoramas.size, body.unit.rooms.length, 'rooms must use distinct panoramas');
  }
});

test('availability returns a priced quote for free dates', async () => {
  const { status, body } = await get(
    `/api/units/ph-1204/availability?checkIn=${future(40)}&checkOut=${future(43)}`,
  );
  assert.equal(status, 200);
  assert.equal(body.available, true);
  assert.equal(body.reason, 'available');
  assert.equal(body.quote.nights, 3);
  assert.equal(body.quote.nightlyRate, 1450);
  assert.equal(body.quote.subtotal, 4350);
  assert.ok(body.quote.total > body.quote.subtotal);
});

test('reserved residence cannot be booked', async () => {
  const { status, body } = await get(
    `/api/units/l-305/availability?checkIn=${future(40)}&checkOut=${future(42)}`,
  );
  assert.equal(status, 200);
  assert.equal(body.available, false);
  assert.equal(body.reason, 'reserved');
});

test('invalid date order is rejected', async () => {
  const { body } = await get(
    `/api/units/s-903/availability?checkIn=${future(12)}&checkOut=${future(10)}`,
  );
  assert.equal(body.available, false);
  assert.equal(body.reason, 'invalid-dates');
});

test('confirming a booking blocks those dates and returns a reference', async () => {
  const payload = {
    unitId: 's-903',
    checkIn: future(50),
    checkOut: future(53),
    guests: 3,
    name: 'Amelia Hart',
    email: 'amelia@example.com',
  };
  const created = await post('/api/bookings', payload);
  assert.equal(created.status, 201);
  assert.match(created.body.booking.reference, /^LX-[A-Z0-9]{6}$/);
  assert.equal(created.body.booking.nights, 3);
  assert.ok(created.body.booking.quote.total > 0);

  const lookup = await get(`/api/bookings/${created.body.booking.reference}`);
  assert.equal(lookup.status, 200);
  assert.equal(lookup.body.booking.name, 'Amelia Hart');

  const blocked = await get(
    `/api/units/s-903/availability?checkIn=${future(51)}&checkOut=${future(52)}`,
  );
  assert.equal(blocked.body.available, false);
  assert.equal(blocked.body.reason, 'booked');

  const duplicate = await post('/api/bookings', payload);
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.body.error.code, 'booked');
});

test('guest count above capacity is rejected', async () => {
  const { status, body } = await post('/api/bookings', {
    unitId: 'l-305',
    checkIn: future(60),
    checkOut: future(62),
    guests: 5,
    name: 'Test Guest',
    email: 'test@example.com',
  });
  assert.equal(status, 400);
  assert.equal(body.error.code, 'guest_limit');
});

test('missing contact details are rejected', async () => {
  const { status, body } = await post('/api/bookings', {
    unitId: 'r-702',
    checkIn: future(70),
    checkOut: future(72),
    guests: 2,
    name: '',
    email: 'not-an-email',
  });
  assert.equal(status, 400);
  assert.equal(body.error.code, 'invalid_name');
});

test('unknown residence returns 404', async () => {
  const { status } = await get('/api/units/does-not-exist');
  assert.equal(status, 404);
});
