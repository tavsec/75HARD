import { render, screen } from '@testing-library/react';
import Pill from './Pill';

test('renders children text', () => {
  render(<Pill tone="muted">Hit</Pill>);
  expect(screen.getByText('Hit')).toBeInTheDocument();
});

test('muted tone: color #a8a59b', () => {
  const { container } = render(<Pill tone="muted">Hit</Pill>);
  expect(container.firstChild.style.color).toBe('rgb(168, 165, 155)');
});

test('danger tone: color #d97757', () => {
  const { container } = render(<Pill tone="danger">Miss</Pill>);
  expect(container.firstChild.style.color).toBe('rgb(217, 119, 87)');
});

test('accent tone: color equals accent prop', () => {
  const { container } = render(<Pill tone="accent" accent="#22C55E">Live</Pill>);
  // jsdom normalizes hex colors to rgb
  expect(container.firstChild.style.color).toBe('rgb(34, 197, 94)');
});
