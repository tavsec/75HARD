import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BinaryTask from './BinaryTask';

const task = { id: 'w1', label: 'Workout 1', sub: '45 min' };

test('renders task label and sub', () => {
  render(<BinaryTask task={task} checked={false} onToggle={() => {}} accent="#22C55E" />);
  expect(screen.getByText('Workout 1')).toBeInTheDocument();
  expect(screen.getByText('45 MIN')).toBeInTheDocument();
});

test('calls onToggle on click', async () => {
  const onToggle = vi.fn();
  render(<BinaryTask task={task} checked={false} onToggle={onToggle} accent="#22C55E" />);
  await userEvent.click(screen.getByRole('button'));
  expect(onToggle).toHaveBeenCalledTimes(1);
});

test('checked: label has line-through', () => {
  const { container } = render(<BinaryTask task={task} checked={true} onToggle={() => {}} accent="#22C55E" />);
  const label = container.querySelector('[style*="line-through"]');
  expect(label).toBeTruthy();
});
