const mongoose = require('mongoose');
const env = require('./config/env');
const { connectDB } = require('./config/db');
const app = require('./app');
const User = require('./models/User');
const Otp = require('./models/Otp');
const Session = require('./models/Session');
const SeatHold = require('./models/SeatHold');
const Checkout = require('./models/Checkout');
const Notification = require('./models/Notification');
const Feedback = require('./models/Feedback');
const Rating = require('./models/Rating');
const Referral = require('./models/Referral');

async function start() {
  // Listen first: hosts like Hostinger require listen() within a few seconds.
  // Mongoose buffers queries until the DB connection below is ready.
  const server = app.listen(env.port, () => console.log(`[server] LazyBus API listening on port ${env.port} (${env.nodeEnv})`));

  await connectDB(mongoose);
  console.log('[db] MongoDB connected');
  await Promise.all([User.syncIndexes(), Otp.syncIndexes(), Session.syncIndexes(), SeatHold.syncIndexes(), Checkout.syncIndexes(), Notification.syncIndexes(),
    Feedback.syncIndexes(), Rating.syncIndexes(), Referral.syncIndexes(), require('./models/ReferralCode').syncIndexes()]);
  console.log('[db] Auth indexes synced');

  // Unpaid online checkouts give their seats back after the payment window.
  const { expireStale } = require('./services/checkout.service');
  const sweep = () => expireStale()
    .then((n) => n && console.log(`[checkout] released ${n} unpaid checkout(s)`))
    .catch((e) => console.error('[checkout] sweep failed:', e.message));
  setInterval(sweep, 60 * 1000).unref();
  sweep();

  const shutdown = (sig) => {
    console.log(`[server] ${sig} received, shutting down`);
    server.close(() => mongoose.connection.close(false).then(() => process.exit(0)));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('[server] Failed to start:', err.message);
  process.exit(1);
});
