import { Router } from 'express';
import axios from 'axios';
import prisma from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';
import { decrypt } from '../utils/encryption';

const router = Router();

router.use(authenticate);

router.post('/:outputId/enhance', async (req: AuthRequest, res) => {
  try {
    const { outputId } = req.params;
    const { enhancementType, options } = req.body;

    const output = await prisma.output.findFirst({
      where: { id: outputId, userId: req.user.id },
    });

    if (!output) {
      return res.status(404).json({ error: 'Output not found' });
    }

    let enhancedContent: string;
    let apiUsed: string;

    switch (enhancementType) {
      case 'grammar':
        const grammarResult = await enhanceGrammar(output.outputContent);
        enhancedContent = grammarResult.content;
        apiUsed = 'languagetool';
        break;

      case 'summary':
        const summaryResult = await generateSummary(output.outputContent, req.user.id);
        enhancedContent = summaryResult.content;
        apiUsed = summaryResult.api;
        break;

      case 'translate':
        const targetLang = options?.targetLanguage || 'es';
        const translateResult = await translateText(output.outputContent, targetLang);
        enhancedContent = translateResult.content;
        apiUsed = translateResult.api;
        break;

      case 'tone':
        const tone = options?.tone || 'formal';
        const toneResult = await adjustTone(output.outputContent, tone, req.user.id);
        enhancedContent = toneResult.content;
        apiUsed = toneResult.api;
        break;

      case 'format-bullets':
        enhancedContent = formatAsBullets(output.outputContent);
        apiUsed = 'internal';
        break;

      case 'format-numbered':
        enhancedContent = formatAsNumbered(output.outputContent);
        apiUsed = 'internal';
        break;

      default:
        return res.status(400).json({ error: 'Invalid enhancement type' });
    }

    const enhancement = await prisma.outputEnhancement.create({
      data: {
        outputId,
        enhancementType,
        originalContent: output.outputContent,
        enhancedContent,
        apiUsed,
      },
    });

    await prisma.usageLog.create({
      data: {
        userId: req.user.id,
        actionType: 'OUTPUT_ENHANCED',
        outputId,
      },
    });

    res.json({ enhancement });
  } catch (error: any) {
    console.error('Enhancement error:', error);
    res.status(500).json({ error: error.message || 'Failed to enhance output' });
  }
});

router.get('/:outputId/enhancements', async (req: AuthRequest, res) => {
  try {
    const { outputId } = req.params;

    const output = await prisma.output.findFirst({
      where: { id: outputId, userId: req.user.id },
    });

    if (!output) {
      return res.status(404).json({ error: 'Output not found' });
    }

    const enhancements = await prisma.outputEnhancement.findMany({
      where: { outputId },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ enhancements });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch enhancements' });
  }
});

async function enhanceGrammar(text: string): Promise<{ content: string; api: string }> {
  try {
    const response = await axios.post('https://api.languagetool.org/v2/check', null, {
      params: {
        text,
        language: 'en-US',
      },
    });

    let correctedText = text;
    const matches = response.data.matches.sort((a: any, b: any) => b.offset - a.offset);

    for (const match of matches) {
      if (match.replacements.length > 0) {
        const replacement = match.replacements[0].value;
        correctedText =
          correctedText.slice(0, match.offset) +
          replacement +
          correctedText.slice(match.offset + match.length);
      }
    }

    return { content: correctedText, api: 'languagetool' };
  } catch (error) {
    return { content: text, api: 'languagetool-error' };
  }
}

async function generateSummary(text: string, userId: string): Promise<{ content: string; api: string }> {
  try {
    const apiKey = await prisma.apiKey.findFirst({
      where: {
        userId,
        provider: 'groq',
        isValid: true,
      },
    });

    if (apiKey) {
      const decryptedKey = decrypt(apiKey.encryptedKey);
      const response = await axios.post(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          model: 'llama3-8b-8192',
          messages: [
            {
              role: 'user',
              content: `Summarize the following text in 3-5 bullet points:\n\n${text}`,
            },
          ],
          max_tokens: 500,
        },
        {
          headers: { Authorization: `Bearer ${decryptedKey}` },
        }
      );

      return {
        content: response.data.choices[0].message.content,
        api: 'groq',
      };
    }

    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const summary = sentences.slice(0, 3).join('. ') + '.';
    return { content: summary, api: 'basic-extraction' };
  } catch (error) {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const summary = sentences.slice(0, 3).join('. ') + '.';
    return { content: summary, api: 'basic-extraction' };
  }
}

async function translateText(text: string, targetLang: string): Promise<{ content: string; api: string }> {
  try {
    const response = await axios.post('https://libretranslate.com/translate', {
      q: text,
      source: 'en',
      target: targetLang,
      format: 'text',
    });

    return {
      content: response.data.translatedText,
      api: 'libretranslate',
    };
  } catch (error) {
    throw new Error('Translation service unavailable');
  }
}

async function adjustTone(text: string, tone: string, userId: string): Promise<{ content: string; api: string }> {
  try {
    const apiKey = await prisma.apiKey.findFirst({
      where: {
        userId,
        provider: 'groq',
        isValid: true,
      },
    });

    if (!apiKey) {
      throw new Error('Groq API key required for tone adjustment');
    }

    const decryptedKey = decrypt(apiKey.encryptedKey);
    const tonePrompts: { [key: string]: string } = {
      formal: 'Rewrite the following text in a formal, professional tone',
      casual: 'Rewrite the following text in a casual, friendly tone',
      simple: 'Rewrite the following text in simple, easy-to-understand language',
      technical: 'Rewrite the following text in a technical, detailed manner',
    };

    const response = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: 'llama3-8b-8192',
        messages: [
          {
            role: 'user',
            content: `${tonePrompts[tone]}:\n\n${text}`,
          },
        ],
        max_tokens: 1000,
      },
      {
        headers: { Authorization: `Bearer ${decryptedKey}` },
      }
    );

    return {
      content: response.data.choices[0].message.content,
      api: 'groq',
    };
  } catch (error) {
    throw new Error('Tone adjustment requires a valid Groq API key');
  }
}

function formatAsBullets(text: string): string {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  return sentences.map(s => `• ${s.trim()}`).join('\n');
}

function formatAsNumbered(text: string): string {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  return sentences.map((s, i) => `${i + 1}. ${s.trim()}`).join('\n');
}

export default router;
