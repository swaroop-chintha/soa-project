import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useLocation } from 'react-router-dom';
import { aiChatService } from '../../services/aiChatService';
import { ChatMessage } from '../../types/aiChat';
import { AIMessageCard } from './AIMessageCard';
import {
  Sparkles,
  Send,
  X,
  Trash2,
  Minimize2,
  Bot,
  AlertCircle,
  RefreshCw
} from 'lucide-react';

interface AIChatWindowProps {
  onClose: () => void;
  onMinimize: () => void;
}

export const AIChatWindow: React.FC<AIChatWindowProps> = ({ onClose, onMinimize }) => {
  const { user } = useAuth();
  const location = useLocation();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Role detection
  const role = user?.role || 'ROLE_USER';

  const roleConfig = {
    ROLE_USER: {
      name: 'AEGIS ASSISTANT',
      badge: 'Personal Assistant',
      badgeColor: 'bg-[#F0EDFF] text-[#5B4886] border-[#D5CCF5]',
      subtitle: 'Your personal insurance and claims assistant.',
      prompts: [
        'What are my active policies?',
        'Show my recent claims',
        'How are claim decisions evaluated?',
        'What are available insurance plans?',
      ],
      welcome: `Hello ${user?.username || 'there'}! I am AEGIS ASSISTANT, your personal insurance and claims assistant. I can look up your active policies, track live claim statuses, explain deductibles, or review coverage guidelines.`,
    },
    ROLE_ADMIN: {
      name: 'AEGIS ADMIN ASSISTANT',
      badge: 'Operations & Claims',
      badgeColor: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
      subtitle: 'Your claims and operations assistant.',
      prompts: [
        'Show new claims',
        'Summarize pending claims',
        'Show claim status distribution',
        'Show financial payout summary',
      ],
      welcome: `Welcome Administrator ${user?.username || ''}. I am AEGIS ADMIN ASSISTANT, your claims and operations assistant. I can prepare claims queues, compute approval analytics, break down liabilities, and verify underwriting rules.`,
    },
    ROLE_DBA_ADMIN: {
      name: 'AEGIS GOVERNANCE ASSISTANT',
      badge: 'Governance & Security',
      badgeColor: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
      subtitle: 'Your governance and operational intelligence assistant.',
      prompts: [
        'Show administrator performance',
        'Which administrators have the highest pending workload?',
        'Show recent audit activity',
        'Show current microservice health',
      ],
      welcome: `Welcome Database Administrator. I am AEGIS GOVERNANCE ASSISTANT, your governance and operational intelligence assistant. I can monitor administrator workload and performance, audit security event trails, and evaluate system health.`,
    },
  }[role] || {
    name: 'AEGIS ASSISTANT',
    badge: 'Insurance Assistant',
    badgeColor: 'bg-[#F0EDFF] text-[#5B4886] border-[#D5CCF5]',
    subtitle: 'Your personal insurance and claims assistant.',
    prompts: ['What policies are available?', 'How does Aegis work?'],
    welcome: 'Hello! I am AEGIS ASSISTANT. How can I help you today?',
  };

  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'checking' | 'offline'>('checking');

  // Health check on mount and interval
  useEffect(() => {
    let isMounted = true;
    const checkServiceHealth = async () => {
      const res = await aiChatService.checkHealth();
      if (isMounted) {
        setConnectionStatus(res.online ? 'connected' : 'offline');
      }
    };
    checkServiceHealth();
    const interval = setInterval(checkServiceHealth, 25000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Initialize welcome message once
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: 'welcome',
          role: 'assistant',
          content: roleConfig.welcome,
          timestamp: new Date().toISOString(),
          agentName: roleConfig.name,
        },
      ]);
    }
  }, [roleConfig]);

  // Auto-scroll on messages change
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Focus input on load
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || input).trim();
    if (!query || isLoading) return;

    setInput('');
    setError(null);

    const userMessageId = `user-${Date.now()}`;
    const assistantMessageId = `assistant-${Date.now()}`;

    // Add user message to state
    const newUserMessage: ChatMessage = {
      id: userMessageId,
      role: 'user',
      content: query,
      timestamp: new Date().toISOString(),
    };

    // Placeholder for streaming assistant response
    const newAssistantMessage: ChatMessage = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
      agentName: roleConfig.name,
      isStreaming: true,
    };

    setMessages((prev) => [...prev, newUserMessage, newAssistantMessage]);
    setIsLoading(true);

    let accumulatedContent = '';

    await aiChatService.streamMessage(
      query,
      conversationId,
      location.pathname,
      {
        onConversationStarted: (cId, aName) => {
          setConversationId(cId);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMessageId ? { ...m, agentName: aName || roleConfig.name } : m
            )
          );
        },
        onChunk: (delta) => {
          accumulatedContent += delta;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMessageId ? { ...m, content: accumulatedContent } : m
            )
          );
        },
        onSources: (sources) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMessageId ? { ...m, sources } : m
            )
          );
        },
        onChart: (chart) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMessageId ? { ...m, chart } : m
            )
          );
        },
        onComplete: () => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMessageId
                ? {
                    ...m,
                    content:
                      accumulatedContent.trim() ||
                      '⚠️ I was unable to retrieve a response at this moment. Please check service connectivity and try again.',
                    isStreaming: false,
                  }
                : m
            )
          );
          setIsLoading(false);
        },
        onError: (err) => {
          setError(err.message || 'An error occurred during response synthesis.');
          setIsLoading(false);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMessageId
                ? {
                    ...m,
                    content:
                      accumulatedContent.trim() ||
                      `⚠️ Communication error: ${err.message || 'Unable to communicate with AEGIS ASSISTANT. Please ensure you are authenticated.'}`,
                    isStreaming: false,
                  }
                : m
            )
          );
        },
      }
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleClearHistory = async () => {
    if (conversationId) {
      await aiChatService.clearHistory(conversationId);
    }
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        content: roleConfig.welcome,
        timestamp: new Date().toISOString(),
        agentName: roleConfig.name,
      },
    ]);
  };

  return (
    <div className="fixed bottom-20 right-4 sm:right-6 w-[94vw] sm:w-[440px] h-[580px] max-h-[82vh] z-50 rounded-2xl shadow-2xl bg-white border border-[#EAE6F2] flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200">
      {/* Header */}
      <div className="px-4 py-3 bg-[#1E192D] text-white flex items-center justify-between border-b border-[#30264A] shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#5B4886] flex items-center justify-center text-white shadow-inner">
            <Bot size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs sm:text-sm font-bold text-white leading-tight">
                {roleConfig.name}
              </h3>
              <span className={`text-[9.5px] font-semibold px-2 py-0.5 rounded-full border ${roleConfig.badgeColor}`}>
                {roleConfig.badge}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <div className="flex items-center gap-1.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    connectionStatus === 'connected'
                      ? 'bg-emerald-400 animate-pulse'
                      : connectionStatus === 'checking'
                      ? 'bg-amber-400 animate-pulse'
                      : 'bg-rose-400'
                  }`}
                />
                <span className="text-[10px] text-[#A69EBF]">
                  {connectionStatus === 'connected'
                    ? 'Connected'
                    : connectionStatus === 'checking'
                    ? 'Connecting...'
                    : 'Service Unavailable'}
                </span>
              </div>
              <span className="text-[10px] text-[#7E7497]">•</span>
              <span className="text-[10px] text-[#C4BED4] truncate max-w-[170px]" title={roleConfig.subtitle}>
                {roleConfig.subtitle}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={handleClearHistory}
            title="Reset conversation"
            className="p-1.5 text-[#A69EBF] hover:text-white hover:bg-[#342A4F] rounded-lg transition-colors cursor-pointer"
          >
            <Trash2 size={14} />
          </button>
          <button
            onClick={onMinimize}
            title="Minimize"
            className="p-1.5 text-[#A69EBF] hover:text-white hover:bg-[#342A4F] rounded-lg transition-colors cursor-pointer"
          >
            <Minimize2 size={14} />
          </button>
          <button
            onClick={onClose}
            title="Close"
            className="p-1.5 text-[#A69EBF] hover:text-white hover:bg-[#342A4F] rounded-lg transition-colors cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Suggested Quick Prompt Chips */}
      <div className="px-3 py-2 bg-[#F8F7FC] border-b border-[#EAE6F2] overflow-x-auto flex gap-1.5 scrollbar-thin shrink-0">
        {roleConfig.prompts.map((p, idx) => (
          <button
            key={idx}
            onClick={() => handleSendMessage(p)}
            disabled={isLoading}
            className="whitespace-nowrap text-[11px] font-medium text-[#5B4886] bg-white border border-[#E5E1F0] hover:border-[#8B7CE8] hover:bg-[#F0EDFF] px-2.5 py-1 rounded-full transition-all shrink-0 shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Message Feed */}
      <div className="flex-1 p-3.5 overflow-y-auto space-y-2 bg-[#FBFBFE]">
        {messages.map((msg) => (
          <AIMessageCard key={msg.id} message={msg} />
        ))}

        {isLoading && (
          <div className="flex items-center gap-2 p-2.5 bg-white border border-[#EAE6F2] rounded-xl w-fit text-xs text-[#5B4886] shadow-xs">
            <RefreshCw size={13} className="animate-spin text-[#8B7CE8]" />
            <span className="font-medium text-[11px]">Evaluating tools & synthesizing response...</span>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
            <AlertCircle size={14} className="shrink-0" />
            <span className="text-[11px]">{error}</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Bar */}
      <div className="p-3 bg-white border-t border-[#EAE6F2] shrink-0">
        <div className="flex items-center gap-2 bg-[#F7F6FA] border border-[#E5E1F0] focus-within:border-[#8B7CE8] rounded-xl px-3 py-1.5 transition-colors">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            placeholder={`Ask ${roleConfig.name}...`}
            className="flex-1 bg-transparent text-xs text-[#211D2B] placeholder-[#8C849E] focus:outline-none disabled:opacity-60"
          />
          <button
            onClick={() => handleSendMessage()}
            disabled={isLoading || !input.trim()}
            className="w-7 h-7 rounded-lg bg-[#5B4886] hover:bg-[#48386B] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
          >
            <Send size={13} />
          </button>
        </div>
        <div className="flex items-center justify-between text-[10px] text-[#8C849E] mt-1.5 px-1">
          <span className="flex items-center gap-1">
            <Sparkles size={10} className="text-[#8B7CE8]" />
            Role-gated live microservice queries & RAG
          </span>
          <span className="font-semibold text-[#5B4886]">AEGIS ASSISTANT</span>
        </div>
      </div>
    </div>
  );
};
