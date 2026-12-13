import { createApp } from './app.js';
import { seedDemoBookings } from './seed.js';

const PORT = Number(process.env.PORT) || 3000;

seedDemoBookings();

const app = createApp();

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`[luxestay] listening on http://0.0.0.0:${PORT}`);
});

function shutdown(signal) {
  console.log(`[luxestay] ${signal} received, closing server`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 8000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
