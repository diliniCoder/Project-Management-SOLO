import express from 'express';
import 'dotenv/config';
import cors from 'cors';
import { clerkMiddleware } from '@clerk/express'
import { prisma } from './config/prisma.js';
import { serve } from "inngest/express";
import { inngest, functions } from "./inngest/index.js"
import { protect } from './middlewares/authMiddleware.js';
import commentRouter from './routes/commentRouter.js';
import workspaceRouter from './routes/workspaceRoutes.js';
import projectRouter from './routes/projectRoutes.js';
import taskRouter from './routes/taskRoutes.js';

const app = express();

const allowedOrigins = new Set([
  process.env.CLIENT_URL,
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5173'
].filter(Boolean));

app.disable('x-powered-by');
app.locals.prisma = prisma;
app.use(express.json());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error('Not allowed by CORS'));
    },
    credentials: true
  })
);
app.use(clerkMiddleware());
app.get('/', (req, res) => res.send('Server is live!'));
app.use("/api/inngest", serve({ client: inngest, functions }));

// Routes
app.use("/api/workspaces",protect, workspaceRouter)
app.use("/api/projects", protect, projectRouter)
app.use("/api/tasks", protect, taskRouter)
app.use("/api/comments", protect, commentRouter)


const PORT = process.env.PORT || 5000;

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
