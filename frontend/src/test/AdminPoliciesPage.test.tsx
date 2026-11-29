import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { AdminPoliciesPage } from '../pages/admin/AdminPoliciesPage';
import { policyService } from '../services/policyService';

vi.mock('../services/policyService', () => ({
  policyService: {
    getPolicies: vi.fn(),
    searchOpenverseImages: vi.fn(),
    updatePolicyImage: vi.fn(),
  },
}));

const mockPolicies = [
  {
    id: 1,
    policyNumber: 'POL-101',
    customerName: 'Alice Smith',
    policyType: 'HEALTH',
    coverageAmount: 500000,
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    status: 'ACTIVE' as const,
    friendlyTitle: 'Alice Comprehensive Health Plan',
    coverImage: {
      imageUrl: 'https://images.unsplash.com/mock-health.jpg',
      title: 'Health Clinic',
      creator: 'Photographer',
      license: 'CC-BY',
    },
  },
  {
    id: 2,
    policyNumber: 'POL-102',
    customerName: 'Bob Jones',
    policyType: 'AUTO',
    coverageAmount: 300000,
    startDate: '2026-02-01',
    endDate: '2027-01-31',
    status: 'ACTIVE' as const,
    friendlyTitle: 'Bob Auto Shield',
    coverImage: {
      imageUrl: 'https://images.unsplash.com/mock-car.jpg',
      title: 'Automobile Highway',
      creator: 'Photographer 2',
      license: 'CC-BY-SA',
    },
  },
];

describe('AdminPoliciesPage Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (policyService.getPolicies as any).mockResolvedValue(mockPolicies);
  });

  it('renders portfolio header, policy cards, and customer names', async () => {
    render(
      <BrowserRouter>
        <AdminPoliciesPage />
      </BrowserRouter>
    );

    expect(await screen.findByText('Platform Policy Portfolio')).toBeInTheDocument();
    expect(screen.getByText('Alice Comprehensive Health Plan')).toBeInTheDocument();
    expect(screen.getByText('Bob Auto Shield')).toBeInTheDocument();
  });

  it('filters policies by search query', async () => {
    render(
      <BrowserRouter>
        <AdminPoliciesPage />
      </BrowserRouter>
    );

    await screen.findByText('Alice Comprehensive Health Plan');

    const searchInput = screen.getByPlaceholderText(/Search policy #, title, or customer/i);
    fireEvent.change(searchInput, { target: { value: 'Alice' } });

    expect(screen.getByText('Alice Comprehensive Health Plan')).toBeInTheDocument();
    expect(screen.queryByText('Bob Auto Shield')).not.toBeInTheDocument();
  });

  it('opens policy detail modal when a policy card is clicked', async () => {
    render(
      <BrowserRouter>
        <AdminPoliciesPage />
      </BrowserRouter>
    );

    const cardTitle = await screen.findByText('Alice Comprehensive Health Plan');
    const policyCard = cardTitle.closest('.cursor-pointer') || cardTitle.closest('div');
    if (policyCard) fireEvent.click(policyCard);

    await waitFor(() => {
      expect(screen.getByText(/Policy Details/i)).toBeInTheDocument();
    });
  });

  it('displays error state when API fails to load policies', async () => {
    (policyService.getPolicies as any).mockRejectedValue(new Error('Network connection timeout'));

    render(
      <BrowserRouter>
        <AdminPoliciesPage />
      </BrowserRouter>
    );

    expect(await screen.findByText(/An unexpected error occurred/i)).toBeInTheDocument();
  });
});
