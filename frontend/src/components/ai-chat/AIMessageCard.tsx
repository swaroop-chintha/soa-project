import React, { useState } from 'react';
import { ChatMessage } from '../../types/aiChat';
import { AIChartRenderer } from './AIChartRenderer';
import { AISourceReference } from './AISourceReference';
import { Bot, User, Sparkles, Copy, Check, BookOpen } from 'lucide-react';

interface AIMessageCardProps {
  message: ChatMessage;
}

type MarkdownBlock =
  | { type: 'heading'; level: 1 | 2 | 3 | 4; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'table'; headers: string[]; alignments: ('left' | 'right' | 'center')[]; rows: string[][] }
  | { type: 'codeblock'; language: string; code: string }
  | { type: 'blockquote'; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'sources'; items: string[] }
  | { type: 'spacer' };

export const AIMessageCard: React.FC<AIMessageCardProps> = ({ message }) => {
  const isUser = message.role === 'user';
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!message.content) return;
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Inline formatting for **bold**, *italic*, `code`, and [link](url)
  const renderInlineSpans = (text: string) => {
    const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
    const parts = text.split(regex);

    return parts.map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={index} className="font-semibold text-[#181520]">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('*') && part.endsWith('*')) {
        return (
          <em key={index} className="italic text-[#342D45]">
            {part.slice(1, -1)}
          </em>
        );
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={index}
            className="px-1.5 py-0.5 mx-0.5 text-[11px] font-mono bg-[#EAE6F2] text-[#423363] rounded font-medium"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      if (part.startsWith('[') && part.includes('](') && part.endsWith(')')) {
        const match = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (match) {
          return (
            <a
              key={index}
              href={match[2]}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#68529B] hover:text-[#4B3777] underline decoration-[#C4BED4] font-medium transition-colors"
            >
              {match[1]}
            </a>
          );
        }
      }
      return part;
    });
  };

  // Structured Markdown block parser
  const parseMarkdownBlocks = (rawText: string): MarkdownBlock[] => {
    const lines = rawText.split('\n');
    const blocks: MarkdownBlock[] = [];
    let i = 0;

    while (i < lines.length) {
      const rawLine = lines[i];
      const trimmed = rawLine.trim();

      // Empty line / spacer
      if (!trimmed) {
        if (blocks.length > 0 && blocks[blocks.length - 1].type !== 'spacer') {
          blocks.push({ type: 'spacer' });
        }
        i++;
        continue;
      }

      // Compact Sources block (e.g. "**Sources:**" or "Sources:")
      if (/^\*{0,2}Sources:?\*{0,2}$/i.test(trimmed)) {
        const sourceItems: string[] = [];
        i++;
        while (i < lines.length && (lines[i].trim().startsWith('- ') || lines[i].trim().startsWith('* '))) {
          sourceItems.push(lines[i].trim().slice(2));
          i++;
        }
        if (sourceItems.length > 0) {
          blocks.push({ type: 'sources', items: sourceItems });
          continue;
        }
      }

      // Fenced Code block (```language ... ```)
      if (trimmed.startsWith('```')) {
        const language = trimmed.slice(3).trim();
        const codeLines: string[] = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i]);
          i++;
        }
        if (i < lines.length && lines[i].trim().startsWith('```')) {
          i++;
        }
        blocks.push({ type: 'codeblock', language, code: codeLines.join('\n') });
        continue;
      }

      // Heading (#, ##, ###, ####)
      if (trimmed.startsWith('#')) {
        const match = trimmed.match(/^(#{1,4})\s+(.+)$/);
        if (match) {
          blocks.push({
            type: 'heading',
            level: match[1].length as 1 | 2 | 3 | 4,
            text: match[2],
          });
          i++;
          continue;
        }
      }

      // Markdown Table: line has '|' and next line is separator '|---|...'
      const isSepLine = (line: string) => new RegExp('^\\|[\\-\\:\\s\\|]+\\|$').test(line);
      if (
        trimmed.startsWith('|') &&
        trimmed.endsWith('|') &&
        i + 1 < lines.length &&
        isSepLine(lines[i + 1].trim())
      ) {
        const parseCells = (l: string) =>
          l
            .replace(/^\|/, '')
            .replace(/\|$/, '')
            .split('|')
            .map((c) => c.trim());

        const headers = parseCells(trimmed);
        const sepCells = parseCells(lines[i + 1].trim());
        const alignments = sepCells.map((c) => {
          const left = c.startsWith(':');
          const right = c.endsWith(':');
          if (left && right) return 'center' as const;
          if (right) return 'right' as const;
          return 'left' as const;
        });

        i += 2;
        const rows: string[][] = [];
        while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
          rows.push(parseCells(lines[i].trim()));
          i++;
        }

        blocks.push({ type: 'table', headers, alignments, rows });
        continue;
      }

      // Unordered list (- item or * item)
      if (/^[-*]\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
          i++;
        }
        blocks.push({ type: 'ul', items });
        continue;
      }

      // Ordered list (1. item, 2. item)
      if (/^\d+\.\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
          i++;
        }
        blocks.push({ type: 'ol', items });
        continue;
      }

      // Blockquote (> text)
      if (trimmed.startsWith('>')) {
        const quoteLines: string[] = [];
        while (i < lines.length && lines[i].trim().startsWith('>')) {
          quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
          i++;
        }
        blocks.push({ type: 'blockquote', text: quoteLines.join(' ') });
        continue;
      }

      // Normal paragraph (collect contiguous text lines)
      const paraLines: string[] = [trimmed];
      i++;
      while (
        i < lines.length &&
        lines[i].trim() &&
        !lines[i].trim().startsWith('#') &&
        !lines[i].trim().startsWith('>') &&
        !/^[-*]\s+/.test(lines[i].trim()) &&
        !/^\d+\.\s+/.test(lines[i].trim()) &&
        !(lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) &&
        !/^\*{0,2}Sources:?\*{0,2}$/i.test(lines[i].trim())
      ) {
        paraLines.push(lines[i].trim());
        i++;
      }
      blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
    }

    return blocks;
  };

  const renderBlocks = (blocks: MarkdownBlock[]) => {
    return blocks.map((block, idx) => {
      switch (block.type) {
        case 'heading': {
          if (block.level === 1 || block.level === 2) {
            return (
              <h3 key={idx} className="font-bold text-[#211D2B] text-sm sm:text-base mt-3 mb-1.5 text-[#30264A]">
                {renderInlineSpans(block.text)}
              </h3>
            );
          }
          if (block.level === 3) {
            return (
              <h4 key={idx} className="font-semibold text-[#5B4886] text-xs sm:text-sm mt-2.5 mb-1">
                {renderInlineSpans(block.text)}
              </h4>
            );
          }
          return (
            <h5 key={idx} className="font-semibold text-[#30264A] text-xs mt-2 mb-1">
              {renderInlineSpans(block.text)}
            </h5>
          );
        }

        case 'paragraph':
          return (
            <p key={idx} className="text-xs sm:text-[13px] leading-relaxed my-1.5 text-[#211D2B]">
              {renderInlineSpans(block.text)}
            </p>
          );

        case 'ul':
          return (
            <ul key={idx} className="my-1.5 space-y-1 pl-4 list-disc marker:text-[#8B7CE8]">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="text-xs sm:text-[13px] leading-relaxed text-[#211D2B]">
                  {renderInlineSpans(item)}
                </li>
              ))}
            </ul>
          );

        case 'ol':
          return (
            <ol key={idx} className="my-1.5 space-y-1 pl-5 list-decimal marker:text-[#5B4886] marker:font-semibold">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="text-xs sm:text-[13px] leading-relaxed text-[#211D2B]">
                  {renderInlineSpans(item)}
                </li>
              ))}
            </ol>
          );

        case 'table':
          return (
            <div key={idx} className="my-2.5 overflow-x-auto rounded-xl border border-[#E5E1F0] shadow-2xs max-w-full">
              <table className="w-full text-[11px] sm:text-xs text-left border-collapse">
                <thead className="bg-[#F4F1FB] text-[#30264A] border-b border-[#E5E1F0]">
                  <tr>
                    {block.headers.map((h, hIdx) => {
                      const align = block.alignments[hIdx] || 'left';
                      return (
                        <th
                          key={hIdx}
                          className={`py-2 px-3 font-semibold ${
                            align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left'
                          }`}
                        >
                          {renderInlineSpans(h)}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EDF8] bg-white">
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-[#FAF9FD] transition-colors">
                      {row.map((cell, cIdx) => {
                        const align = block.alignments[cIdx] || 'left';
                        return (
                          <td
                            key={cIdx}
                            className={`py-1.5 px-3 text-[#30264A] ${
                              align === 'right' ? 'text-right font-medium' : align === 'center' ? 'text-center' : 'text-left'
                            }`}
                          >
                            {renderInlineSpans(cell)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );

        case 'codeblock':
          return (
            <div
              key={idx}
              className="my-2.5 rounded-xl bg-[#1E192B] text-slate-100 p-3 text-[11px] font-mono overflow-x-auto shadow-inner border border-[#3A334A]"
            >
              {block.language && (
                <div className="text-[10px] text-[#A69EBF] uppercase mb-1.5 font-semibold tracking-wider flex items-center justify-between border-b border-white/10 pb-1">
                  <span>{block.language}</span>
                  <span className="text-[9px] text-[#7C7396]">code</span>
                </div>
              )}
              <pre className="whitespace-pre overflow-x-auto leading-relaxed">
                <code>{block.code}</code>
              </pre>
            </div>
          );

        case 'blockquote':
          return (
            <blockquote
              key={idx}
              className="border-l-2 border-[#5B4886] pl-2.5 my-1.5 text-[11px] sm:text-xs text-[#554E63] italic bg-[#F7F6FA] py-1 rounded-r"
            >
              {renderInlineSpans(block.text)}
            </blockquote>
          );

        case 'sources':
          return (
            <div key={idx} className="mt-3 pt-2 border-t border-[#EAE6F2]/80">
              <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-[#5B4886] uppercase tracking-wider mb-1.5">
                <BookOpen size={11} />
                <span>Sources</span>
              </div>
              <div className="space-y-1">
                {block.items.map((src, sIdx) => {
                  const parts = src.split('—').map((s) => s.trim());
                  return (
                    <div
                      key={sIdx}
                      className="flex items-start gap-1.5 text-[11px] text-[#4D4759] bg-[#F7F5FC] px-2.5 py-1.5 rounded-lg border border-[#E9E4F5]"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#8B7CE8] mt-1 shrink-0" />
                      <div>
                        <span className="font-semibold text-[#211D2B]">{parts[0]}</span>
                        {parts[1] && (
                          <span className="text-[#6D657E] text-[10.5px] ml-1">
                            — {parts[1]}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );

        case 'spacer':
          return <div key={idx} className="h-1.5" />;

        default:
          return null;
      }
    });
  };

  return (
    <div className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'} my-2`}>
      {!isUser && (
        <div className="w-7 h-7 rounded-lg bg-[#5B4886] flex items-center justify-center text-white shrink-0 mt-0.5 shadow-sm">
          <Bot size={15} />
        </div>
      )}

      <div
        className={`max-w-[85%] rounded-2xl p-3 sm:p-3.5 shadow-sm ${
          isUser
            ? 'bg-[#5B4886] text-white rounded-tr-none'
            : 'bg-white text-[#211D2B] border border-[#EAE6F2] rounded-tl-none'
        }`}
      >
        {!isUser && message.agentName && (
          <div className="flex items-center justify-between gap-1.5 mb-1.5 pb-1 border-b border-[#F0EDFF]">
            <div className="flex items-center gap-1.5">
              <Sparkles size={11} className="text-[#8B7CE8]" />
              <span className="text-[10.5px] font-semibold text-[#5B4886] uppercase tracking-wider">
                {message.agentName}
              </span>
            </div>
            {message.content && !message.isStreaming && (
              <button
                onClick={handleCopy}
                title="Copy response"
                className="text-[#A69EBF] hover:text-[#5B4886] p-0.5 rounded transition-colors cursor-pointer"
              >
                {copied ? <Check size={11} className="text-emerald-500" /> : <Copy size={11} />}
              </button>
            )}
          </div>
        )}

        <div className={isUser ? 'text-white' : 'text-[#211D2B]'}>
          {message.content ? (
            renderBlocks(parseMarkdownBlocks(message.content))
          ) : message.isStreaming ? (
            <div className="flex items-center gap-2 py-1 text-xs text-[#8C849E] animate-pulse">
              <span className="w-1.5 h-1.5 bg-[#8B7CE8] rounded-full animate-bounce" />
              <span>AEGIS ASSISTANT is thinking...</span>
            </div>
          ) : (
            <p className="text-xs text-rose-500 italic">No response content available.</p>
          )}
        </div>

        {/* Live Analytics Chart */}
        {message.chart && <AIChartRenderer chart={message.chart} />}

        {/* RAG Reference Sources Drawer */}
        {message.sources && message.sources.length > 0 && (
          <AISourceReference sources={message.sources} />
        )}

        <div className={`text-[9.5px] mt-1.5 text-right ${isUser ? 'text-[#E0DBF5]' : 'text-[#8C849E]'}`}>
          {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>

      {isUser && (
        <div className="w-7 h-7 rounded-lg bg-[#30264A] flex items-center justify-center text-white shrink-0 mt-0.5 shadow-sm">
          <User size={15} />
        </div>
      )}
    </div>
  );
};
