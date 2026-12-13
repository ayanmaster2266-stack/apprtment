import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

export default function Nav({ variant = 'overlay' }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const section = (hash) => (location.pathname === '/' ? `#${hash}` : `/#${hash}`);

  return (
    <header className={`nav ${variant === 'solid' ? 'nav--solid' : ''} ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="nav__inner">
        <Link to="/" className="brand" aria-label="LuxeStay home">
          <span className="brand__mark" aria-hidden="true" />
          <span className="brand__word">LUXESTAY</span>
        </Link>

        <nav className={`nav__links ${open ? 'is-open' : ''}`} aria-label="Primary">
          <a href={section('building')} onClick={() => setOpen(false)}>
            The Building
          </a>
          <a href={section('residences')} onClick={() => setOpen(false)}>
            Residences
          </a>
          <a href={section('experience')} onClick={() => setOpen(false)}>
            360° Experience
          </a>
          <a href={section('contact')} onClick={() => setOpen(false)}>
            Contact
          </a>
        </nav>

        <div className="nav__actions">
          <a className="btn btn--gold btn--sm" href={section('residences')}>
            Reserve
          </a>
          <button
            type="button"
            className={`nav__toggle ${open ? 'is-open' : ''}`}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            <span />
            <span />
          </button>
        </div>
      </div>
    </header>
  );
}
