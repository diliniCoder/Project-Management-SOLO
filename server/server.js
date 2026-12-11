import express from 'express';
import 'dotenv/config';
import cors from 'cors';
import { clerkMiddleware } from '@clerk/express';
import { serve } from 'inngest/express';
import { inngest, functions } from './inngest/index.js';
import { protect } from './middlewares/authMiddleware.js';
import { errorHandler, notFound } from './lib/errors.js';
import commentRouter from './routes/commentRouter.js';
import workspaceRouter from './routes/workspaceRoutes.js';
import projectRouter from './routes/projectRoutes.js';
import taskRouter from './routes/taskRoutes.js';
import planRouter from './routes/planRoutes.js';

const app = express();

const allowedOrigins = new Set([
  process.env.CLIENT_URL,
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
].filter(Boolean));

app.disable('x-powered-by');
app.set('trust proxy', 1); // behind Vercel's proxy

// Basic security headers (an API only returns JSON, so it is never framed or sniffed).
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
  });
  next();
});

app.use(express.json({ limit: '1mb' }));
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) return callback(null, true);
      callback(Object.assign(new Error('This origin is not allowed'), { status: 403 }));
    },
    credentials: true,
  })
);
app.use(clerkMiddleware());

app.get('/', (req, res) => res.send('Server is live!'));
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/inngest', serve({ client: inngest, functions }));

app.use('/api/workspaces', protect, workspaceRouter);
app.use('/api/projects', protect, projectRouter);
app.use('/api/tasks', protect, taskRouter);
app.use('/api/comments', protect, commentRouter);
app.use('/api/plan', protect, planRouter);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

export default app;
