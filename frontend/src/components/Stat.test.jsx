import { render, screen } from '@testing-library/react';
import Stat from './Stat';

test('renders label and value', () => {
  render(<Stat label="Streak" value="31" unit="DAYS" accent="#22C55E" />);
  expect(screen.getByText('Streak')).toBeInTheDocument();
  expect(screen.getByText('31')).toBeInTheDocument();
  expect(screen.getByText('DAYS')).toBeInTheDocument();
});

test('renders without unit', () => {
  render(<Stat label="Done" value="4/6" accent="#22C55E" />);
  expect(screen.getByText('4/6')).toBeInTheDocument();
});
