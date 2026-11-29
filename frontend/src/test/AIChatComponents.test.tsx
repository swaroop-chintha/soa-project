import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AIMessageCard } from '../components/ai-chat/AIMessageCard';
import { ChatMessage } from '../types/aiChat';

describe('AIMessageCard & AI Chat Rendering', () => {
  it('renders user message correctly', () => {
    const userMsg: ChatMessage = {
      id: 'msg-1',
      role: 'user',
      content: 'Show me my active insurance policies',
      timestamp: new Date().toISOString(),
    };

    render(<AIMessageCard message={userMsg} />);
    expect(screen.getByText('Show me my active insurance policies')).toBeInTheDocument();
  });

  it('renders assistant markdown content with headings and lists', () => {
    const assistantMsg: ChatMessage = {
      id: 'msg-2',
      role: 'assistant',
      agentName: 'AEGIS ASSISTANT',
      content: '**Current Queue**\n- Pending claims: 0\n- Pending liability: ₹0.00\n\n**Adjudication Summary**\n- Approved: 19\n- Rejected: 13',
      timestamp: new Date().toISOString(),
    };

    render(<AIMessageCard message={assistantMsg} />);
    expect(screen.getByText('Current Queue')).toBeInTheDocument();
    expect(screen.getByText(/Pending claims: 0/i)).toBeInTheDocument();
    expect(screen.getByText('Adjudication Summary')).toBeInTheDocument();
  });

  it('renders Markdown tables with headers and row values', () => {
    const tableMsg: ChatMessage = {
      id: 'msg-3',
      role: 'assistant',
      agentName: 'AEGIS ADMIN ASSISTANT',
      content: '| Status | Count | Percentage |\n|---|---:|---:|\n| Approved | 19 | 59.4% |\n| Rejected | 13 | 40.6% |',
      timestamp: new Date().toISOString(),
    };

    render(<AIMessageCard message={tableMsg} />);
    expect(screen.getByText('Status')).toBeInTheDocument();
    expect(screen.getByText('Count')).toBeInTheDocument();
    expect(screen.getByText('Percentage')).toBeInTheDocument();
    expect(screen.getByText('Approved')).toBeInTheDocument();
    expect(screen.getByText('59.4%')).toBeInTheDocument();
  });

  it('renders interactive chart when message contains ChartData', () => {
    const chartMsg: ChatMessage = {
      id: 'msg-4',
      role: 'assistant',
      content: 'Here is the platform claim status distribution:',
      chart: {
        chart_type: 'bar',
        title: 'Platform Claim Distribution',
        data: [
          { status: 'Approved', count: 19 },
          { status: 'Rejected', count: 13 },
        ],
        x_key: 'status',
        y_keys: ['count'],
      },
      timestamp: new Date().toISOString(),
    };

    render(<AIMessageCard message={chartMsg} />);
    expect(screen.getByText('Platform Claim Distribution')).toBeInTheDocument();
  });

  it('renders citation source references when sources are attached', () => {
    const sourceMsg: ChatMessage = {
      id: 'msg-5',
      role: 'assistant',
      content: 'Adjudication guidelines require 48-hour triage.',
      sources: [
        {
          title: 'Underwriting SLA Guidelines',
          snippet: 'Claims exceeding ₹100,000 undergo senior adjuster review.',
          source_path: 'docs/sla.md',
          section: 'Triage',
        },
      ],
      timestamp: new Date().toISOString(),
    };

    render(<AIMessageCard message={sourceMsg} />);
    const accordionBtn = screen.getByRole('button', { name: /Referenced Documentation/i });
    expect(accordionBtn).toBeInTheDocument();

    // Expand accordion to see citation sources
    fireEvent.click(accordionBtn);
    expect(screen.getByText(/Underwriting SLA Guidelines/i)).toBeInTheDocument();
  });
});
