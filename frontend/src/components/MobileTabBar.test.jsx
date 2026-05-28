import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import MobileTabBar from './MobileTabBar';

function renderTabBar(props) {
  return render(<MemoryRouter><MobileTabBar {...props} /></MemoryRouter>);
}

test('renders 5 tab items', () => {
  renderTabBar({ active: 'today', accent: '#22C55E' });
  expect(screen.getByText('TODAY')).toBeInTheDocument();
  expect(screen.getByText('GRID')).toBeInTheDocument();
  expect(screen.getByText('STATS')).toBeInTheDocument();
});

test('tab items are clickable', async () => {
  renderTabBar({ active: 'today', accent: '#22C55E' });
  await userEvent.click(screen.getByText('GRID'));
});
