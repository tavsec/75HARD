import { render, screen } from '@testing-library/react';
import OfflineBanner from './OfflineBanner';
import { useOnline } from '../hooks/useOnline';

vi.mock('../hooks/useOnline', () => ({ useOnline: vi.fn() }));

it('renders nothing when online', () => {
  useOnline.mockReturnValue(true);
  const { container } = render(<OfflineBanner />);
  expect(container).toBeEmptyDOMElement();
});

it('renders the offline message when offline', () => {
  useOnline.mockReturnValue(false);
  render(<OfflineBanner />);
  expect(screen.getByText(/offline/i)).toBeInTheDocument();
  expect(screen.getByText(/cached/i)).toBeInTheDocument();
});
