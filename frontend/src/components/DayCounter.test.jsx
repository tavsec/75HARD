import { render, screen } from '@testing-library/react';
import DayCounter from './DayCounter';

test('displays day number padded to 2 digits', () => {
  render(<DayCounter day={7} total={75} accent="#22C55E" />);
  expect(screen.getByText('07')).toBeInTheDocument();
});

test('displays correct progress text', () => {
  render(<DayCounter day={15} total={75} accent="#22C55E" />);
  expect(screen.getByText('20% COMPLETE')).toBeInTheDocument();
  expect(screen.getByText('60 DAYS LEFT')).toBeInTheDocument();
});
