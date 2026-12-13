async function request(path, options) {
  const res = await fetch(path, options);
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  if (!res.ok) {
    const error = new Error(body?.error?.message || 'Something went wrong. Please try again.');
    error.code = body?.error?.code || 'request_failed';
    error.status = res.status;
    throw error;
  }
  return body;
}

export function fetchCollection() {
  return request('/api/units');
}

export function fetchUnit(id) {
  return request(`/api/units/${encodeURIComponent(id)}`);
}

export function fetchAvailability(id, checkIn, checkOut, signal) {
  const params = new URLSearchParams({ checkIn, checkOut });
  return request(`/api/units/${encodeURIComponent(id)}/availability?${params}`, { signal });
}

export function createBooking(payload) {
  return request('/api/bookings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export const money = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

export const shortDate = (iso) => {
  if (!iso) return '—';
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
};

export const isoToday = () => new Date().toISOString().slice(0, 10);

export const addDays = (iso, days) => {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};
