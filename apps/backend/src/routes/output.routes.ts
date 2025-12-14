import { Router } from 'express';
import axios from 'axios';
import prisma from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';
import { decrypt } from '../utils/encryption';
import { estimateTokens, estimateCost } from '../utils/tokenCounter';

const router = Router();

router.use(authenticate);

router.post('/execute', async (req: AuthRequest, res) => {
  try {
    const { promptId, inputVariables, model, parameters } = req.body;

    if (!promptId || !model) {
      return res.status(400).json({ error: 'Prompt ID and model are required' });
    }

    const prompt = await prisma.prompt.findFirst({
      where: {
        id: promptId,
        OR: [
          { userId: req.user.id },
          { visibility: 'PUBLIC' },
        ],
      },
    });

    if (!prompt) {
      return res.status(404).json({ error: 'Prompt not found' });
    }

    const monthlyOutputs = await prisma.output.count({
      where: {
        userId: req.user.id,
        createdAt: {
          gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        },
      },
    });

    if (req.user.role === 'FREE' && monthlyOutputs >= 100) {
      return res.status(403).json({ error: 'Free users are limited to 100 outputs per month' });
    }

    if (req.user.role === 'PRO' && monthlyOutputs >= 1000) {
      return res.status(403).json({ error: 'Pro users are limited to 1000 outputs per month' });
    }

    let processedContent = prompt.content;
    if (inputVariables) {
      Object.entries(inputVariables).forEach(([key, value]) => {
        processedContent = processedContent.replace(
          new RegExp(`{{${key}}}`, 'g'),
          value as string
        );
      });
    }

    const provider = getProviderFromModel(model);
    const apiKey = await prisma.apiKey.findFirst({
      where: {
        userId: req.user.id,
        provider,
        isValid: true,
      },
      orderBy: {
        isDefault: 'desc',
      },
    });

    if (!apiKey) {
      return res.status(400).json({ error: `No valid API key found for ${provider}` });
    }

    const decryptedKey = decrypt(apiKey.encryptedKey);
    const startTime = Date.now();

    let outputContent: string;
    let tokensInput: number;
    let tokensOutput: number;

    const result = await executeAI(provider, model, processedContent, decryptedKey, parameters);
    outputContent = result.content;
    tokensInput = result.tokensInput;
    tokensOutput = result.tokensOutput;

    const executionTime = Date.now() - startTime;
    const cost = estimateCost(tokensInput, tokensOutput, model);

    const output = await prisma.output.create({
      data: {
        userId: req.user.id,
        promptId: prompt.id,
        inputVariables: inputVariables || {},
        outputContent,
        modelUsed: model,
        parameters: parameters || {},
        tokensInput,
        tokensOutput,
        cost,
        executionTime,
      },
    });

    await prisma.prompt.update({
      where: { id: promptId },
      data: { usageCount: { increment: 1 } },
    });

    await prisma.apiKey.update({
      where: { id: apiKey.id },
      data: { lastUsed: new Date() },
    });

    await prisma.usageLog.create({
      data: {
        userId: req.user.id,
        actionType: 'OUTPUT_SAVED',
        promptId,
        outputId: output.id,
        tokensUsed: tokensInput + tokensOutput,
        cost,
      },
    });

    res.json({ output });
  } catch (error: any) {
    console.error('Failed to execute prompt:', error);
    res.status(500).json({ error: error.message || 'Failed to execute prompt' });
  }
});

router.get('/', async (req: AuthRequest, res) => {
  try {
    const {
      search,
      promptId,
      model,
      isStarred,
      startDate,
      endDate,
      sortBy = 'createdAt',
      order = 'desc',
      page = '1',
      limit = '20',
    } = req.query;

    const where: any = { userId: req.user.id };

    if (search) {
      where.outputContent = { contains: search as string, mode: 'insensitive' };
    }
    if (promptId) where.promptId = promptId;
    if (model) where.modelUsed = model;
    if (isStarred === 'true') where.isStarred = true;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate as string);
      if (endDate) where.createdAt.lte = new Date(endDate as string);
    }

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const [outputs, total] = await Promise.all([
      prisma.output.findMany({
        where,
        include: {
          prompt: {
            select: { title: true, id: true },
          },
          _count: {
            select: { enhancements: true },
          },
        },
        orderBy: { [sortBy as string]: order },
        skip,
        take: limitNum,
      }),
      prisma.output.count({ where }),
    ]);

    res.json({
      outputs,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch outputs' });
  }
});

