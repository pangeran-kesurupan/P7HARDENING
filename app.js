require('dotenv').config();

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const fs = require('fs');
const path = require('path');

const booksRoutes = require('./routes/booksRoutes');
const booksController = require('./controllers/booksController');

const app = express();

// Middleware dasar
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// === SECURITY: Helmet ===
app.use(helmet());

// === SECURITY: CORS ===
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "*",
  })
);

// === SECURITY: Rate Limiting ===
const limiter = rateLimit({
  windowMs: (parseInt(process.env.RATE_WINDOW_MINUTES) || 15) * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT) || 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: "fail",
    message: "Terlalu banyak permintaan, coba lagi nanti."
  }
});
app.use(limiter);

// === LOGGING ke file ===
const logDir = path.join(__dirname, "logs");
if (!fs.existsSync(logDir)) fs.mkdirSync(logDir);

const accessLogStream = fs.createWriteStream(path.join(logDir, "access.log"), {
  flags: "a",
});

app.use(morgan("combined", { stream: accessLogStream }));
app.use(morgan("dev")); // console

// === ROUTES ===
app.use('/api/books', booksRoutes);
app.get('/api/info', booksController.getInfo);

// === OBSERVABILITY: HEALTH CHECK ===
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: "ok",
    environment: process.env.NODE_ENV || "development",
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// === OBSERVABILITY: METRICS ===
app.get('/api/metrics', (req, res) => {
  res.status(200).json({
    pid: process.pid,
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    timestamp: new Date().toISOString()
  });
});

// === ERROR TEST ROUTE ===
app.get('/api/error-test', () => {
  throw new Error("Testing Global Error Handler");
});

// === GLOBAL ERROR HANDLER ===
const errorHandler = require('./middlewares/errorHandler');
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server berjalan di port ${PORT}`);
});
