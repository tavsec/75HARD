import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import WaterTask from './WaterTask';

const task = { id: 'water', label: 'Water', sub: '1 gallon', target: 16 };

test('renders value/target counter', () => {
  render(<WaterTask task={task} value={11} onInc={() => {}} onDec={() => {}} accent="#22C55E" />);
  expect(screen.getByText('11/16')).toBeInTheDocument();
});

test('calls onInc when + clicked', async () => {
  const onInc = vi.fn();
  render(<WaterTask task={task} value={11} onInc={onInc} onDec={() => {}} accent="#22C55E" />);
  await userEvent.click(screen.getByText('+'));
  expect(onInc).toHaveBeenCalledTimes(1);
});

test('calls onDec when − clicked', async () => {
  const onDec = vi.fn();
  render(<WaterTask task={task} value={11} onInc={() => {}} onDec={onDec} accent="#22C55E" />);
  await userEvent.click(screen.getByText('−'));
  expect(onDec).toHaveBeenCalledTimes(1);
});
