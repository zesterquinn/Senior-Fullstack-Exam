import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface CreateAssistantParams {
  name: string;
  description?: string;
  model: string;
  instructions?: string;
  temperature?: number;
}

export const createOpenAIAssistant = async (
  params: CreateAssistantParams
): Promise<string> => {
  try {
    const assistant = await openai.beta.assistants.create({
      name: params.name,
      description: params.description,
      model: params.model,
      instructions: params.instructions || params.description || '',
      temperature: params.temperature ?? 0.7,
    });

    return assistant.id;
  } catch (error: any) {
    console.error('OpenAI API error:', error);
    throw new Error(
      error.response?.data?.error?.message ||
      error.message ||
      'Failed to create assistant in OpenAI'
    );
  }
};

export const deleteOpenAIAssistant = async (
  assistantId: string
): Promise<void> => {
  try {
    await openai.beta.assistants.delete(assistantId);
  } catch (error: any) {
    console.error('OpenAI API error:', error);
    // Don't throw error if assistant doesn't exist in OpenAI
    if (error.status !== 404) {
      throw new Error(
        error.response?.data?.error?.message ||
        error.message ||
        'Failed to delete assistant from OpenAI'
      );
    }
  }
};

export const updateOpenAIAssistant = async (
  assistantId: string,
  params: Partial<CreateAssistantParams>
): Promise<void> => {
  try {
    const updatePayload: any = {};
    const objectParams = Object.keys(params).filter((key) => params[key as keyof typeof params] !== undefined);

    objectParams.forEach((key) => {
      updatePayload[key] = params[key as keyof typeof params];
    });

    await openai.beta.assistants.update(assistantId, updatePayload);
  } catch (error: any) {
    console.error('OpenAI API error:', error);
    throw new Error(
      error.response?.data?.error?.message ||
      error.message ||
      'Failed to update assistant in OpenAI'
    );
  }
};

export interface StreamChatParams {
  assistant: {
    model: string;
    systemPrompt?: string;
    temperature: number;
  };
  message: string;
  conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>;
  onChunk: (chunk: string) => void;
  onComplete: (fullResponse: string) => void;
  onError: (error: Error) => void;
}

export const streamChatCompletion = async (params: StreamChatParams): Promise<void> => {
  try {
    const { assistant, message, conversationHistory = [], onChunk, onComplete, onError } = params;

    // Build messages array with system prompt and conversation history
    const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [];

    // Add system prompt if available
    if (assistant.systemPrompt) {
      messages.push({
        role: 'system',
        content: assistant.systemPrompt,
      });
    }

    // Add conversation history
    conversationHistory.forEach((msg) => {
      messages.push({
        role: msg.role,
        content: msg.content,
      });
    });

    // Add current user message
    messages.push({
      role: 'user',
      content: message,
    });

    // Create streaming chat completion
    const stream = await openai.chat.completions.create({
      model: assistant.model,
      messages: messages,
      temperature: assistant.temperature,
      stream: true,
    });

    let fullResponse = '';

    // Process stream chunks
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        fullResponse += content;
        onChunk(content);
      }
    }

    // Call completion callback
    onComplete(fullResponse);
  } catch (error: any) {
    console.error('OpenAI streaming error:', error);
    params.onError(
      new Error(
        error.response?.data?.error?.message ||
        error.message ||
        'Failed to stream chat completion'
      )
    );
  }
};

export interface ChatCompletionParams {
  assistant: {
    model: string;
    systemPrompt?: string;
    temperature: number;
  };
  message: string;
  conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export const getChatCompletion = async (params: ChatCompletionParams): Promise<string> => {
  try {
    const { assistant, message, conversationHistory = [] } = params;

    // Build messages array with system prompt and conversation history
    const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [];

    // Add system prompt if available
    if (assistant.systemPrompt) {
      messages.push({
        role: 'system',
        content: assistant.systemPrompt,
      });
    }

    // Add conversation history
    conversationHistory.forEach((msg) => {
      messages.push({
        role: msg.role,
        content: msg.content,
      });
    });

    // Add current user message
    messages.push({
      role: 'user',
      content: message,
    });

    // Create non-streaming chat completion
    const completion = await openai.chat.completions.create({
      model: assistant.model,
      messages: messages,
      temperature: assistant.temperature,
    });

    return completion.choices[0]?.message?.content || '';
  } catch (error: any) {
    console.error('OpenAI chat completion error:', error);
    throw new Error(
      error.response?.data?.error?.message ||
      error.message ||
      'Failed to get chat completion'
    );
  }
};

export default openai;

