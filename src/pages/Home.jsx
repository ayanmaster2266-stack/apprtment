import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Nav from '../components/Nav.jsx';
import Footer from '../components/Footer.jsx';
import Building3D from '../components/Building3D.jsx';
import PanoViewer from '../components/PanoViewer.jsx';
import { fetchCollection, fetchUnit, money } from '../api.js';
import { buildDemoUnit } from '../../shared/building.js';

const Arrow = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="arrow">
    <path d="M4 12h15M13 6l6 6-6 6" />
  </svg>
);

function UnitCard({ unit, index }) {
  return (
    <Link
      to={`/residences/${unit.id}`}
      className="unit-card"
      style={{ '--delay': `${index * 90}ms` }}
      aria-label={`View ${unit.name}, ${unit.number}`}
    >
      <div className="unit-card__media">
        <img src={unit.heroPhoto} alt={`Interior of ${unit.name}`} loading="lazy" />
        <span className={`badge badge--${unit.status}`}>{unit.availabilityLabel}</span>
        <span className="unit-card__360">
          <span className="unit-card__360-dot" />
          {unit.roomCount} panoramas
        </span>
      </div>
      <div className="unit-card__body">
        <div className="unit-card__head">
          <div>
            <span className="unit-card__number">{unit.number}</span>
            <h3>{unit.name}</h3>
            <p className="unit-card__spec">
              {unit.type} · {unit.bedrooms} bed · {unit.bathrooms} bath · {unit.sizeSqm} m²
            </p>
          </div>
          <div className="unit-card__price">
            <strong>{money(unit.pricePerNight)}</strong>
            <span>per night</span>
          </div>
        </div>
        <p className="unit-card__tagline">{unit.tagline}</p>
        <div className="unit-card__foot">
          <span className="unit-card__link">
            View residence <Arrow />
          </span>
          <span className="unit-card__view">{unit.view}</span>
        </div>
      </div>
    </Link>
  );
}

