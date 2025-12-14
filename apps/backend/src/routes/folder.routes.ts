import { Router } from 'express';
import prisma from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', async (req: AuthRequest, res) => {
  try {
    const folders = await prisma.folder.findMany({
      where: { userId: req.user.id },
      include: {
        _count: {
          select: { prompts: true },
        },
      },
      orderBy: { position: 'asc' },
    });

    res.json({ folders });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch folders' });
  }
});

router.post('/', async (req: AuthRequest, res) => {
  try {
    const { name, parentId, color, icon } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Folder name is required' });
    }

    if (parentId) {
      const depth = await getFolderDepth(parentId);
      if (depth >= 3) {
        return res.status(400).json({ error: 'Maximum folder depth (3 levels) exceeded' });
      }
    }

    const folder = await prisma.folder.create({
      data: {
        userId: req.user.id,
        name,
        parentId,
        color,
        icon,
      },
    });

    res.json({ folder });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create folder' });
  }
});

router.put('/:id', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { name, color, icon, position, parentId } = req.body;

    const folder = await prisma.folder.findFirst({
      where: { id, userId: req.user.id },
    });

    if (!folder) {
      return res.status(404).json({ error: 'Folder not found' });
    }

    if (parentId && parentId !== folder.parentId) {
      const depth = await getFolderDepth(parentId);
      if (depth >= 3) {
        return res.status(400).json({ error: 'Maximum folder depth (3 levels) exceeded' });
      }

      if (parentId === id) {
        return res.status(400).json({ error: 'Folder cannot be its own parent' });
      }
    }

    const updatedFolder = await prisma.folder.update({
      where: { id },
      data: { name, color, icon, position, parentId },
    });

    res.json({ folder: updatedFolder });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update folder' });
  }
});

router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    const folder = await prisma.folder.findFirst({
      where: { id, userId: req.user.id },
    });

    if (!folder) {
      return res.status(404).json({ error: 'Folder not found' });
    }

    await prisma.folder.delete({
      where: { id },
    });

    res.json({ message: 'Folder deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete folder' });
  }
});

async function getFolderDepth(folderId: string, depth = 0): Promise<number> {
  if (depth >= 3) return depth;

  const folder = await prisma.folder.findUnique({
    where: { id: folderId },
    select: { parentId: true },
  });

  if (!folder || !folder.parentId) {
    return depth;
  }

  return getFolderDepth(folder.parentId, depth + 1);
}

export default router;
