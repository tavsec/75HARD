import { render, screen } from '@testing-library/react';
import PhotoTask from './PhotoTask';

const task = { id: 'photo', label: 'Progress photo', sub: 'daily' };

test('renders ADD button when no photo', () => {
  render(<PhotoTask task={task} photo={false} onUpload={() => {}} accent="#22C55E" />);
  expect(screen.getByText('ADD')).toBeInTheDocument();
});

test('renders SAVED when photo exists', () => {
  render(<PhotoTask task={task} photo={true} onUpload={() => {}} accent="#22C55E" />);
  expect(screen.getByText(/SAVED/)).toBeInTheDocument();
});
