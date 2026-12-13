import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  UNITS,
  BUILDING,
  getUnit,
  quote,
  checkAvailability,
  nextAvailableDate,
  nightsBetween,
} from '../shared/catalog.js';
import { addBooking, bookingsForUnit, getBooking } from './store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function fail(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}

function summarise(unit) {
  const bookings = bookingsForUnit(unit.id);
  return {
    id: unit.id,
    number: unit.number,
    name: unit.name,
    type: unit.type,
    floor: unit.floor,
    pricePerNight: unit.pricePerNight,
    bedrooms: unit.bedrooms,
    bathrooms: unit.bathrooms,
    sleeps: unit.sleeps,
    sizeSqm: unit.sizeSqm,
    view: unit.view,
    tagline: unit.tagline,
    status: unit.status,
    availabilityLabel: unit.status === 'reserved' ? 'Reserved' : 'Available',
    nextAvailableDate: nextAvailableDate(unit, bookings),
    roomCount: unit.rooms.length,
    // Preview of the residence's own panoramas for the overview page. Only
    // equirectangular files are exposed here — never gallery photography.
    rooms: unit.rooms.map((room) => ({
      id: room.id,
      name: room.name,
      caption: room.caption,
      pano: room.pano,
    })),
    heroPhoto: unit.heroPhoto,
  };
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'luxestay', residences: UNITS.length });
  });

  app.get('/api/units', (_req, res) => {
    res.json({
      building: BUILDING,
      units: UNITS.map(summarise),
      generatedAt: new Date().toISOString(),
    });
  });

  app.get('/api/units/:id', (req, res) => {
    const unit = getUnit(req.params.id);
    if (!unit) {
      return fail(res, 404, 'unit_not_found', 'That residence is not part of the collection.');
    }
    return res.json({ unit: { ...unit, availability: summarise(unit) } });
  });

  app.get('/api/units/:id/availability', (req, res) => {
    const unit = getUnit(req.params.id);
    if (!unit) {
      return fail(res, 404, 'unit_not_found', 'That residence is not part of the collection.');
    }
    const checkIn = typeof req.query.checkIn === 'string' ? req.query.checkIn : '';
    const checkOut = typeof req.query.checkOut === 'string' ? req.query.checkOut : '';
    const result = checkAvailability(unit, checkIn, checkOut, bookingsForUnit(unit.id));
    const nights = nightsBetween(checkIn, checkOut);
    return res.json({
      unitId: unit.id,
      checkIn,
      checkOut,
      ...result,
      quote: nights > 0 ? quote(unit, checkIn, checkOut) : null,
    });
  });

  app.post('/api/bookings', (req, res) => {
    const body = req.body || {};
    const unit = getUnit(body.unitId);
    if (!unit) {
      return fail(res, 404, 'unit_not_found', 'That residence is not part of the collection.');
    }

    const guests = Number(body.guests);
    if (!Number.isInteger(guests) || guests < 1) {
      return fail(res, 400, 'invalid_guests', 'Select at least one guest.');
    }
    if (guests > unit.sleeps) {
      return fail(res, 400, 'guest_limit', `${unit.name} accommodates up to ${unit.sleeps} guests.`);
    }

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (name.length < 2 || name.length > 120) {
      return fail(res, 400, 'invalid_name', 'Enter the guest name for this reservation.');
    }
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    if (!EMAIL_RE.test(email)) {
      return fail(res, 400, 'invalid_email', 'Enter a valid email address for the confirmation.');
    }

    const checkIn = typeof body.checkIn === 'string' ? body.checkIn : '';
    const checkOut = typeof body.checkOut === 'string' ? body.checkOut : '';
    const availability = checkAvailability(unit, checkIn, checkOut, bookingsForUnit(unit.id));
    if (!availability.available) {
      return fail(res, 409, availability.reason, availability.message);
    }

    const pricing = quote(unit, checkIn, checkOut);
    const booking = addBooking({
      unitId: unit.id,
      unitNumber: unit.number,
      unitName: unit.name,
      checkIn,
      checkOut,
      nights: pricing.nights,
      guests,
      name,
      email,
      quote: pricing,
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    });

    return res.status(201).json({
      booking,
      message: `Your stay in ${unit.name} is confirmed.`,
    });
  });

  app.get('/api/bookings/:reference', (req, res) => {
    const booking = getBooking(req.params.reference);
    if (!booking) {
      return fail(res, 404, 'booking_not_found', 'We could not find a reservation with that reference.');
    }
    return res.json({ booking });
  });

  const dist = path.join(ROOT, 'dist');
  if (fs.existsSync(dist)) {
    app.use(
      express.static(dist, {
        index: false,
        maxAge: '1h',
        setHeaders(res, filePath) {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) return next();
      return res.sendFile(path.join(dist, 'index.html'));
    });
  }

  app.use((req, res, next) => {
    if (req.path.startsWith('/api/')) {
      return fail(res, 404, 'not_found', 'Endpoint not found.');
    }
    return next();
  });

  app.use((err, _req, res, _next) => {
    if (err && err.type === 'entity.parse.failed') {
      return fail(res, 400, 'invalid_json', 'Request body must be valid JSON.');
    }
    console.error('[luxestay] request failed:', err && err.message);
    return fail(res, 500, 'internal_error', 'Something went wrong. Please try again.');
  });

  return app;
}

export default createApp;
