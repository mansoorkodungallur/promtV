import { Router } from 'express';
import prisma from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';
import { PromptVisibility } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.get('/', async (req: AuthRequest, res) => {
  try {
    const {
      search,
      folderId,
      tags,
      visibility,
      isStarred,
      isTemplate,
      sortBy = 'updatedAt',
      order = 'desc',
      page = '1',
      limit = '20',
    } = req.query;

    const where: any = {
      OR: [
        { userId: req.user.id },
        { visibility: 'PUBLIC' },
      ],
    };

    if (search) {
      where.AND = [
        {
          OR: [
            { title: { contains: search as string, mode: 'insensitive' } },
            { description: { contains: search as string, mode: 'insensitive' } },
            { content: { contains: search as string, mode: 'insensitive' } },
          ],
        },
      ];
    }

    if (folderId) where.folderId = folderId;
    if (tags) where.tags = { hasSome: (tags as string).split(',') };
    if (visibility) where.visibility = visibility;
    if (isStarred === 'true') where.isStarred = true;
    if (isTemplate === 'true') where.isTemplate = true;

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const [prompts, total] = await Promise.all([
      prisma.prompt.findMany({
        where,
        include: {
          folder: true,
          _count: {
            select: { outputs: true, versions: true },
          },
        },
        orderBy: { [sortBy as string]: order },
        skip,
        take: limitNum,
      }),
      prisma.prompt.count({ where }),
    ]);

    res.json({
      prompts,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Failed to fetch prompts:', error);
    res.status(500).json({ error: 'Failed to fetch prompts' });
  }
});

router.get('/templates', async (req: AuthRequest, res) => {
  try {
    const templates = await prisma.prompt.findMany({
      where: {
        isTemplate: true,
        visibility: 'PUBLIC',
      },
      include: {
        user: {
          select: { name: true, avatarUrl: true },
        },
      },
      orderBy: { usageCount: 'desc' },
    });

    res.json({ templates });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch templates' });
  }
});

router.get('/:id', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    const prompt = await prisma.prompt.findFirst({
      where: {
        id,
        OR: [
          { userId: req.user.id },
          { visibility: 'PUBLIC' },
        ],
      },
      include: {
        folder: true,
        versions: {
          orderBy: { versionNumber: 'desc' },
          take: 10,
        },
        _count: {
          select: { outputs: true },
        },
      },
    });

    if (!prompt) {
      return res.status(404).json({ error: 'Prompt not found' });
    }

    res.json({ prompt });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch prompt' });
  }
});

router.post('/', async (req: AuthRequest, res) => {
  try {
    const {
      title,
      content,
      description,
      variables,
      tags,
      visibility,
      modelRecommendation,
      folderId,
      isTemplate,
    } = req.body;

    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required' });
    }

    const promptCount = await prisma.prompt.count({
      where: { userId: req.user.id },
    });

    if (req.user.role === 'FREE' && promptCount >= 50) {
      return res.status(403).json({ error: 'Free users are limited to 50 prompts. Upgrade to Pro for unlimited prompts.' });
    }

    const prompt = await prisma.prompt.create({
      data: {
        userId: req.user.id,
        title,
        content,
        description,
        variables: variables || [],
        tags: tags || [],
        visibility: visibility || 'PRIVATE',
        modelRecommendation,
        folderId,
        isTemplate: isTemplate || false,
      },
    });

    await prisma.promptVersion.create({
      data: {
        promptId: prompt.id,
        content,
        versionNumber: 1,
      },
    });

    await prisma.usageLog.create({
      data: {
        userId: req.user.id,
        actionType: 'PROMPT_CREATED',
        promptId: prompt.id,
      },
    });

    res.json({ prompt });
  } catch (error) {
    console.error('Failed to create prompt:', error);
    res.status(500).json({ error: 'Failed to create prompt' });
  }
});

router.put('/:id', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      content,
      description,
      variables,
      tags,
      visibility,
      modelRecommendation,
      folderId,
      isStarred,
    } = req.body;

    const existingPrompt = await prisma.prompt.findFirst({
      where: { id, userId: req.user.id },
    });

    if (!existingPrompt) {
      return res.status(404).json({ error: 'Prompt not found' });
    }

    let newVersion = existingPrompt.version;
    if (content && content !== existingPrompt.content) {
      newVersion++;
      await prisma.promptVersion.create({
        data: {
          promptId: id,
          content,
          versionNumber: newVersion,
        },
      });
    }

    const prompt = await prisma.prompt.update({
      where: { id },
      data: {
        title,
        content,
        description,
        variables,
        tags,
        visibility,
        modelRecommendation,
        folderId,
        isStarred,
        version: newVersion,
      },
    });

    res.json({ prompt });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update prompt' });
  }
});

router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    await prisma.prompt.deleteMany({
      where: { id, userId: req.user.id },
    });

    res.json({ message: 'Prompt deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete prompt' });
  }
});

router.post('/:id/clone', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    const sourcePrompt = await prisma.prompt.findFirst({
      where: {
        id,
        OR: [
          { userId: req.user.id },
          { visibility: 'PUBLIC' },
        ],
      },
    });

    if (!sourcePrompt) {
      return res.status(404).json({ error: 'Prompt not found' });
    }

    const clonedPrompt = await prisma.prompt.create({
      data: {
        userId: req.user.id,
        title: `${sourcePrompt.title} (Copy)`,
        content: sourcePrompt.content,
        description: sourcePrompt.description,
        variables: sourcePrompt.variables,
        tags: sourcePrompt.tags,
        visibility: 'PRIVATE',
        modelRecommendation: sourcePrompt.modelRecommendation,
      },
    });

    await prisma.promptVersion.create({
      data: {
        promptId: clonedPrompt.id,
        content: clonedPrompt.content,
        versionNumber: 1,
      },
    });

    if (sourcePrompt.userId !== req.user.id) {
      await prisma.prompt.update({
        where: { id },
        data: { usageCount: { increment: 1 } },
      });
    }

    res.json({ prompt: clonedPrompt });
  } catch (error) {
    res.status(500).json({ error: 'Failed to clone prompt' });
  }
});

export default router;
