import { Router } from 'express';
import type { Request, Response } from 'express';
import {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
  assignSkill,
  unassignSkill,
  bulkAssign,
} from '../services/project-store.js';

const router = Router();

// GET /api/projects — list all projects
router.get('/', async (_req: Request, res: Response) => {
  try {
    const projects = await getProjects();
    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// POST /api/projects — create a new project
router.post('/', async (req: Request, res: Response) => {
  try {
    const { id, name, description } = req.body;
    if (!id || !name) {
      res.status(400).json({ error: 'id and name are required' });
      return;
    }
    const project = await createProject(id, name, description || '');
    res.status(201).json(project);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// PUT /api/projects/:id — update a project
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const project = await updateProject(req.params.id as string, req.body);
    res.json(project);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// DELETE /api/projects/:id — delete a project
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    await deleteProject(req.params.id as string);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// POST /api/projects/:id/assign — assign skill(s) to a project
router.post('/:id/assign', async (req: Request, res: Response) => {
  try {
    const projectId = req.params.id as string;
    const { skillId, skillIds } = req.body;

    if (skillIds && Array.isArray(skillIds)) {
      await bulkAssign(skillIds, projectId);
    } else if (skillId) {
      await assignSkill(skillId, projectId);
    } else {
      res.status(400).json({ error: 'skillId or skillIds required' });
      return;
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// POST /api/projects/unassign — remove skill from its project
router.post('/unassign', async (req: Request, res: Response) => {
  try {
    const { skillId } = req.body;
    if (!skillId) {
      res.status(400).json({ error: 'skillId required' });
      return;
    }
    await unassignSkill(skillId);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

export default router;
