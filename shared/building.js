/**
 * Shared architectural model of Marina Residences.
 *
 * The homepage renders this as a real 3D cutaway tower: twelve floors, each
 * subdivided into two or three apartments, each apartment subdivided into
 * rooms. Every rectangle below is expressed in apartment-local metres, so the
 * 3D scene and the API agree on one single source of truth.
 *
 * Four apartments carry a real LuxeStay residence (and therefore real
 * equirectangular panoramas for the rooms that have one). The rest are clearly
 * marked as model apartments whose room previews are demo imagery.
 */

import { UNITS } from './catalog.js';

export const FLOOR_COUNT = 12;
export const BASE_Y = 0.75;
export const FLOOR_PITCH = 3.5;
export const SLAB_HEIGHT = 0.3;
export const WALL_HEIGHT = 2.45;
export const BUILDING_WIDTH = 24;
export const BUILDING_DEPTH = 9;
export const APARTMENT_GAP = 0.2;

/** Building height in scene units, from the plinth to the roof parapet. */
export const BUILDING_HEIGHT = BASE_Y + FLOOR_COUNT * FLOOR_PITCH;

const room = (id, name, kind, x0, z0, x1, z1) => ({ id, name, kind, x0, z0, x1, z1 });

/**
 * Two apartment types. x runs across the facade, z runs from the back wall
 * (negative) towards the glazed front (positive).
 */
export const LAYOUTS = {
  grand: {
    id: 'grand',
    name: 'Grand Residence',
    width: 11.9,
    depth: BUILDING_DEPTH,
    bedrooms: 2,
    bathrooms: 1,
    rooms: [
      room('salon', 'Living Room', 'living', -5.95, -4.5, 1.4, -0.5),
      room('kitchen', 'Kitchen', 'kitchen', 1.4, -4.5, 5.95, -0.5),
      room('bedroom', 'Bedroom', 'bedroom', -5.95, -0.5, -1.2, 3.7),
      room('bathroom', 'Bathroom', 'bathroom', -1.2, -0.5, 2.2, 3.7),
      room('balcony', 'Balcony', 'balcony', 2.2, -0.5, 5.95, 3.7),
    ],
  },
  classic: {
    id: 'classic',
    name: 'Classic Residence',
    width: 7.9,
    depth: BUILDING_DEPTH,
    bedrooms: 1,
    bathrooms: 1,
    rooms: [
      room('living', 'Living Room', 'living', -3.95, -4.5, 0.9, -0.6),
      room('kitchen', 'Kitchen', 'kitchen', 0.9, -4.5, 3.95, -0.6),
      room('bedroom', 'Bedroom', 'bedroom', -3.95, -0.6, -0.5, 3.7),
      room('bathroom', 'Bathroom', 'bathroom', -0.5, -0.6, 1.9, 3.7),
      room('balcony', 'Balcony', 'balcony', 1.9, -0.6, 3.95, 3.7),
    ],
  },
};

/**
 * Room kind -> panorama id inside the matching LuxeStay residence.
 * A null entry means "no genuine panorama for this room", which the UI must
 * present as a demo preview rather than pretend to be the real room.
 */
export const PANO_MAP = {
  'ph-1204': { salon: 'grand-salon', balcony: 'terrace' },
  's-903': { living: 'living-room', bedroom: 'bedroom', bathroom: 'bathroom' },
  'r-702': { living: 'sitting-room', bedroom: 'bedroom', bathroom: 'bathroom' },
  'l-305': { living: 'living-room', bathroom: 'bathroom' },
};

/** Representative equirectangular imagery used only for clearly labelled demos. */
export const DEMO_PANO = {
  living: '/media/pano/aft_lounge.jpg',
  kitchen: '/media/pano/bush_restaurant.jpg',
  bedroom: '/media/pano/hotel_room.jpg',
  bathroom: '/media/pano/en_suite.jpg',
  balcony: '/media/pano/hotel_rooftop_balcony.jpg',
};

