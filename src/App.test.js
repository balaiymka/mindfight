import { render, screen, within } from '@testing-library/react';
import App from './App';

test('renders main site navigation and auth entry', () => {
  window.localStorage.clear();
  render(<App />);

  const navigation = screen.getByRole('navigation', { name: /негізгі навигация/i });

  expect(within(navigation).getByRole('link', { name: /басты бет/i })).toBeInTheDocument();
  expect(within(navigation).getByRole('link', { name: /біз туралы/i })).toBeInTheDocument();
  expect(within(navigation).getByRole('link', { name: /байланыс/i })).toBeInTheDocument();
  expect(within(navigation).getByRole('link', { name: /ойын/i })).toBeInTheDocument();
  expect(within(navigation).getByRole('link', { name: /жеке кабинет/i })).toBeInTheDocument();
  expect(screen.getAllByRole('link', { name: /тіркелу \/ кіру/i }).length).toBeGreaterThan(0);
});
