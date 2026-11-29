import React, { useState } from 'react';
import { SourceReference } from '../../types/aiChat';
import { BookOpen, ChevronDown, ChevronUp } from 'lucide-react';

interface AISourceReferenceProps {
  sources: SourceReference[];
}

export const AISourceReference: React.FC<AISourceReferenceProps> = ({ sources }) => {
  const [isOpen, setIsOpen] = useState(false);

  if (!sources || sources.length === 0) return null;

  return (
    <div className="mt-2 text-xs">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 text-[11px] font-semibold text-[#5B4886] hover:text-[#423363] transition-colors py-1 cursor-pointer"
      >
        <BookOpen size={13} />
        <span>Referenced Documentation ({sources.length})</span>
        {isOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
      </button>

      {isOpen && (
        <div className="mt-1.5 space-y-1.5 pl-2 border-l-2 border-[#D5CCF5]">
          {sources.map((s, idx) => (
            <div
              key={idx}
              className="p-2 bg-[#F8F7FC] rounded-lg border border-[#EAE6F2] text-[11px] text-[#474154]"
            >
              <div className="flex items-center justify-between font-semibold text-[#211D2B] mb-0.5">
                <span>{s.title}</span>
                <span className="text-[10px] text-[#777181] font-normal">{s.section}</span>
              </div>
              <p className="line-clamp-2 text-[#5B4886] italic text-[10.5px]">
                "{s.snippet.trim()}"
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
