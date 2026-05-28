import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BonusBlock from './BonusBlock';

const items = [{ id: 'b1', label: 'Cold shower', done: false }];

test('renders bonus items', () => {
  render(<BonusBlock items={items} draft="" setDraft={() => {}} onToggle={() => {}} onAdd={() => {}} onRemove={() => {}} accent="#22C55E" doneCount={0} />);
  expect(screen.getByText('Cold shower')).toBeInTheDocument();
});

test('calls onToggle when item clicked', async () => {
  const onToggle = vi.fn();
  render(<BonusBlock items={items} draft="" setDraft={() => {}} onToggle={onToggle} onAdd={() => {}} onRemove={() => {}} accent="#22C55E" doneCount={0} />);
  await userEvent.click(screen.getAllByRole('button')[0]);
  expect(onToggle).toHaveBeenCalledWith('b1');
});

test('shows ADD button when draft not empty', () => {
  render(<BonusBlock items={[]} draft="meditation" setDraft={() => {}} onToggle={() => {}} onAdd={() => {}} onRemove={() => {}} accent="#22C55E" doneCount={0} />);
  expect(screen.getByText('ADD')).toBeInTheDocument();
});
