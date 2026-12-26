import React from 'react';
import { render, screen } from '@testing-library/react';
import { Badge, ProgressBar, ScoreRing } from './ui';

describe('ui primitives', () => {
  it('Badge renders its label', () => {
    render(<Badge tone="green">In range</Badge>);
    expect(screen.getByText('In range')).toBeInTheDocument();
  });

  it('ProgressBar clamps values and exposes ARIA attributes', () => {
    const { rerender } = render(<ProgressBar value={150} label="Budget used" />);
    const bar = screen.getByRole('progressbar', { name: 'Budget used' });
    expect(bar).toHaveAttribute('aria-valuenow', '100');

    rerender(<ProgressBar value={-20} label="Budget used" />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  });

  it('ScoreRing exposes an accessible label', () => {
    render(<ScoreRing value={87.6} sublabel="excellent" />);
    expect(screen.getByRole('img', { name: 'Score: 88 out of 100' })).toBeInTheDocument();
  });
});
