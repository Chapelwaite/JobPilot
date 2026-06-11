import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';

import env from './config/env.js';
import { apiLimiter } from './middleware/rateLimitMiddleware.js';
import errorHandler, { notFound } from './middleware/errorHandler.js';

import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import applicationRoutes from './routes/applications.routes.js';
import companyRoutes from './routes/companies.routes.js';
import contactRoutes from './routes/contacts.routes.js';
import interviewRoutes from './routes/interviews.routes.js';
import taskRoutes from './routes/tasks.routes.js';
import noteRoutes from './routes/notes.routes.js';
import cvVersionRoutes from './routes/cvVersions.routes.js';
import analyticsRoutes from './routes/analytics.routes.js';
import reportRoutes from './routes/reports.routes.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: '1mb' }));

if (env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api', apiLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/interviews', interviewRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/cv-versions', cvVersionRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/reports', reportRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
