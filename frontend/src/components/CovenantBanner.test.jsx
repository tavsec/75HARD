import { render, screen } from '@testing-library/react';
import CovenantBanner from './CovenantBanner';

test('shows reset message when not done', () => {
  render(<CovenantBanner allDone={false} accent="#22C55E" />);
  expect(screen.getByText(/miss one task/i)).toBeInTheDocument();
});

test('shows complete message when all done', () => {
  render(<CovenantBanner allDone={true} accent="#22C55E" />);
  expect(screen.getByText(/day complete/i)).toBeInTheDocument();
});
