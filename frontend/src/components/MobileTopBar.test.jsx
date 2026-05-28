import { render, screen } from '@testing-library/react';
import MobileTopBar from './MobileTopBar';

test('renders brand and day number', () => {
  render(<MobileTopBar accent="#22C55E" day={32} />);
  expect(screen.getByText('HARD')).toBeInTheDocument();
  expect(screen.getByText(/DAY 32/)).toBeInTheDocument();
});
