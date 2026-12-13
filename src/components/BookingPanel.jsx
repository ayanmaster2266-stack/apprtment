import { useCallback, useEffect, useMemo, useState } from 'react';
import { createBooking, fetchAvailability, money, shortDate, isoToday, addDays } from '../api.js';

export default function BookingPanel({ unit }) {
  const today = useMemo(() => isoToday(), []);
  const [checkIn, setCheckIn] = useState(() => addDays(today, 7));
  const [checkOut, setCheckOut] = useState(() => addDays(today, 10));
  const [guests, setGuests] = useState(2);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [availability, setAvailability] = useState({ state: 'checking', message: '' });
  const [quote, setQuote] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [booking, setBooking] = useState(null);

  const isReserved = unit.status === 'reserved';

  useEffect(() => {
    if (isReserved) {
      setAvailability({
        state: 'unavailable',
        message: 'This residence is held on a long-term agreement.',
      });
      setQuote(null);
      return undefined;
    }

    const controller = new AbortController();
    setAvailability({ state: 'checking', message: 'Checking availability…' });

    const timer = setTimeout(() => {
      fetchAvailability(unit.id, checkIn, checkOut, controller.signal)
        .then((result) => {
          setAvailability({
            state: result.available ? 'available' : 'unavailable',
            message: result.message,
          });
          setQuote(result.quote);
        })
        .catch((error) => {
          if (error.name === 'AbortError') return;
          setAvailability({ state: 'error', message: error.message });
          setQuote(null);
        });
    }, 260);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [unit.id, checkIn, checkOut, isReserved]);

  const onCheckIn = (value) => {
    setCheckIn(value);
    if (value && checkOut <= value) {
      setCheckOut(addDays(value, Math.max(2, 1)));
    }
  };

  const submit = useCallback(
    async (event) => {
      event.preventDefault();
      setFormError('');
      if (name.trim().length < 2) {
        setFormError('Enter the guest name for this reservation.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
        setFormError('Enter a valid email address.');
        return;
      }
      setSubmitting(true);
      try {
        const result = await createBooking({
          unitId: unit.id,
          checkIn,
          checkOut,
          guests,
          name: name.trim(),
          email: email.trim(),
        });
        setBooking(result.booking);
        setQuote(result.booking.quote);
      } catch (error) {
        setFormError(error.message);
        if (error.code) {
          setAvailability({ state: 'unavailable', message: error.message });
        }
      } finally {
        setSubmitting(false);
      }
    },
    [checkIn, checkOut, email, guests, name, unit.id],
  );

  if (booking) {
    return (
      <aside className="booking booking--confirmed" aria-live="polite">
        <div className="booking__confirmed-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M4 12.5l5 5L20 6.5" />
          </svg>
        </div>
        <p className="eyebrow">Reservation confirmed</p>
        <h3>{unit.name}</h3>
        <p className="booking__reference">
          Reference <strong>{booking.reference}</strong>
        </p>
        <dl className="summary">
          <div>
            <dt>Apartment</dt>
            <dd>{unit.number}</dd>
          </div>
          <div>
            <dt>Check-in</dt>
            <dd>{shortDate(booking.checkIn)}</dd>
          </div>
          <div>
            <dt>Check-out</dt>
            <dd>{shortDate(booking.checkOut)}</dd>
          </div>
          <div>
            <dt>Guests</dt>
            <dd>
              {booking.guests} {booking.guests === 1 ? 'guest' : 'guests'}
            </dd>
          </div>
          <div>
            <dt>Nights</dt>
            <dd>{booking.nights}</dd>
          </div>
          <div className="summary__total">
            <dt>Total</dt>
            <dd>{money(booking.quote.total)}</dd>
          </div>
        </dl>
        <p className="booking__note">
          A copy of this reservation is held by the residence team. We will contact {booking.email} to
          arrange arrival details. Keep your reference to hand.
        </p>
        <button
          type="button"
          className="btn btn--outline btn--full"
          onClick={() => {
            setBooking(null);
            setName('');
            setEmail('');
          }}
        >
          Reserve another stay
        </button>
      </aside>
    );
  }

  return (
    <aside className="booking" aria-label="Reservation">
      <div className="booking__head">
        <div>
          <span className="booking__price">{money(unit.pricePerNight)}</span>
          <span className="booking__unit">per night · {unit.number}</span>
        </div>
        <span className={`badge badge--${unit.status}`}>{unit.status === 'reserved' ? 'Reserved' : 'Available'}</span>
      </div>

      <form onSubmit={submit} className="booking__form">
        <div className="field-grid">
          <label className="field">
            <span>Check-in</span>
            <input
              type="date"
              value={checkIn}
              min={today}
              onChange={(event) => onCheckIn(event.target.value)}
              required
            />
          </label>
          <label className="field">
            <span>Check-out</span>
            <input
              type="date"
              value={checkOut}
              min={addDays(checkIn || today, 1)}
              onChange={(event) => setCheckOut(event.target.value)}
              required
            />
          </label>
        </div>

        <label className="field">
          <span>Guests</span>
          <select value={guests} onChange={(event) => setGuests(Number(event.target.value))}>
            {Array.from({ length: unit.sleeps }, (_, index) => index + 1).map((count) => (
              <option key={count} value={count}>
                {count} {count === 1 ? 'guest' : 'guests'} · sleeps {unit.sleeps}
              </option>
            ))}
          </select>
        </label>

        <div className={`availability availability--${availability.state}`} role="status">
          <span className="availability__dot" />
          <span>{availability.message || 'Select your dates.'}</span>
        </div>

        <div className="booking__summary">
          {quote && quote.nights > 0 ? (
            <dl className="summary">
              <div>
                <dt>
                  {money(quote.nightlyRate)} × {quote.nights} {quote.nights === 1 ? 'night' : 'nights'}
                </dt>
                <dd>{money(quote.subtotal)}</dd>
              </div>
              <div>
                <dt>Housekeeping</dt>
                <dd>{money(quote.cleaning)}</dd>
              </div>
              <div>
                <dt>Service</dt>
                <dd>{money(quote.service)}</dd>
              </div>
              <div>
                <dt>Taxes</dt>
                <dd>{money(quote.taxes)}</dd>
              </div>
              <div className="summary__total">
                <dt>Total</dt>
                <dd>{money(quote.total)}</dd>
              </div>
            </dl>
          ) : (
            <p className="booking__placeholder">
              {availability.state === 'checking'
                ? 'Preparing your summary…'
                : 'Choose valid dates to see the full summary.'}
            </p>
          )}
        </div>

        <div className="booking__guest">
          <label className="field">
            <span>Guest name</span>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Full name"
              autoComplete="name"
              required
            />
          </label>
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </label>
        </div>

        {formError && (
          <p className="booking__error" role="alert">
            {formError}
          </p>
        )}

        <button
          type="submit"
          className="btn btn--gold btn--full"
          disabled={availability.state !== 'available' || submitting}
        >
          {submitting ? 'Confirming…' : 'Confirm booking'}
        </button>

        <p className="booking__fineprint">
          No payment is taken now. A residence manager confirms arrival details by email within one
          business day.
        </p>
      </form>
    </aside>
  );
}
