export interface Assistant {
  _id: string;
  name: string;
  description?: string;
  model: 'gpt-3.5-turbo' | 'gpt-4o' | 'gpt-4o-mini';
  temperature: number;
  systemPrompt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AssistantResponse {
  success: boolean;
  assistant: Assistant;
}

export interface AssistantsResponse {
  success: boolean;
  assistants: Assistant[];
}