import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  BASE_Y,
  BUILDING_DEPTH,
  BUILDING_HEIGHT,
  BUILDING_WIDTH,
  FLOORS,
  FLOOR_PITCH,
  LAYOUTS,
  SLAB_HEIGHT,
  WALL_HEIGHT,
  getApartment,
  getFloor,
} from '../../shared/building.js';

/* ------------------------------------------------------------------ palette */

const COLORS = {
  slab: 0xcbc2b2,
  wall: 0xe9e2d5,
  wood: 0x8b6a49,
  linen: 0xd7ccba,
  stone: 0xbfc4c6,
  dark: 0x2f343a,
  green: 0x6f7f63,
  gold: 0xc9a96a,
};

const DIM = new THREE.Color(0x11151a);
const FOV = 40;
const MIN_RADIUS = 22;
const MAX_RADIUS = 145;
const MIN_POLAR = 0.38;
const MAX_POLAR = 1.44;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const damp = (current, target, dt, rate) => current + (target - current) * (1 - Math.exp(-rate * dt));

/* ---------------------------------------------------------------- geometry */

/** Merge a list of axis-aligned boxes into one geometry (one draw call each). */
function mergeBoxes(items) {
  if (!items.length) return null;
  const parts = items.map((item) => {
    const geometry = new THREE.BoxGeometry(item.w, item.h, item.d);
    geometry.translate(item.x, item.y, item.z);
    return geometry;
  });
  const merged = mergeGeometries(parts, false);
  parts.forEach((part) => part.dispose());
  return merged;
}

/** Furnished footprint of a room, in apartment-local metres above the slab. */
function furnitureFor(room) {
  const cx = (room.x0 + room.x1) / 2;
  const cz = (room.z0 + room.z1) / 2;
  const w = room.x1 - room.x0;
  const d = room.z1 - room.z0;
  const items = [];

  switch (room.kind) {
    case 'living':
      items.push({ x: cx, y: 0.22, z: cz + d * 0.26, w: Math.min(w * 0.6, 3.4), h: 0.44, d: 0.9, c: 'linen' });
      items.push({ x: cx, y: 0.16, z: cz - d * 0.04, w: Math.min(w * 0.32, 1.6), h: 0.32, d: 0.62, c: 'wood' });
      items.push({ x: cx + w * 0.34, y: 0.42, z: cz - d * 0.32, w: 0.5, h: 0.84, d: 0.5, c: 'green' });
      items.push({ x: cx, y: 0.02, z: cz, w: Math.min(w * 0.66, 3.8), h: 0.04, d: Math.min(d * 0.5, 2), c: 'stone' });
      break;
    case 'kitchen':
      items.push({ x: cx, y: 0.45, z: room.z0 + 0.34, w: Math.min(w * 0.88, 3.2), h: 0.9, d: 0.62, c: 'stone' });
      items.push({ x: cx, y: 0.45, z: cz + d * 0.12, w: Math.min(w * 0.5, 2.2), h: 0.9, d: 0.7, c: 'wood' });
      break;
    case 'bedroom':
      items.push({ x: cx, y: 0.26, z: cz + d * 0.06, w: Math.min(w * 0.62, 1.85), h: 0.52, d: Math.min(d * 0.5, 2.05), c: 'linen' });
      items.push({ x: cx - Math.min(w * 0.36, 1.1), y: 0.22, z: cz - Math.min(d * 0.24, 1), w: 0.44, h: 0.44, d: 0.44, c: 'wood' });
      items.push({ x: cx + Math.min(w * 0.36, 1.1), y: 0.22, z: cz - Math.min(d * 0.24, 1), w: 0.44, h: 0.44, d: 0.44, c: 'wood' });
      items.push({ x: room.x0 + 0.32, y: 0.95, z: cz, w: 0.5, h: 1.9, d: Math.min(d * 0.6, 2.2), c: 'dark' });
      break;
    case 'bathroom':
      items.push({ x: cx - w * 0.18, y: 0.26, z: cz + d * 0.2, w: Math.min(w * 0.46, 1.7), h: 0.52, d: 0.78, c: 'stone' });
      items.push({ x: cx + w * 0.26, y: 0.43, z: room.z0 + 0.3, w: Math.min(w * 0.42, 1.4), h: 0.86, d: 0.5, c: 'wood' });
      break;
    case 'dining':
      items.push({ x: cx, y: 0.38, z: cz, w: Math.min(w * 0.5, 2.2), h: 0.76, d: 1.1, c: 'wood' });
      items.push({ x: cx, y: 0.23, z: cz - 1, w: 0.5, h: 0.46, d: 0.5, c: 'linen' });
      items.push({ x: cx, y: 0.23, z: cz + 1, w: 0.5, h: 0.46, d: 0.5, c: 'linen' });
      break;
    case 'balcony':
      items.push({ x: cx - w * 0.2, y: 0.18, z: cz, w: 0.72, h: 0.36, d: Math.min(d * 0.6, 1.7), c: 'linen' });
      items.push({ x: cx + w * 0.18, y: 0.18, z: cz, w: 0.72, h: 0.36, d: Math.min(d * 0.6, 1.7), c: 'linen' });
      items.push({ x: room.x1 - 0.4, y: 0.28, z: room.z1 - 0.4, w: 0.52, h: 0.56, d: 0.52, c: 'green' });
      break;
    case 'library':
      items.push({ x: cx, y: 0.95, z: room.z0 + 0.3, w: Math.min(w * 0.8, 2.6), h: 1.9, d: 0.4, c: 'wood' });
      items.push({ x: cx, y: 0.24, z: cz + d * 0.16, w: 0.8, h: 0.48, d: 0.8, c: 'linen' });
      break;
    default:
      items.push({ x: cx, y: 0.4, z: cz, w: Math.min(w * 0.5, 1.6), h: 0.8, d: 0.45, c: 'wood' });
  }
  return items;
}

