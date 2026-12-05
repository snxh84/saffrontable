import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { connectDB } from './config/db.js';
import { seedIfEmpty } from './seeds/seed.js';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/error.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5050;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

/* ------------------------- Security & parsing ------------------------- */
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, contentSecurityPolicy: false }));
app.use(cors({ origin: [CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'], credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser(process.env.COOKIE_SECRET || 'saffron_cookie_secret'));
if (process.env.NODE_ENV !== 'test') app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

/* ------------------------------ Rate limiting ------------------------------ */
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
});
app.use('/api', globalLimiter);

/* --------------------------------- Static --------------------------------- */
app.use('/uploads', express.static(path.join(__dirname, '../uploads'), { maxAge: '7d' }));
app.use(express.static(path.join(__dirname, '../../client/dist')));

/* --------------------------------- Routes --------------------------------- */
app.use('/api', routes);

/* -------------------------------- SPA fallback ------------------------------ */
app.get(/^(?!\/api|\/uploads).*/, (req, res, next) => {
  if (req.method !== 'GET') return next();
  const index = path.join(__dirname, '../../client/dist/index.html');
  res.sendFile(index, (err) => err && next());
});

app.use(notFound);
app.use(errorHandler);

/* ---------------------------------- Boot ---------------------------------- */
const start = async () => {
  try {
    await connectDB();
    try {
      const result = await seedIfEmpty();
      if (result?.seeded) console.log('  ✦ Demo data seeded — admin@saffrontable.in / Admin@123');
    } catch (err) {
      console.error('  ⚠ Auto-seed skipped:', err.message);
    }
    app.listen(PORT, () => {
      console.log(`\n  ✦ The Saffron Table API running on http://localhost:${PORT}`);
      console.log(`  ✦ Environment: ${process.env.NODE_ENV || 'development'}\n`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
};

start();
