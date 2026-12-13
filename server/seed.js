import { addBooking } from './store.js';
import { addDaysISO, todayISO } from '../shared/catalog.js';

/**
 * A small amount of pre-existing house business so the availability states in
 * the interface reflect a living calendar rather than an empty one.
 */
export function seedDemoBookings() {
  const today = todayISO();

  addBooking({
    unitId: 'ph-1204',
    unitNumber: 'PH-1204',
    unitName: 'Grand Penthouse',
    checkIn: addDaysISO(today, 21),
    checkOut: addDaysISO(today, 26),
    nights: 5,
    guests: 4,
    name: 'House Reservation',
    email: 'concierge@luxestay.example',
    status: 'confirmed',
    source: 'concierge',
    createdAt: new Date().toISOString(),
  });

  addBooking({
    unitId: 's-903',
    unitNumber: 'S-903',
    unitName: 'Sky Suite',
    checkIn: addDaysISO(today, 4),
    checkOut: addDaysISO(today, 7),
    nights: 3,
    guests: 2,
    name: 'House Reservation',
    email: 'concierge@luxestay.example',
    status: 'confirmed',
    source: 'concierge',
    createdAt: new Date().toISOString(),
  });
}
