/**
 * Shared catalogue of residences.
 *
 * Every residence carries its own set of genuine equirectangular (2:1)
 * panoramas. Those files are the only imagery the 360° viewer is allowed to
 * render — gallery photography is never substituted for a panorama.
 */

export const CURRENCY = 'USD';

export const UNITS = [
  {
    id: 'ph-1204',
    number: 'PH-1204',
    name: 'Grand Penthouse',
    type: 'Penthouse',
    floor: 12,
    pricePerNight: 1450,
    cleaningFee: 240,
    bedrooms: 3,
    bathrooms: 3.5,
    sleeps: 6,
    sizeSqm: 265,
    view: 'Skyline & sea',
    status: 'available',
    tagline: 'A full-floor penthouse with a private terrace above the marina.',
    description:
      'Occupying the entire twelfth floor, the Grand Penthouse opens from a private lift lobby into a sequence of formal rooms. Floor-to-ceiling glazing wraps the salon and dining room, while a landscaped terrace runs the full western elevation. Interiors were completed by Atelier Marchand in limestone, smoked oak and hand-patinated brass.',
    features: [
      'Private lift arrival',
      'Wrap-around landscaped terrace',
      "Chef's kitchen with butler pantry",
      'Dedicated 24-hour concierge',
      'Smart climate, lighting and shading',
      'Secure parking for two cars',
    ],
    heroPhoto: '/media/photos/1616594039964-ae9021a400a0.jpg',
    gallery: [
      '/media/photos/1615529182904-14819c35db37.jpg',
      '/media/photos/1600585152220-90363fe7e115.jpg',
      '/media/photos/1507652313519-d4e9174996dd.jpg',
      '/media/photos/1522708323590-d24dbb6b0267.jpg',
      '/media/photos/1616594039964-ae9021a400a0.jpg',
    ],
    rooms: [
      {
        id: 'grand-salon',
        name: 'Grand Salon',
        caption: 'Double-height reception with a sculpted plaster ceiling.',
        pano: '/media/pano/country_club.jpg',
        startLon: 12,
        startLat: 2,
      },
      {
        id: 'living-room',
        name: 'Living Room',
        caption: 'Limestone hearth, silk rugs and west-facing light.',
        pano: '/media/pano/aft_lounge.jpg',
        startLon: 0,
        startLat: 0,
      },
      {
        id: 'dining-room',
        name: 'Dining Room',
        caption: 'Seats twelve beneath a hand-blown chandelier.',
        pano: '/media/pano/bush_restaurant.jpg',
        startLon: -18,
        startLat: 0,
      },
      {
        id: 'terrace',
        name: 'Sky Terrace',
        caption: 'Outdoor lounge and fire table above the harbour.',
        pano: '/media/pano/hotel_rooftop_balcony.jpg',
        startLon: 30,
        startLat: -4,
      },
    ],
  },
  {
    id: 's-903',
    number: 'S-903',
    name: 'Sky Suite',
    type: 'Sky Suite',
    floor: 9,
    pricePerNight: 880,
    cleaningFee: 180,
    bedrooms: 2,
    bathrooms: 2,
    sleeps: 4,
    sizeSqm: 168,
    view: 'Marina & park',
    status: 'available',
    tagline: 'A corner suite framed by park canopy on two elevations.',
    description:
      'The Sky Suite is a corner residence with an open living room, a marble ensuite and a quiet library that doubles as a second bedroom. Morning light fills the kitchen from the east; the living room turns golden at dusk. Fully serviced, with housekeeping and a private chef available on request.',
    features: [
      'Corner exposure on two elevations',
      'Marble ensuite with heated floors',
      'Library / second bedroom',
      'Serviced housekeeping twice weekly',
      'Private chef on request',
      'One secured parking space',
    ],
    heroPhoto: '/media/photos/1600210491369-e753d80a41f3.jpg',
    gallery: [
      '/media/photos/1600210491369-e753d80a41f3.jpg',
      '/media/photos/1631049307264-da0ec9d70304.jpg',
      '/media/photos/1620626011761-996317b8d101.jpg',
      '/media/photos/1560448204-e02f11c3d0e2.jpg',
    ],
    rooms: [
      {
        id: 'living-room',
        name: 'Living Room',
        caption: 'Open-plan living and dining with park views.',
        pano: '/media/pano/comfy_cafe.jpg',
        startLon: 0,
        startLat: 0,
      },
      {
        id: 'bedroom',
        name: 'Principal Bedroom',
        caption: 'Corner bedroom with blackout drapery and a dressing room.',
        pano: '/media/pano/hotel_room.jpg',
        startLon: 24,
        startLat: -2,
      },
      {
        id: 'bathroom',
        name: 'Ensuite Bath',
        caption: 'Book-matched marble, double vanity and rain shower.',
        pano: '/media/pano/en_suite.jpg',
        startLon: 0,
        startLat: 0,
      },
      {
        id: 'library',
        name: 'Library',
        caption: 'A quiet reading room lined with oak shelving.',
        pano: '/media/pano/reading_room.jpg',
        startLon: -12,
        startLat: 0,
      },
    ],
  },
  {
    id: 'r-702',
    number: 'R-702',
    name: 'Garden Residence',
    type: 'Garden Residence',
    floor: 7,
    pricePerNight: 720,
    cleaningFee: 150,
    bedrooms: 2,
    bathrooms: 2,
    sleeps: 4,
    sizeSqm: 142,
    view: 'Courtyard gardens',
    status: 'available',
    tagline: 'A planted residence opening onto the seventh-floor garden.',
    description:
      'The Garden Residence is arranged around a planted courtyard shared with only two neighbours. A panelled sitting room leads to a dining room and a spa bathroom finished in dark stone. Sliding oak screens allow the rooms to open completely to the garden in summer.',
    features: [
      'Direct garden access',
      'Panelled sitting room',
      'Spa bathroom with freestanding tub',
      'Sliding oak screens',
      'Residents’ garden and pavilion',
      'One secured parking space',
    ],
    heroPhoto: '/media/photos/1600607687939-ce8a6c25118c.jpg',
    gallery: [
      '/media/photos/1600607687939-ce8a6c25118c.jpg',
      '/media/photos/1600566752355-35792bedcfea.jpg',
      '/media/photos/1595526114035-0d45ed16cfbf.jpg',
      '/media/photos/1600607687920-4e2a09cf159d.jpg',
    ],
    rooms: [
      {
        id: 'sitting-room',
        name: 'Sitting Room',
        caption: 'Panelled reception with garden outlook.',
        pano: '/media/pano/combination_room.jpg',
        startLon: 8,
        startLat: 0,
      },
      {
        id: 'bedroom',
        name: 'Principal Bedroom',
        caption: 'Garden-facing suite with a private balcony.',
        pano: '/media/pano/relax_inn_seaview_suite.jpg',
        startLon: 16,
        startLat: 0,
      },
      {
        id: 'bathroom',
        name: 'Spa Bath',
        caption: 'Dark stone, freestanding tub and a skylit shower.',
        pano: '/media/pano/modern_bathroom.jpg',
        startLon: 0,
        startLat: 0,
      },
      {
        id: 'lounge',
        name: 'Evening Lounge',
        caption: 'An intimate lounge for late conversation.',
        pano: '/media/pano/anniversary_lounge.jpg',
        startLon: -20,
        startLat: 0,
      },
    ],
  },
  {
    id: 'l-305',
    number: 'L-305',
    name: 'Atelier Loft',
    type: 'Loft',
    floor: 3,
    pricePerNight: 560,
    cleaningFee: 120,
    bedrooms: 1,
    bathrooms: 1.5,
    sleeps: 2,
    sizeSqm: 104,
    view: 'Old town rooftops',
    status: 'reserved',
    tagline: 'A vaulted loft with studio windows over the old town.',
    description:
      'A characterful loft beneath the original vaulted roof structure, with studio windows facing the old town rooftops. The living room and sleeping gallery are separated by an oak screen; a stone bathroom completes the plan. Currently held on a long residence agreement — join the waiting list to be notified when it returns.',
    features: [
      'Original vaulted roof structure',
      'North studio windows',
      'Oak sleeping screen',
      'Stone wet room',
      'Residents’ rooftop access',
      'Waiting list available',
    ],
    heroPhoto: '/media/photos/1502672260266-1c1ef2d93688.jpg',
    gallery: [
      '/media/photos/1502672260266-1c1ef2d93688.jpg',
      '/media/photos/1584622650111-993a426fbf0a.jpg',
      '/media/photos/1522771739844-6a9f6d5f14af.jpg',
      '/media/photos/1556912167-f556f1f39fdf.jpg',
    ],
    rooms: [
      {
        id: 'living-room',
        name: 'Living Room',
        caption: 'Vaulted living space with studio light.',
        pano: '/media/pano/kiara_interior.jpg',
        startLon: 0,
        startLat: 0,
      },
      {
        id: 'entrance',
        name: 'Entrance Gallery',
        caption: 'A gallery arrival with original stone floors.',
        pano: '/media/pano/lebombo.jpg',
        startLon: 10,
        startLat: 0,
      },
      {
        id: 'bathroom',
        name: 'Wet Room',
        caption: 'Stone bathroom with a walk-in rain shower.',
        pano: '/media/pano/bathroom.jpg',
        startLon: 0,
        startLat: 0,
      },
    ],
  },
];

