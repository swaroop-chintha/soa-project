import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SummaryCard } from '../components/SummaryCard';
import { Activity } from 'lucide-react';

describe('SummaryCard Component', () => {
  it('renders title, value, and subtitle correctly', async () => {
    render(
      <SummaryCard
        title="Active Policies"
        value="12"
        subtitle="Policies currently in force"
        icon={Activity}
      />
    );

    expect(screen.getByText('Active Policies')).toBeInTheDocument();
    expect(screen.getByText('Policies currently in force')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('12')).toBeInTheDocument();
    }, { timeout: 2000 });
  });

  it('renders positive trend badge when trend is provided', () => {
    render(
      <SummaryCard
        title="Settlement Rate"
        value="98.5%"
        trend={{ label: '+2.4% this month', positive: true }}
      />
    );

    expect(screen.getByText('+2.4% this month')).toBeInTheDocument();
  });

  it('fires onClick callback when clicked', () => {
    const handleClick = vi.fn();
    render(
      <SummaryCard
        title="Pending Claims"
        value="3"
        onClick={handleClick}
      />
    );

    const card = screen.getByText('Pending Claims').closest('div');
    if (card) fireEvent.click(card);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});
