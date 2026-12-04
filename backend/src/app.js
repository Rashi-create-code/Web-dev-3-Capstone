const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const env = require('./config/env');
const routes = require('./routes');
const requestLogger = require('./middleware/requestLogger');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/error');
const { sendSuccess } = require('./utils/response');

const app = express();

// Render / Vercel sit behind a proxy: needed for correct client IPs (rate limiting)
app.set('trust proxy', 1);

// CLIENT_ORIGIN may be '*' or a comma-separated list of allowed origins
const allowedOrigins =
  env.CLIENT_ORIGIN === '*'
    ? true
    : env.CLIENT_ORIGIN.split(',').map((o) => o.trim().replace(/\/$/, ''));

// Security middleware
app.use(helmet());
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true
  })
);

// Body and cookie parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Request logging
if (env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}
app.use(requestLogger);

// Root status endpoint
app.get('/', (req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'E-Commerce API is running',
    data: {
      health: '/health',
      api: '/api/v1'
    }
  });
});

// Root health check endpoint
app.get('/health', (req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'API is healthy',
    data: {
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      environment: env.NODE_ENV
    }
  });
});

// API version 1 router
app.use('/api/v1', routes);

// 404 handler
app.use(notFound);

// Centralized error handler
app.use(errorHandler);

module.exports = app;