/** floor number -> [[layoutId, unitId|null], ...] left to right across the facade */
const PLAN = [
  [12, [['grand', 'ph-1204'], ['grand', null]]],
  [11, [['grand', null], ['grand', null]]],
  [10, [['grand', null], ['grand', null]]],
  [9, [['grand', null], ['grand', 's-903']]],
  [8, [['grand', null], ['grand', null]]],
  [7, [['classic', 'r-702'], ['classic', null], ['classic', null]]],
  [6, [['classic', null], ['classic', null], ['classic', null]]],
  [5, [['classic', null], ['classic', null], ['classic', null]]],
  [4, [['classic', null], ['classic', null], ['classic', null]]],
  [3, [['classic', 'l-305'], ['classic', null], ['classic', null]]],
  [2, [['classic', null], ['classic', null], ['classic', null]]],
  [1, [['grand', null], ['grand', null]]],
];

const unitById = new Map(UNITS.map((unit) => [unit.id, unit]));

export const FLOORS = PLAN.map(([floor, entries]) => {
  const widths = entries.map(([layoutId]) => LAYOUTS[layoutId].width);
  const total = widths.reduce((sum, width) => sum + width, 0) + APARTMENT_GAP * (entries.length - 1);
  let cursor = -total / 2;

  const apartments = entries.map(([layoutId, unitId], index) => {
    const layout = LAYOUTS[layoutId];
    const unit = unitId ? unitById.get(unitId) : null;
    const x = cursor + layout.width / 2;
    cursor += layout.width + APARTMENT_GAP;
    const letter = String.fromCharCode(65 + index);

    return {
      id: unit ? unit.id : `f${floor}-${letter}`,
      unitId: unit ? unit.id : null,
      bookable: Boolean(unit),
      floor,
      x,
      layout: layoutId,
      width: layout.width,
      depth: layout.depth,
      number: unit ? unit.number : `${floor}0${index + 1}`,
      name: unit ? unit.name : `${layout.name}`,
      type: unit ? unit.type : layout.name,
      bedrooms: unit ? unit.bedrooms : layout.bedrooms,
      bathrooms: unit ? unit.bathrooms : layout.bathrooms,
      sleeps: unit ? unit.sleeps : layout.bedrooms * 2,
      sizeSqm: unit ? unit.sizeSqm : Math.round(layout.width * layout.depth * 0.72),
      pricePerNight: unit ? unit.pricePerNight : null,
      status: unit ? unit.status : 'model',
      rooms: layout.rooms.map((entry) => {
        const pano = PANO_MAP[unitId]?.[entry.kind] ?? null;
        return { ...entry, pano };
      }),
    };
  });

  return { floor, apartments };
});

export const ALL_APARTMENTS = FLOORS.flatMap((entry) => entry.apartments);

export const FLOOR_NUMBERS = FLOORS.map((entry) => entry.floor);

const apartmentIndex = new Map(ALL_APARTMENTS.map((apartment) => [apartment.id, apartment]));

export const getFloor = (floor) => FLOORS.find((entry) => entry.floor === floor) || null;

export const getApartment = (id) => apartmentIndex.get(id) || null;

export const apartmentsOnFloor = (floor) => getFloor(floor)?.apartments ?? [];

/** Rooms of an apartment that open a genuine panorama. */
export const realRoomCount = (apartment) =>
  apartment.rooms.filter((entry) => Boolean(entry.pano)).length;

/**
 * Build a PanoViewer-compatible unit for a model apartment. Rooms without a
 * genuine panorama point at representative demo imagery, and every room is
 * flagged so the viewer can label the experience as a demo.
 */
export function buildDemoUnit(apartment) {
  return {
    id: apartment.id,
    number: apartment.number,
    name: apartment.name,
    type: apartment.type,
    floor: apartment.floor,
    bedrooms: apartment.bedrooms,
    bathrooms: apartment.bathrooms,
    sleeps: apartment.sleeps,
    sizeSqm: apartment.sizeSqm,
    rooms: apartment.rooms.map((entry) => ({
      id: entry.id,
      name: entry.name,
      caption: `${entry.name} — demo preview`,
      pano: entry.pano || DEMO_PANO[entry.kind] || DEMO_PANO.living,
      demo: !entry.pano,
    })),
  };
}
