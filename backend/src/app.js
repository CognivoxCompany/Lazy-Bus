const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const env = require('./config/env');
const routes = require('./routes');
const webhooks = require('./controllers/webhook.controller');
const { globalLimiter } = require('./middlewares/rateLimit.middleware');
const { notFound, errorHandler } = require('./middlewares/error.middleware');

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', Number(process.env.TRUST_PROXY || 0));

app.use(helmet());
app.use(
  cors({
    origin(origin, cb) {
      // Non-browser clients (mobile app, Postman, server-to-server) send no Origin header.
      if (!origin) return cb(null, true);
      if (env.corsOrigins.includes(origin)) return cb(null, true);
      // Local development: any localhost port (a second Vite server picks 5174, 5175, ...).
      if (!env.isProduction && /^http:\/\/(localhost|127\.0\.0\.1):\d{2,5}$/.test(origin)) return cb(null, true);
      return cb(new Error('CORS: origin not allowed'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  })
);
app.get('/', (req, res) => res.json({ success: true, message: 'LazyBus API is running' }));
// Razorpay webhook: needs the raw body to check its signature, so it is mounted before express.json.
app.post('/api/payments/razorpay/webhook', express.raw({ type: '*/*', limit: '100kb' }), webhooks.razorpay);
// Legal pages can be long; only that one admin route accepts a bigger body.
app.use('/api/admin/content/pages', express.json({ limit: '200kb' }));
app.use(express.json({ limit: '20kb' }));
// Log method/path/status only – never bodies or Authorization headers.
app.use(morgan(env.isProduction ? 'combined' : 'dev', { skip: () => env.nodeEnv === 'test' }));
app.use('/api', globalLimiter, routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
