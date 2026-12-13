import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Nav from '../components/Nav.jsx';
import Footer from '../components/Footer.jsx';
import BookingPanel from '../components/BookingPanel.jsx';
import PanoViewer from '../components/PanoViewer.jsx';
import { fetchUnit, money, shortDate } from '../api.js';

const Arrow = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="arrow">
    <path d="M4 12h15M13 6l6 6-6 6" />
  </svg>
);

const Compass = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="arrow">
    <circle cx="12" cy="12" r="9" />
    <path d="M15.2 8.8l-2 4.4-4.4 2 2-4.4z" />
  </svg>
);

export default function Residence() {
  const { id } = useParams();
  const [unit, setUnit] = useState(null);
  const [error, setError] = useState('');
  const [viewerRoom, setViewerRoom] = useState(null);
  const [lightbox, setLightbox] = useState(null);

  useEffect(() => {
    let alive = true;
    setUnit(null);
    setError('');
    fetchUnit(id)
      .then((data) => {
        if (alive) setUnit(data.unit);
      })
      .catch((err) => {
        if (alive) setError(err.message || 'This residence could not be loaded.');
      });
    return () => {
      alive = false;
    };
  }, [id]);

  const openViewer = useCallback((roomId) => {
    setViewerRoom(roomId || 'first');
    document.body.classList.add('no-scroll');
  }, []);

  const closeViewer = useCallback(() => {
    setViewerRoom(null);
    document.body.classList.remove('no-scroll');
  }, []);

  useEffect(() => {
    if (!lightbox) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setLightbox(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  useEffect(
    () => () => {
      document.body.classList.remove('no-scroll');
    },
    [],
  );

  const specs = useMemo(() => {
    if (!unit) return [];
    return [
      { label: 'Residence', value: unit.number },
      { label: 'Room type', value: unit.type },
      { label: 'Bedrooms', value: unit.bedrooms },
      { label: 'Bathrooms', value: unit.bathrooms },
      { label: 'Sleeps', value: `${unit.sleeps} guests` },
      { label: 'Interior', value: `${unit.sizeSqm} m²` },
      { label: 'Level', value: `Floor ${unit.floor}` },
      { label: 'Outlook', value: unit.view },
      { label: '360° rooms', value: unit.rooms.length },
    ];
  }, [unit]);

  if (error) {
    return (
      <>
        <Nav variant="solid" />
        <main className="state-page">
          <p className="eyebrow">Residence unavailable</p>
          <h1>{error}</h1>
          <p className="state-page__note">
            The residence you are looking for is not part of the current collection. Browse the
            building to explore the available residences.
          </p>
          <Link className="btn btn--gold" to="/">
            View the building
          </Link>
        </main>
        <Footer />
      </>
    );
  }

  if (!unit) {
    return (
      <>
        <Nav variant="solid" />
        <main className="residence-loading">
          <div className="skeleton skeleton--hero" />
          <div className="residence-loading__grid">
            <div className="skeleton skeleton--line" />
            <div className="skeleton skeleton--line" />
            <div className="skeleton skeleton--line" />
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <Nav variant="solid" />

      <main>
        <header className="residence-hero">
          <img src={unit.heroPhoto} alt={`${unit.name} at LuxeStay Marina Residences`} />
          <div className="residence-hero__scrim" aria-hidden="true" />
          <div className="residence-hero__content">
            <nav className="breadcrumb" aria-label="Breadcrumb">
              <Link to="/">Marina Residences</Link>
              <span aria-hidden="true">/</span>
              <span>{unit.number}</span>
            </nav>
            <p className="eyebrow">{unit.type} · Floor {unit.floor}</p>
            <h1>{unit.name}</h1>
            <div className="residence-hero__meta">
              <span className={`status-pill status-pill--${unit.status}`}>
                <i aria-hidden="true" />
                {unit.availabilityLabel}
              </span>
              <span>{unit.bedrooms} bedrooms</span>
              <span>{unit.bathrooms} bathrooms</span>
              <span>{unit.sizeSqm} m²</span>
              <span>{unit.view}</span>
            </div>
          </div>
        </header>

        <div className="residence__layout">
          <div className="residence__main">
            <section className="residence-block">
              <p className="eyebrow">The residence</p>
              <h2 className="residence-block__title">{unit.tagline}</h2>
              <p className="residence-block__copy">{unit.description}</p>
              <dl className="spec-grid">
                {specs.map((spec) => (
                  <div key={spec.label} className="spec-grid__cell">
                    <dt>{spec.label}</dt>
                    <dd>{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className="pano-cta" aria-labelledby="pano-heading">
              <div className="pano-cta__intro">
                <p className="eyebrow">Immersive tour</p>
                <h2 id="pano-heading">Step inside in 360°</h2>
                <p>
                  {unit.rooms.length} true spherical panoramas of this residence, captured room by
                  room. Drag to look around, pinch or scroll to zoom, and move between rooms without
                  ever leaving the tour.
                </p>
              </div>
              <div className="pano-cta__actions">
                <button
                  type="button"
                  className="btn btn--gold btn--lg"
                  onClick={() => openViewer(unit.rooms[0]?.id)}
                  data-testid="explore-360"
                >
                  <Compass />
                  Explore in 360°
                </button>
                <span className="pano-cta__hint">Fullscreen · drag · zoom</span>
              </div>
              <div className="pano-rooms" role="group" aria-label="Choose a room to open in 360°">
                {unit.rooms.map((room, index) => (
                  <button
                    key={room.id}
                    type="button"
                    className="pano-rooms__chip"
                    onClick={() => openViewer(room.id)}
                  >
                    <span className="pano-rooms__index">{String(index + 1).padStart(2, '0')}</span>
                    {room.name}
                  </button>
                ))}
              </div>
              <ul className="pano-cta__thumbs">
                {unit.rooms.map((room) => (
                  <li key={`thumb-${room.id}`}>
                    <button type="button" onClick={() => openViewer(room.id)}>
                      <img src={room.pano} alt={`360° panorama of the ${room.name}`} loading="lazy" />
                      <span className="pano-cta__thumb-label">
                        <i aria-hidden="true" />
                        360° {room.name}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="residence-block">
              <div className="residence-block__head">
                <div>
                  <p className="eyebrow">Interior photography</p>
                  <h2 className="residence-block__title">The detail</h2>
                </div>
                <span className="residence-block__count">{unit.gallery.length} photographs</span>
              </div>
              <ul className="residence-gallery">
                {unit.gallery.map((photo, index) => (
                  <li key={photo}>
                    <button
                      type="button"
                      onClick={() => setLightbox({ src: photo, index })}
                      aria-label={`Enlarge interior photograph ${index + 1}`}
                    >
                      <img
                        src={photo}
                        alt={`${unit.name} interior photograph ${index + 1}`}
                        loading="lazy"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="residence-block">
              <p className="eyebrow">Included</p>
              <h2 className="residence-block__title">Residence amenities</h2>
              <ul className="feature-list">
                {unit.features.map((feature) => (
                  <li key={feature}>
                    <i aria-hidden="true" />
                    {feature}
                  </li>
                ))}
              </ul>
            </section>

            <section className="residence-block residence-block--next">
              <div>
                <p className="eyebrow">Continue exploring</p>
                <h2 className="residence-block__title">The rest of the building</h2>
              </div>
              <Link className="btn btn--ghost" to="/">
                All residences
                <Arrow />
              </Link>
            </section>
          </div>

          <aside className="residence__aside">
            <BookingPanel unit={unit} />
          </aside>
        </div>
      </main>

      <Footer />

      {viewerRoom && (
        <PanoViewer
          unit={unit}
          initialRoomId={viewerRoom === 'first' ? undefined : viewerRoom}
          onClose={closeViewer}
        />
      )}

      {lightbox && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Interior photograph"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            className="lightbox__close"
            onClick={() => setLightbox(null)}
            aria-label="Close photograph"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          <figure onClick={(event) => event.stopPropagation()}>
            <img src={lightbox.src} alt={`${unit.name} interior photograph ${lightbox.index + 1}`} />
            <figcaption>
              {unit.number} · {unit.name} — photograph {lightbox.index + 1} of{' '}
              {unit.gallery.length}
            </figcaption>
          </figure>
        </div>
      )}
    </>
  );
}
