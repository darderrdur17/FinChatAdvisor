import React from 'react';
import { render, screen } from '@testing-library/react';
import MarkdownLite from './MarkdownLite';

describe('MarkdownLite', () => {
  it('renders bold text, headings, bullets and numbered lists', () => {
    const content = [
      '**Budget Planning**',
      '',
      'The 50/30/20 rule:',
      '- **50%** for needs',
      '- **30%** for wants',
      '',
      '1. Track spending',
      '2. Set a target',
      '',
      '### Next step',
    ].join('\n');

    const { container } = render(<MarkdownLite content={content} />);

    expect(screen.getByText('Budget Planning').tagName).toBe('STRONG');
    expect(screen.getByText('50%').tagName).toBe('STRONG');
    expect(screen.getByText('Next step').tagName).toBe('H4');

    const listItems = container.querySelectorAll('li');
    expect(listItems).toHaveLength(4);
    expect(container.querySelectorAll('ul')).toHaveLength(2);
  });

  it('renders inline code and plain paragraphs', () => {
    render(<MarkdownLite content={'Use `50/30/20` as a starting point.'} />);
    expect(screen.getByText('50/30/20').tagName).toBe('CODE');
    expect(screen.getByText(/as a starting point/)).toBeInTheDocument();
  });

  it('handles empty content without crashing', () => {
    const { container } = render(<MarkdownLite content="" />);
    expect(container.firstChild).toBeEmptyDOMElement();
  });
});
