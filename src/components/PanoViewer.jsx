import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const MIN_FOV = 32;
const MAX_FOV = 100;
const START_FOV = 74;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/**
 * Fullscreen 360° panorama viewer.
 *
 * The sphere texture is always one of the residence's own equirectangular
 * panoramas — gallery photographs are never rendered here.
 */
export default function PanoViewer({ unit, initialRoomId, onClose, demo = false }) {
  const stageRef = useRef(null);
  const hostRef = useRef(null);
  const sceneRef = useRef(null);
  const startIndex = Math.max(
    0,
    unit.rooms.findIndex((room) => room.id === initialRoomId),
  );
  const [roomIndex, setRoomIndex] = useState(startIndex);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [fov, setFov] = useState(START_FOV);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hintVisible, setHintVisible] = useState(true);

  const room = unit.rooms[roomIndex] || unit.rooms[0];
  const roomCount = unit.rooms.length;

  /* ---------------------------------------------------------------- scene */
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setError('This browser could not start the 3D panorama viewer.');
      setLoading(false);
      return undefined;
    }

    const width = host.clientWidth || window.innerWidth;
    const height = host.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(START_FOV, width / height, 0.1, 1200);
    const geometry = new THREE.SphereGeometry(500, 72, 48);
    geometry.scale(-1, 1, 1);
    const material = new THREE.MeshBasicMaterial({ color: 0x101013 });
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const lookAt = new THREE.Vector3();
    const st = {
      renderer,
      scene,
      camera,
      mesh,
      material,
      texture: null,
      lon: 0,
      lat: 0,
      targetLon: 0,
      targetLat: 0,
      cameraFov: START_FOV,
      targetFov: START_FOV,
      pointers: new Map(),
      dragging: false,
      last: { x: 0, y: 0 },
      pinchStart: 0,
      pinchFov: START_FOV,
      idleAt: performance.now(),
      frame: 0,
      disposed: false,
    };
    sceneRef.current = st;

    const render = () => {
      if (st.disposed) return;
      st.frame = requestAnimationFrame(render);

      if (!st.dragging && performance.now() - st.idleAt > 5200) {
        st.targetLon -= 0.045;
      }

      st.lon += (st.targetLon - st.lon) * 0.11;
      st.lat += (st.targetLat - st.lat) * 0.11;
      st.cameraFov += (st.targetFov - st.cameraFov) * 0.13;

      if (Math.abs(st.camera.fov - st.cameraFov) > 0.002) {
        st.camera.fov = st.cameraFov;
        st.camera.updateProjectionMatrix();
      }

      const phi = THREE.MathUtils.degToRad(90 - st.lat);
      const theta = THREE.MathUtils.degToRad(st.lon);
      lookAt.setFromSphericalCoords(1, phi, theta);
      st.camera.lookAt(lookAt);
      st.renderer.render(st.scene, st.camera);
    };
    render();

    /* -------------------------------------------------------- interaction */
    const el = renderer.domElement;
    el.style.touchAction = 'none';
    el.style.cursor = 'grab';
    el.style.display = 'block';
    el.setAttribute('aria-label', '360 degree panorama. Drag to look around, scroll to zoom.');

    const distanceBetweenPointers = () => {
      const points = [...st.pointers.values()];
      if (points.length < 2) return 0;
      return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
    };

    const applyFov = (value) => {
      st.targetFov = clamp(value, MIN_FOV, MAX_FOV);
      setFov(st.targetFov);
    };

    const onPointerDown = (event) => {
      el.setPointerCapture?.(event.pointerId);
      st.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      st.idleAt = performance.now();
      st.dragging = true;
      st.last = { x: event.clientX, y: event.clientY };
      el.style.cursor = 'grabbing';
      setHintVisible(false);
      if (st.pointers.size === 2) {
        st.pinchStart = distanceBetweenPointers();
        st.pinchFov = st.targetFov;
      }
    };

    const onPointerMove = (event) => {
      if (!st.pointers.has(event.pointerId)) return;
      st.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (st.pointers.size >= 2) {
        const distance = distanceBetweenPointers();
        if (st.pinchStart > 0 && distance > 0) {
          applyFov(st.pinchFov * (st.pinchStart / distance));
        }
        return;
      }

      if (!st.dragging) return;
      const dx = event.clientX - st.last.x;
      const dy = event.clientY - st.last.y;
      st.last = { x: event.clientX, y: event.clientY };
      const speed = 0.115 * (st.targetFov / START_FOV);
      st.targetLon -= dx * speed;
      st.targetLat = clamp(st.targetLat + dy * speed, -84, 84);
      st.idleAt = performance.now();
    };

    const releasePointer = (event) => {
      st.pointers.delete(event.pointerId);
      if (st.pointers.size === 0) {
        st.dragging = false;
        el.style.cursor = 'grab';
        st.idleAt = performance.now();
      }
      if (st.pointers.size < 2) st.pinchStart = 0;
    };

    const onWheel = (event) => {
      event.preventDefault();
      st.idleAt = performance.now();
      applyFov(st.targetFov + event.deltaY * 0.055);
    };

    const onDoubleClick = () => applyFov(st.targetFov <= 50 ? START_FOV : 44);

    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', releasePointer);
    el.addEventListener('pointercancel', releasePointer);
    el.addEventListener('pointerleave', releasePointer);
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('dblclick', onDoubleClick);

    const resize = () => {
      if (st.disposed) return;
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      st.renderer.setSize(w, h);
      st.camera.aspect = w / h;
      st.camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    window.addEventListener('resize', resize);

    return () => {
      st.disposed = true;
      cancelAnimationFrame(st.frame);
      observer.disconnect();
      window.removeEventListener('resize', resize);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', releasePointer);
      el.removeEventListener('pointercancel', releasePointer);
      el.removeEventListener('pointerleave', releasePointer);
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('dblclick', onDoubleClick);
      geometry.dispose();
      material.dispose();
      if (st.texture) st.texture.dispose();
      renderer.dispose();
      if (el.parentNode === host) host.removeChild(el);
      sceneRef.current = null;
    };
  }, []);

  /* ------------------------------------------------------- texture loading */
  useEffect(() => {
    const st = sceneRef.current;
    if (!st || !room) return undefined;

    let cancelled = false;
    setLoading(true);
    setError('');
    setHintVisible(true);

    const loader = new THREE.TextureLoader();
    loader.load(
      room.pano,
      (texture) => {
        if (cancelled) {
          texture.dispose();
          return;
        }
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.generateMipmaps = false;
        const previous = st.material.map;
        st.material.map = texture;
        st.material.color.set(0xffffff);
        st.material.needsUpdate = true;
        if (previous) previous.dispose();
        st.texture = texture;
        st.targetLon = room.startLon ?? 0;
        st.targetLat = room.startLat ?? 0;
        st.lon = st.targetLon;
        st.lat = st.targetLat;
        st.targetFov = START_FOV;
        st.cameraFov = START_FOV;
        st.camera.fov = START_FOV;
        st.camera.updateProjectionMatrix();
        st.idleAt = performance.now();
        setFov(START_FOV);
        setLoading(false);
      },
      undefined,
      () => {
        if (cancelled) return;
        setLoading(false);
        setError('This panorama could not be loaded. Please try another room.');
      },
    );

    const timer = setTimeout(() => setHintVisible(false), 6000);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [room]);

  /* preload neighbouring rooms for smooth navigation */
  useEffect(() => {
    const neighbours = [unit.rooms[roomIndex - 1], unit.rooms[roomIndex + 1]].filter(Boolean);
    neighbours.forEach((neighbour) => {
      const image = new Image();
      image.src = neighbour.pano;
    });
  }, [roomIndex, unit.rooms]);

  /* ------------------------------------------------------------- fullscreen */
  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const stage = stageRef.current;
    if (!stage) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (stage.requestFullscreen) {
        await stage.requestFullscreen();
      }
    } catch {
      /* the browser may refuse outside a user gesture — the viewer stays usable */
    }
  }, []);

  const zoom = useCallback((direction) => {
    const st = sceneRef.current;
    if (!st) return;
    st.targetFov = clamp(st.targetFov + direction * 10, MIN_FOV, MAX_FOV);
    st.idleAt = performance.now();
    setFov(st.targetFov);
  }, []);

  const resetView = useCallback(() => {
    const st = sceneRef.current;
    if (!st) return;
    st.targetFov = START_FOV;
    st.targetLat = room?.startLat ?? 0;
    st.targetLon = room?.startLon ?? 0;
    setFov(START_FOV);
  }, [room]);

  const goToRoom = useCallback(
    (index) => {
      const next = (index + roomCount) % roomCount;
      setRoomIndex(next);
    },
    [roomCount],
  );

  /* keyboard + scroll lock */
  useEffect(() => {
    const onKeyDown = (event) => {
      const st = sceneRef.current;
      if (event.key === 'Escape') {
        if (document.fullscreenElement) {
          document.exitFullscreen?.();
        } else {
          onClose();
        }
        return;
      }
      if (!st) return;
      if (event.key === 'ArrowRight') {
        st.targetLon += 12;
        st.idleAt = performance.now();
      }
      if (event.key === 'ArrowLeft') {
        st.targetLon -= 12;
        st.idleAt = performance.now();
      }
      if (event.key === 'ArrowUp') {
        st.targetFov = clamp(st.targetFov - 8, MIN_FOV, MAX_FOV);
        setFov(st.targetFov);
      }
      if (event.key === 'ArrowDown') {
        st.targetFov = clamp(st.targetFov + 8, MIN_FOV, MAX_FOV);
        setFov(st.targetFov);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const zoomPercent = Math.round(((MAX_FOV - fov) / (MAX_FOV - MIN_FOV)) * 100);

  return (
    <div
      className="viewer"
      ref={stageRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${unit.name} 360 degree tour`}
    >
      <div className="viewer__stage" ref={hostRef} />

      <div className="viewer__vignette" aria-hidden="true" />

      <div className="viewer__top">
        <div className="viewer__title">
          <span className="viewer__eyebrow">
            {unit.number} · {unit.type}
          </span>
          <strong>{room.name}</strong>
          <span className="viewer__caption">{room.caption}</span>
        </div>
        <div className="viewer__top-actions">
          <button type="button" className="viewer__icon" onClick={toggleFullscreen} aria-label="Toggle fullscreen">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {isFullscreen ? (
                <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
              ) : (
                <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
              )}
            </svg>
          </button>
          <button type="button" className="viewer__close" onClick={onClose} aria-label="Close 360 tour">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      </div>

      <div className="viewer__side">
        <button type="button" className="viewer__zoom" onClick={() => zoom(-1)} aria-label="Zoom in">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
        <div className="viewer__zoom-meter" aria-hidden="true">
          <span style={{ height: `${zoomPercent}%` }} />
        </div>
        <button type="button" className="viewer__zoom" onClick={() => zoom(1)} aria-label="Zoom out">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h14" />
          </svg>
        </button>
        <button type="button" className="viewer__zoom viewer__zoom--text" onClick={resetView} aria-label="Reset view">
          <span>Reset</span>
        </button>
      </div>

      <div className="viewer__hint" data-visible={hintVisible ? 'true' : 'false'}>
        <span>Drag to look around</span>
        <span className="dot" />
        <span>Scroll or pinch to zoom</span>
      </div>

      <div className="viewer__bottom">
        <button
          type="button"
          className="viewer__nav"
          onClick={() => goToRoom(roomIndex - 1)}
          aria-label="Previous room"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>

        <div className="viewer__rooms" role="tablist" aria-label="Rooms">
          {unit.rooms.map((item, index) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={index === roomIndex}
              className={`viewer__room ${index === roomIndex ? 'is-active' : ''}`}
              onClick={() => goToRoom(index)}
            >
              <span className="viewer__room-index">{String(index + 1).padStart(2, '0')}</span>
              <span className="viewer__room-name">{item.name}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          className="viewer__nav"
          onClick={() => goToRoom(roomIndex + 1)}
          aria-label="Next room"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      <div className="viewer__badge">
        <span className="viewer__badge-dot" />
        360° panorama · {String(roomIndex + 1).padStart(2, '0')} / {String(roomCount).padStart(2, '0')}
      </div>

      {demo && (
        <p className="viewer__demo-note">
          Demo preview · not a photograph of this apartment
        </p>
      )}

      {loading && (
        <div className="viewer__loader" aria-live="polite">
          <span className="spinner" />
          <p>Loading panorama…</p>
        </div>
      )}

      {error && (
        <div className="viewer__error" role="alert">
          <p>{error}</p>
          <button type="button" className="btn btn--gold btn--sm" onClick={() => goToRoom(roomIndex + 1)}>
            Try another room
          </button>
        </div>
      )}
    </div>
  );
}
