import { Router } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/profile', async (req: AuthRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        preferences: true,
      },
    });

    res.json({ user });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

router.put('/profile', async (req: AuthRequest, res) => {
  try {
    const { name, bio, avatarUrl } = req.body;

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { name, bio, avatarUrl },
    });

    res.json({ user });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

router.put('/password', async (req: AuthRequest, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!user?.passwordHash) {
      return res.status(400).json({ error: 'Password not set for this account' });
    }

    const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isValid) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: req.user.id },
      data: { passwordHash },
    });

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update password' });
  }
});

router.get('/preferences', async (req: AuthRequest, res) => {
  try {
    let preferences = await prisma.userPreferences.findUnique({
      where: { userId: req.user.id },
    });

    if (!preferences) {
      preferences = await prisma.userPreferences.create({
        data: { userId: req.user.id },
      });
    }

    res.json({ preferences });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch preferences' });
  }
});

router.put('/preferences', async (req: AuthRequest, res) => {
  try {
    const { theme, defaultModel, sidebarCollapsed, itemsPerPage, notificationsEnabled } = req.body;

    const preferences = await prisma.userPreferences.upsert({
      where: { userId: req.user.id },
      update: {
        theme,
        defaultModel,
        sidebarCollapsed,
        itemsPerPage,
        notificationsEnabled,
      },
      create: {
        userId: req.user.id,
        theme,
        defaultModel,
        sidebarCollapsed,
        itemsPerPage,
        notificationsEnabled,
      },
    });

    res.json({ preferences });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update preferences' });
  }
});

router.get('/stats', async (req: AuthRequest, res) => {
  try {
    const [promptCount, outputCount, usageLogs] = await Promise.all([
      prisma.prompt.count({ where: { userId: req.user.id } }),
      prisma.output.count({ where: { userId: req.user.id } }),
      prisma.usageLog.findMany({
        where: {
          userId: req.user.id,
          createdAt: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          },
        },
      }),
    ]);

    const outputsThisMonth = usageLogs.filter(
      log => log.actionType === 'OUTPUT_SAVED'
    ).length;

    const totalTokensUsed = usageLogs.reduce(
      (sum, log) => sum + (log.tokensUsed || 0),
      0
    );

    const totalCost = usageLogs.reduce(
      (sum, log) => sum + (log.cost || 0),
      0
    );

    res.json({
      stats: {
        promptCount,
        outputCount,
        outputsThisMonth,
        totalTokensUsed,
        totalCost,
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

router.delete('/account', async (req: AuthRequest, res) => {
  try {
    await prisma.user.delete({
      where: { id: req.user.id },
    });

    res.json({ message: 'Account deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete account' });
  }
});

export default router;
