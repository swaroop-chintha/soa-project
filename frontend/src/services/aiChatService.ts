import { ChatMessage, SourceReference, ChartData } from '../types/aiChat';

const AI_ORCHESTRATOR_URL = (import.meta as any).env?.VITE_AI_ORCHESTRATOR_URL || 'http://localhost:8090';

function getAuthToken(): string | null {
  return localStorage.getItem('aegis_jwt_token') || localStorage.getItem('token');
}

export interface ChatResponse {
  conversation_id: string;
  agent_name: string;
  role: string;
  content: string;
  sources: SourceReference[];
  tool_calls: Array<{ tool: string; args: Record<string, any> }>;
  chart?: ChartData;
  created_at: string;
}

export const aiChatService = {
  /**
   * Health check for Aegis AI Orchestrator
   */
  async checkHealth(): Promise<{ status: string; online: boolean }> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(`${AI_ORCHESTRATOR_URL}/health`, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        return { status: data.status || 'UP', online: true };
      }
      return { status: 'DEGRADED', online: false };
    } catch {
      return { status: 'OFFLINE', online: false };
    }
  },

  /**
   * Send a query synchronously via POST /api/v1/chat
   */
  async sendMessage(
    message: string,
    conversationId?: string,
    currentPage?: string
  ): Promise<ChatResponse> {
    const token = getAuthToken();
    if (!token) {
      throw new Error('Authentication required to converse with AEGIS ASSISTANT.');
    }

    const response = await fetch(`${AI_ORCHESTRATOR_URL}/api/v1/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        message,
        conversation_id: conversationId,
        current_page: currentPage,
      }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({ detail: 'Failed to communicate with AEGIS ASSISTANT' }));
      throw new Error(err.detail || `AI Orchestrator Error (${response.status})`);
    }

    return response.json();
  },

  /**
   * Stream a conversation turn using SSE via POST /api/v1/chat/stream
   * Includes automatic fallback to synchronous JSON if SSE stream yields no content.
   */
  async streamMessage(
    message: string,
    conversationId: string | undefined,
    currentPage: string | undefined,
    callbacks: {
      onConversationStarted?: (convId: string, agentName: string) => void;
      onChunk?: (delta: string) => void;
      onSources?: (sources: SourceReference[]) => void;
      onChart?: (chart: ChartData) => void;
      onComplete?: () => void;
      onError?: (error: Error) => void;
    }
  ): Promise<void> {
    const token = getAuthToken();
    if (!token) {
      callbacks.onError?.(new Error('Authentication required. Please sign in.'));
      return;
    }

    let accumulatedContent = '';

    try {
      const response = await fetch(`${AI_ORCHESTRATOR_URL}/api/v1/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message,
          conversation_id: conversationId,
          current_page: currentPage,
        }),
      });

      if (!response.ok) {
        throw new Error(`AI Orchestrator Stream returned ${response.status}`);
      }

      if (!response.body) {
        throw new Error('ReadableStream not supported or empty body.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        let currentEvent = 'message';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;

          if (trimmed.startsWith('event:')) {
            currentEvent = trimmed.replace('event:', '').trim();
          } else if (trimmed.startsWith('data:')) {
            const dataStr = trimmed.replace('data:', '').trim();
            try {
              const data = JSON.parse(dataStr);
              if (currentEvent === 'conversation_started') {
                callbacks.onConversationStarted?.(data.conversation_id, data.agent_name || 'AEGIS ASSISTANT');
              } else if (currentEvent === 'agent_selected') {
                if (data.agent_name) {
                  callbacks.onConversationStarted?.(conversationId || '', data.agent_name);
                }
              } else if (currentEvent === 'content_delta' || currentEvent === 'response_chunk') {
                const chunk = data.delta ?? data.chunk ?? '';
                if (chunk) {
                  accumulatedContent += chunk;
                  callbacks.onChunk?.(chunk);
                }
              } else if (currentEvent === 'sources' || currentEvent === 'source_reference') {
                callbacks.onSources?.(data.sources || []);
              } else if (currentEvent === 'chart' || currentEvent === 'chart_data') {
                callbacks.onChart?.(data.chart);
              } else if (currentEvent === 'stream_completed' || currentEvent === 'completed') {
                // If backend provided final content in completed event and chunks were missed
                if (!accumulatedContent && data.content) {
                  accumulatedContent = data.content;
                  callbacks.onChunk?.(data.content);
                }
                callbacks.onComplete?.();
              }
            } catch (err) {
              console.warn('Failed to parse SSE payload:', dataStr, err);
            }
          }
        }
      }

      // If stream ended but zero text was accumulated, invoke synchronous fallback
      if (!accumulatedContent.trim()) {
        console.warn('SSE stream completed with empty content. Invoking synchronous fallback...');
        const fallbackRes = await this.sendMessage(message, conversationId, currentPage);
        if (fallbackRes.content) {
          callbacks.onChunk?.(fallbackRes.content);
          if (fallbackRes.sources) callbacks.onSources?.(fallbackRes.sources);
          if (fallbackRes.chart) callbacks.onChart?.(fallbackRes.chart);
          callbacks.onComplete?.();
          return;
        } else {
          throw new Error('AEGIS ASSISTANT returned an empty response. Please ask your question again.');
        }
      }

      callbacks.onComplete?.();
    } catch (err: any) {
      console.warn('SSE Stream encountered an error. Attempting synchronous fallback:', err);
      try {
        const fallbackRes = await this.sendMessage(message, conversationId, currentPage);
        if (fallbackRes.content) {
          callbacks.onChunk?.(fallbackRes.content);
          if (fallbackRes.sources) callbacks.onSources?.(fallbackRes.sources);
          if (fallbackRes.chart) callbacks.onChart?.(fallbackRes.chart);
          callbacks.onComplete?.();
          return;
        }
      } catch (fallbackErr) {
        console.error('Synchronous fallback also failed:', fallbackErr);
      }

      callbacks.onError?.(err instanceof Error ? err : new Error(String(err)));
    }
  },

  /**
   * Fetch conversation history
   */
  async getHistory(conversationId: string): Promise<ChatMessage[]> {
    const token = getAuthToken();
    if (!token) return [];

    try {
      const response = await fetch(`${AI_ORCHESTRATOR_URL}/api/v1/conversations/${conversationId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) return [];
      const data = await response.json();
      return (data.messages || []).map((m: any) => ({
        id: m.id || String(Math.random()),
        role: m.role,
        content: m.content,
        timestamp: m.timestamp || new Date().toISOString(),
        sources: m.sources,
        chart: m.chart,
      }));
    } catch (e) {
      console.error('Failed to get history', e);
      return [];
    }
  },

  /**
   * Clear conversation
   */
  async clearHistory(conversationId: string): Promise<boolean> {
    const token = getAuthToken();
    if (!token) return false;

    try {
      const response = await fetch(`${AI_ORCHESTRATOR_URL}/api/v1/conversations/${conversationId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.ok;
    } catch {
      return false;
    }
  },
};
