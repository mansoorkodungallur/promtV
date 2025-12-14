import { encoding_for_model } from 'tiktoken';

export const estimateTokens = (text: string, model: string = 'gpt-3.5-turbo'): number => {
  try {
    const modelMap: { [key: string]: any } = {
      'gpt-4': 'gpt-4',
      'gpt-4-turbo': 'gpt-4',
      'gpt-3.5-turbo': 'gpt-3.5-turbo',
    };

    const tikTokenModel = modelMap[model] || 'gpt-3.5-turbo';
    const encoding = encoding_for_model(tikTokenModel as any);
    const tokens = encoding.encode(text);
    encoding.free();
    return tokens.length;
  } catch (error) {
    return Math.ceil(text.length / 4);
  }
};

export const estimateCost = (
  tokensInput: number,
  tokensOutput: number,
  model: string
): number => {
  const pricing: { [key: string]: { input: number; output: number } } = {
    'gpt-4': { input: 0.03, output: 0.06 },
    'gpt-4-turbo': { input: 0.01, output: 0.03 },
    'gpt-3.5-turbo': { input: 0.0005, output: 0.0015 },
    'claude-3-opus': { input: 0.015, output: 0.075 },
    'claude-3-sonnet': { input: 0.003, output: 0.015 },
    'claude-3-haiku': { input: 0.00025, output: 0.00125 },
    'gemini-pro': { input: 0.00025, output: 0.0005 },
  };

  const modelPricing = pricing[model] || { input: 0.001, output: 0.002 };
  const inputCost = (tokensInput / 1000) * modelPricing.input;
  const outputCost = (tokensOutput / 1000) * modelPricing.output;
  
  return inputCost + outputCost;
};
