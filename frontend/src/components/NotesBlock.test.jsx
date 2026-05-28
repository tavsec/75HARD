import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import NotesBlock from './NotesBlock';

test('renders char count', () => {
  render(<NotesBlock value="hello" onChange={() => {}} accent="#22C55E" />);
  expect(screen.getByText('5 CHARS')).toBeInTheDocument();
});

test('calls onChange when typing', async () => {
  const onChange = vi.fn();
  render(<NotesBlock value="" onChange={onChange} accent="#22C55E" />);
  await userEvent.type(screen.getByRole('textbox'), 'abc');
  expect(onChange).toHaveBeenCalled();
});