export default function Home() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchCollection()
      .then((body) => {
        if (active) setData(body);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  const building = data?.building;
  const units = data?.units || [];
  const featured = units[0];

  const [tour, setTour] = useState(null);
  const [tourLoading, setTourLoading] = useState(false);
  const [tourError, setTourError] = useState('');

  /*
   * A room hotspot opens the residence's genuine panorama when that room has
   * one. Model apartments — and rooms without a real panorama — open a clearly
   * labelled demo preview instead of pretending to be the actual room.
   */
  const openRoom = useCallback(async (apartment, room) => {
    if (!apartment || !room) return;
    if (!apartment.bookable) {
      setTour({ unit: buildDemoUnit(apartment), roomId: room.id, demo: true });
      return;
    }
    setTourLoading(true);
    setTourError('');
    try {
      const body = await fetchUnit(apartment.unitId);
      const unit = body.unit;
      const roomId = room.pano && unit.rooms.some((entry) => entry.id === room.pano)
        ? room.pano
        : unit.rooms[0]?.id;
      setTour({ unit, roomId, demo: !room.pano });
    } catch (error) {
      setTourError(error.message || 'Unable to open that tour.');
    } finally {
      setTourLoading(false);
    }
  }, []);

  return (
    <div className="page">
      <Nav />

      <Building3D onOpenRoom={openRoom} paused={Boolean(tour)}>
        <div className="hero3d__copy">
          <p className="eyebrow">Marina District · Residences &amp; short stays</p>
          <h1 className="hero3d__title">
            Twelve floors
            <br />
            above the water.
          </h1>
          <p className="hero3d__lead">
            A private collection of four architect-designed residences with full-service hospitality.
            Rotate the tower, open any floor, and step inside every room in 360°.
          </p>
          <div className="hero3d__actions">
            <a className="btn btn--gold" href="#residences">
              View residences
            </a>
            <a className="btn btn--ghost" href="#experience">
              The 360° experience
            </a>
          </div>
        </div>
        <div className="hero3d__strip">
          <div>
            <strong>{building?.floors ?? 12}</strong>
            <span>Floors</span>
          </div>
          <div>
            <strong>{building?.residences ?? units.length}</strong>
            <span>Residences</span>
          </div>
          <div>
            <strong>360°</strong>
            <span>Room tours</span>
          </div>
          <div>
            <strong>24h</strong>
            <span>Concierge</span>
          </div>
        </div>
      </Building3D>

      <section className="section building" id="building">
        <div className="section__inner building__grid">
          <div className="building__copy">
            <p className="eyebrow">The building</p>
            <h2>A quiet address on the harbour.</h2>
            <p className="lede">
              {building?.intro ||
                'Completed in 2019 and reimagined in 2024, Marina Residences pairs limestone elevations with deep planted terraces. Only four homes share the tower, each with a private lift arrival and its own outlook across the water.'}
            </p>
            <p>
              The building is staffed around the clock: a residence manager, doormen, and a concierge desk
              that arranges everything from airport transfers to a private chef. Amenities include a
              25-metre pool, a residents&rsquo; spa, a gym with harbour glazing and a library lounge.
            </p>
            <ul className="building__facts">
              <li>
                <span>Address</span>
                <strong>{building?.address || '1 Harbour Crescent, Marina District'}</strong>
              </li>
              <li>
                <span>Architecture</span>
                <strong>Atelier Marchand, 2019</strong>
              </li>
              <li>
                <span>Amenities</span>
                <strong>Pool · Spa · Gym · Library</strong>
              </li>
              <li>
                <span>Services</span>
                <strong>Doorman · Housekeeping · Chef</strong>
              </li>
            </ul>
            <a className="text-link" href="#residences">
              See the residences <Arrow />
            </a>
          </div>

          <div className="building__media">
            <figure className="building__figure building__figure--main">
              <img
                src={building?.exterior || '/media/photos/1600585154340-be6161a56a0c.jpg'}
                alt="Front elevation of the residence building"
                loading="lazy"
              />
              <figcaption>Harbour elevation, evening</figcaption>
            </figure>
            <figure className="building__figure building__figure--inset">
              <img
                src={building?.tower || '/media/photos/1600607687939-ce8a6c25118c.jpg'}
                alt="Tower detail above the marina"
                loading="lazy"
              />
              <figcaption>Upper floors &amp; terraces</figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="section section--residences" id="residences">
        <div className="section__inner">
          <div className="section__head">
            <div>
              <p className="eyebrow">Available residences</p>
              <h2>Choose your apartment.</h2>
            </div>
            <p className="section__note">
              Each residence is offered fully furnished with hotel-grade linens, daily housekeeping and
              a stocked pantry on arrival.
            </p>
          </div>

          {error && (
            <div className="notice" role="alert">
              {error} Please refresh the page to try again.
            </div>
          )}

          {!data && !error && (
            <div className="unit-grid">
              {[0, 1, 2, 3].map((key) => (
                <div className="unit-card unit-card--skeleton" key={key}>
                  <div className="unit-card__media skeleton" />
                  <div className="unit-card__body">
                    <div className="skeleton skeleton--line" />
                    <div className="skeleton skeleton--line skeleton--short" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {data && (
            <div className="unit-grid">
              {units.map((unit, index) => (
                <UnitCard key={unit.id} unit={unit} index={index} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section section--dark experience" id="experience">
        <div className="section__inner">
          <div className="experience__head">
            <p className="eyebrow">The 360° experience</p>
            <h2>
              Step inside
              <br />
              before you arrive.
            </h2>
            <p className="lede">
              Every residence has been photographed as a true equirectangular panorama, room by room.
              Drag to look around, pinch or scroll to zoom, and move between rooms without leaving the
              fullscreen viewer.
            </p>
            {featured && (
              <Link className="btn btn--gold" to={`/residences/${featured.id}`}>
                Explore {featured.name}
              </Link>
            )}
          </div>

          <div className="experience__steps">
            <article>
              <span className="experience__num">01</span>
              <h3>Select a residence</h3>
              <p>Compare apartment numbers, room types, nightly rates and live availability.</p>
            </article>
            <article>
              <span className="experience__num">02</span>
              <h3>Open the 360° tour</h3>
              <p>A fullscreen viewer with drag, touch, zoom and fullscreen controls on every device.</p>
            </article>
            <article>
              <span className="experience__num">03</span>
              <h3>Move room to room</h3>
              <p>Walk from the salon to the terrace and back, then reserve the dates you want.</p>
            </article>
          </div>

          {featured && (
            <div className="experience__preview">
              {featured.rooms.slice(0, 4).map((room) => (
                <figure key={room.id}>
                  <img src={room.pano} alt={`${room.name} panorama preview`} loading="lazy" />
                  <figcaption>
                    <span>{room.name}</span>
                    <span className="pill">360°</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section gallery-band">
        <div className="section__inner">
          <div className="section__head">
            <div>
              <p className="eyebrow">Interiors</p>
              <h2>Considered in every detail.</h2>
            </div>
            <p className="section__note">
              Limestone, smoked oak and patinated brass — with light that moves through the rooms all
              afternoon.
            </p>
          </div>
          <div className="gallery-band__grid">
            <img src="/media/photos/1615529182904-14819c35db37.jpg" alt="Living room with olive sofa" loading="lazy" />
            <img src="/media/photos/1600585152220-90363fe7e115.jpg" alt="Kitchen with marble island" loading="lazy" />
            <img src="/media/photos/1620626011761-996317b8d101.jpg" alt="Bathroom with freestanding tub" loading="lazy" />
            <img src="/media/photos/1507652313519-d4e9174996dd.jpg" alt="Spa bathroom detail" loading="lazy" />
            <img src="/media/photos/1616594039964-ae9021a400a0.jpg" alt="Principal bedroom" loading="lazy" />
            <img src="/media/photos/1560448204-e02f11c3d0e2.jpg" alt="Living room with harbour windows" loading="lazy" />
          </div>
        </div>
      </section>

      <section className="cta-band">
        <div className="cta-band__inner">
          <p className="eyebrow">Reservations</p>
          <h2>Your stay begins with a look inside.</h2>
          <p>
            Choose a residence, check the dates, and confirm in a few steps. Our residence team will
            prepare the apartment before you arrive.
          </p>
          <a className="btn btn--gold" href="#residences">
            Explore and reserve
          </a>
        </div>
      </section>

      {tour && (
        <PanoViewer
          unit={tour.unit}
          initialRoomId={tour.roomId}
          demo={tour.demo}
          onClose={() => setTour(null)}
        />
      )}
      {tourLoading && (
        <p className="hero3d__tour-note" role="status">Opening the residence…</p>
      )}
      {tourError && (
        <p className="hero3d__tour-note hero3d__tour-note--error" role="alert">{tourError}</p>
      )}

      <Footer />
    </div>
  );
}
