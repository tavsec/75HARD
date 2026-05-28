import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Sidebar from './Sidebar';

function renderSidebar(props) {
  return render(<MemoryRouter><Sidebar {...props} /></MemoryRouter>);
}

test('renders brand logo', () => {
  renderSidebar({ active: 'today', accent: '#22C55E' });
  expect(screen.getByText('75')).toBeInTheDocument();
  expect(screen.getByText('HARD')).toBeInTheDocument();
});

test('active nav item highlighted', () => {
  const { container } = renderSidebar({ active: 'grid', accent: '#22C55E' });
  const items = container.querySelectorAll('nav > div');
  const gridItem = Array.from(items).find(el => el.textContent === 'THE GRID');
  expect(gridItem.style.color).toBe('rgb(244, 241, 234)');
});

test('nav items are clickable', async () => {
  renderSidebar({ active: 'today', accent: '#22C55E' });
  await userEvent.click(screen.getByText('LOG'));
});
