import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Sidebar from './Sidebar';

test('renders brand logo', () => {
  render(<Sidebar active="today" accent="#22C55E" onNavigate={() => {}} />);
  expect(screen.getByText('75')).toBeInTheDocument();
  expect(screen.getByText('HARD')).toBeInTheDocument();
});

test('active nav item highlighted', () => {
  const { container } = render(<Sidebar active="grid" accent="#22C55E" onNavigate={() => {}} />);
  const items = container.querySelectorAll('nav > div');
  const gridItem = Array.from(items).find(el => el.textContent === 'THE GRID');
  expect(gridItem.style.color).toBe('rgb(244, 241, 234)');
});

test('calls onNavigate when item clicked', async () => {
  const onNavigate = vi.fn();
  render(<Sidebar active="today" accent="#22C55E" onNavigate={onNavigate} />);
  await userEvent.click(screen.getByText('LOG'));
  expect(onNavigate).toHaveBeenCalledWith('log');
});
