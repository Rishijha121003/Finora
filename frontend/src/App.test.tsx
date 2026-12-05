import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('Finora App', () => {
  it('renders the landing page with clear positioning and auth CTAs', async () => {
    window.history.pushState({}, '', '/');
    render(<App />);
    expect(
      await screen.findByText(/Your Money\. Your Clarity\. Your Finora\./i),
    ).toBeInTheDocument();
    const ctaLinks = await screen.findAllByRole('link', { name: /^Get Started$/i });
    expect(ctaLinks.length).toBeGreaterThanOrEqual(2);
    expect(ctaLinks[0]).toHaveAttribute('href', '/register');
  });

  it('renders the login form on /login', async () => {
    window.history.pushState({}, '', '/login');
    render(<App />);
    expect(await screen.findByText(/Welcome back/i)).toBeInTheDocument();
    expect(await screen.findByLabelText(/Email address/i)).toBeInTheDocument();
  });
});
