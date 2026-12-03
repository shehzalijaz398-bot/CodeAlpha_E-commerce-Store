const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');

const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const newsletterRoutes = require('./routes/newsletterRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();
const activePort = Number(process.env.PORT) || 5001;
const localPortOrigins = [
  `http://localhost:${activePort}`,
  `http://127.0.0.1:${activePort}`,
  'http://localhost:5001',
  'http://127.0.0.1:5001',
];

// Security headers — allows Lucide CDN, Google Fonts, Unsplash images,
// and localhost API calls from any configured port or Live Server.
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", 'https://unpkg.com', "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: [
          "'self'",
          'data:',
          'blob:',
          'https://images.unsplash.com',
          ...localPortOrigins,
        ],
        connectSrc: [
          "'self'",
          ...localPortOrigins,
          'http://localhost:5500',
          'http://127.0.0.1:5500',
          'http://localhost:3000',
          'http://localhost:5173',
          'http://localhost:8080',
        ],
        workerSrc: ["'self'", 'blob:'],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

// CORS configuration — supports credentials across localhost / Live Server dev origins
app.use(
  cors({
    origin: true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Body and cookie parsers
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());

// Serve static frontend files
const publicDir = path.join(__dirname, '..', 'public');
app.use(express.static(publicDir));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/newsletter', newsletterRoutes);

// Error handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;
