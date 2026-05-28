import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import UpdateBanner from './UpdateBanner';
import { useRegisterSW } from 'virtual:pwa-register/react';

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: vi.fn(),
}));

it('renders nothing when no update is pending', () => {
  useRegisterSW.mockReturnValue({ needRefresh: [false], updateServiceWorker: vi.fn() });
  const { container } = render(<UpdateBanner />);
  expect(container).toBeEmptyDOMElement();
});

it('renders the update banner when an update is waiting', () => {
  useRegisterSW.mockReturnValue({ needRefresh: [true], updateServiceWorker: vi.fn() });
  render(<UpdateBanner />);
  expect(screen.getByText(/update available/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /reload/i })).toBeInTheDocument();
});

it('calls updateServiceWorker(true) when reload is clicked', async () => {
  const updateServiceWorker = vi.fn();
  useRegisterSW.mockReturnValue({ needRefresh: [true], updateServiceWorker });
  render(<UpdateBanner />);
  await userEvent.click(screen.getByRole('button', { name: /reload/i }));
  expect(updateServiceWorker).toHaveBeenCalledWith(true);
});
