import { render } from '@testing-library/react';
import WaterDots from './WaterDots';

test('renders 16 dots by default', () => {
  const { container } = render(<WaterDots value={8} accent="#22C55E" />);
  expect(container.firstChild.children.length).toBe(16);
});

test('renders target number of dots', () => {
  const { container } = render(<WaterDots value={3} target={8} accent="#22C55E" />);
  expect(container.firstChild.children.length).toBe(8);
});

test('filled dots have accent background', () => {
  const { container } = render(<WaterDots value={4} target={8} accent="#22C55E" />);
  const dots = container.firstChild.children;
  // jsdom normalizes hex colors to rgb
  expect(dots[0].style.background).toBe('rgb(34, 197, 94)');
  expect(dots[4].style.background).toBe('rgb(26, 26, 24)');
});
