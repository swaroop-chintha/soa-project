import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { AIChatWindow } from './AIChatWindow';
import { Bot, Sparkles } from 'lucide-react';

export const AIChatWidget: React.FC = () => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  // If user is not authenticated, do not show the widget
  if (!user) {
    return null;
  }

  const roleLabel = 'AEGIS ASSISTANT';

  return (
    <>
      {/* Floating Trigger Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 bg-[#5B4886] hover:bg-[#48386B] text-white rounded-full shadow-xl hover:shadow-2xl transition-all duration-300 group cursor-pointer border border-[#8B7CE8]/30"
          aria-label="Open AEGIS ASSISTANT"
        >
          <div className="relative">
            <Bot size={20} className="transition-transform group-hover:scale-110" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-[#5B4886] animate-pulse" />
          </div>
          <span className="text-xs font-bold tracking-wide pr-1">
            {roleLabel}
          </span>
          <Sparkles size={14} className="text-[#D5CCF5]" />
        </button>
      )}

      {/* Floating Chat Modal */}
      {isOpen && (
        <AIChatWindow
          onClose={() => setIsOpen(false)}
          onMinimize={() => setIsOpen(false)}
        />
      )}
    </>
  );
};

export default AIChatWidget;
