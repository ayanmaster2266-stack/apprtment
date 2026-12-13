/**
 * In-memory booking store for the LuxeStay demo API.
 * Confirmed bookings immediately affect availability for every later request.
 */

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const bookings = new Map();

function reference() {
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  const ref = `LX-${code}`;
  return bookings.has(ref) ? reference() : ref;
}

export function addBooking(booking) {
  const record = { ...booking, reference: booking.reference || reference() };
  bookings.set(record.reference, record);
  return record;
}

export function getBooking(referenceValue) {
  if (!referenceValue) return null;
  return bookings.get(String(referenceValue).toUpperCase()) || null;
}

export function allBookings() {
  return [...bookings.values()];
}

export function bookingsForUnit(unitId) {
  return allBookings().filter((booking) => booking.unitId === unitId);
}

export function resetBookings() {
  bookings.clear();
}
