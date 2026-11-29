export interface SourceReference {
  title: string;
  section: string;
  snippet: string;
  source_type: string;
}

export interface ChartData {
  chart_type: 'bar' | 'line' | 'pie';
  title: string;
  data: Array<Record<string, any>>;
  x_key: string;
  y_keys: string[];
  description?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  agentName?: string;
  sources?: SourceReference[];
  toolCalls?: Array<{ tool: string; args: Record<string, any> }>;
  chart?: ChartData;
  isStreaming?: boolean;
}

export interface StreamEvent {
  event: string;
  data: Record<string, any>;
}
