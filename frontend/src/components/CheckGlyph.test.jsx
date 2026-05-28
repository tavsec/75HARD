import { render } from '@testing-library/react';
import CheckGlyph from './CheckGlyph';

test('unchecked: transparent bg, no svg', () => {
  const { container } = render(<CheckGlyph checked={false} accent="#22C55E" />);
  expect(container.firstChild.style.background).toBe('transparent');
  expect(container.querySelector('svg')).toBeNull();
});

test('checked: accent bg, svg checkmark present', () => {
  const { container } = render(<CheckGlyph checked={true} accent="#22C55E" />);
  // jsdom normalizes hex colors to rgb
  expect(container.firstChild.style.background).toBe('rgb(34, 197, 94)');
  expect(container.querySelector('path')).toBeTruthy();
});
