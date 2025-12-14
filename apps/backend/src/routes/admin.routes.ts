import { Router } from 'express';
import prisma from '../config/database';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { UserRole } from '@prisma/client';

const router = Router();

router.use(authenticate);
router.use(requireRole([UserRole.ADMIN]));

router.get('/users', async (req: AuthRequest, res) => {
  try {
    const { search, role, page = '1', limit = '50' } = req.query;

    const where: any = {};
    if (search) {
      where.OR = [
        { email: { contains: search as string, mode: 'insensitive' } },
        { name: { contains: search as string, mode: 'insensitive' } },
      ];
    }
    if (role) where.role = role;

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          emailVerified: true,
          createdAt: true,
          lastLogin: true,
          _count: {
            select: {
              prompts: true,
              outputs: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum,
      }),
      prisma.user.count({ where }),
    ]);

    res.json({
      users,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

router.put('/users/:id/role', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!Object.values(UserRole).includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    const user = await prisma.user.update({
      where: { id },
      data: { role },
    });

    res.json({ user });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update user role' });
  }
});

router.delete('/users/:id', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    if (id === req.user.id) {
      return res.status(400).json({ error: 'Cannot delete your own account' });
    }

    await prisma.user.delete({
      where: { id },
    });

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

router.get('/stats', async (req: AuthRequest, res) => {
  try {
    const [
      totalUsers,
      totalPrompts,
      totalOutputs,
      publicTemplates,
      recentUsers,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.prompt.count(),
      prisma.output.count(),
      prisma.prompt.count({ where: { isTemplate: true, visibility: 'PUBLIC' } }),
      prisma.user.count({
        where: {
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
      }),
    ]);

    const roleDistribution = await prisma.user.groupBy({
      by: ['role'],
      _count: true,
    });

    res.json({
      stats: {
        totalUsers,
        totalPrompts,
        totalOutputs,
        publicTemplates,
        recentUsers,
        roleDistribution,
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

router.get('/templates', async (req: AuthRequest, res) => {
  try {
    const templates = await prisma.prompt.findMany({
      where: {
        OR: [
          { isTemplate: true },
          { visibility: 'PUBLIC' },
        ],
      },
      include: {
        user: {
          select: { name: true, email: true },
        },
      },
      orderBy: { usageCount: 'desc' },
    });

    res.json({ templates });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch templates' });
  }
});

router.put('/templates/:id/approve', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    const template = await prisma.prompt.update({
      where: { id },
      data: {
        isTemplate: true,
        visibility: 'PUBLIC',
      },
    });

    res.json({ template });
  } catch (error) {
    res.status(500).json({ error: 'Failed to approve template' });
  }
});

export default router;
