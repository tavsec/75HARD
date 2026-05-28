import { render, screen } from '@testing-library/react';
import PageHeader from './PageHeader';

test('renders eyebrow and title', () => {
  render(<PageHeader eyebrow="Daily journal" title="Log" accent="#22C55E" />);
  expect(screen.getByText('Daily journal')).toBeInTheDocument();
  expect(screen.getByText('Log')).toBeInTheDocument();
});
