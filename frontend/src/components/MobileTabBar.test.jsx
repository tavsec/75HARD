import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MobileTabBar from './MobileTabBar';

test('renders 5 tab items', () => {
  render(<MobileTabBar active="today" accent="#22C55E" onNavigate={() => {}} />);
  expect(screen.getByText('TODAY')).toBeInTheDocument();
  expect(screen.getByText('GRID')).toBeInTheDocument();
  expect(screen.getByText('STATS')).toBeInTheDocument();
});

test('calls onNavigate on tab click', async () => {
  const onNavigate = vi.fn();
  render(<MobileTabBar active="today" accent="#22C55E" onNavigate={onNavigate} />);
  await userEvent.click(screen.getByText('GRID'));
  expect(onNavigate).toHaveBeenCalledWith('grid');
});