router.get('/:id', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    const output = await prisma.output.findFirst({
      where: { id, userId: req.user.id },
      include: {
        prompt: true,
        enhancements: true,
      },
    });

    if (!output) {
      return res.status(404).json({ error: 'Output not found' });
    }

    res.json({ output });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch output' });
  }
});

router.put('/:id', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { isStarred, rating, tags } = req.body;

    const output = await prisma.output.updateMany({
      where: { id, userId: req.user.id },
      data: { isStarred, rating, tags },
    });

    if (output.count === 0) {
      return res.status(404).json({ error: 'Output not found' });
    }

    res.json({ message: 'Output updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update output' });
  }
});

router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    await prisma.output.deleteMany({
      where: { id, userId: req.user.id },
    });

    res.json({ message: 'Output deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete output' });
  }
});

function getProviderFromModel(model: string): string {
  if (model.includes('gpt')) return 'openai';
  if (model.includes('claude')) return 'anthropic';
  if (model.includes('gemini')) return 'google';
  if (model.includes('llama') || model.includes('mixtral')) return 'groq';
  if (model.includes('mistral')) return 'mistral';
  return 'openai';
}

async function executeAI(
  provider: string,
  model: string,
  content: string,
  apiKey: string,
  parameters: any = {}
): Promise<{ content: string; tokensInput: number; tokensOutput: number }> {
  const temperature = parameters.temperature || 0.7;
  const maxTokens = parameters.maxTokens || 2000;

  switch (provider) {
    case 'openai':
      const openaiResponse = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model,
          messages: [{ role: 'user', content }],
          temperature,
          max_tokens: maxTokens,
        },
        {
          headers: { Authorization: `Bearer ${apiKey}` },
        }
      );
      return {
        content: openaiResponse.data.choices[0].message.content,
        tokensInput: openaiResponse.data.usage.prompt_tokens,
        tokensOutput: openaiResponse.data.usage.completion_tokens,
      };

    case 'anthropic':
      const anthropicResponse = await axios.post(
        'https://api.anthropic.com/v1/messages',
        {
          model,
          max_tokens: maxTokens,
          messages: [{ role: 'user', content }],
          temperature,
        },
        {
          headers: {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'content-type': 'application/json',
          },
        }
      );
      return {
        content: anthropicResponse.data.content[0].text,
        tokensInput: anthropicResponse.data.usage.input_tokens,
        tokensOutput: anthropicResponse.data.usage.output_tokens,
      };

    case 'google':
      const googleResponse = await axios.post(
        `https://generativelanguage.googleapis.com/v1/models/${model}:generateContent?key=${apiKey}`,
        {
          contents: [{ parts: [{ text: content }] }],
          generationConfig: {
            temperature,
            maxOutputTokens: maxTokens,
          },
        }
      );
      const outputText = googleResponse.data.candidates[0].content.parts[0].text;
      return {
        content: outputText,
        tokensInput: estimateTokens(content),
        tokensOutput: estimateTokens(outputText),
      };

    case 'groq':
      const groqResponse = await axios.post(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          model,
          messages: [{ role: 'user', content }],
          temperature,
          max_tokens: maxTokens,
        },
        {
          headers: { Authorization: `Bearer ${apiKey}` },
        }
      );
      return {
        content: groqResponse.data.choices[0].message.content,
        tokensInput: groqResponse.data.usage.prompt_tokens,
        tokensOutput: groqResponse.data.usage.completion_tokens,
      };

    default:
      throw new Error(`Unsupported provider: ${provider}`);
  }
}

export default router;
