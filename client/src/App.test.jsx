import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import Badge, { StockStatusBadge } from './components/Badge.jsx';
import { formatCurrency } from './utils/format.js';

describe('UI utilities and components', () => {
  it('formats currency values', () => {
    expect(formatCurrency(1234.5)).toBe('$1,234.50');
  });

  it('renders the correct stock status badge', () => {
    const { rerender } = render(<StockStatusBadge quantity={0} reorderLevel={5} />);
    expect(screen.getByText('Out of stock')).toBeInTheDocument();

    rerender(<StockStatusBadge quantity={3} reorderLevel={5} />);
    expect(screen.getByText('Low stock')).toBeInTheDocument();

    rerender(<StockStatusBadge quantity={10} reorderLevel={5} />);
    expect(screen.getByText('In stock')).toBeInTheDocument();
  });

  it('renders a generic badge', () => {
    render(<Badge variant="green">OK</Badge>);
    expect(screen.getByText('OK')).toBeInTheDocument();
  });
});
