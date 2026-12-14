import { Router } from 'express';
import { z } from 'zod';
import { optionalAuth, requireAuth } from '../../middleware/auth.js';
import { ProjectModel } from '../../models/Project.js';
import { ProjectProgressModel } from '../../models/ProjectProgress.js';
import { AppError, sendSuccess } from '../../utils/apiResponse.js';
import { decryptSensitive, encryptSensitive } from '../../utils/crypto.js';

export const projectsRouter = Router();

const updateProjectProgressSchema = z.object({
  status: z.enum(['not_started', 'in_progress', 'completed']).optional(),
  completedCriteria: z.array(z.string()).optional(),
  notes: z.string().max(5000).optional(),
  repoUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (val) => val === '' || val.startsWith('https://') || val.startsWith('http://'),
      'يجب أن يبدأ الرابط بـ http:// أو https://',
    )
    .optional(),
});

projectsRouter.get('/', optionalAuth, async (req, res, next) => {
  try {
    const projects = await ProjectModel.find({ status: 'published' })
      .sort({ order: 1 })
      .lean();

    const progressMap = new Map<
      string,
      {
        status: string;
        completedCriteria: string[];
        notes: string;
        repoUrl: string;
      }
    >();

    if (req.user) {
      const rows = await ProjectProgressModel.find({
        userId: req.user._id,
      }).lean();
      for (const r of rows) {
        progressMap.set(String(r.projectId), {
          status: r.status,
          completedCriteria: r.completedCriteria,
          notes: decryptSensitive(r.notes),
          repoUrl: r.repoUrl,
        });
      }
    }

    sendSuccess(res, {
      projects: projects.map((p) => {
        const prog = progressMap.get(String(p._id));
        return {
          id: String(p._id),
          itemNumber: p.itemNumber,
          order: p.order,
          title: p.title,
          slug: p.slug,
          description: p.description,
          goalAr: p.goalAr,
          skills: p.skills,
          requirements: p.requirements,
          suggestedSteps: p.suggestedSteps,
          acceptanceCriteria: p.acceptanceCriteria,
          starterCode: p.starterCode,
          progress: prog ?? {
            status: 'not_started',
            completedCriteria: [],
            notes: '',
            repoUrl: '',
          },
        };
      }),
    });
  } catch (err) {
    next(err);
  }
});

projectsRouter.get('/:slug', requireAuth, async (req, res, next) => {
  try {
    const slug = String(req.params.slug ?? '').toLowerCase();
    const project = await ProjectModel.findOne({
      slug,
      status: 'published',
    }).lean();

    if (!project) {
      throw new AppError(404, 'PROJECT_NOT_FOUND', 'المشروع غير موجود');
    }

    const prog = await ProjectProgressModel.findOne({
      userId: req.user!._id,
      projectId: project._id,
    }).lean();

    sendSuccess(res, {
      project: {
        id: String(project._id),
        itemNumber: project.itemNumber,
        order: project.order,
        title: project.title,
        slug: project.slug,
        description: project.description,
        goalAr: project.goalAr,
        skills: project.skills,
        requirements: project.requirements,
        suggestedSteps: project.suggestedSteps,
        acceptanceCriteria: project.acceptanceCriteria,
        starterCode: project.starterCode,
        progress: prog
          ? {
              status: prog.status,
              completedCriteria: prog.completedCriteria,
              notes: decryptSensitive(prog.notes),
              repoUrl: prog.repoUrl,
            }
          : {
              status: 'not_started',
              completedCriteria: [],
              notes: '',
              repoUrl: '',
            },
      },
    });
  } catch (err) {
    next(err);
  }
});

projectsRouter.patch(
  '/:slug/progress',
  requireAuth,
  async (req, res, next) => {
    try {
      const body = updateProjectProgressSchema.parse(req.body);
      const slug = String(req.params.slug ?? '').toLowerCase();
      const project = await ProjectModel.findOne({
        slug,
        status: 'published',
      });

      if (!project) {
        throw new AppError(404, 'PROJECT_NOT_FOUND', 'المشروع غير موجود');
      }

      let prog = await ProjectProgressModel.findOne({
        userId: req.user!._id,
        projectId: project._id,
      });

      if (!prog) {
        prog = new ProjectProgressModel({
          userId: req.user!._id,
          projectId: project._id,
        });
      }

      if (body.status !== undefined) prog.status = body.status;
      if (body.completedCriteria !== undefined) {
        prog.completedCriteria = body.completedCriteria;
      }
      if (body.notes !== undefined) prog.notes = encryptSensitive(body.notes);
      if (body.repoUrl !== undefined) prog.repoUrl = body.repoUrl;

      await prog.save();

      sendSuccess(res, {
        progress: {
          status: prog.status,
          completedCriteria: prog.completedCriteria,
          notes: decryptSensitive(prog.notes),
          repoUrl: prog.repoUrl,
        },
      });
    } catch (err) {
      next(err);
    }
  },
);
