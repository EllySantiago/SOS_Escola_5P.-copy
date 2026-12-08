import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import swaggerDocument from './swagger.json';

import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import denunciaRoutes from './routes/denuncia.routes';
import { protectCookieSession } from './middlewares/csrf.middleware';
import { createRateLimiter } from './middlewares/rateLimit.middleware';
import { prisma } from './lib/prisma';
import { redisPing } from './lib/redis';

const app = express();
app.set('trust proxy', 1);
app.use(helmet());

const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:8081',
  'http://localhost:8082',
];



if (process.env.FRONTEND_URL) {
  process.env.FRONTEND_URL.split(',').forEach((url) => {
    allowedOrigins.push(url.trim());

    allowedOrigins.push(url.trim().replace(/\/$/, ''));
  });
}

const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {

    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS: origin '${origin}' not allowed`));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'X-Client-Platform',
    'X-CSRF-Protection',
    'Accept',
    'Origin',
  ],
  credentials: true,
  optionsSuccessStatus: 200,
};


app.options('*', cors(corsOptions));
app.use(cors(corsOptions));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use(cookieParser());
app.use(protectCookieSession);
app.use(createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 300,
  keyPrefix: 'global',
}));

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

app.get('/health', (req, res) => {
  Promise.all([
    prisma.$queryRaw`SELECT 1`,
  ]).then(async () => {
    const redisHealthy = typeof redisPing === 'function' ? await redisPing() : false;
    if (!redisHealthy) {
      return res.status(200).json({
        status: 'degraded',
        database: 'ok',
        redis: 'unavailable',
      });
    }
    return res.status(200).json({
      status: 'ok',
      database: 'ok',
      redis: 'ok',
    });
  }).catch(() => {
    return res.status(503).json({
      status: 'unavailable',
      database: 'unavailable',
    });
  });
});

app.use('/auth', authRoutes);
app.use('/users', userRoutes);
app.use('/denuncias', denunciaRoutes);

export default app;