export const BUILDING = {
  name: 'LuxeStay Marina Residences',
  address: '1 Harbour Crescent, Marina District',
  floors: 12,
  residences: UNITS.length,
  exterior: '/media/photos/1600585154340-be6161a56a0c.jpg',
  tower: '/media/photos/1600607687939-ce8a6c25118c.jpg',
  detail: '/media/photos/1512917774080-9991f1c4c750.jpg',
  intro:
    'Twelve storeys of pale stone and bronze framing, set back from the harbour promenade behind a private garden. LuxeStay Marina Residences holds a small collection of full-floor homes, each with its own outlook and its own 360° walkthrough.',
};

export const TAX_RATE = 0.07;
export const SERVICE_RATE = 0.08;
export const MAX_NIGHTS = 30;
export const MIN_NIGHTS = 1;

export function todayISO(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

export function addDaysISO(iso, days) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function parseISO(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  if (date.toISOString().slice(0, 10) !== value) return null;
  return date;
}

export function nightsBetween(checkIn, checkOut) {
  const a = parseISO(checkIn);
  const b = parseISO(checkOut);
  if (!a || !b) return 0;
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

export function getUnit(id) {
  if (!id) return null;
  const needle = String(id).toLowerCase();
  return UNITS.find((unit) => unit.id === needle || unit.number.toLowerCase() === needle) || null;
}

export function quote(unit, checkIn, checkOut) {
  const nights = nightsBetween(checkIn, checkOut);
  const nightlyRate = unit.pricePerNight;
  const subtotal = nights * nightlyRate;
  const cleaning = nights > 0 ? unit.cleaningFee : 0;
  const service = Math.round(subtotal * SERVICE_RATE);
  const taxes = Math.round((subtotal + cleaning + service) * TAX_RATE);
  return {
    currency: CURRENCY,
    nights,
    nightlyRate,
    subtotal,
    cleaning,
    service,
    taxes,
    total: subtotal + cleaning + service + taxes,
  };
}

function rangesOverlap(aIn, aOut, bIn, bOut) {
  return aIn < bOut && bIn < aOut;
}

/**
 * Availability for a date range, considering the residence status and every
 * confirmed booking. Returns a machine reason plus human copy for the UI.
 */
export function checkAvailability(unit, checkIn, checkOut, bookings = [], now = new Date()) {
  if (!unit) return { available: false, reason: 'unknown-unit', message: 'Residence not found.' };
  if (unit.status === 'reserved') {
    return {
      available: false,
      reason: 'reserved',
      message: 'This residence is currently held on a long-term agreement.',
    };
  }

  const inDate = parseISO(checkIn);
  const outDate = parseISO(checkOut);
  if (!inDate || !outDate) {
    return { available: false, reason: 'invalid-dates', message: 'Choose a check-in and check-out date.' };
  }
  if (outDate <= inDate) {
    return { available: false, reason: 'invalid-dates', message: 'Check-out must be after check-in.' };
  }

  const nights = nightsBetween(checkIn, checkOut);
  if (inDate < parseISO(todayISO(now))) {
    return { available: false, reason: 'past-date', message: 'Check-in cannot be in the past.' };
  }
  if (nights < MIN_NIGHTS) {
    return { available: false, reason: 'min-nights', message: `Minimum stay is ${MIN_NIGHTS} night.` };
  }
  if (nights > MAX_NIGHTS) {
    return { available: false, reason: 'max-nights', message: `Maximum stay is ${MAX_NIGHTS} nights.` };
  }

  const clash = bookings.find(
    (booking) =>
      booking.unitId === unit.id && rangesOverlap(checkIn, checkOut, booking.checkIn, booking.checkOut),
  );
  if (clash) {
    return {
      available: false,
      reason: 'booked',
      message: `Reserved ${clash.checkIn} → ${clash.checkOut}. Please choose other dates.`,
    };
  }

  return { available: true, reason: 'available', message: 'Available for your dates.' };
}

export function nextAvailableDate(unit, bookings = [], now = new Date()) {
  if (unit.status === 'reserved') return null;
  const horizon = addDaysISO(todayISO(now), 365);
  let cursor = todayISO(now);
  const stays = bookings
    .filter((booking) => booking.unitId === unit.id)
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  for (const stay of stays) {
    if (stay.checkIn > cursor) break;
    if (stay.checkOut > cursor) cursor = stay.checkOut;
  }
  if (cursor > horizon) return null;
  return cursor;
}
