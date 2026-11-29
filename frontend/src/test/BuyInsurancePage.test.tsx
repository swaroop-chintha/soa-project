import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { BuyInsurancePage } from '../pages/BuyInsurancePage';
import { policyService } from '../services/policyService';

vi.mock('../services/policyService', () => ({
  policyService: {
    getCatalogueImages: vi.fn(),
  },
}));

describe('BuyInsurancePage Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (policyService.getCatalogueImages as any).mockResolvedValue({
      HEALTH: {
        imageUrl: 'https://images.unsplash.com/mock-health.jpg',
        title: 'Health Coverage',
        creator: 'Photographer',
        license: 'CC-BY',
      },
    });
  });

  it('renders catalogue header, category filters, and insurance products', async () => {
    render(
      <BrowserRouter>
        <BuyInsurancePage />
      </BrowserRouter>
    );

    expect(screen.getByText('Insurance Product Catalogue')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /All Insurance Plans/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Health Insurance/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Motor Insurance/i })).toBeInTheDocument();

    // Check presence of products
    expect(screen.getByText('Aegis Comprehensive Health Guard')).toBeInTheDocument();
    expect(screen.getByText('Aegis Premier Motor Shield')).toBeInTheDocument();
  });

  it('filters insurance products when a category filter button is clicked', async () => {
    render(
      <BrowserRouter>
        <BuyInsurancePage />
      </BrowserRouter>
    );

    // Initially both Health and Motor products are displayed
    expect(screen.getByText('Aegis Comprehensive Health Guard')).toBeInTheDocument();
    expect(screen.getByText('Aegis Premier Motor Shield')).toBeInTheDocument();

    // Click 'Health Insurance' category button
    const healthFilterBtn = screen.getByRole('button', { name: /Health Insurance/i });
    fireEvent.click(healthFilterBtn);

    // Only Health should remain; Motor should be filtered out
    expect(screen.getByText('Aegis Comprehensive Health Guard')).toBeInTheDocument();
    expect(screen.queryByText('Aegis Premier Motor Shield')).not.toBeInTheDocument();
  });

  it('opens product specifications modal when View Full Specifications is clicked', async () => {
    render(
      <BrowserRouter>
        <BuyInsurancePage />
      </BrowserRouter>
    );

    // Find View Full Specifications buttons
    const detailButtons = screen.getAllByRole('button', { name: /View Full Specifications/i });
    fireEvent.click(detailButtons[0]);

    // Modal with product benefits and exclusions should appear
    await waitFor(() => {
      expect(screen.getByText(/Included Benefits & Coverage/i)).toBeInTheDocument();
      expect(screen.getByText(/Exclusions & Moratoriums/i)).toBeInTheDocument();
    });
  });
});
