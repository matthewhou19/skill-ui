import express from 'express';
import cors from 'cors';
import skillsRouter from './routes/skills.js';
import projectsRouter from './routes/projects.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

// API routes
app.use('/api/skills', skillsRouter);
app.use('/api/projects', projectsRouter);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Skill UI server running on http://localhost:${PORT}`);
});
