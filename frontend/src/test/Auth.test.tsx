import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { Auth2 } from '../components/auth/Auth2';

describe('Auth2 / Login Form Component', () => {
  it('renders username and password inputs, remember me checkbox, and submit button', () => {
    render(
      <BrowserRouter>
        <Auth2 onLogin={vi.fn()} />
      </BrowserRouter>
    );

    expect(screen.getByPlaceholderText(/e\.g\. admin or user/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Enter your password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign In/i })).toBeInTheDocument();
    expect(screen.getByText(/Remember me/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Sign up/i })).toBeInTheDocument();
  });

  it('validates empty inputs and displays error message when submitted empty', async () => {
    const handleLogin = vi.fn();
    render(
      <BrowserRouter>
        <Auth2 onLogin={handleLogin} />
      </BrowserRouter>
    );

    const submitBtn = screen.getByRole('button', { name: /Sign In/i });
    const form = submitBtn.closest('form')!;
    fireEvent.submit(form);

    expect(await screen.findByText(/Please enter both username and password/i)).toBeInTheDocument();
    expect(handleLogin).not.toHaveBeenCalled();
  });

  it('calls onLogin with credentials when valid input is submitted', async () => {
    const handleLogin = vi.fn().mockResolvedValue(undefined);
    render(
      <BrowserRouter>
        <Auth2 onLogin={handleLogin} />
      </BrowserRouter>
    );

    const usernameInput = screen.getByPlaceholderText(/e\.g\. admin or user/i);
    const passwordInput = screen.getByPlaceholderText(/Enter your password/i);
    const submitBtn = screen.getByRole('button', { name: /Sign In/i });

    fireEvent.change(usernameInput, { target: { value: 'admin' } });
    fireEvent.change(passwordInput, { target: { value: 'admin123' } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(handleLogin).toHaveBeenCalledWith({
        username: 'admin',
        password: 'admin123'
      });
    });
  });

  it('displays external server error when authentication fails', () => {
    render(
      <BrowserRouter>
        <Auth2 onLogin={vi.fn()} error="Invalid username or password" />
      </BrowserRouter>
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Invalid username or password')).toBeInTheDocument();
  });

  it('disables submit button and shows loading state when loading prop is true', () => {
    const { container } = render(
      <BrowserRouter>
        <Auth2 onLogin={vi.fn()} loading={true} />
      </BrowserRouter>
    );

    const submitBtn = container.querySelector('#signin-btn') as HTMLButtonElement;
    expect(submitBtn).toBeDisabled();
    expect(submitBtn.querySelector('.animate-spin')).toBeInTheDocument();
  });
});