/**
 * Build one furnished apartment: floor plate, partitions, furniture and a gold
 * outline that carries the hover/selection highlight. Returns the group plus the
 * materials we animate when the apartment dims.
 */
function buildApartment(apartment) {
  const layout = LAYOUTS[apartment.layout];
  const group = new THREE.Group();
  group.position.set(apartment.x, 0, 0);
  group.userData.aptId = apartment.id;

  const materials = {};
  const base = {};
  Object.entries(COLORS).forEach(([key, value]) => {
    if (key === 'gold') return;
    const material = new THREE.MeshStandardMaterial({
      color: value,
      roughness: 0.8,
      metalness: key === 'dark' ? 0.32 : 0.06,
    });
    materials[key] = material;
    base[key] = material.color.clone();
  });

  const halfW = apartment.width / 2;
  const halfD = layout.depth / 2;
  const floorTop = SLAB_HEIGHT / 2;
  const pickables = [];

  const addMesh = (geometry, material) => {
    if (!geometry) return null;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.userData.aptId = apartment.id;
    mesh.userData.floor = apartment.floor;
    group.add(mesh);
    pickables.push(mesh);
    return mesh;
  };

  /* floor finish, room by room */
  const woodFloor = [];
  const stoneFloor = [];
  layout.rooms.forEach((room) => {
    const target = ['kitchen', 'bathroom', 'balcony'].includes(room.kind) ? stoneFloor : woodFloor;
    target.push({
      x: (room.x0 + room.x1) / 2,
      y: floorTop + 0.012,
      z: (room.z0 + room.z1) / 2,
      w: room.x1 - room.x0 - 0.03,
      h: 0.024,
      d: room.z1 - room.z0 - 0.03,
    });
  });
  addMesh(mergeBoxes(woodFloor), materials.wood);
  addMesh(mergeBoxes(stoneFloor), materials.stone);

  /* structure: back wall, side walls and interior partitions (front left open) */
  const walls = [
    { x: 0, y: floorTop + WALL_HEIGHT / 2, z: -halfD + 0.06, w: apartment.width, h: WALL_HEIGHT, d: 0.12 },
    { x: -halfW + 0.06, y: floorTop + WALL_HEIGHT / 2, z: 0, w: 0.12, h: WALL_HEIGHT, d: layout.depth },
    { x: halfW - 0.06, y: floorTop + WALL_HEIGHT / 2, z: 0, w: 0.12, h: WALL_HEIGHT, d: layout.depth },
  ];
  layout.rooms.forEach((room) => {
    if (room.z0 > -halfD + 0.25) {
      walls.push({
        x: (room.x0 + room.x1) / 2,
        y: floorTop + WALL_HEIGHT / 2,
        z: room.z0,
        w: room.x1 - room.x0,
        h: WALL_HEIGHT,
        d: 0.12,
      });
    }
    if (room.x0 > -halfW + 0.25) {
      walls.push({
        x: room.x0,
        y: floorTop + WALL_HEIGHT / 2,
        z: (room.z0 + room.z1) / 2,
        w: 0.12,
        h: WALL_HEIGHT,
        d: room.z1 - room.z0,
      });
    }
  });
  addMesh(mergeBoxes(walls), materials.wall);

  /* balcony glazing */
  const railing = [];
  layout.rooms
    .filter((room) => room.kind === 'balcony')
    .forEach((room) => {
      railing.push({
        x: (room.x0 + room.x1) / 2,
        y: floorTop + 0.5,
        z: room.z1 - 0.05,
        w: room.x1 - room.x0,
        h: 0.95,
        d: 0.06,
      });
      railing.push({
        x: room.x1 - 0.05,
        y: floorTop + 0.5,
        z: (room.z0 + room.z1) / 2,
        w: 0.06,
        h: 0.95,
        d: room.z1 - room.z0,
      });
    });
  addMesh(mergeBoxes(railing), materials.stone);

  /* furniture, merged per finish */
  const byFinish = {};
  layout.rooms.forEach((room) => {
    furnitureFor(room).forEach((item) => {
      byFinish[item.c] = byFinish[item.c] || [];
      byFinish[item.c].push({ ...item, y: item.y + floorTop + 0.02 });
    });
  });
  Object.entries(byFinish).forEach(([finish, items]) => {
    addMesh(mergeBoxes(items), materials[finish] || materials.wood);
  });

  /* selection outline */
  const outlineMaterial = new THREE.MeshStandardMaterial({
    color: COLORS.gold,
    emissive: new THREE.Color(COLORS.gold),
    emissiveIntensity: 0.16,
    roughness: 0.42,
    metalness: 0.55,
  });
  const outlineY = floorTop + 0.05;
  const outline = addMesh(
    mergeBoxes([
      { x: 0, y: outlineY, z: -halfD + 0.06, w: apartment.width - 0.12, h: 0.07, d: 0.09 },
      { x: 0, y: outlineY, z: halfD - 0.06, w: apartment.width - 0.12, h: 0.07, d: 0.09 },
      { x: -halfW + 0.06, y: outlineY, z: 0, w: 0.09, h: 0.07, d: layout.depth - 0.12 },
      { x: halfW - 0.06, y: outlineY, z: 0, w: 0.09, h: 0.07, d: layout.depth - 0.12 },
    ]),
    outlineMaterial,
  );
  outline.userData.isOutline = true;

  return { group, materials, base, outline, dim: 0, applied: 0, pickables, apartment };
}

