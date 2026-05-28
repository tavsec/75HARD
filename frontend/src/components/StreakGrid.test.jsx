import { render } from '@testing-library/react';
import StreakGrid from './StreakGrid';

test('renders 75 cells', () => {
  const { container } = render(<StreakGrid days={[]} currentDay={1} accent="#22C55E" />);
  const grid = container.querySelector('[style*="grid-template-columns"]');
  expect(grid.children.length).toBe(75);
});

test('isMobile uses 15 columns', () => {
  const { container } = render(<StreakGrid days={[]} currentDay={1} accent="#22C55E" isMobile={true} />);
  const grid = container.querySelector('[style*="grid-template-columns"]');
  // gridTemplateColumns is repeat(15, 1fr) for mobile
  expect(grid.style.gridTemplateColumns).toBe('repeat(15, 1fr)');
});
