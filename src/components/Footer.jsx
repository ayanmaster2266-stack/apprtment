import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer" id="contact">
      <div className="footer__top">
        <div className="footer__brand">
          <div className="brand brand--footer">
            <span className="brand__mark" aria-hidden="true" />
            <span className="brand__word">LUXESTAY</span>
          </div>
          <p>
            Marina Residences
            <br />
            1 Harbour Crescent, Marina District
          </p>
          <p className="footer__contact">
            <a href="tel:+15550142200">+1 555 014 2200</a>
            <br />
            <a href="mailto:residences@luxestay.example">residences@luxestay.example</a>
          </p>
        </div>

        <div className="footer__col">
          <h4>Collection</h4>
          <Link to="/residences/ph-1204">Grand Penthouse</Link>
          <Link to="/residences/s-903">Sky Suite</Link>
          <Link to="/residences/r-702">Garden Residence</Link>
          <Link to="/residences/l-305">Atelier Loft</Link>
        </div>

        <div className="footer__col">
          <h4>Experience</h4>
          <a href="/#experience">360° tours</a>
          <a href="/#building">The building</a>
          <a href="/#residences">Availability</a>
          <a href="/#contact">Concierge</a>
        </div>

        <div className="footer__col footer__col--wide">
          <h4>Reservations</h4>
          <p>
            Our residence team replies within one business day. Every stay includes daily housekeeping,
            a welcome provision and 24-hour building concierge.
          </p>
          <a className="btn btn--outline btn--sm" href="mailto:residences@luxestay.example">
            Speak to the residence team
          </a>
        </div>
      </div>

      <div className="footer__bottom">
        <span>© {new Date().getFullYear()} LuxeStay Residences. All rights reserved.</span>
        <span className="footer__note">
          Panoramic photography captured on location · equirectangular 360° imagery
        </span>
      </div>
    </footer>
  );
}