/** Build one storey: slab, fascia and its apartments. */
function buildFloor(entry, slabMaterial) {
  const group = new THREE.Group();
  const baseY = BASE_Y + (entry.floor - 1) * FLOOR_PITCH;
  group.position.set(0, baseY, 0);

  const slab = new THREE.Mesh(
    mergeBoxes([
      { x: 0, y: 0, z: 0, w: BUILDING_WIDTH, h: SLAB_HEIGHT, d: BUILDING_DEPTH },
      { x: 0, y: 0.04, z: BUILDING_DEPTH / 2 - 0.09, w: BUILDING_WIDTH, h: 0.16, d: 0.22 },
    ]),
    slabMaterial,
  );
  slab.userData.floor = entry.floor;
  group.add(slab);

  const apartments = entry.apartments.map((apartment) => {
    const built = buildApartment(apartment);
    group.add(built.group);
    return built;
  });

  return { floor: entry.floor, group, baseY, slab, apartments };
}

/**
 * Create the WebGL tower inside `host`.
 *
 * Everything that can be merged is merged (one mesh per material per apartment),
 * rendering stops while the hero is off screen, and camera moves are damped so
 * the whole experience stays smooth on integrated graphics and phones.
 */
function createBuildingScene(host, options) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.style.touchAction = 'none';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 600);

  scene.add(new THREE.HemisphereLight(0xe2eaf2, 0x2a2c27, 1.15));
  const key = new THREE.DirectionalLight(0xfff3e0, 2.2);
  key.position.set(30, 56, 36);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x9fc2df, 0.8);
  fill.position.set(-34, 26, -30);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xc9a96a, 0.6);
  rim.position.set(-12, 14, 42);
  scene.add(rim);

  const tower = new THREE.Group();
  scene.add(tower);

  const slabMaterial = new THREE.MeshStandardMaterial({
    color: COLORS.slab,
    roughness: 0.72,
    metalness: 0.12,
  });

  const floors = FLOORS.map((entry) => buildFloor(entry, slabMaterial));
  floors.forEach((floor) => tower.add(floor.group));

  /* service core behind the facade, roof slab and plinth */
  const coreMaterial = new THREE.MeshStandardMaterial({
    color: 0x3b4147,
    roughness: 0.65,
    metalness: 0.28,
  });
  const core = new THREE.Mesh(
    new THREE.BoxGeometry(5.4, BUILDING_HEIGHT - 1.2, 1.8),
    coreMaterial,
  );
  core.position.set(0, (BUILDING_HEIGHT - 1.2) / 2 + 0.2, -BUILDING_DEPTH / 2 - 1.1);
  tower.add(core);

  const roof = new THREE.Mesh(
    mergeBoxes([
      { x: 0, y: 0, z: 0, w: BUILDING_WIDTH + 0.6, h: 0.36, d: BUILDING_DEPTH + 0.6 },
      { x: 0, y: 0.42, z: -BUILDING_DEPTH / 2, w: BUILDING_WIDTH + 0.6, h: 0.5, d: 0.3 },
      { x: 0, y: 0.42, z: BUILDING_DEPTH / 2, w: BUILDING_WIDTH + 0.6, h: 0.5, d: 0.3 },
    ]),
    slabMaterial,
  );
  roof.position.y = BASE_Y + FLOORS.length * FLOOR_PITCH;
  tower.add(roof);

  const plinthMaterial = new THREE.MeshStandardMaterial({
    color: 0x14181c,
    roughness: 0.9,
    metalness: 0.1,
  });
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(27, 27, 0.7, 72), plinthMaterial);
  plinth.position.y = -0.35;
  scene.add(plinth);

  const ringMaterial = new THREE.MeshStandardMaterial({
    color: COLORS.gold,
    emissive: new THREE.Color(COLORS.gold),
    emissiveIntensity: 0.4,
    roughness: 0.35,
    metalness: 0.7,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(27, 0.045, 8, 96), ringMaterial);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.02;
  scene.add(ring);

  /* --------------------------------------------------------------- state */

  const aspect = () => {
    const rect = host.getBoundingClientRect();
    return Math.max(rect.width, 1) / Math.max(rect.height, 1);
  };

  const homeRadius = () => (aspect() < 0.95 ? 124 : aspect() < 1.35 ? 100 : 84);

  const state = {
    az: -0.62,
    polar: 1.0,
    radius: homeRadius(),
    azT: -0.62,
    polarT: 1.0,
    radiusT: homeRadius(),
    focus: new THREE.Vector3(0, BUILDING_HEIGHT * 0.48, 0),
    focusT: new THREE.Vector3(0, BUILDING_HEIGHT * 0.48, 0),
    sel: { floor: null, aptId: null },
    hover: null,
    aptGroups: new Map(),
    floors,
  };
  floors.forEach((floor) => {
    floor.apartments.forEach((apartment) => state.aptGroups.set(apartment.apartment.id, apartment.group));
  });

  const pickables = [];
  floors.forEach((floor) => {
    pickables.push(floor.slab);
    floor.apartments.forEach((apartment) => pickables.push(...apartment.pickables));
  });

  /* ------------------------------------------------------------- helpers */

  function applyDim(apartment) {
    if (Math.abs(apartment.dim - apartment.applied) < 0.004) return;
    apartment.applied = apartment.dim;
    Object.entries(apartment.materials).forEach(([name, material]) => {
      material.color.copy(apartment.base[name]).lerp(DIM, apartment.dim * 0.85);
    });
  }

  function setSelection(next) {
    state.sel = next;
    const apartment = next.aptId ? getApartment(next.aptId) : null;
    const floorNumber = apartment ? apartment.floor : next.floor;

    if (apartment) {
      const baseY = BASE_Y + (apartment.floor - 1) * FLOOR_PITCH;
      state.focusT.set(apartment.x, baseY + 3.5, 1.5);
      state.radiusT = aspect() < 0.95 ? 38 : 28;
      state.polarT = 0.92;
      state.azT = -0.5;
      return;
    }
    if (floorNumber) {
      const baseY = BASE_Y + (floorNumber - 1) * FLOOR_PITCH;
      state.focusT.set(0, baseY + 2.1, 1.5);
      state.radiusT = aspect() < 0.95 ? 66 : 46;
      state.polarT = 1.04;
      state.azT = -0.55;
      return;
    }
    state.focusT.set(0, BUILDING_HEIGHT * 0.48, 0);
    state.radiusT = homeRadius();
    state.polarT = 1.0;
    state.azT = -0.62;
  }

  /* -------------------------------------------------------------- events */

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const activePointers = new Map();
  let dragging = false;
  let moved = false;
  let lastX = 0;
  let lastY = 0;
  let pinchDistance = 0;
  let lastInteraction = 0;

  const pick = (clientX, clientY) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickables, false);
    for (const hit of hits) {
      const data = hit.object.userData;
      if (data.aptId) {
        options.pickRef.current?.('apartment', data.aptId);
        return;
      }
      if (data.floor) {
        options.pickRef.current?.('floor', data.floor);
        return;
      }
    }
    options.pickRef.current?.('empty', null);
  };

  const onPointerDown = (event) => {
    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    renderer.domElement.setPointerCapture?.(event.pointerId);
    if (activePointers.size === 1) {
      dragging = true;
      moved = false;
      lastX = event.clientX;
      lastY = event.clientY;
    } else if (activePointers.size === 2) {
      const [a, b] = [...activePointers.values()];
      pinchDistance = Math.hypot(a.x - b.x, a.y - b.y);
    }
    lastInteraction = performance.now();
  };

  const onPointerMove = (event) => {
    if (activePointers.has(event.pointerId)) {
      activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }
    if (activePointers.size === 2) {
      const [a, b] = [...activePointers.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDistance > 0) {
        state.radiusT = clamp(state.radiusT * (pinchDistance / Math.max(distance, 1)), MIN_RADIUS, MAX_RADIUS);
      }
      pinchDistance = distance;
      moved = true;
      lastInteraction = performance.now();
      return;
    }
    if (!dragging) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      const data = hits[0]?.object.userData;
      state.hover = data?.aptId || (data?.floor ? `floor-${data.floor}` : null);
      renderer.domElement.style.cursor = data ? 'pointer' : 'grab';
      return;
    }
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
    lastX = event.clientX;
    lastY = event.clientY;
    state.azT -= dx * 0.0055;
    state.polarT = clamp(state.polarT - dy * 0.0042, MIN_POLAR, MAX_POLAR);
    lastInteraction = performance.now();
  };

  const endPointer = (event) => {
    const wasDragging = dragging && !moved && activePointers.size === 1;
    activePointers.delete(event.pointerId);
    if (activePointers.size < 2) pinchDistance = 0;
    if (activePointers.size === 0) {
      dragging = false;
      if (wasDragging) pick(event.clientX, event.clientY);
    }
    lastInteraction = performance.now();
  };

  const onWheel = (event) => {
    event.preventDefault();
    state.radiusT = clamp(state.radiusT * (1 + event.deltaY * 0.0012), MIN_RADIUS, MAX_RADIUS);
    lastInteraction = performance.now();
  };

  const onKeyDown = (event) => {
    const step = 0.12;
    if (event.key === 'ArrowLeft') state.azT += step;
    else if (event.key === 'ArrowRight') state.azT -= step;
    else if (event.key === 'ArrowUp') state.polarT = clamp(state.polarT - step, MIN_POLAR, MAX_POLAR);
    else if (event.key === 'ArrowDown') state.polarT = clamp(state.polarT + step, MIN_POLAR, MAX_POLAR);
    else if (event.key === '+' || event.key === '=') state.radiusT = clamp(state.radiusT * 0.88, MIN_RADIUS, MAX_RADIUS);
    else if (event.key === '-' || event.key === '_') state.radiusT = clamp(state.radiusT * 1.14, MIN_RADIUS, MAX_RADIUS);
    else return;
    event.preventDefault();
    lastInteraction = performance.now();
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerup', endPointer);
  renderer.domElement.addEventListener('pointercancel', endPointer);
  renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
  renderer.domElement.addEventListener('keydown', onKeyDown);

  /* -------------------------------------------------------------- resize */

  const resize = () => {
    const rect = host.getBoundingClientRect();
    const width = Math.max(rect.width, 1);
    const height = Math.max(rect.height, 1);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  resize();

  const observer = new ResizeObserver(resize);
  observer.observe(host);

  let visible = true;
  const io = new IntersectionObserver(
    (entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
    },
    { threshold: 0.05 },
  );
  io.observe(host);

  /* ---------------------------------------------------------------- loop */

  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const spherical = new THREE.Vector3();
  const worldPoint = new THREE.Vector3();
  let raf = 0;
  let last = performance.now();

  const updateHotspots = () => {
    const apartmentId = state.sel.aptId;
    if (!apartmentId) return;
    const group = state.aptGroups.get(apartmentId);
    const apartment = getApartment(apartmentId);
    const refs = options.hotRefs.current;
    if (!group || !apartment || !refs) return;
    const rect = host.getBoundingClientRect();
    apartment.rooms.forEach((room) => {
      const element = refs[room.id];
      if (!element) return;
      worldPoint.set(
        (room.x0 + room.x1) / 2,
        SLAB_HEIGHT / 2 + 0.12,
        (room.z0 + room.z1) / 2,
      );
      group.localToWorld(worldPoint);
      worldPoint.project(camera);
      const onScreen = worldPoint.z < 1;
      element.style.transform = `translate3d(${(worldPoint.x * 0.5 + 0.5) * rect.width}px, ${(-worldPoint.y * 0.5 + 0.5) * rect.height}px, 0) translate(-50%, -50%)`;
      element.style.opacity = onScreen ? '1' : '0';
      element.style.pointerEvents = onScreen ? 'auto' : 'none';
    });
  };

  let paused = false;

  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    /* The fullscreen viewer runs its own WebGL context; stop drawing the tower
       behind it so the two never compete for the same GPU. */
    if (!visible || paused) return;

    if (!reduced && !dragging && now - lastInteraction > 5000) state.azT += dt * 0.055;

    state.az = damp(state.az, state.azT, dt, 5);
    state.polar = damp(state.polar, state.polarT, dt, 5);
    state.radius = damp(state.radius, state.radiusT, dt, 5);
    state.focus.lerp(state.focusT, 1 - Math.exp(-5 * dt));

    const selectedFloor = state.sel.aptId
      ? getApartment(state.sel.aptId)?.floor
      : state.sel.floor;
    const selectedApartment = state.sel.aptId;

    floors.forEach((floor) => {
      const isFloor = selectedFloor === floor.floor;
      const lift = isFloor && !selectedApartment ? 1.3 : 0;
      const push = isFloor && !selectedApartment ? 1.9 : 0;
      floor.group.position.y = damp(floor.group.position.y, floor.baseY + lift, dt, 5.5);
      floor.group.position.z = damp(floor.group.position.z, push, dt, 5.5);

      floor.apartments.forEach((apartment) => {
        const isSelected = selectedApartment === apartment.apartment.id;
        apartment.group.position.y = damp(apartment.group.position.y, isSelected ? 2.7 : 0, dt, 5.5);
        apartment.group.position.z = damp(apartment.group.position.z, isSelected ? 1.5 : 0, dt, 5.5);

        const target = selectedApartment
          ? (isSelected ? 0 : 0.82)
          : (selectedFloor == null ? 0 : (isFloor ? 0 : 0.8));
        apartment.dim = damp(apartment.dim, target, dt, 6);
        applyDim(apartment);

        const glowTarget = isSelected ? 1.7 : state.hover === apartment.apartment.id ? 1.0 : 0.16;
        apartment.outline.material.emissiveIntensity = damp(
          apartment.outline.material.emissiveIntensity,
          glowTarget,
          dt,
          9,
        );
      });
    });

    spherical.setFromSphericalCoords(state.radius, state.polar, state.az).add(state.focus);
    camera.position.copy(spherical);
    camera.lookAt(state.focus);

    renderer.render(scene, camera);
    updateHotspots();
  };
  raf = requestAnimationFrame(frame);

  renderer.domElement.tabIndex = 0;
  renderer.domElement.style.cursor = 'grab';

  return {
    setSelection,
    setPaused(value) {
      paused = Boolean(value);
      last = performance.now();
    },
    zoom(direction) {
      state.radiusT = clamp(state.radiusT * (direction > 0 ? 0.86 : 1.16), MIN_RADIUS, MAX_RADIUS);
      lastInteraction = performance.now();
    },
    reset() {
      setSelection({ floor: null, aptId: null });
    },
    dispose() {
      cancelAnimationFrame(raf);
      observer.disconnect();
      io.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', endPointer);
      renderer.domElement.removeEventListener('pointercancel', endPointer);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('keydown', onKeyDown);
      scene.traverse((object) => {
        if (object.isMesh) {
          object.geometry?.dispose();
          const material = object.material;
          if (Array.isArray(material)) material.forEach((entry) => entry.dispose());
          else material?.dispose();
        }
      });
      slabMaterial.dispose();
      coreMaterial.dispose();
      plinthMaterial.dispose();
      ringMaterial.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    },
  };
}

