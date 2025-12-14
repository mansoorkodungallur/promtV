import { Router } from 'express';
import prisma from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';
import { encrypt, decrypt } from '../utils/encryption';
import axios from 'axios';

const router = Router();

router.use(authenticate);

const validateApiKey = async (provider: string, apiKey: string): Promise<boolean> => {
  try {
    switch (provider) {
      case 'openai':
        await axios.get('https://api.openai.com/v1/models', {
          headers: { Authorization: `Bearer ${apiKey}` },
        });
        return true;
      
      case 'anthropic':
        await axios.post(
          'https://api.anthropic.com/v1/messages',
          {
            model: 'claude-3-haiku-20240307',
            max_tokens: 1,
            messages: [{ role: 'user', content: 'test' }],
          },
          {
            headers: {
              'x-api-key': apiKey,
              'anthropic-version': '2023-06-01',
            },
          }
        );
        return true;
      
      case 'google':
        await axios.post(
          `https://generativelanguage.googleapis.com/v1/models/gemini-pro:generateContent?key=${apiKey}`,
          {
            contents: [{ parts: [{ text: 'test' }] }],
          }
        );
        return true;
      
      case 'groq':
        await axios.post(
          'https://api.groq.com/openai/v1/chat/completions',
          {
            model: 'llama3-8b-8192',
            messages: [{ role: 'user', content: 'test' }],
            max_tokens: 1,
          },
          {
            headers: { Authorization: `Bearer ${apiKey}` },
          }
        );
        return true;
      
      default:
        return true;
    }
  } catch (error) {
    return false;
  }
};

router.get('/', async (req: AuthRequest, res) => {
  try {
    const apiKeys = await prisma.apiKey.findMany({
      where: { userId: req.user.id },
      select: {
        id: true,
        provider: true,
        nickname: true,
        isDefault: true,
        isValid: true,
        lastUsed: true,
        createdAt: true,
      },
    });

    res.json({ apiKeys });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch API keys' });
  }
});

router.post('/', async (req: AuthRequest, res) => {
  try {
    const { provider, apiKey, nickname, isDefault } = req.body;

    if (!provider || !apiKey) {
      return res.status(400).json({ error: 'Provider and API key are required' });
    }

    const isValid = await validateApiKey(provider, apiKey);
    const encryptedKey = encrypt(apiKey);

    if (isDefault) {
      await prisma.apiKey.updateMany({
        where: { userId: req.user.id, provider },
        data: { isDefault: false },
      });
    }

    const newApiKey = await prisma.apiKey.create({
      data: {
        userId: req.user.id,
        provider,
        encryptedKey,
        nickname,
        isDefault: isDefault || false,
        isValid,
      },
      select: {
        id: true,
        provider: true,
        nickname: true,
        isDefault: true,
        isValid: true,
        createdAt: true,
      },
    });

    res.json({ apiKey: newApiKey });
  } catch (error) {
    console.error('Failed to add API key:', error);
    res.status(500).json({ error: 'Failed to add API key' });
  }
});

router.put('/:id', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { nickname, isDefault } = req.body;

    const existingKey = await prisma.apiKey.findFirst({
      where: { id, userId: req.user.id },
    });

    if (!existingKey) {
      return res.status(404).json({ error: 'API key not found' });
    }

    if (isDefault) {
      await prisma.apiKey.updateMany({
        where: { userId: req.user.id, provider: existingKey.provider },
        data: { isDefault: false },
      });
    }

    const updatedKey = await prisma.apiKey.update({
      where: { id },
      data: { nickname, isDefault },
      select: {
        id: true,
        provider: true,
        nickname: true,
        isDefault: true,
        isValid: true,
        createdAt: true,
      },
    });

    res.json({ apiKey: updatedKey });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update API key' });
  }
});

router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    await prisma.apiKey.deleteMany({
      where: { id, userId: req.user.id },
    });

    res.json({ message: 'API key deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete API key' });
  }
});

router.post('/:id/validate', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    const apiKey = await prisma.apiKey.findFirst({
      where: { id, userId: req.user.id },
    });

    if (!apiKey) {
      return res.status(404).json({ error: 'API key not found' });
    }

    const decryptedKey = decrypt(apiKey.encryptedKey);
    const isValid = await validateApiKey(apiKey.provider, decryptedKey);

    await prisma.apiKey.update({
      where: { id },
      data: { isValid },
    });

    res.json({ isValid });
  } catch (error) {
    res.status(500).json({ error: 'Failed to validate API key' });
  }
});

export default router;