/* ------------------------------------------------------------- component */

export default function Building3D({ children, onOpenRoom, paused = false }) {
  const hostRef = useRef(null);
  const sceneRef = useRef(null);
  const pickRef = useRef(null);
  const hotRefs = useRef({});
  const [sel, setSel] = useState({ floor: null, aptId: null });
  const [status, setStatus] = useState('loading');
  const selRef = useRef(sel);
  selRef.current = sel;

  const selectedApartment = sel.aptId ? getApartment(sel.aptId) : null;
  const activeFloor = selectedApartment ? selectedApartment.floor : sel.floor;
  const floorEntry = activeFloor ? getFloor(activeFloor) : null;

  pickRef.current = (type, id) => {
    if (type === 'apartment') {
      const apartment = getApartment(id);
      if (apartment) setSel({ floor: apartment.floor, aptId: apartment.id });
      return;
    }
    if (type === 'floor') {
      setSel((current) => (
        current.floor === id && !current.aptId
          ? { floor: null, aptId: null }
          : { floor: id, aptId: null }
      ));
      return;
    }
    setSel({ floor: null, aptId: null });
  };

  /*
   * The fullscreen viewer runs its own WebGL context. Keeping two contexts alive
   * at once stalls the click that opens a tour on low-power devices, so the tower
   * is released while the viewer is open and rebuilt around the current
   * selection when it closes.
   */
  useEffect(() => {
    if (paused) return undefined;
    const host = hostRef.current;
    if (!host) return undefined;
    let scene;
    try {
      scene = createBuildingScene(host, { pickRef, hotRefs });
    } catch (error) {
      console.error('3D building unavailable', error);
      setStatus('unsupported');
      return undefined;
    }
    sceneRef.current = scene;
    scene.setSelection(selRef.current);
    setStatus('ready');
    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, [paused]);

  useEffect(() => {
    sceneRef.current?.setSelection(sel);
  }, [sel]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      setSel((current) => (current.aptId
        ? { floor: current.floor, aptId: null }
        : { floor: null, aptId: null }));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const selectFloor = useCallback((floor) => {
    setSel((current) => (
      current.floor === floor && !current.aptId
        ? { floor: null, aptId: null }
        : { floor, aptId: null }
    ));
  }, []);

  const back = useCallback(() => {
    setSel((current) => (current.aptId
      ? { floor: current.floor, aptId: null }
      : { floor: null, aptId: null }));
  }, []);

  const openRoom = useCallback((apartment, room) => {
    onOpenRoom?.(apartment, room);
  }, [onOpenRoom]);

  return (
    <section className="hero3d" aria-label="Interactive 3D building explorer">
      <div className="hero3d__stage" ref={hostRef} data-testid="building-3d" />
      <div className="hero3d__scrim" aria-hidden="true" />

      {status === 'loading' && (
        <p className="hero3d__loading" data-testid="building-loading">Assembling the tower…</p>
      )}
      {status === 'unsupported' && (
        <p className="hero3d__loading" data-testid="building-unsupported">
          The interactive 3D model needs WebGL. Every residence is still available below.
        </p>
      )}

      {children}

      <div className="hero3d__hud">
        <div className="hero3d__rail" role="group" aria-label="Select a floor">
          <span className="hero3d__rail-label">Floors</span>
          <div className="hero3d__rail-list">
            {FLOORS.map((entry) => (
              <button
                key={entry.floor}
                type="button"
                data-testid={`floor-${entry.floor}`}
                className={`hero3d__floor${activeFloor === entry.floor ? ' is-active' : ''}`}
                aria-pressed={activeFloor === entry.floor}
                aria-label={`Floor ${entry.floor}, ${entry.apartments.length} residences`}
                onClick={() => selectFloor(entry.floor)}
              >
                {String(entry.floor).padStart(2, '0')}
              </button>
            ))}
          </div>
        </div>

        <div className="hero3d__panel" data-testid="hero-panel">
          {!floorEntry && (
            <>
              <p className="hero3d__panel-eyebrow">The building</p>
              <h2 className="hero3d__panel-title">Twelve floors, thirty-two residences</h2>
              <p className="hero3d__panel-body">
                Drag to orbit the tower, scroll to zoom, then choose a floor to open it up.
              </p>
              <ul className="hero3d__legend">
                <li><span className="hero3d__dot hero3d__dot--live" />Bookable residence</li>
                <li><span className="hero3d__dot" />Model residence</li>
              </ul>
            </>
          )}

          {floorEntry && !selectedApartment && (
            <>
              <p className="hero3d__panel-eyebrow">Floor {String(floorEntry.floor).padStart(2, '0')}</p>
              <h2 className="hero3d__panel-title">
                {floorEntry.apartments.length} residences
              </h2>
              <ul className="hero3d__list">
                {floorEntry.apartments.map((apartment) => (
                  <li key={apartment.id}>
                    <button
                      type="button"
                      data-testid={`apt-${apartment.id}`}
                      className="hero3d__apt"
                      onClick={() => setSel({ floor: apartment.floor, aptId: apartment.id })}
                    >
                      <span className="hero3d__apt-no">{apartment.number}</span>
                      <span className="hero3d__apt-body">
                        <span className="hero3d__apt-name">{apartment.name}</span>
                        <span className="hero3d__apt-meta">
                          {apartment.bedrooms} bed · {apartment.sizeSqm} m²
                        </span>
                      </span>
                      <span className={`hero3d__tag${apartment.bookable ? ' is-live' : ''}`}>
                        {apartment.bookable ? 'Bookable' : 'Model'}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <button type="button" className="hero3d__back" onClick={back}>
                Back to the building
              </button>
            </>
          )}

          {selectedApartment && (
            <>
              <p className="hero3d__panel-eyebrow">
                Floor {String(selectedApartment.floor).padStart(2, '0')} · {selectedApartment.type}
              </p>
              <h2 className="hero3d__panel-title">{selectedApartment.number}</h2>
              <p className="hero3d__panel-body">
                {selectedApartment.name} — {selectedApartment.bedrooms} bed,{' '}
                {selectedApartment.sizeSqm} m². Choose a room to step inside.
              </p>
              <ul className="hero3d__rooms">
                {selectedApartment.rooms.map((room) => (
                  <li key={room.id}>
                    <button
                      type="button"
                      className="hero3d__room"
                      onClick={() => openRoom(selectedApartment, room)}
                    >
                      <span>{room.name}</span>
                      <span className={`hero3d__tag${room.pano ? ' is-live' : ''}`}>
                        {room.pano ? '360°' : 'Demo'}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="hero3d__panel-actions">
                <button
                  type="button"
                  data-testid="open-tour"
                  className="hero3d__primary"
                  onClick={() => openRoom(selectedApartment, selectedApartment.rooms[0])}
                >
                  Open 360° tour
                </button>
                <button type="button" className="hero3d__back" onClick={back}>
                  Back to floor
                </button>
              </div>
            </>
          )}
        </div>

        <div className="hero3d__controls">
          <button
            type="button"
            className="hero3d__control"
            aria-label="Zoom in"
            onClick={() => sceneRef.current?.zoom(1)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12" /></svg>
          </button>
          <button
            type="button"
            className="hero3d__control"
            aria-label="Zoom out"
            onClick={() => sceneRef.current?.zoom(-1)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12" /></svg>
          </button>
          <button
            type="button"
            className="hero3d__control"
            aria-label="Reset view"
            onClick={() => sceneRef.current?.reset()}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5" />
            </svg>
          </button>
        </div>
      </div>

      {selectedApartment && !paused && (
        <div className="hero3d__hotspots" aria-label="Rooms">
          {selectedApartment.rooms.map((room) => (
            <button
              key={room.id}
              type="button"
              ref={(element) => {
                if (element) hotRefs.current[room.id] = element;
                else delete hotRefs.current[room.id];
              }}
              className="hero3d__hotspot"
              data-testid={`hotspot-${room.id}`}
              onClick={() => openRoom(selectedApartment, room)}
            >
              <span className="hero3d__hotspot-dot" aria-hidden="true" />
              {room.name}
              <span className="hero3d__hotspot-tag">{room.pano ? '360°' : 'Demo'}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
